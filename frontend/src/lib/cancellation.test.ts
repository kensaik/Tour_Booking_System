import { describe, it, expect } from "vitest";
import { canCancelBooking } from "./cancellation";

const future = { start_date: "2999-01-01T00:00:00" };
const past = { start_date: "2020-01-01T00:00:00" };

describe("canCancelBooking", () => {
  it.each([
    ["PENDING", future, true],
    ["CONFIRMED", future, true],
    ["CANCELLED", future, false],
    ["COMPLETED", future, false],
    ["CONFIRMED", past, false],
    ["CONFIRMED", undefined, false],
  ])("%s with departure %o gives %s", (booking_status, departure, expected) => {
    expect(canCancelBooking({ booking_status, departure })).toBe(expected);
  });
});
