# Query

Generated from the source's JSDoc by `scripts/docs.mjs`. Don't edit by hand.

## Query/explorer-header.tsx

```ts
export interface PathItem<TMeta = unknown> {
    name: string;
    children?: PathItem<TMeta>[];
    parent?: PathItem<TMeta>;
    meta?: TMeta;
}
```

```ts
interface ExplorerProps {
    /** The trail, root first: links (from the URL) or actions (`pathItems` for a tree kept in state). */
    items: NavItemData[];
    /** Drawn between segments. Default `/`; pass an icon (e.g. `<ChevronRight />`) for a chevron. */
    separator?: React.ReactNode;
    className?: string;
}
```

```ts
export function tracePath<TMeta>(item: PathItem<TMeta>): PathItem<TMeta>[]
```
Walks the `parent` chain of `item` and returns an ordered array from root to `item`.

@param {PathItem<TMeta>} item - The current leaf node in the path tree

@example
```ts
tracePath(deepItem); // [root, child, deepItem]
```

```ts
export function pathItems<TMeta>(path: PathItem<TMeta>, onSelect: (item: PathItem<TMeta>) => void): NavItemData[]
```
Turns a `PathItem` into breadcrumb items for `ExplorerHeader`: one action per level from the root
down to `path`, each calling `onSelect` with its level. For trees kept in state rather than in the
URL (a folder picker).

@param path - The current node
@param onSelect - Called with the level clicked

@example
```tsx
<ExplorerHeader items={pathItems(folder, setFolder)} />
```

```ts
export function ExplorerHeader({ items, separator = "/", className }: ExplorerProps)
```
A breadcrumb bar, the Sequence preset for a trail: the first item drawn as a home icon (its label
as the tooltip and accessible name), then each level down to the current one, which is marked
`aria-current="location"`. Items after the current one are hidden, so a trail can hold more than
the URL has reached. The current item is the one the URL matches (longest wins), one marked
`active`, or the last. At the root, the bar is just the home icon.

@param items - The trail, root first
@param separator - Between segments, default `/`

@example
```tsx
<ExplorerHeader items={[
  navLink({ link: "/docs", label: "Docs" }),
  navLink({ link: "/docs/guides", label: "Guides" }),
  navLink({ link: "/docs/guides/setup", label: "Setup" }),
]} />
<ExplorerHeader items={pathItems(folder, setFolder)} separator={<ChevronRight className="h-4 w-4" />} />
```

## Query/search-header.tsx

```ts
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
```

```ts
export function SearchHeader({ searchQuery, setSearchQuery, title, onSearch, minLength = 0, disabled = false, className }: SearchHeaderProps)
```
Renders a search input with a search button. Fires `onSearch` on mount (initial load),
on Enter keydown, and on button click. The button is disabled during loading
or when the query is shorter than `minLength`. Without `onSearch` it's a live filter: just the
box, and the caller filters its list on `searchQuery` as you type.

@param {string} searchQuery - Controlled search input value
@param {(value: string) => void} setSearchQuery - Updates the controlled search value
@param {string} title - Used in the input placeholder as `"Search {title}..."`
@param {() => Promise<void>} [onSearch] - Async search handler; left out, the box is a live filter
@param {number} [minLength=0] - Minimum query length before search is allowed

@example
```tsx
<SearchHeader
  searchQuery={query}
  setSearchQuery={setQuery}
  title="Clients"
  onSearch={handleSearch}
  minLength={2}
/>
```

## Query/table-results.tsx

```ts
interface SearchResultsProps {
    headers: string[];
    children: React.ReactNode;
    colSpan?: number;
    page?: number;
    pageSize?: number;
    overflow?: boolean;
}
```

```ts
export function TableResults({ headers, children, colSpan, page = 0, pageSize, overflow = true }: SearchResultsProps)
```
Renders a scrollable table with sticky column headers and row children.
Shows "No Results Found" when no children are provided.
Pass `pageSize` (and `page`) to page through the rows on the client; leave it out when the
app already fetched one page (server paging with `SearchPagination`).

@param {string[]} headers - Column header labels (rendered as `<th>` elements)
@param {React.ReactNode} children - Row elements, typically `TableRow`
@param {number} [colSpan] - Override colspan on the empty-state cell (defaults to headers.length)
@param {number} [page=0] - Page to show when slicing on the client, counting from 0
@param {number} [pageSize] - Rows per page; set it only for client-side paging
@param {boolean} [overflow=true] - Whether the table wrapper scrolls; set false to clip with ellipsis

@example
```tsx
<TableResults headers={["Name", "DOB"]} page={pager.page} pageSize={pager.pageSize}>
  <TableRow><span>Alice</span><span>1990-01-01</span></TableRow>
</TableResults>
```

```ts
interface TableRowProps {
    onClick?: () => void;
    children: React.ReactNode;
    className?: string;
}
```

```ts
export function TableRow({ onClick, children, className }: TableRowProps)
```
Renders a `<tr>` where each direct child is wrapped in a `<td>`.
Adds pointer cursor and hover highlight when `onClick` is provided, and makes the row reachable
by keyboard: Tab focuses it, Enter or Space runs `onClick`.

@param {() => void} [onClick] - Row click handler; enables interactive styling
@param {React.ReactNode} children - Cell content elements, one per column
@param {string} [className] - Additional Tailwind classes merged onto each `<td>`

@example
```tsx
<TableRow onClick={() => navigate(`/clients/${id}`)}>
  <span>{client.name}</span>
  <span>{client.dob}</span>
</TableRow>
```

## Query/search-pagination.tsx

```ts
export const DEFAULT_PAGE_SIZE = 10;
```

```ts
export type PageChange = {
    page: number;
    pageSize: number;
    from: number;
    to: number;
};
```
One page of results. `page` counts from 0; `from` and `to` are the inclusive row indices of
that page, the shape Supabase's `.range(from, to)` takes.

```ts
export function pageRange(page: number, pageSize: number = DEFAULT_PAGE_SIZE): PageChange
```
The inclusive row range of a page: `pageRange(2, 10)` is `{ page: 2, pageSize: 10, from: 20, to: 29 }`.

```ts
export function lastPage(total: number, pageSize: number = DEFAULT_PAGE_SIZE): number
```
The last page index for `total` rows (0 when there are none).

```ts
export function usePagination(pageSize: number = DEFAULT_PAGE_SIZE)
```
Holds the current page for a `SearchPagination` (and a client-sliced `TableResults`).
`reset()` goes back to the first page, for a new search.

@example
```tsx
const pager = usePagination(25);
// pager.page, pager.pageSize, pager.from, pager.to, pager.setPage(n), pager.reset()
```

```ts
interface SearchPaginationProps {
    total: number;
    page: number;
    onPageChange: (change: PageChange) => void;
    pageSize?: number;
}
```

```ts
export function SearchPagination({ total, page, onPageChange, pageSize = DEFAULT_PAGE_SIZE }: SearchPaginationProps)
```
Prev/next controls with a "from - to of total" label. The package owns the controls; the app
owns the page and the rows. Each click emits `onPageChange({ page, pageSize, from, to })`:
- **Server paging:** fetch that range (`.range(from, to)` with `count: 'exact'`), then pass the
  rows to `TableResults` and the count as `total`.
- **Client paging:** keep every row and pass `page` and `pageSize` to `TableResults` too.

Hidden when everything fits on the first page. When `total` shrinks below the current page,
it emits a change to the last page that still exists. Going back to the first page on a new
search is the app's call (`usePagination().reset()`).

@param {number} total - Total number of rows across all pages
@param {number} page - Current page, counting from 0
@param {(change: PageChange) => void} onPageChange - Called with the page to show
@param {number} [pageSize=10] - Rows per page

@example
```tsx
const pager = usePagination(25);
const load = async ({ from, to }: PageChange) => {
  const { data, count } = await supabase.from("clients").select("*", { count: "exact" }).range(from, to);
  setRows(data ?? []);
  setTotal(count ?? 0);
};

<SearchPagination
  total={total}
  page={pager.page}
  pageSize={pager.pageSize}
  onPageChange={(change) => { pager.setPage(change.page); void load(change); }}
/>
```

## Query/priority-list.tsx

```ts
type PriorityListProps = {
    items: string[];
    selectedId?: string;
    renderItem: (id: string, selected: boolean) => React.ReactNode;
    onChange: (items: string[]) => void;
    header?: string;
};
```

```ts
export function PriorityList({ items, selectedId, renderItem, onChange, header = "Priority" }: PriorityListProps)
```
An ordered list, top first, where one item is placed by clicking a "+" row between the others.
With `selectedId` the moved item is fixed (tag priority moves the tag being edited); without it,
clicking a row picks it (click it again to drop the pick), and a placement clears the pick.
`onChange` gets the whole new order; nothing is saved here.

@param selectedId - The item every "+" row moves. Leave it out to let the user pick one.

@example
<PriorityList items={ids} renderItem={(id) => <span>{names[id]}</span>} onChange={handleReorder} />

```ts
export function adjustPriority(items: string[], id: string, newIndex: number): string[]
```
`items` with `id` moved to sit before what is now at `newIndex` (`items.length` places it last),
or added there when it isn't in the list yet.
