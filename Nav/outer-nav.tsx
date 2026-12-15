import { Fragment, cloneElement, createContext, isValidElement, useContext, useEffect, useMemo, useState } from "react";
import type { ReactElement, ReactNode } from "react";
import { twMerge } from "tailwind-merge";
import { SIZE } from "../constants";
import { useScreenTier } from "../context/screen-context";
import { Card } from "../ui/card";
import { ForegroundFocus } from "../ui/foreground-focus";
import { Panel } from "../ui/panel";
import type { NavItemData } from "./nav-item";
import { isExternalLink, matchNavItems } from "./nav-match";
import { Anchor, useNavLocation } from "./nav-provider";
import { useNavBase } from "./nav-scope";
import { NavRegistry, NavScope, useNavEntries } from "./nav-registry";
import { itemHref } from "./inner-nav-item";
import { MenuToggle } from "./menu-toggle";
import { InnerNav } from "./inner-nav";

/**
 * How an OuterNav draws:
 * - `"top"`: a bar with the logo and the item groups on the left, `center` in the middle (centred
 *   on the bar itself), `right` at the right.
 * - `"bottom"`: an app-style tab bar: no logo or center, the items as icons spread evenly, `right`
 *   taking what it needs at the right. Node menus open upward.
 * - `"menu"`: a site-style phone bar: the logo and a menu button that opens every item, the
 *   center and the right content in a drawer.
 */
export type OuterNavVariant = "top" | "bottom" | "menu";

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

type Shared = { registry: NavRegistry; base: string };

/** From `OuterNavFull` to its OuterNav: the registry and the base around the nav. */
const outerNavLink = createContext<Shared | null>(null);

const ITEM = "flex flex-row items-center justify-center gap-2 p-2 my-1.5 rounded-md text-sm font-medium cursor-pointer hover:bg-hover-1 transition-colors";

function sizedIcon(icon: ReactNode) {
    return isValidElement(icon) ? cloneElement(icon as ReactElement<{ className?: string }>, { className: "h-5 w-5" }) : icon;
}

type ItemProps = { item: NavItemData; active: Set<NavItemData>; base: string; iconOnly: boolean; upward: boolean; onNavigate?: () => void };

/** One item of the bar: a link, an action, or a node that opens a menu of its children. */
function OuterNavItem({ item, active, base, iconOnly, upward, onNavigate }: ItemProps) {
    const [isOpen, setIsOpen] = useState(false);
    const isActive = active.has(item);
    const className = twMerge(ITEM, isActive && "bg-hover-1 text-primary");
    const content = (
        <>
            {item.icon != null && (
                <span className="flex h-5 w-5 shrink-0 items-center justify-center" aria-hidden>
                    {sizedIcon(item.icon)}
                </span>
            )}
            {(!iconOnly || item.icon == null) && <span className="whitespace-nowrap">{item.label}</span>}
        </>
    );
    const label = iconOnly ? { "aria-label": item.label, title: item.label } : {};

    if (item.type === "link")
        return (
            <Anchor
                href={itemHref(item.link, base)}
                aria-current={isActive ? "page" : undefined}
                {...(isExternalLink(item.link) ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                onClick={() => onNavigate?.()}
                className={className}
                {...label}
            >
                {content}
            </Anchor>
        );

    if (item.type === "action")
        return (
            <button
                type="button"
                onClick={() => {
                    item.onClick();
                    onNavigate?.();
                }}
                className={className}
                {...label}
            >
                {content}
            </button>
        );

    return (
        <div className="relative flex">
            {isOpen && <ForegroundFocus onClick={() => setIsOpen(false)} />}
            <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => {
                    setIsOpen((prev) => !prev);
                    item.onClick?.();
                }}
                className={twMerge(className, isOpen && "relative z-50")}
                {...label}
            >
                {content}
            </button>
            {isOpen && (
                <Card className={twMerge("absolute left-0 z-50 flex w-56 flex-col p-1", upward ? "bottom-full mb-2" : "top-full mt-2")}>
                    {item.children.map((child, index) => (
                        <OuterNavItem
                            key={child.id ?? index}
                            item={child}
                            active={active}
                            base={base}
                            iconOnly={false}
                            upward={upward}
                            onNavigate={() => {
                                setIsOpen(false);
                                onNavigate?.();
                            }}
                        />
                    ))}
                </Card>
            )}
        </div>
    );
}

/**
 * The contents of a site's or app's main bar, in one of three `variant`s (see `OuterNavVariant`).
 * The current item is highlighted from the URL (see `matchNavItems`; the groups count as one list,
 * so one item lights up). Usually rendered by `OuterNavFull`, which picks the variant per screen.
 *
 * @param navItems - Groups of items, a divider between groups
 * @param logo - Left of the top and menu bars
 * @param center - Middle of the top bar
 * @param right - Right of the bar
 * @param variant - `"top"` (default), `"bottom"` or `"menu"`
 *
 * @example
 * ```tsx
 * <OuterNav
 *   logo={<Anchor href="/"><Logo /></Anchor>}
 *   navItems={[[navLink({ link: "/clients", label: "Clients", icon: <Users /> })]]}
 *   right={<AccountBadge />}
 * />
 * ```
 */
export function OuterNav({ navItems, logo, center, right, variant = "top", className }: OuterNavProps) {
    const link = useContext(outerNavLink);
    const around = useNavBase();
    const base = link?.base ?? around;
    const location = useNavLocation();
    const pageCenter = useNavEntries(link?.registry ?? null, "center");
    const [menuOpen, setMenuOpen] = useState(false);
    const { active } = useMemo(() => matchNavItems(navItems.flat(), location, base), [navItems, location, base]);

    useEffect(() => {
        if (!menuOpen) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") setMenuOpen(false);
        };
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [menuOpen]);

    const centerContent = [
        { key: "own", node: center },
        ...pageCenter.map((entry) => ({ key: entry.key, node: entry.node })),
    ]
        .filter(({ node }) => node != null && node !== false)
        .map(({ key, node }) => <Fragment key={key}>{node}</Fragment>);
    const groups = (iconOnly: boolean, upward: boolean, groupClass: string) =>
        navItems.map((group, index) => (
            <div key={index} className={groupClass}>
                {group.map((item, i) => (
                    <OuterNavItem key={item.id ?? i} item={item} active={active} base={base} iconOnly={iconOnly} upward={upward} />
                ))}
            </div>
        ));

    if (variant === "bottom")
        return (
            <div data-outer-nav="bottom" className={twMerge("flex flex-row items-stretch h-16 w-full border-t bg-background", className)}>
                <nav aria-label="Main" className="flex flex-1 flex-row items-stretch divide-x">
                    {groups(true, true, "flex flex-1 flex-row items-stretch justify-evenly")}
                </nav>
                {right != null && <div className="flex shrink-0 items-center border-l px-3">{right}</div>}
            </div>
        );

    if (variant === "menu") {
        const close = () => setMenuOpen(false);
        return (
            <div data-outer-nav="menu" className={twMerge("relative flex flex-row items-center justify-between gap-4 h-16 w-full px-4 border-b bg-background", className)}>
                <div className="flex min-w-0 items-center">{logo}</div>
                {menuOpen && <ForegroundFocus onClick={close} />}
                <MenuToggle isOpen={menuOpen} onClick={() => setMenuOpen((open) => !open)} />
                {menuOpen && (
                    <Card className="absolute right-2 top-full z-50 mt-2 flex w-64 max-h-[70vh] flex-col overflow-hidden p-0">
                        <InnerNav
                            name="Menu"
                            navItems={navItems.flat()}
                            onNavigate={close}
                            className="h-auto flex-1 border-r-0"
                            top={
                                centerContent.length > 0 || right != null ? (
                                    <div className="flex flex-col gap-2 border-b p-3">
                                        {centerContent}
                                        {right}
                                    </div>
                                ) : undefined
                            }
                        />
                    </Card>
                )}
            </div>
        );
    }

    return (
        <div data-outer-nav="top" className={twMerge("flex flex-row items-stretch gap-4 h-16 w-full px-4 border-b bg-background", className)}>
            <div className="flex flex-1 basis-0 flex-row items-stretch gap-4 min-w-0">
                {logo != null && <div className="flex shrink-0 items-center">{logo}</div>}
                <nav aria-label="Main" className="flex flex-row items-stretch divide-x">
                    {groups(false, false, "flex flex-row items-center gap-1 px-2 first:pl-0")}
                </nav>
            </div>
            {centerContent.length > 0 && <div className="flex min-w-0 items-center gap-2">{centerContent}</div>}
            <div className="flex flex-1 basis-0 flex-row items-center justify-end">{right}</div>
        </div>
    );
}

type OuterNavFullProps = Omit<OuterNavProps, "variant"> & {
    /** Below `sm`: an app-style tab bar at the `"bottom"` (default), or a site-style bar with a `"menu"`. */
    mobile?: "bottom" | "menu";
    /** The main area: the app's pages (`<Outlet />`, or an `InnerNavFull`). */
    children?: ReactNode;
};

/**
 * An app's or site's main bar around everything under it: a `Panel` with an `OuterNav` in its zone
 * and `children` in the main area. From `sm` up the bar is at the top. Below `sm`, `mobile` picks
 * the phone layout: `"bottom"` moves the bar to the bottom as icon tabs, `"menu"` keeps a top bar
 * with a menu button. Switching never remounts the pages.
 *
 * Landmarks: the bar is a `<header>` at the top and a `<nav>` at the bottom, its items in a
 * `<nav aria-label="Main">`; the page's `Layout` is the `<main>`.
 *
 * Routing: the pages sit at the link the bar matched (`useNavBase`), so an `InnerNavFull` inside
 * can use links relative to it. Pages add to the bar's middle with `useOuterNavCenter`.
 *
 * @param navItems - Groups of items, a divider between groups
 * @param logo - Left of the bar
 * @param center - Middle of the bar
 * @param right - Right of the bar
 * @param mobile - `"bottom"` (default) or `"menu"`
 * @param children - The main area
 *
 * @example
 * ```tsx
 * <OuterNavFull logo={<Anchor href="/"><Logo /></Anchor>} navItems={[mainItems, adminItems]} right={<AccountBadge />}>
 *   <Outlet />
 * </OuterNavFull>
 * ```
 */
export function OuterNavFull({ mobile = "bottom", children, ...bar }: OuterNavFullProps) {
    const tier = useScreenTier();
    const location = useNavLocation();
    const around = useNavBase();
    const [registry] = useState(() => new NavRegistry());

    const variant: OuterNavVariant = tier >= SIZE.SM ? "top" : mobile;
    const base = useMemo(() => matchNavItems(bar.navItems.flat(), location, around).matched ?? around, [bar.navItems, location, around]);
    const link = useMemo(() => ({ registry, base: around }), [registry, around]);

    return (
        <Panel
            side={variant === "bottom" ? "bottom" : "top"}
            panel={
                <outerNavLink.Provider value={link}>
                    <OuterNav {...bar} variant={variant} />
                </outerNavLink.Provider>
            }
        >
            <NavScope kind="outer" registry={registry} base={base}>
                {children}
            </NavScope>
        </Panel>
    );
}
