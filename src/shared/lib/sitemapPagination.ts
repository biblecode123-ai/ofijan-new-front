/**
 * Decide whether another paginated request is safe.
 * If the API omits pagination metadata, stop rather than guessing that more
 * pages exist: an unbounded scan can stall sitemap generation on bad APIs.
 */
export function getNextPage(
  currentPage: number,
  lastPage: number | null | undefined,
  itemCount: number,
  maxPages: number,
): number | null {
  if (!Number.isInteger(currentPage) || currentPage < 1) return null;
  if (!Number.isInteger(maxPages) || maxPages < 1) return null;
  if (itemCount <= 0) return null;
  if (lastPage == null || !Number.isFinite(lastPage) || lastPage < 1) return null;
  const safeLastPage = Math.min(Math.floor(lastPage), maxPages);
  return currentPage < safeLastPage ? currentPage + 1 : null;
}
