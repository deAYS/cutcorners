const { dedupeByEmail } = require("../src/users");

describe("dedupeByEmail", () => {
  it("keeps the latest record for a duplicate email", () => {
    const result = dedupeByEmail([
      { id: 1, email: "a@x.com" },
      { id: 2, email: "a@x.com" },
    ]);
    expect(result).toEqual([{ id: 2, email: "a@x.com" }]);
  });
});
