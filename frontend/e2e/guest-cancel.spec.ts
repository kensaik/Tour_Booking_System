import { test, type Page } from "@playwright/test";
import { expect, loginAsCompany, loginAsGuest } from "./fixtures/auth";

/** Books one seat, pays for it, and returns the booking code ("#12"). */
async function bookAndPay(guest: Page): Promise<string> {
  await guest.goto("/tours");
  await guest.getByRole("link", { name: "Xem chi tiết" }).last().click();
  await guest
    .locator("button", { hasText: /\d+ chỗ/ })
    .first()
    .click();
  await guest.getByRole("button", { name: "Đặt ngay" }).click();
  await guest.getByPlaceholder("Nhập họ và tên").fill("Khách Hủy");
  await guest.getByPlaceholder("email@example.com").fill("huy@example.com");
  await guest.getByPlaceholder("0xxx xxx xxx").fill("0900000001");
  await guest.getByRole("button", { name: "Tiếp tục" }).click();
  await guest.getByRole("button", { name: "Thanh toán", exact: true }).click();
  await guest.getByRole("button", { name: "Xác nhận thanh toán thử" }).click();
  await expect(guest.getByText("Đặt tour thành công")).toBeVisible();
  return (await guest.getByText(/^#\d+$/).textContent())!;
}

// The seeded departure is about 30 days away, so the lowest fee (10%) applies.
test("guest cancels a paid booking and the company marks the refund", async ({ browser }) => {
  const guest = await (await browser.newContext()).newPage();
  await loginAsGuest(guest);
  const code = await bookAndPay(guest);

  await guest.goto(`/bookings/${code.slice(1)}`);
  await guest.getByRole("button", { name: "Hủy đơn", exact: true }).click();
  await expect(guest.getByText(/Phí hủy 10%/)).toBeVisible();
  await expect(guest.getByText("2.700.000đ")).toBeVisible();
  await guest.getByRole("button", { name: "Xác nhận hủy đơn" }).click();
  await expect(guest.getByText("Bạn đã hủy đơn này")).toBeVisible();
  await expect(guest.getByText("Chờ công ty hoàn tiền")).toBeVisible();

  const company = await (await browser.newContext()).newPage();
  await loginAsCompany(company);
  await company.goto("/company/bookings");
  const row = company.getByRole("row").filter({ hasText: code });
  await expect(row.getByText("Chờ hoàn 2.700.000đ")).toBeVisible();
  await row.getByRole("button", { name: "Xem chi tiết" }).click();
  await company.getByRole("button", { name: "Tôi đã hoàn tiền cho khách" }).click();
  await expect(row.getByText("Đã hoàn tiền")).toBeVisible();

  await guest.reload();
  await expect(guest.getByText("Đã hoàn tiền").first()).toBeVisible();
});

test("company cancels a paid booking and owes the guest a full refund", async ({ browser }) => {
  const guest = await (await browser.newContext()).newPage();
  await loginAsGuest(guest);
  const code = await bookAndPay(guest);

  const company = await (await browser.newContext()).newPage();
  await loginAsCompany(company);
  await company.goto("/company/bookings");
  const row = company.getByRole("row").filter({ has: company.getByText(code, { exact: true }) });
  await row.getByRole("button", { name: "Hủy đặt tour" }).click();
  await expect(company.getByText(/phải hoàn lại toàn bộ/)).toBeVisible();
  await company.getByRole("button", { name: "Xác nhận", exact: true }).click();
  await expect(row.getByText("Chờ hoàn 3.000.000đ")).toBeVisible();

  await guest.goto(`/bookings/${code.slice(1)}`);
  await expect(guest.getByText(/Công ty đã hủy đơn này/)).toBeVisible();
  await expect(guest.getByText("Chờ công ty hoàn tiền")).toBeVisible();

  await row.getByRole("button", { name: "Xem chi tiết" }).click();
  await company.getByRole("button", { name: "Tôi đã hoàn tiền cho khách" }).click();
  await expect(row.getByText("Đã hoàn tiền")).toBeVisible();
  await guest.reload();
  await expect(guest.getByText("Đã hoàn tiền").first()).toBeVisible();
});
