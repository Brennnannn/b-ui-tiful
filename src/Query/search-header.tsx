import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { Button } from "@bear-behavior/ui";

interface SearchHeaderProps {
    searchQuery: string;
    setSearchQuery: (value: string) => void;
    title: string;
    onSearch: () => Promise<void>;
    minLength?: number;
}

/**
 * SearchHeader component renders a search input and button for filtering data tables.
 *
 * @param {string} searchQuery - Current search string.
 * @param {(value: string) => void} setSearchQuery - Function to update search string.
 * @param {string} title - Title for the search context (used in placeholder).
 * @param {() => Promise<void>} onSearch - Async function to execute search.
 * @param {number} [minLength=2] - Minimum length required for search query.
 * @returns {JSX.Element} The rendered search header.
 *
 * Usage:
 * <SearchHeader
 *   searchQuery={searchQuery}
 *   setSearchQuery={setSearchQuery}
 *   title="Client"
 *   onSearch={handleSearch}
 * />
 */

export function SearchHeader({ searchQuery, setSearchQuery, title, onSearch, minLength = 0 }: SearchHeaderProps) {
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        handleSearch();
    }, []);

    const handleSearch = async () => {
        if (loading) return;
        setLoading(true);
        try {
            if (searchQuery.length >= minLength) await onSearch();
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex gap-2">
            <div className="flex-1">
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-text-muted h-5 w-5" />
                    <input
                        type="text"
                        placeholder={`Search ${title}...`}
                        className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-1 focus:ring-primary focus:border-transparent bg-background text-text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                        minLength={minLength}
                        disabled={loading}
                    />
                </div>
            </div>
            <Button
                scheme="primary"
                onClick={handleSearch}
                disabled={loading || searchQuery.length < minLength}
            >
                Search
            </Button>
        </div>
    );
};