import { Fragment, createContext, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { twMerge } from "tailwind-merge";
import { SIZE } from "../constants";
import { useScreenTier } from "../context/screen-context";
import { Card } from "../ui/card";
import { ForegroundFocus } from "../ui/foreground-focus";
import { LayoutMenuProvider, useLayoutMenu } from "../ui/layout";
import { Panel } from "../ui/panel";
import type { NavItemData } from "./nav-item";
import type { NavMove } from "./nav-move";
import { matchNavItems, resolveNavLink } from "./nav-match";
import { useNavLocation } from "./nav-provider";
import { useNavBase } from "./nav-scope";
import { NavRegistry, NavScope, useNavEntries } from "./nav-registry";
import { NavDragProvider, useNavDrag } from "./nav-drag";
import { MenuToggle } from "./menu-toggle";
import { ItemList, rowContext } from "./inner-nav-item";

/** How an InnerNav draws: the whole panel, or a rail of icons. */
export type InnerNavDisplay = "full" | "rail";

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

type InnerNavLink = { registry: NavRegistry; base: string };

/** From `InnerNavFull` to its own InnerNav (in the zone or in the drawer): the registry and the base around the nav. */
const innerNavLink = createContext<InnerNavLink | null>(null);

/** Finds the item whose link resolves to `path`, anywhere in the tree. */
function findByPath(items: NavItemData[], path: string, base: string): NavItemData | null {
    for (const item of items) {
        if (item.type === "link" && !item.link.includes("#") && resolveNavLink(item.link, base) === path) return item;
        if (item.type === "node") {
            const found = findByPath(item.children, path, base);
            if (found) return found;
        }
    }
    return null;
}

/** Page-added items made absolute (resolved from the page's base) and undraggable (no `id`). */
function absolutize(items: NavItemData[], base: string): NavItemData[] {
    return items.map((item) => {
        const copy = { ...item, id: undefined };
        if (copy.type === "link" && !copy.link.startsWith("#")) copy.link = resolveNavLink(copy.link, base);
        if (copy.type === "node") copy.children = absolutize(copy.children, base);
        return copy;
    });
}

/**
 * The contents of a sidebar: a title bar, an optional `top` slot, the item tree, and the side
 * actions at the bottom. Rows are compact (`px-3 py-2`) with no lines between them; nested lists
 * keep a guide line. The current item is highlighted from the URL (see `matchNavItems`), and a node
 * opens when the current item is under it. Relative links resolve against `useNavBase()`.
 *
 * Usually rendered by `InnerNavFull`, which also adds what pages register (`useInnerNavLinks`,
 * `useInnerNavActions`) and handles the screen sizes. Use it alone for a nav in a place of your own.
 *
 * - **Scrolling:** the list takes the space left and scrolls; the side actions are sized to their
 *   content up to a quarter of the height, then scroll themselves.
 * - **Drag and drop** (`onMove`, full display only): see `NavItemData`'s `id` and `NavMove`.
 *
 * @param name - Title and landmark name
 * @param navItems - The tree
 * @param sideActions - Under the list
 * @param top - Under the title
 * @param display - `"full"` or `"rail"`
 * @param onToggle - Adds a collapse/expand button
 * @param onMove - Enables drag and drop
 *
 * @example
 * ```tsx
 * <InnerNav name="Data" navItems={[navLink({ link: "tags", label: "Tags", icon: <Tag /> })]} />
 * ```
 */
export function InnerNav({ name, navItems, sideActions, top, display = "full", onToggle, onMove, onNavigate, className }: InnerNavProps) {
    const link = useContext(innerNavLink);
    const around = useNavBase();
    const base = link?.base ?? around;
    const location = useNavLocation();
    const pageLinks = useNavEntries(link?.registry ?? null, "links");
    const pageActions = useNavEntries(link?.registry ?? null, "actions");
    const full = display === "full";

    const rows = useMemo(() => {
        const match = matchNavItems(navItems, location, base);
        const active = new Set(match.active);
        const open = new Set(match.open);
        const extra = new Map<NavItemData, NavItemData[]>();
        const topLevel: NavItemData[] = [];
        for (const entry of pageLinks) {
            const items = absolutize(entry.items ?? [], entry.base);
            const target = findByPath(navItems, entry.base, base);
            if (target) extra.set(target, [...(extra.get(target) ?? []), ...items]);
            else topLevel.push(...items);
            const added = matchNavItems(items, location);
            added.active.forEach((item) => active.add(item));
            added.open.forEach((item) => open.add(item));
            // A page link lit up under the item: the item turns into its parent, open, not lit
            if (target && added.active.size > 0) active.delete(target);
        }
        return { active, open, extra, topLevel };
    }, [navItems, location, base, pageLinks]);

    const actions = [
        { key: "own", node: sideActions },
        ...pageActions.map((entry) => ({ key: entry.key, node: entry.node })),
    ].filter(({ node }) => node != null && node !== false);
    const list = <NavList items={[...navItems, ...rows.topLevel]} />;

    return (
        <div data-inner-nav={display} className={twMerge("flex flex-col h-full w-full min-h-0 min-w-0 bg-background border-r", className)}>
            <div
                className={twMerge(
                    "flex flex-row items-center gap-2 shrink-0 px-3 py-2 border-b bg-surface text-xs font-medium uppercase tracking-wider",
                    full ? "justify-between" : "justify-center",
                )}
            >
                {full && <span className="min-w-0 truncate">{name}</span>}
                {onToggle && (
                    <button
                        type="button"
                        onClick={onToggle}
                        aria-expanded={full}
                        aria-label={`${full ? "Collapse" : "Expand"} ${name}`}
                        title={full ? "Collapse" : "Expand"}
                        className="shrink-0 rounded p-0.5 cursor-pointer text-text-muted hover:text-text hover:bg-hover-1"
                    >
                        {full ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeftOpen className="h-4 w-4" />}
                    </button>
                )}
            </div>
            {full && top}
            <nav aria-label={name} className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
                <rowContext.Provider value={{ rail: !full, active: rows.active, open: rows.open, base, extra: rows.extra, onNavigate }}>
                    {onMove && full ? (
                        <NavDragProvider items={navItems} onMove={onMove}>
                            {list}
                        </NavDragProvider>
                    ) : (
                        list
                    )}
                </rowContext.Provider>
            </nav>
            {full && actions.length > 0 && (
                <div className="flex flex-col gap-2 shrink-0 max-h-1/4 overflow-y-auto p-3 border-t">
                    {actions.map(({ key, node }) => <Fragment key={key}>{node}</Fragment>)}
                </div>
            )}
        </div>
    );
}

/** The list; with drag and drop, the space below the last row takes drops to the end of the top level. */
function NavList({ items }: { items: NavItemData[] }) {
    const drag = useNavDrag();
    const endOver = drag?.over?.id === null;
    return (
        <ItemList items={items}>
            {drag && (
                <li
                    aria-hidden
                    className={twMerge("min-h-8 flex-1 list-none", endOver && "shadow-[inset_0_2px_0_var(--color-primary)]")}
                    {...drag.endProps}
                />
            )}
        </ItemList>
    );
}

/** Closes on Escape while `open`. */
function useEscape(open: boolean, close: () => void) {
    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") close();
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [open, close]);
}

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

/**
 * A sidebar nav beside the pages under it: a `left` `Panel` holding an `InnerNav`, the main area
 * holding `children`. It owns the open state and the screen sizes:
 * - **`lg` and up:** docked, open by default; the title bar's button collapses it to a rail
 *   (`railMode`, default) or hides it (then the page's header row gets a button to bring it back).
 *   `resizable` adds a handle.
 * - **`sm` to `lg`:** a rail, closed by default; opening it lays the full nav over the page. Clicking
 *   outside, Escape or following a link closes it.
 * - **Below `sm`:** no sidebar. The nav's menu button goes in the page's header row (through
 *   `LayoutMenuProvider`, so pages use `<Layout header={…}>`), and opens the nav as a drawer under it.
 *
 * Routing: relative links resolve against the base around the nav, and the pages inside sit at the
 * link it matched (`useNavBase`), so nested InnerNavFulls just work. Pages add links and actions
 * with `useInnerNavLinks` and `useInnerNavActions`.
 *
 * @param name - Title and landmark name
 * @param navItems - The tree
 * @param sideActions - Under the list, before the pages' actions
 * @param top - Under the title
 * @param railMode - Collapse to a rail (default) or hide
 * @param onMove - Enables drag and drop
 * @param children - The main area
 *
 * @example
 * ```tsx
 * <InnerNavFull name="Data" navItems={[navLink({ link: "tags", label: "Tags", icon: <Tag /> })]}>
 *   <Outlet />
 * </InnerNavFull>
 * ```
 */
export function InnerNavFull({ railMode = true, size = "w-64", resizable, className, children, ...nav }: InnerNavFullProps) {
    const tier = useScreenTier();
    const location = useNavLocation();
    const around = useNavBase();
    const [registry] = useState(() => new NavRegistry());
    const parentMenu = useLayoutMenu();

    const mode = tier < SIZE.SM ? "phone" : tier < SIZE.LG ? "overlay" : "docked";
    // The user's choice holds until the screen crosses into another mode, then the default returns
    const [chosen, setChosen] = useState<{ mode: string; open: boolean } | null>(null);
    const open = chosen?.mode === mode ? chosen.open : mode === "docked";
    const setOpen = (next: boolean) => setChosen({ mode, open: next });
    const close = () => setOpen(false);
    useEscape(open && mode !== "docked", () => setChosen({ mode, open: false }));

    const base = useMemo(() => matchNavItems(nav.navItems, location, around).matched ?? around, [nav.navItems, location, around]);
    const link = useMemo(() => ({ registry, base: around }), [registry, around]);

    const navFor = (display: InnerNavDisplay, extra: Partial<InnerNavProps> = {}) => (
        <innerNavLink.Provider value={link}>
            <InnerNav {...nav} display={display} className={className} {...extra} />
        </innerNavLink.Provider>
    );
    const toggle = () => setOpen(!open);

    let panel: ReactNode = null;
    let panelSize: string | undefined;
    let overlay = false;
    let menu: ReactNode = null;

    if (mode === "docked") {
        if (open) {
            panel = navFor("full", { onToggle: toggle });
            panelSize = size;
        } else if (railMode) {
            panel = navFor("rail", { onToggle: toggle });
            panelSize = "w-16";
        } else menu = <ExpandButton name={nav.name} onClick={() => setOpen(true)} />;
    } else if (mode === "overlay") {
        const floating = open && (
            <>
                <div className="fixed inset-0 z-30" aria-hidden onClick={close} />
                <div className={twMerge("absolute inset-y-0 left-0 z-40 flex shadow-lg", size)}>{navFor("full", { onToggle: close, onNavigate: close })}</div>
            </>
        );
        if (railMode) {
            panel = (
                <div className="relative flex flex-1 min-h-0">
                    {!open && navFor("rail", { onToggle: toggle })}
                    {floating}
                </div>
            );
            panelSize = "w-16";
        } else if (open) {
            panel = floating;
            overlay = true;
        } else menu = <ExpandButton name={nav.name} onClick={() => setOpen(true)} />;
    } else {
        menu = (
            <div className="relative">
                {open && <ForegroundFocus onClick={close} />}
                <MenuToggle isOpen={open} onClick={toggle} label={nav.name} />
                {open && (
                    <Card className="absolute left-0 top-full z-50 mt-2 flex w-64 max-h-[70vh] flex-col overflow-hidden p-0">
                        {navFor("full", { onNavigate: close, className: twMerge("h-auto flex-1 border-r-0", className) })}
                    </Card>
                )}
            </div>
        );
    }

    return (
        <Panel side="left" panel={panel} size={panelSize} overlay={overlay} resizable={resizable && mode === "docked" && open}>
            <NavScope kind="inner" registry={registry} base={base}>
                <LayoutMenuProvider menu={menu ?? parentMenu}>{children}</LayoutMenuProvider>
            </NavScope>
        </Panel>
    );
}

function ExpandButton({ name, onClick }: { name: string; onClick: () => void }) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-label={`Expand ${name}`}
            title={`Expand ${name}`}
            className="flex h-10 w-10 items-center justify-center rounded-md bg-surface shadow cursor-pointer hover:bg-hover-2 transition-colors"
        >
            <PanelLeftOpen className="h-5 w-5" />
        </button>
    );
}
