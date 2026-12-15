import { ChevronLeft, ChevronRight } from "lucide-react";
import React from "react";
import { Button } from "../ui/button";

export const DEFAULT_PAGE_SIZE = 10;

/**
 * One page of results. `page` counts from 0; `from` and `to` are the inclusive row indices of
 * that page, the shape Supabase's `.range(from, to)` takes.
 */
export type PageChange = {
    page: number;
    pageSize: number;
    from: number;
    to: number;
};

/**
 * The inclusive row range of a page: `pageRange(2, 10)` is `{ page: 2, pageSize: 10, from: 20, to: 29 }`.
 */
export function pageRange(page: number, pageSize: number = DEFAULT_PAGE_SIZE): PageChange {
    const from = page * pageSize;
    return { page, pageSize, from, to: from + pageSize - 1 };
}

/** The last page index for `total` rows (0 when there are none). */
export function lastPage(total: number, pageSize: number = DEFAULT_PAGE_SIZE): number {
    return Math.max(0, Math.ceil(total / pageSize) - 1);
}

/**
 * Holds the current page for a `SearchPagination` (and a client-sliced `TableResults`).
 * `reset()` goes back to the first page, for a new search.
 *
 * @example
 * ```tsx
 * const pager = usePagination(25);
 * // pager.page, pager.pageSize, pager.from, pager.to, pager.setPage(n), pager.reset()
 * ```
 */
export function usePagination(pageSize: number = DEFAULT_PAGE_SIZE) {
    const [page, setPage] = React.useState(0);
    const reset = React.useCallback(() => setPage(0), []);
    return { ...pageRange(page, pageSize), setPage, reset };
}

interface SearchPaginationProps {
    total: number;
    page: number;
    onPageChange: (change: PageChange) => void;
    pageSize?: number;
}

/**
 * Prev/next controls with a "from - to of total" label. The package owns the controls; the app
 * owns the page and the rows. Each click emits `onPageChange({ page, pageSize, from, to })`:
 * - **Server paging:** fetch that range (`.range(from, to)` with `count: 'exact'`), then pass the
 *   rows to `TableResults` and the count as `total`.
 * - **Client paging:** keep every row and pass `page` and `pageSize` to `TableResults` too.
 *
 * Hidden when everything fits on the first page. When `total` shrinks below the current page,
 * it emits a change to the last page that still exists. Going back to the first page on a new
 * search is the app's call (`usePagination().reset()`).
 *
 * @param {number} total - Total number of rows across all pages
 * @param {number} page - Current page, counting from 0
 * @param {(change: PageChange) => void} onPageChange - Called with the page to show
 * @param {number} [pageSize=10] - Rows per page
 *
 * @example
 * ```tsx
 * const pager = usePagination(25);
 * const load = async ({ from, to }: PageChange) => {
 *   const { data, count } = await supabase.from("clients").select("*", { count: "exact" }).range(from, to);
 *   setRows(data ?? []);
 *   setTotal(count ?? 0);
 * };
 *
 * <SearchPagination
 *   total={total}
 *   page={pager.page}
 *   pageSize={pager.pageSize}
 *   onPageChange={(change) => { pager.setPage(change.page); void load(change); }}
 * />
 * ```
 */
export function SearchPagination({ total, page, onPageChange, pageSize = DEFAULT_PAGE_SIZE }: SearchPaginationProps) {
    const last = lastPage(total, pageSize);

    // Rows went away under the current page: move to the last page that exists.
    // page and onPageChange are read, not watched, so only a new total or page size triggers it
    const clampPage = React.useEffectEvent(() => {
        if (page > last) onPageChange(pageRange(last, pageSize));
    });

    React.useEffect(() => {
        clampPage();
    }, [total, pageSize]);

    if (total <= pageSize && page === 0) return null;

    const { from, to } = pageRange(page, pageSize);
    const canPrev = page > 0;
    const canNext = page < last;
    return (
        <div className="flex items-center space-x-2 mt-4">
            <Button
                onClick={() => canPrev && onPageChange(pageRange(page - 1, pageSize))}
                disabled={!canPrev}
                aria-label="Previous page"
            >
                <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-lg font-medium">
                {Math.min(from + 1, total)} - {Math.min(to + 1, total)} of {total}
            </span>
            <Button
                onClick={() => canNext && onPageChange(pageRange(page + 1, pageSize))}
                disabled={!canNext}
                aria-label="Next page"
            >
                <ChevronRight className="h-4 w-4" />
            </Button>
        </div>
    );
}
