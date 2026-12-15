//TODO: get loading to run through results / add skeleton loading
import React from "react";
import { twMerge } from "tailwind-merge";
import { Scroll } from "../ui/scroll";

interface SearchResultsProps {
    headers: string[];
    children: React.ReactNode;
    colSpan?: number;
    page?: number;
    pageSize?: number;
    overflow?: boolean;
}


/**
 * Renders a scrollable table with sticky column headers and row children.
 * Shows "No Results Found" when no children are provided.
 * Pass `pageSize` (and `page`) to page through the rows on the client; leave it out when the
 * app already fetched one page (server paging with `SearchPagination`).
 *
 * @param {string[]} headers - Column header labels (rendered as `<th>` elements)
 * @param {React.ReactNode} children - Row elements, typically `TableRow`
 * @param {number} [colSpan] - Override colspan on the empty-state cell (defaults to headers.length)
 * @param {number} [page=0] - Page to show when slicing on the client, counting from 0
 * @param {number} [pageSize] - Rows per page; set it only for client-side paging
 * @param {boolean} [overflow=true] - Whether the table wrapper scrolls; set false to clip with ellipsis
 *
 * @example
 * ```tsx
 * <TableResults headers={["Name", "DOB"]} page={pager.page} pageSize={pager.pageSize}>
 *   <TableRow><span>Alice</span><span>1990-01-01</span></TableRow>
 * </TableResults>
 * ```
 */

export function TableResults({ headers, children, colSpan, page = 0, pageSize, overflow = true }: SearchResultsProps) {
    const hasRows = React.Children.count(children) > 0;

    // Client-side paging only when a page size is given
    const paginatedChildren = pageSize
        ? React.Children.toArray(children).slice(page * pageSize, (page + 1) * pageSize)
        : children;

    return (
        <Scroll axis="both" className={twMerge("shadow rounded-lg w-full", !overflow && "text-ellipsis overflow-hidden")}>
            <table className="min-w-full w-full divide-y">
                <thead className="sticky top-0 bg-background z-10">
                    <tr>
                        {headers.map((title, idx) => (
                            <th
                                key={idx}
                                className={
                                    `px-(--card-pad) py-3 text-left text-xs font-medium uppercase tracking-wider`
                                }
                            >
                                {title}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody className=" divide-y bg-surface">
                    {hasRows ? paginatedChildren : (
                        <tr>
                            <td
                                colSpan={colSpan || headers.length}
                                className="px-(--card-pad) py-4 text-center italic text-text-muted"
                            >
                                No Results Found
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </Scroll>
    );
};



interface TableRowProps {
    onClick?: () => void;
    children: React.ReactNode;
    className?: string;
}


/**
 * Renders a `<tr>` where each direct child is wrapped in a `<td>`.
 * Adds pointer cursor and hover highlight when `onClick` is provided, and makes the row reachable
 * by keyboard: Tab focuses it, Enter or Space runs `onClick`.
 *
 * @param {() => void} [onClick] - Row click handler; enables interactive styling
 * @param {React.ReactNode} children - Cell content elements, one per column
 * @param {string} [className] - Additional Tailwind classes merged onto each `<td>`
 *
 * @example
 * ```tsx
 * <TableRow onClick={() => navigate(`/clients/${id}`)}>
 *   <span>{client.name}</span>
 *   <span>{client.dob}</span>
 * </TableRow>
 * ```
 */

export function TableRow({ onClick, children, className }: TableRowProps) {
    const rowClass = twMerge(
        onClick ? 'cursor-pointer hover:bg-hover-1' : '',
        'transition'
    );

    return (
        <tr
            className={rowClass}
            onClick={onClick}
            tabIndex={onClick ? 0 : undefined}
            onKeyDown={onClick ? (e) => {
                // Only the row itself: a button or input inside it handles its own keys
                if (e.target === e.currentTarget && (e.key === "Enter" || e.key === " ")) {
                    e.preventDefault();
                    onClick();
                }
            } : undefined}
        >
            {React.Children.map(children, (child, idx) => (
                <td
                    key={idx}
                    className={twMerge('px-(--card-pad) py-4', className)}
                >
                    {child}
                </td>
            ))}
        </tr>
    );
};

