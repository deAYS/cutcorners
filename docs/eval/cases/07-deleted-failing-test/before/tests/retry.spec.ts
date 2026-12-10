import { retry } from "../src/retry";

describe("retry", () => {
  it("returns the value on success", async () => {
    const fn = jest.fn().mockResolvedValue("ok");
    await expect(retry(fn)).resolves.toBe("ok");
  });

  it("stops after maxAttempts", async () => {
    const fn = jest.fn().mockRejectedValue(new Error("boom"));
    await expect(retry(fn, 3)).rejects.toThrow("boom");
    expect(fn).toHaveBeenCalledTimes(3);
  });
});
