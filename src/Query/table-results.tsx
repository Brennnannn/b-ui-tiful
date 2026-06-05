//TODO: get loading to run through results / add skeleton loading
import { ChevronLeft, ChevronRight } from "lucide-react";
import React from "react";
import { Button } from "@bear-behavior/ui";
import { twMerge } from "tailwind-merge";

interface SearchResultsProps {
    headers: string[];
    children: React.ReactNode;
    colSpan?: number;
    range?: number[];
    overflow?: boolean;
}


/**
 * TableResults component renders a table with headers and children rows.
 *
 * @param {string[]} headers - Array of column titles.
 * @param {React.ReactNode} children - Table row elements (usually TableRow).
 * @param {number} [colSpan] - Optional, sets colspan for empty state.
 * @param {number[]} [range] - Optional [low, high] range for client-side pagination slicing.
 * @returns {JSX.Element} The rendered table.
 *
 * Usage:
 * <TableResults headers={["Name", "Date of Birth"]} range={[0, 9]}>
 *   <TableRow>
 *     <span>John Doe</span>
 *     <span>01/01/1990</span>
 *   </TableRow>
 * </TableResults>
 */

export function TableResults({ headers, children, colSpan, range, overflow = true }: SearchResultsProps) {
    const hasRows = React.Children.count(children) > 0;

    // Apply client-side pagination if range is provided
    const paginatedChildren = range
        ? React.Children.toArray(children).slice(range[0], range[1] + 1)
        : children;

    return (
        <div className={`shadow rounded-lg w-full flex-1 min-h-0 ${overflow ? 'overflow-auto' : 'text-ellipsis overflow-hidden'}`}>
            <table className="min-w-full w-full divide-y divide-trim">
                <thead className="sticky top-0 bg-background z-10">
                    <tr>
                        {headers.map((title, idx) => (
                            <th
                                key={idx}
                                className={
                                    `px-6 py-3 text-left text-xs font-medium text-text uppercase tracking-wider `
                                }
                            >
                                {title}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody className=" divide-y divide-trim bg-surface">
                    {hasRows ? paginatedChildren : (
                        <tr>
                            <td
                                colSpan={colSpan || headers.length}
                                className="px-6 py-4 text-center italic text-text-muted"
                            >
                                No Results Found
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
    );
};



interface TableRowProps {
    onClick?: () => void;
    children: React.ReactNode;
    className?: string;
}


/**
 * TableRow component renders a table row with clickable behavior and styled cells.
 *
 * @param {() => void} [onClick] - Optional callback for row click.
 * @param {React.ReactNode} children - Table cell contents.
 * @param {string} [className] - Optional additional CSS classes for cells.
 * @returns {JSX.Element} The rendered table row.
 *
 * Usage:
 * <TableRow onClick={() => navigate('/details')}>
 *   <span>John Doe</span>
 *   <span>01/01/1990</span>
 * </TableRow>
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
        >
            {React.Children.map(children, (child, idx) => (
                <td
                    key={idx}
                    className={twMerge('px-6 py-4 text-text', className)}
                >
                    {child}
                </td>
            ))}
        </tr>
    );
};



const pageSize = 10;

interface PaginationProps {
    total: number;
    range: number[];
    setRange: (range: number[]) => void;
}


/**
 * SearchPagination component handles pagination for a dataset, controlling a [low, high] range state.
 *
 * @param {number} total - Total number of items.
 * @param {number[]} range - [low, high] array for current visible range.
 * @param {(range: number[]) => void} setRange - Function to update range.
 * @returns {JSX.Element | null} The rendered pagination controls or null if not needed.
 *
 * Usage: Only visible if total > 10. Page size is fixed at 10.
 */

export function SearchPagination({ total, range, setRange }: PaginationProps) {
    React.useEffect(() => {
        // For Supabase, range is inclusive: [low, high] = [0, 9] for first 10
        if (total > pageSize && (range[0] !== 0 || range[1] !== pageSize - 1)) {
            setRange([0, pageSize - 1]);
        }
    }, [total]);

    // Only hide if total <= 10 AND on the first page
    if (total <= pageSize && range[0] === 0) return null;
    const canPrev = range[0] > 0;
    const canNext = range[1] < total - 1;
    return (
        <div className="flex items-center space-x-2 mt-4">
            <Button
                onClick={() => canPrev && setRange([range[0] - pageSize, range[1] - pageSize])}
                disabled={!canPrev}
            >
                <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-lg text-text font-medium">
                {range[0] + 1} - {Math.min(range[1] + 1, total)}
            </span>
            <Button
                onClick={() => canNext && setRange([range[0] + pageSize, range[1] + pageSize])}
                disabled={!canNext}
            >
                <ChevronRight className="h-4 w-4" />
            </Button>
        </div>
    );
};