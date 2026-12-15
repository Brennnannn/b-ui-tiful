# Nav

Generated from the source's JSDoc by `scripts/docs.mjs`. Don't edit by hand.

## Nav/nav-provider.tsx

```ts
export type LinkComponentProps = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string };
```
The props a link component gets: anchor attributes, always with an `href`.

```ts
export type LinkComponent = ComponentType<LinkComponentProps>;
```
An app's link component, such as a router's `Link` adapted to take `href`.

```ts
export type NavLocation = { pathname: string; hash: string };
```
Where the app is: the path (`/admin/data`) and the hash (`#section`, or `""`).

```ts
export type NavConfig = {
    /** The component every package link renders through. */
    link?: LinkComponent;
    /** A hook returning the current location. Called on every render of every nav, so it must be a real hook (the router's `useLocation`). */
    useLocation?: () => NavLocation;
    /** A hook returning a function that goes to an `href` (the router's `useNavigate`). */
    useNavigate?: () => (href: string) => void;
};
```
How the package reaches the app's router. Every part is optional; what's left out falls back to
the browser (plain `<a>`, `window.location`, `location.assign`).

```ts
type ResolvedConfig = {
    link: LinkComponent | null;
    useLocation: () => NavLocation;
    useNavigate: () => (href: string) => void;
};
```

```ts
export function NavProvider({ children, ...config }: NavConfig & { children?: ReactNode })
```
Connects the package to the app's router: the link component every package link renders
through, and the hooks the navs use to see where the app is (to highlight the current item)
and to go somewhere. The package doesn't depend on a router: without a provider, links are plain
`<a>` elements (a full page load) and the location is `window.location`.

Mount it once, at the app's root, inside the router. React Router apps can use
`RouterNavProvider` from `b-ui-tiful/react-router` instead of writing the adapter.

@param link - The app's link component, adapted to take `href`
@param useLocation - A hook returning `{ pathname, hash }`
@param useNavigate - A hook returning `(href) => void`

@example
```tsx
import { Link, useLocation, useNavigate } from "react-router-dom";
const RouterLink: LinkComponent = ({ href, ...props }) => <Link to={href} {...props} />;

<NavProvider link={RouterLink} useLocation={useLocation} useNavigate={useNavigate}>
  <App />
</NavProvider>
```

```ts
export function useNavLocation(): NavLocation
```
The app's current location, from `NavProvider`'s `useLocation`, or `window.location` without one.

@example
```ts
const { pathname, hash } = useNavLocation();
```

```ts
export function useNavGo(): (href: string) => void
```
A function that goes to an `href`, through `NavProvider`'s `useNavigate`, or a full page load
without one.

@example
```ts
const go = useNavGo();
go("/admin/clients");
```

```ts
export function Anchor(props: LinkComponentProps)
```
A link that goes through the app's `NavProvider` link component, or a plain `<a>` without one.

@example
```tsx
<Anchor href="/sign-in" className="underline">Sign in</Anchor>
```

## Nav/nav-item.ts

```ts
type NavItemBase = {
    label: string;
    icon?: React.ReactNode;
    /**
     * Stable identity, unique across the whole tree. Only items with an `id` can be dragged or
     * dropped onto, and only in a nav given `onMove` (see `NavMove`); without either, nothing drags.
     */
    id?: string;
    /**
     * Highlighted as the current item (the open page, the selected folder). Left out, the navs
     * work it out from the URL; set (`true` or `false`), it overrides the URL.
     */
    active?: boolean;
    /**
     * Renaming in place. While `editing` is true the label is an input: Enter or leaving it calls
     * `onRename(label)`, Escape calls `onRename(null)`. Double-clicking the label calls `onEdit`,
     * so the caller decides when editing starts.
     */
    rename?: { editing: boolean; onEdit: () => void; onRename: (label: string | null) => void };
    /**
     * Deleting from the nav. When set, hovering the row shows an X at its right; pressing it asks
     * `confirm` with `window.confirm` (a native message box in Electron), and OK calls `onRemove`.
     * Leave it off for items that can't go.
     */
    remove?: { confirm: string; onRemove: () => void };
};
```

```ts
type NavItemLink = NavItemBase & { link: string; end?: boolean; type: "link" };
```
`link` follows React Router's rule: `/new` is absolute, `new` is relative to the nav's base (the
link the nav around it matched), `#part` is a hash on the current page, and `https://…` is
another site. `end: true` highlights the item only on its exact path, not on paths under it.

```ts
type NavItemAction = NavItemBase & { onClick: () => void; type: "action" };
```

```ts
type NavItemNode = NavItemBase & { children: NavItemData[]; defaultOpen?: boolean; onClick?: () => void; type: "node" };
```
`onClick` fires alongside the expand toggle (selecting a folder, say).

```ts
export type NavItemData = NavItemLink | NavItemAction | NavItemNode;
```
Data shape for a navigation entry. `link` navigates, `action` fires a callback, `node`
holds nested `children` — each consumer (`InnerNavItem`, `OuterNavItem`, ...) decides how
to render a `node` itself (nested list, dropdown, etc.), since that varies by nav shell.
Build items with `navLink`/`navAction`/`navNode` rather than object literals.

```ts
export function navLink(item: Omit<NavItemLink, "type">): NavItemData
```
@example
navLink({ link: "/admin/clients", label: "Clients", icon: <Users /> })

```ts
export function navAction(item: Omit<NavItemAction, "type">): NavItemData
```
@example
navAction({ onClick: () => setOpen(false), label: "Sign Out", icon: <LogOut /> })

```ts
export function navNode(item: Omit<NavItemNode, "type">): NavItemData
```
@param {boolean} [item.defaultOpen] - Whether the node's children start expanded — set this
when the caller already knows the node is active (e.g. one of its children matches the
current route), since consumers seed their expand state from it rather than guessing.
@example
navNode({ label: "Data", children: [navLink({ link: "/admin/data/tags", label: "Tags" })] })

## Nav/nav-move.ts

```ts
export type NavMove = { id: string; parentId: string | null; index: number };
```
A finished drag in a nav tree: put the item `id` under `parentId` (`null` for the top level)
at `index`, counted among that parent's children with the item itself already taken out. The
nav only reports it; the caller owns the data and applies it (or `applyNavMove` does).

```ts
export type NavDropPlace = "before" | "after" | "into";
```
Where a drag is over a row: just above it, just below it, or (a node only) into it.

```ts
type Found = { item: NavItemData; parentId: string | null; siblings: NavItemData[] };
```

```ts
export function findNavItem(items: NavItemData[], id: string, parentId: string | null = null): Found | null
```
Finds an item by `id` anywhere in the tree, with its parent's `id` and its sibling list.

```ts
export function resolveNavDrop(items: NavItemData[], dragId: string, targetId: string | null, place: NavDropPlace): NavMove | null
```
The move a drop makes: dragging `dragId` onto `targetId` at `place`, or to the end of the top
level when `targetId` is `null`. `null` when the drop isn't allowed (onto itself, or into its
own subtree).

@example
```ts
resolveNavDrop(items, 'gift-cards', 'folder-a', 'into') // { id: 'gift-cards', parentId: 'folder-a', index: 2 }
```

```ts
export function applyNavMove<T extends { id: string; parent: string | null }>(entries: T[], move: NavMove): T[]
```
Applies a move to any flat list of `{ id, parent }` records kept in display order, the shape
most callers store a tree in. Returns a new list; order among siblings is list order.

@example
```ts
setEntries((entries) => applyNavMove(entries, move))
```

## Nav/nav-match.ts

```ts
export function isExternalLink(link: string): boolean
```
Whether a link goes to another site (`https://…`, `mailto:…`, `//host/…`) rather than a path in the app.

```ts
export function resolveNavLink(link: string, base = ""): string
```
Turns an item's `link` into the full path it goes to, by React Router's rule: `/x` is absolute,
`x` is relative to `base` (the path the nav around it matched; `""` at the top), `""` is the base
itself. A query or hash stays on the end. External links come back unchanged.

@example
```ts
resolveNavLink("tags", "/admin/data") // "/admin/data/tags"
resolveNavLink("/help", "/admin")     // "/help"
resolveNavLink("#usage", "/docs")     // "/docs#usage"
```

```ts
export type NavMatch = {
    /** Items to highlight: the matched link (one per level at most), hash links on the current hash, and items whose `active` is `true`. */
    active: Set<NavItemData>;
    /** Nodes with a highlighted item somewhere under them: they open. */
    open: Set<NavItemData>;
    /** The path of the deepest link matched from the URL (the base for what's under this nav), or `null`. */
    matched: string | null;
};
```
The result of matching a nav tree against the location.

```ts
type Best = { length: number; chain: NavItemData[]; path: string };
```

```ts
export function matchNavItems(items: NavItemData[], location: NavLocation, base = ""): NavMatch
```
Works out which items of a nav tree are current, from the location:
- A link is current when the path equals its resolved link or is under it (`/admin/data` for
  `/admin`). Among siblings the longest match wins, so only one item per level lights up.
- A link to the nav's own base (`/` at the top, `""` nested), or with `end: true`, is current
  only on its exact path.
- A link with a hash is current when the hash matches: `#part` on any path (heading links light
  up on click and on reload), `/docs#usage` only on `/docs`. Hash links never set the base.
- A node opens when something under it is current.
- An item's own `active` (`true` or `false`) overrides all of this for that item.

@example
```ts
const { active, open, matched } = matchNavItems(items, { pathname: "/admin/data/tags", hash: "" });
```

```ts
export type SequenceStatus = "before" | "current" | "after";
```
Where a step sits relative to the current one.

```ts
export function sequenceStatus(items: NavItemData[], location: NavLocation, base = ""): SequenceStatus[]
```
The status of each item in a flat sequence (a breadcrumb or a stepper): the current one is the
item `active: true`, else the one the URL matches (longest wins), else the last item. The ones
before it are `before`, the ones after `after`.

@example
```ts
sequenceStatus(steps, { pathname: "/register/contacts", hash: "" }) // ["before", "current", "after"]
```

## Nav/nav-scope.tsx

```ts
export function useNavBase(): string
```
The path the navs around this point matched, the base their relative links resolve against: the
innermost nav's match, or `""` outside any nav. A nav's own links resolve against the base around
the nav, and the pages in its main area sit at the link it matched.

@example
```ts
const base = useNavBase(); // "/admin/data" inside an inner nav that matched "data" under "/admin"
```

```ts
export function useInnerNavActions(node: ReactNode)
```
Adds actions (buttons, a form's Save and Delete) to the bottom of the nearest `InnerNavFull`'s
sidebar while the calling page is mounted. The nav's own `sideActions` come first, then each page
from the outermost in. `node` renders in the nav, outside the page's context providers, so pass
what it needs as props and callbacks; it always shows the latest render's version.
Does nothing outside an `InnerNavFull`.

@param node - What to show

@example
```tsx
function TagPage() {
  const form = useTagForm();
  useInnerNavActions(<Button onClick={form.save} disabled={!form.dirty}>Save</Button>);
  return <Layout mode="vertical">…</Layout>;
}
```

```ts
export function useInnerNavLinks(items: NavItemData[])
```
Adds links to the nearest `InnerNavFull` while the calling page is mounted, as children of the
nav item this page sits under (the one the nav matched), or at the end of the list when it
matched none. Relative links resolve from that item's link. They highlight like the nav's own
items, can't be dragged, and go away when the page unmounts.
Does nothing outside an `InnerNavFull`.

@param items - The links (or actions, or nodes) to add

@example
```tsx
// Under an item linking to /admin/data/tags
useInnerNavLinks([
  navLink({ link: `${id}/details`, label: "Details" }),
  navLink({ link: `${id}/schedule`, label: "Schedule" }),
]);
```

```ts
export function useOuterNavCenter(node: ReactNode)
```
Shows `node` in the middle of the nearest `OuterNavFull`'s bar while the calling page is mounted
(a page title, a breadcrumb, a search box). Several pages' content shows side by side, outermost
first. Like `useInnerNavActions`, it renders in the nav, outside the page's providers.
Does nothing outside an `OuterNavFull`.

@param node - What to show

@example
```tsx
useOuterNavCenter(<ExplorerHeader items={trail} />);
```

## Nav/menu-toggle.tsx

```ts
type MenuToggleProps = {
    isOpen: boolean;
    onClick: () => void;
    /** What it opens, for screen readers. Default `"menu"`. */
    label?: string;
    className?: string;
};
```

```ts
export function MenuToggle({ isOpen, onClick, label = "menu", className }: MenuToggleProps)
```
A hamburger button that turns into an X while what it controls is open. Controlled: the caller
owns `isOpen` and flips it in `onClick`. The navs use it for their phone menus (`InnerNavFull`
puts it in the page's header row through `LayoutMenuProvider`).

@param isOpen - Whether what it controls is open
@param onClick - Called on press; the caller flips `isOpen`
@param label - What it opens, read as "Open menu" / "Close menu"

@example
```tsx
const [open, setOpen] = useState(false);
<MenuToggle isOpen={open} onClick={() => setOpen((v) => !v)} />
```

## Nav/inner-nav.tsx

```ts
export type InnerNavDisplay = "full" | "rail";
```
How an InnerNav draws: the whole panel, or a rail of icons.

```ts
type InnerNavProps = {
    /** The title, and the nav landmark's name. */
    name: string;
    navItems: NavItemData[];
    /** Shown under the list (buttons, a form's Save), before what pages add with `useInnerNavActions`. Sized to its content up to a quarter of the nav's height, then it scrolls. */
    sideActions?: ReactNode;
    /** Shown under the title, above the list (an account badge in a drawer). */
    top?: ReactNode;
    /** `"full"` (default) or `"rail"`: icons only, labels as tooltips. */
    display?: InnerNavDisplay;
    /** Shows a collapse/expand button in the title bar that calls this. */
    onToggle?: () => void;
    /** Opt in to drag and drop: items with an `id` drag, and each drop is reported here to apply (`applyNavMove`). */
    onMove?: (move: NavMove) => void;
    /** Called when a link or action row is used. */
    onNavigate?: () => void;
    className?: string;
};
```

```ts
type InnerNavLink = { registry: NavRegistry; base: string };
```

```ts
export function InnerNav({ name, navItems, sideActions, top, display = "full", onToggle, onMove, onNavigate, className }: InnerNavProps)
```
The contents of a sidebar: a title bar, an optional `top` slot, the item tree, and the side
actions at the bottom. Rows are compact (`px-3 py-2`) with no lines between them; nested lists
keep a guide line. The current item is highlighted from the URL (see `matchNavItems`), and a node
opens when the current item is under it. Relative links resolve against `useNavBase()`.

Usually rendered by `InnerNavFull`, which also adds what pages register (`useInnerNavLinks`,
`useInnerNavActions`) and handles the screen sizes. Use it alone for a nav in a place of your own.

- **Scrolling:** the list takes the space left and scrolls; the side actions are sized to their
  content up to a quarter of the height, then scroll themselves.
- **Drag and drop** (`onMove`, full display only): see `NavItemData`'s `id` and `NavMove`.

@param name - Title and landmark name
@param navItems - The tree
@param sideActions - Under the list
@param top - Under the title
@param display - `"full"` or `"rail"`
@param onToggle - Adds a collapse/expand button
@param onMove - Enables drag and drop

@example
```tsx
<InnerNav name="Data" navItems={[navLink({ link: "tags", label: "Tags", icon: <Tag /> })]} />
```

```ts
type InnerNavFullProps = Omit<InnerNavProps, "display" | "onToggle" | "onNavigate" | "className"> & {
    /** Collapsed, show a rail of icons (default) instead of hiding the nav. */
    railMode?: boolean;
    /** The docked width as a Tailwind class. Default `w-64`. */
    size?: string;
    /** A handle to resize the docked nav (`lg` and up). */
    resizable?: boolean;
    /** Classes merged onto the InnerNav. */
    className?: string;
    /** The main area: the pages under this nav (`<Outlet />`). */
    children?: ReactNode;
};
```

```ts
export function InnerNavFull({ railMode = true, size = "w-64", resizable, className, children, ...nav }: InnerNavFullProps)
```
A sidebar nav beside the pages under it: a `left` `Panel` holding an `InnerNav`, the main area
holding `children`. It owns the open state and the screen sizes:
- **`lg` and up:** docked, open by default; the title bar's button collapses it to a rail
  (`railMode`, default) or hides it (then the page's header row gets a button to bring it back).
  `resizable` adds a handle.
- **`sm` to `lg`:** a rail, closed by default; opening it lays the full nav over the page. Clicking
  outside, Escape or following a link closes it.
- **Below `sm`:** no sidebar. The nav's menu button goes in the page's header row (through
  `LayoutMenuProvider`, so pages use `<Layout header={…}>`), and opens the nav as a drawer under it.

Routing: relative links resolve against the base around the nav, and the pages inside sit at the
link it matched (`useNavBase`), so nested InnerNavFulls just work. Pages add links and actions
with `useInnerNavLinks` and `useInnerNavActions`.

@param name - Title and landmark name
@param navItems - The tree
@param sideActions - Under the list, before the pages' actions
@param top - Under the title
@param railMode - Collapse to a rail (default) or hide
@param onMove - Enables drag and drop
@param children - The main area

@example
```tsx
<InnerNavFull name="Data" navItems={[navLink({ link: "tags", label: "Tags", icon: <Tag /> })]}>
  <Outlet />
</InnerNavFull>
```

## Nav/outer-nav.tsx

```ts
export type OuterNavVariant = "top" | "bottom" | "menu";
```
How an OuterNav draws:
- `"top"`: a bar with the logo and the item groups on the left, `center` in the middle (centred
  on the bar itself), `right` at the right.
- `"bottom"`: an app-style tab bar: no logo or center, the items as icons spread evenly, `right`
  taking what it needs at the right. Node menus open upward.
- `"menu"`: a site-style phone bar: the logo and a menu button that opens every item, the
  center and the right content in a drawer.

```ts
type OuterNavProps = {
    /** Groups of items; a divider separates the groups. */
    navItems: NavItemData[][];
    /** At the left of the top and menu bars (wrap it in an `Anchor` to link home). */
    logo?: ReactNode;
    /** In the middle of the top bar, before what pages add with `useOuterNavCenter`. */
    center?: ReactNode;
    /** At the right of the bar (an account badge). */
    right?: ReactNode;
    variant?: OuterNavVariant;
    /** Classes merged onto the bar (its height is `h-16`). */
    className?: string;
};
```

```ts
type Shared = { registry: NavRegistry; base: string };
```

```ts
type ItemProps = { item: NavItemData; active: Set<NavItemData>; base: string; iconOnly: boolean; upward: boolean; onNavigate?: () => void };
```

```ts
export function OuterNav({ navItems, logo, center, right, variant = "top", className }: OuterNavProps)
```
The contents of a site's or app's main bar, in one of three `variant`s (see `OuterNavVariant`).
The current item is highlighted from the URL (see `matchNavItems`; the groups count as one list,
so one item lights up). Usually rendered by `OuterNavFull`, which picks the variant per screen.

@param navItems - Groups of items, a divider between groups
@param logo - Left of the top and menu bars
@param center - Middle of the top bar
@param right - Right of the bar
@param variant - `"top"` (default), `"bottom"` or `"menu"`

@example
```tsx
<OuterNav
  logo={<Anchor href="/"><Logo /></Anchor>}
  navItems={[[navLink({ link: "/clients", label: "Clients", icon: <Users /> })]]}
  right={<AccountBadge />}
/>
```

```ts
type OuterNavFullProps = Omit<OuterNavProps, "variant"> & {
    /** Below `sm`: an app-style tab bar at the `"bottom"` (default), or a site-style bar with a `"menu"`. */
    mobile?: "bottom" | "menu";
    /** The main area: the app's pages (`<Outlet />`, or an `InnerNavFull`). */
    children?: ReactNode;
};
```

```ts
export function OuterNavFull({ mobile = "bottom", children, ...bar }: OuterNavFullProps)
```
An app's or site's main bar around everything under it: a `Panel` with an `OuterNav` in its zone
and `children` in the main area. From `sm` up the bar is at the top. Below `sm`, `mobile` picks
the phone layout: `"bottom"` moves the bar to the bottom as icon tabs, `"menu"` keeps a top bar
with a menu button. Switching never remounts the pages.

Landmarks: the bar is a `<header>` at the top and a `<nav>` at the bottom, its items in a
`<nav aria-label="Main">`; the page's `Layout` is the `<main>`.

Routing: the pages sit at the link the bar matched (`useNavBase`), so an `InnerNavFull` inside
can use links relative to it. Pages add to the bar's middle with `useOuterNavCenter`.

@param navItems - Groups of items, a divider between groups
@param logo - Left of the bar
@param center - Middle of the bar
@param right - Right of the bar
@param mobile - `"bottom"` (default) or `"menu"`
@param children - The main area

@example
```tsx
<OuterNavFull logo={<Anchor href="/"><Logo /></Anchor>} navItems={[mainItems, adminItems]} right={<AccountBadge />}>
  <Outlet />
</OuterNavFull>
```

## Nav/sequence-nav.tsx

```ts
export function useSequenceStatus(items: NavItemData[]): { item: NavItemData; status: SequenceStatus; base: string }[]
```
The shared core of the Sequence presets (`ExplorerHeader`, `Stepper`): each item with its status
against the current one (see `sequenceStatus`: `active: true`, else the URL's match, else the
last), and the base its relative links resolve against. A new preset decides which statuses it
shows and how each draws.

@example
```tsx
const steps = useSequenceStatus(items);
<Sequence>{steps.filter((s) => s.status !== "after").map(({ item }) => <span key={item.label}>{item.label}</span>)}</Sequence>
```

```ts
type StepperProps = {
    /** The steps, in order. */
    items: NavItemData[];
    /** Drawn between steps. Default: a muted chevron. */
    separator?: ReactNode;
    className?: string;
};
```

```ts
export function Stepper({ items, separator, className }: StepperProps)
```
A row of every step in a fixed flow (sign-up: Organization, Contacts, Notes), built on
`Sequence`: done steps (before the current one) with a check, the current one highlighted
(`aria-current="step"`), later ones muted. Steps are links or actions. The current step is the
one the URL matches, or one marked `active`.

@param items - The steps
@param separator - Between steps

@example
```tsx
<Stepper items={[
  navLink({ link: "/register/organization", label: "Organization" }),
  navLink({ link: "/register/contacts", label: "Contacts" }),
  navLink({ link: "/register/notes", label: "Notes" }),
]} />
```

## Nav/react-router.tsx (import from `b-ui-tiful/react-router`)

```ts
export const RouterLink: LinkComponent = ({ href, ...props }: LinkComponentProps) => …
```
React Router's `Link`, taking `href` like every package link.

```ts
export function RouterNavProvider({ children }: { children?: ReactNode })
```
`NavProvider` for React Router (`react-router-dom` 7): package links render as router `Link`s,
and the navs read the router's location. Mount it inside the router, around the app. Imported
from `b-ui-tiful/react-router`, so apps without React Router never load it.

@example
```tsx
import { RouterNavProvider } from "b-ui-tiful/react-router";

<BrowserRouter>
  <RouterNavProvider>
    <App />
  </RouterNavProvider>
</BrowserRouter>
```
