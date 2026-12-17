import { useEffect, useEffectEvent, useState } from "react";
import { Search } from "lucide-react";
import { Button } from "../ui/button";
import { FIELD_FOCUS, FIELD_HEIGHT } from "../ui/field-style";
import { twMerge } from "tailwind-merge";

type SearchHeaderProps = {
    searchQuery: string;
    setSearchQuery: (value: string) => void;
    title: string;
    /** Runs the search. Left out, the box is a live filter: no button, and the caller filters on `searchQuery`. */
    onSearch?: () => Promise<void>;
    minLength?: number;
    disabled?: boolean;
    className?: string;
}

/**
 * Renders a search input with a search button. Fires `onSearch` on mount (initial load),
 * on Enter keydown, and on button click. The button is disabled during loading
 * or when the query is shorter than `minLength`. Without `onSearch` it's a live filter: just the
 * box, and the caller filters its list on `searchQuery` as you type.
 *
 * @param {string} searchQuery - Controlled search input value
 * @param {(value: string) => void} setSearchQuery - Updates the controlled search value
 * @param {string} title - Used in the input placeholder as `"Search {title}..."`
 * @param {() => Promise<void>} [onSearch] - Async search handler; left out, the box is a live filter
 * @param {number} [minLength=0] - Minimum query length before search is allowed
 *
 * @example
 * ```tsx
 * <SearchHeader
 *   searchQuery={query}
 *   setSearchQuery={setQuery}
 *   title="Clients"
 *   onSearch={handleSearch}
 *   minLength={2}
 * />
 * ```
 */

export function SearchHeader({ searchQuery, setSearchQuery, title, onSearch, minLength = 0, disabled = false, className }: SearchHeaderProps) {
    // Starts true while the mount search is under way on the first render (none for a live filter)
    const [loading, setLoading] = useState(onSearch != null);

    const runSearch = async () => {
        try {
            if (onSearch && searchQuery.length >= minLength) await onSearch();
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = () => {
        if (loading || !onSearch) return;
        setLoading(true);
        void runSearch();
    };

    // The initial load: search once on mount with whatever the query and handler are then
    const searchOnMount = useEffectEvent(() => { void runSearch(); });

    useEffect(() => {
        searchOnMount();
    }, []);

    return (
        <div className={twMerge("flex gap-2", className)}>
            <div className="flex-1">
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-text-muted h-5 w-5" />
                    <input
                        type={onSearch ? "text" : "search"}
                        placeholder={`Search ${title}...`}
                        className={twMerge("w-full pl-10 pr-4 border rounded-lg bg-background", FIELD_HEIGHT, FIELD_FOCUS)}
                        aria-label={`Search ${title}`}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                        minLength={minLength}
                        disabled={loading || disabled}
                    />
                </div>
            </div>
            {onSearch && (
                <Button
                    scheme="primary"
                    onClick={handleSearch}
                    disabled={loading || disabled || searchQuery.length < minLength}
                >
                    Search
                </Button>
            )}
        </div>
    );
};