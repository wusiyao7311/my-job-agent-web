import { useEffect, useState } from "react";

const PAGE_SIZE = 10;

/**
 * Client-side pagination over an already-fetched array -- the backend
 * returns the full result set in one response (bounded by "Results to
 * consider" on search, or just "everything tracked" on the list pages),
 * so slicing happens here rather than adding page params to the API.
 */
export function usePagination<T>(items: T[] | null) {
  const [page, setPage] = useState(1);

  // Reset to page 1 whenever the underlying list changes (a new search,
  // or the tracker reloading) -- otherwise you could land on a now-empty
  // page 3 after a shorter list replaces a longer one.
  useEffect(() => {
    setPage(1);
  }, [items]);

  const total = items?.length ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = items ? items.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE) : [];

  return {
    pageItems,
    page: currentPage,
    totalPages,
    total,
    pageSize: PAGE_SIZE,
    setPage,
    canPrev: currentPage > 1,
    canNext: currentPage < totalPages,
  };
}
