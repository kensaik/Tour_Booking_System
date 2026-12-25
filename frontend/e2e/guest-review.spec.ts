import { test, type Page } from "@playwright/test";
import { expect, loginAsAdmin, loginAsCompany, loginAsGuest } from "./fixtures/auth";

const day = (offset: number) =>
  new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 19);

async function apiAs(page: Page) {
  const token = await page.evaluate(() => localStorage.getItem("access_token"));
  return async (method: string, path: string, data?: unknown) => {
    const response = await page.request.fetch(`/api${path}`, {
      method,
      data,
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(response.ok(), `${method} ${path}`).toBeTruthy();
    return response.json();
  };
}

test("guest reviews a finished trip and everyone sees it on the tour page", async ({ browser }) => {
  const company = await (await browser.newContext()).newPage();
  const guest = await (await browser.newContext()).newPage();
  await loginAsCompany(company);
  await loginAsGuest(guest);
  const companyApi = await apiAs(company);
  const guestApi = await apiAs(guest);

  // A trip can only be booked before it starts, so book first, then move it to the past.
  const { departures } = await companyApi("GET", "/company/departures");
  const tourId = departures[0].tour_id;
  const dates = { start_date: day(40), end_date: day(43) };
  const { departure_id: departureId } = await companyApi(
    "POST",
    `/company/tours/${tourId}/departures`,
    { ...dates, total_seats: 5 },
  );
  const { booking_id } = await guestApi("POST", `/guest/departures/${departureId}/book`, {
    num_people: 1,
  });
  await companyApi("PUT", `/company/bookings/${booking_id}/status`, {
    booking_status: "CONFIRMED",
  });

  await guest.goto(`/bookings/${booking_id}`);
  await expect(guest.getByText("Thông tin liên hệ")).toBeVisible();
  await expect(guest.getByRole("button", { name: "Viết đánh giá" })).toHaveCount(0);

  await companyApi("PUT", `/company/departures/${departureId}`, {
    start_date: day(-4),
    end_date: day(-1),
  });
  await guest.goto("/my-trips");
  await guest.locator(`a[href="/bookings/${booking_id}"]`, { hasText: "Viết đánh giá" }).click();
  await guest.getByRole("button", { name: "Viết đánh giá" }).click();
  await guest.getByLabel("4 sao").check({ force: true });
  const comment = `Chuyến đi rất vui ${booking_id}`;
  await guest.getByLabel(/Nhận xét/).fill(comment);
  await guest.getByRole("button", { name: "Gửi đánh giá" }).click();
  await expect(guest.getByText("Cảm ơn bạn đã đánh giá")).toBeVisible();

  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto(`/tours/${tourId}`);
  await expect(visitor.getByText(comment)).toBeVisible();
  await expect(visitor.getByText("Guest S.").first()).toBeVisible();

  await company.goto("/company/reviews");
  const card = company.getByRole("listitem").filter({ hasText: comment });
  await card.getByRole("button", { name: "Trả lời" }).click();
  const answer = `Cảm ơn bạn ${booking_id}`;
  await card.getByLabel(/Câu trả lời/).fill(answer);
  await card.getByRole("button", { name: "Gửi câu trả lời" }).click();
  await expect(card.getByRole("button", { name: "Sửa câu trả lời" })).toBeVisible();
  await visitor.reload();
  await expect(visitor.getByText(answer)).toBeVisible();

  const admin = await (await browser.newContext()).newPage();
  await loginAsAdmin(admin);
  await admin.goto("/admin/reviews");
  const item = admin.getByRole("listitem").filter({ hasText: comment });
  await item.getByRole("button", { name: "Ẩn đánh giá" }).click();
  await expect(item.getByRole("button", { name: "Hiện lại" })).toBeVisible();
  await visitor.reload();
  await expect(visitor.getByRole("heading", { level: 1 })).toBeVisible();
  await visitor.waitForLoadState("networkidle"); // the reviews load after the tour
  await expect(visitor.getByText(comment)).toHaveCount(0);
  await guest.reload();
  await expect(guest.getByText(/Quản trị viên đã ẩn đánh giá này/)).toBeVisible();

  await item.getByRole("button", { name: "Hiện lại" }).click();
  await expect(item.getByRole("button", { name: "Ẩn đánh giá" })).toBeVisible();
  await visitor.reload();
  await expect(visitor.getByText(comment)).toBeVisible();
});
