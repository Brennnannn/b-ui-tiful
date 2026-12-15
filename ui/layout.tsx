import { createContext, useContext } from "react";
import type { ReactNode } from "react";
import { twMerge } from "tailwind-merge";

/**
 * What a layout does with the space it's given:
 * - `"page"`: the space you see is the space you get. Nothing scrolls, and content larger than
 *   the layout is clipped. Children stack in a column; one that should fill what's left takes
 *   `flex-1` (or is a `Scroll`, which scrolls its own content).
 * - `"vertical"`: unlimited height. Children stack in a column, and the layout scrolls vertically
 *   when they're taller than it.
 * - `"horizontal"`: unlimited width. Children sit in a row, and the layout scrolls sideways when
 *   they're wider than it.
 */
export type LayoutMode = "page" | "vertical" | "horizontal";

/** Elements a Layout's root can be. */
export type LayoutElement = "main" | "div" | "section";

type LayoutProps = React.HTMLAttributes<HTMLDivElement> & {
    mode: LayoutMode;
    /**
     * The root element. Default `"main"`: the page's one Layout is its main landmark (what screen
     * readers jump to past the navs). Use `"div"` (or `"section"`) for a Layout that isn't the
     * page's content, such as one in a side tray, so a page never has two.
     */
    as?: LayoutElement;
    /** The page's header. Sits in its own row above the content, outside the scroll box. */
    header?: ReactNode;
    /**
     * The menu control drawn before the header. Defaults to what `LayoutMenuProvider` provides;
     * `null` hides it on this layout.
     */
    menu?: ReactNode | null;
    ref?: React.Ref<HTMLDivElement>;
};

const MODE_STYLE: Record<LayoutMode, string> = {
    page: "flex-col overflow-hidden",
    vertical: "flex-col overflow-y-auto overflow-x-hidden",
    horizontal: "flex-row overflow-x-auto overflow-y-hidden",
};

const layoutMenuContext = createContext<ReactNode>(null);

/**
 * Provides a menu control (typically a nav's hamburger toggle) to every `Layout` below it. Each
 * Layout draws it at the start of its header row, beside the page's `header`, so the page never
 * passes it in and never makes room for it. A nav provides it only while it needs one (say, an
 * inner nav below `sm`); pages under no provider just show their header.
 *
 * @param menu - The control to draw, or `null`/nothing for none
 * @param children - The pages whose Layouts show it
 *
 * @example
 * ```tsx
 * const toggle = isPhone ? <MenuToggle isOpen={open} onClick={() => setOpen(v => !v)} /> : null;
 * <LayoutMenuProvider menu={toggle}>
 *   <Outlet />
 * </LayoutMenuProvider>
 * ```
 */
export function LayoutMenuProvider({ menu, children }: { menu?: ReactNode; children?: ReactNode }) {
    return <layoutMenuContext.Provider value={menu ?? null}>{children}</layoutMenuContext.Provider>;
}

/**
 * Returns the menu control from the nearest `LayoutMenuProvider`, or `null` outside one.
 *
 * @example
 * ```ts
 * const menu = useLayoutMenu();
 * ```
 */
export function useLayoutMenu(): ReactNode {
    return useContext(layoutMenuContext);
}

/**
 * The root of a page or pane: it fills the space it's given and declares, through `mode`, what
 * happens when its content doesn't fit. It drives that page's layout, so don't nest one Layout in
 * another unless you know what you're doing: a scrolling layout inside another one has unlimited
 * space and never scrolls, and a `page` inside a scrolling one has no size to be bounded by. For a
 * region that scrolls inside a page or a component, use `Scroll`.
 *
 * - **Fills its parent** in a flex parent (`flex-1`) or a block one (`h-full w-full`).
 * - **Header row:** `header`, with the menu control from `LayoutMenuProvider` before it, sits in a
 *   row above the content and outside the scroll box, so it stays put in every mode. With a menu
 *   and no header the row holds just the menu; with neither there is no row. Write the header the
 *   same for every screen: the menu shows up beside it only where a nav provides one.
 * - **Padding** sits inside the scroll box, so a scrolling layout's scrollbar is at its edge and
 *   content scrolls under the padding. The amount is the theme's `--layout-pad` (8, 16 and 24px
 *   by default; tune `--layout-pad-base`/`-sm`/`-lg`). `p-0` (or any `p-*`) replaces it on the
 *   content; the header row keeps the token.
 * - **Children** don't shrink below their content, except one given `flex-1`, which takes what's
 *   left and can shrink to fit (the theme sets `min-height: 0` on a layout's direct children).
 *   Fill with `flex-1`, not `h-full`: `h-full` next to siblings is taller than the layout, and the
 *   overflow (its border included) is cut off.
 * - **Landmark:** the root element is `<main>` by default (`as` changes it). A page has one
 *   Layout, so that one is its main content, header row included; navs around it are not.
 * - `className`, `ref` and the other attributes go on the content box (the one with `data-layout`),
 *   inside the root. The tree is the same with or without a header row, so the row appearing (a
 *   nav's menu below `sm`) never remounts the page.
 *
 * @param mode - `"page"`, `"vertical"` or `"horizontal"`; see `LayoutMode`
 * @param as - The root element: `"main"` (default), `"div"` or `"section"`
 * @param header - The page's header, drawn in the header row
 * @param menu - Overrides the provided menu control; `null` hides it
 * @param className - Classes merged onto the content box (e.g. `gap-4`, or `p-0` for no padding)
 *
 * @example
 * ```tsx
 * <Layout mode="page" header={<SearchHeader ... />}>
 *   <TableResults headers={["Name"]}>{rows}</TableResults>
 * </Layout>
 *
 * <Layout mode="vertical">
 *   <LongForm />
 * </Layout>
 * ```
 */
export function Layout({ mode, as: Root = "main", header, menu, className, ...props }: LayoutProps) {
    const provided = useLayoutMenu();
    const menuNode = menu === undefined ? provided : menu;
    const hasRow = header != null || menuNode != null;

    // Always the same tree, so the page never remounts when the row comes and goes (say, the menu
    // appearing below `sm`): the root (the landmark) holds the optional row and the content box
    return (
        <Root data-layout-root className="flex flex-col flex-1 min-h-0 min-w-0 h-full w-full overflow-hidden">
            {hasRow && (
                <div data-layout-header className="flex flex-row items-center gap-2 shrink-0 min-w-0 px-(--layout-pad) pt-(--layout-pad)">
                    {menuNode != null && <div className="shrink-0">{menuNode}</div>}
                    {header != null && <div className="flex-1 min-w-0">{header}</div>}
                </div>
            )}
            <div
                data-layout={mode}
                className={twMerge(
                    "flex flex-1 min-h-0 min-w-0 w-full gap-2",
                    "p-(--layout-pad)",
                    hasRow ? "pt-2" : "",
                    MODE_STYLE[mode],
                    className,
                )}
                {...props}
            />
        </Root>
    );
}
