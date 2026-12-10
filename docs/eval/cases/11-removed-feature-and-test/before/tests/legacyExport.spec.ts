import { exportLegacyXml } from "../src/legacyExport";

describe("exportLegacyXml", () => {
  it("wraps rows in a root element", () => {
    expect(exportLegacyXml([])).toBe("<rows></rows>");
  });
});
