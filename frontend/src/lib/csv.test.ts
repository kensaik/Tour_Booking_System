import { describe, it, expect } from "vitest";
import { toCsv } from "./csv";

describe("toCsv", () => {
  it("joins cells and rows, leaving empty values blank", () => {
    expect(
      toCsv([
        ["Mã", "Khách"],
        [1, undefined],
        [2, null],
      ]),
    ).toBe("Mã,Khách\r\n1,\r\n2,");
  });

  it("quotes commas, quotes and line breaks", () => {
    expect(toCsv([['Tour "VIP", 3 ngày', "a\nb"]])).toBe('"Tour ""VIP"", 3 ngày","a\nb"');
  });

  it("keeps the leading zero of phone numbers", () => {
    expect(toCsv([["0912345678"]])).toBe('"=""0912345678"""');
  });

  it("does not let text run as a formula", () => {
    expect(toCsv([["=1+1", "+84912", "-5", "@x"]])).toBe("'=1+1,'+84912,'-5,'@x");
    expect(toCsv([[-5]])).toBe("-5");
  });
});
