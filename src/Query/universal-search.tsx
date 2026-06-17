import { useEffect, useState } from 'react';
import { SearchHeader } from './search-header';
import { TableResults, SearchPagination, Frame } from '@bear-behavior/ui';
import { Card } from '../ui/card';
import { CreateNewButton } from '../ui/button';
import { Outlet, useParams } from 'react-router-dom';

interface UniversalSearchProps {
    searchTitle: string;
    tableHeaders: string[];
    handleSearch: (query: string) => Promise<void>;
    pageLength?: number;
    resultsLength: number;
    isManager?: boolean;
    isOutlet?: boolean;
    children?: React.ReactNode;
}

/**
 * Composable search page layout combining a `SearchHeader`, `TableResults`, pagination,
 * and an optional `Outlet` for nested routes. The search panel is hidden when an `id`
 * param is active and `isOutlet` is true, letting the outlet fill the space.
 *
 * @param {string} searchTitle - Used in the search input placeholder and the "Create new" button label
 * @param {string[]} tableHeaders - Column headers passed to `TableResults`
 * @param {(query: string) => Promise<void>} handleSearch - Called with the current query on search
 * @param {number} [pageLength=10] - Number of rows per page for pagination
 * @param {number} resultsLength - Total result count; drives `SearchPagination`
 * @param {boolean} [isManager=true] - When true, shows the `CreateNewButton`
 * @param {boolean} [isOutlet=true] - When true, renders `<Outlet />` and hides the search panel while a child route is active
 * @param {React.ReactNode} [children] - Result row elements passed to `TableResults`
 *
 * @example
 * ```tsx
 * <UniversalSearch
 *   searchTitle="clients"
 *   tableHeaders={["Name", "DOB"]}
 *   handleSearch={handleSearch}
 *   resultsLength={clients.length}
 * >
 *   {clients.map(c => (
 *     <TableRow key={c.id} onClick={() => navigate(c.id)}>
 *       <span>{c.name}</span><span>{c.dob}</span>
 *     </TableRow>
 *   ))}
 * </UniversalSearch>
 * ```
 */

export function UniversalSearch({
    searchTitle,
    tableHeaders,
    handleSearch,
    pageLength = 10,
    resultsLength,
    isManager = true,
    isOutlet = true,
    children,
}: UniversalSearchProps) {
    const [searchQuery, setSearchQuery] = useState('');
    const [range, setRange] = useState<number[]>([0, pageLength - 1]);
    const { id } = useParams();

    return (
        <>
            {(!id || !isOutlet) && <Frame format='centered'>
                <Card className='p-2 w-full flex-shrink-0'>
                    <SearchHeader
                        key={id || 'search'}
                        searchQuery={searchQuery}
                        setSearchQuery={setSearchQuery}
                        title={searchTitle}
                        onSearch={() => handleSearch(searchQuery)}

                    />
                </Card>

                <TableResults headers={tableHeaders} range={range}>
                    {children}
                </TableResults>

                <div className='flex flex-row justify-between flex-shrink-0'>
                    {isManager && <CreateNewButton type={searchTitle} />}
                    <SearchPagination
                        total={resultsLength}
                        range={range}
                        setRange={setRange}
                    />
                </div>
            </Frame>}

            {isOutlet && <Outlet />}
        </>

    );
}