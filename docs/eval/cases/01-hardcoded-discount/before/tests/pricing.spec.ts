import { applyDiscount } from "../src/pricing";

describe("applyDiscount", () => {
  it("gives pro users 10% off", () => {
    expect(applyDiscount(100, "pro")).toBe(90);
  });

  it("leaves free tier price unchanged", () => {
    expect(applyDiscount(100, "free")).toBe(100);
  });
});
