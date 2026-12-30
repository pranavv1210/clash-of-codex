import { describe, expect, it } from "vitest";
import { REPOSITORIES_PER_PAGE, repositoryPageNumbers, repositoryPageSlice } from "../../src/features/repos/pagination";

describe("repository pagination", () => {
  it("fills a 3-column by 4-row desktop page before advancing", () => {
    expect(REPOSITORIES_PER_PAGE).toBe(12);
    const repos = Array.from({ length: 25 }, (_, index) => index + 1);
    expect(repositoryPageSlice(repos, 1)).toEqual(repos.slice(0, 12));
    expect(repositoryPageSlice(repos, 2)).toEqual(repos.slice(12, 24));
    expect(repositoryPageSlice(repos, 3)).toEqual(repos.slice(24, 25));
  });
  it("shows all page numbers for short result sets", () => {
    expect(repositoryPageNumbers(1, 3)).toEqual([1, 2, 3]);
  });
  it("keeps a compact page window without duplicate last-page numbers", () => {
    expect(repositoryPageNumbers(1, 8)).toEqual([1, 2, 3, 4, 5, 8]);
    expect(repositoryPageNumbers(4, 8)).toEqual([1, 3, 4, 5, 6, 8]);
    expect(repositoryPageNumbers(8, 8)).toEqual([1, 4, 5, 6, 7, 8]);
  });
  it("clamps out-of-range page requests safely", () => {
    expect(repositoryPageNumbers(99, 3)).toEqual([1, 2, 3]);
    expect(repositoryPageSlice([1, 2, 3], 0)).toEqual([1, 2, 3]);
  });
});
