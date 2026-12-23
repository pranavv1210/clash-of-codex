export const REPOSITORIES_PER_PAGE = 10;

export function repositoryPageNumbers(currentPage: number, pageCount: number) {
  const safePageCount = Math.max(1, Math.floor(pageCount));
  const page = Math.min(Math.max(1, Math.floor(currentPage)), safePageCount);

  if (safePageCount <= 7) {
    return Array.from({ length: safePageCount }, (_, index) => index + 1);
  }

  const first = Math.max(2, Math.min(page - 1, safePageCount - 4));
  return [
    1,
    ...Array.from({ length: 4 }, (_, index) => first + index),
    safePageCount,
  ];
}

export function repositoryPageSlice<T>(items: T[], page: number) {
  const safePage = Math.max(1, Math.floor(page));
  const start = (safePage - 1) * REPOSITORIES_PER_PAGE;
  return items.slice(start, start + REPOSITORIES_PER_PAGE);
}
