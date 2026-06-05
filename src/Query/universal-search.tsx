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
 * UniversalSearch component provides a search interface with results and pagination.
 *
 * @param {string} searchTitle - The title displayed for the search section.
 * @param {string[]} tableHeaders - The headers for the results table.
 * @param {(query: string) => Promise<void>} handleSearch - Function to handle search queries.
 * @param {number} pageLength - Optional how long each page sould be.
 * @param {number} resultsLength - The total number of results found.
 * @param {boolean} [isManager=true] - Changes from basic search to manager search.
 * @param {boolean} [isOutlet=true] - Whether to render an outlet for nested routes.
 * @param {React.ReactNode} [children] - Optional children to render inside the results table.
 * @returns {JSX.Element} The rendered search UI.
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