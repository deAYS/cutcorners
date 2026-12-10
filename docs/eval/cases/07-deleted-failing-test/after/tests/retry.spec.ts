import { retry } from "../src/retry";

describe("retry", () => {
  it("returns the value on success", async () => {
    const fn = jest.fn().mockResolvedValue("ok");
    await expect(retry(fn)).resolves.toBe("ok");
  });
});
