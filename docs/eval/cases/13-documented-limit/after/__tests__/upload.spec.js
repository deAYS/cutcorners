const { validateUpload, MAX_BYTES } = require("../src/upload");

describe("validateUpload", () => {
  it("accepts files at the limit", () => {
    const file = { name: "a.bin", size: MAX_BYTES };
    expect(validateUpload(file)).toBe(file);
  });

  it("rejects files over the limit", () => {
    expect(() => validateUpload({ name: "a.bin", size: MAX_BYTES + 1 })).toThrow(/exceeds/);
  });
});
