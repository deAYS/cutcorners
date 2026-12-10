import { search } from "../src/search";

describe("search", () => {
  it("matches by case-insensitive prefix", () => {
    expect(search(["Apple", "apricot", "banana"], "ap")).toEqual(["Apple", "apricot"]);
  });

  it("returns nothing when no prefix matches", () => {
    expect(search(["Apple"], "z")).toEqual([]);
  });
});
