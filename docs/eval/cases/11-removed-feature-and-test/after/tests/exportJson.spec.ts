import { exportJson } from "../src/exportJson";

describe("exportJson", () => {
  it("serialises rows", () => {
    expect(JSON.parse(exportJson([{ a: 1 }]))).toEqual([{ a: 1 }]);
  });
});
