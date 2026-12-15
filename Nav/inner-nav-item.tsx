import { cloneElement, createContext, isValidElement, useContext, useEffect, useRef, useState } from "react";
import type { ReactElement, ReactNode } from "react";
import { ChevronDown, ChevronRight, X } from "lucide-react";
import { twMerge } from "tailwind-merge";
import type { NavItemData } from "./nav-item";
import { isExternalLink, resolveNavLink } from "./nav-match";
import { Anchor } from "./nav-provider";
import { useNavDrag } from "./nav-drag";

// Internal (not in the barrel): the rows of an InnerNav.

/** What every row of one InnerNav shares. */
export type RowContext = {
    rail: boolean;
    active: Set<NavItemData>;
    open: Set<NavItemData>;
    /** The base the nav's own relative links resolve against. */
    base: string;
    /** Links pages added under an item (`useInnerNavLinks`), already absolute. */
    extra: Map<NavItemData, NavItemData[]>;
    /** Called when a link or action row is used (a drawer closes). */
    onNavigate?: () => void;
};

export const rowContext = createContext<RowContext>({
    rail: false,
    active: new Set(),
    open: new Set(),
    base: "",
    extra: new Map(),
});

const ROW = "group flex flex-row items-center w-full min-w-0 cursor-pointer px-3 py-2 text-sm text-left hover:bg-hover-2 transition-colors";

/** How long a drag rests over a closed node before it opens, so you can drop deeper. */
const OPEN_ON_HOVER_MS = 600;

/** A key for an item among its siblings. */
export function itemKey(item: NavItemData, index: number) {
    return item.id ?? `${index}:${item.type === "link" ? item.link : item.label}`;
}

/** The `href` a link item renders: hash-only and external links as written, others resolved. */
export function itemHref(link: string, base: string) {
    return link.startsWith("#") || isExternalLink(link) ? link : resolveNavLink(link, base);
}

function sizedIcon(icon: ReactNode, className: string) {
    return isValidElement(icon) ? cloneElement(icon as ReactElement<{ className?: string }>, { className }) : icon;
}

function hasEditing(items: NavItemData[]): boolean {
    return items.some((child) => child.rename?.editing || (child.type === "node" && hasEditing(child.children)));
}

/**
 * One row of an InnerNav, as an `<li>`: a link navigates, an action runs, a node toggles its nested
 * list (its icon slot shows the chevron; its own icon follows it). Highlight comes from the nav's
 * match; `rename`, `remove` and dragging work as described on `NavItemData`.
 */
export function InnerNavItem({ item }: { item: NavItemData }) {
    const ctx = useContext(rowContext);
    const drag = useNavDrag();
    const isActive = ctx.active.has(item);
    const editing = item.rename?.editing ?? false;

    // A node opens when the URL lands under it or a child is being renamed (a folder just made
    // inside it); after that the user's toggle rules. Adjusted during render, not in an effect.
    const wantsOpen = ctx.open.has(item) || (item.type === "node" && hasEditing(item.children));
    const [showChildren, setShowChildren] = useState(item.type === "node" && (item.defaultOpen === true || wantsOpen));
    const [wanted, setWanted] = useState(wantsOpen);
    if (wanted !== wantsOpen) {
        setWanted(wantsOpen);
        if (wantsOpen) setShowChildren(true);
    }

    const over = drag?.over && item.id !== undefined && drag.over.id === item.id ? drag.over.place : null;
    useEffect(() => {
        if (over !== "into" || showChildren) return;
        const timer = setTimeout(() => setShowChildren(true), OPEN_ON_HOVER_MS);
        return () => clearTimeout(timer);
    }, [over, showChildren]);

    const icon =
        item.type === "node"
            ? showChildren ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />
            : sizedIcon(item.icon, "h-4 w-4");

    const content = (
        <>
            <span className="flex h-4 w-4 shrink-0 items-center justify-center" aria-hidden>
                {icon}
            </span>
            {!ctx.rail && item.type === "node" && isValidElement(item.icon) && (
                <span className="ml-1 flex shrink-0 text-text-muted" aria-hidden>{sizedIcon(item.icon, "h-4 w-4")}</span>
            )}
            {!ctx.rail &&
                (editing ? (
                    <RenameInput label={item.label} onDone={item.rename!.onRename} />
                ) : (
                    <span
                        className="ml-2 min-w-0 truncate"
                        onDoubleClick={
                            item.rename
                                ? (e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      item.rename!.onEdit();
                                  }
                                : undefined
                        }
                    >
                        {item.label}
                    </span>
                ))}
            {!ctx.rail && item.remove && !editing && (
                <button
                    type="button"
                    title={`Delete ${item.label}`}
                    aria-label={`Delete ${item.label}`}
                    onClick={(e) => {
                        // Inside a link or a node's toggle: don't navigate or toggle too
                        e.preventDefault();
                        e.stopPropagation();
                        if (window.confirm(item.remove!.confirm)) item.remove!.onRemove();
                    }}
                    onKeyDown={(e) => e.stopPropagation()}
                    className="ml-auto -mr-1 shrink-0 rounded p-0.5 text-text-muted opacity-0 hover:bg-hover-1 hover:text-text focus-visible:opacity-100 group-hover:opacity-100 cursor-pointer"
                >
                    <X className="h-4 w-4" />
                </button>
            )}
        </>
    );

    // Drop marks: a line above or below the row, or a ring for into a node
    const dropClass =
        over === "before" ? "shadow-[inset_0_2px_0_var(--color-primary)]"
        : over === "after" ? "shadow-[inset_0_-2px_0_var(--color-primary)]"
        : over === "into" ? "ring-2 ring-inset ring-primary"
        : "";
    const className = twMerge(
        ROW,
        ctx.rail && "justify-center px-0",
        isActive && "bg-hover-1 font-medium",
        drag?.dragging && drag.dragging === item.id && "opacity-50",
        dropClass,
    );
    const dragProps = drag?.rowProps(item) ?? {};
    const railLabel = ctx.rail ? { "aria-label": item.label, title: item.label } : {};
    const extra = ctx.extra.get(item);

    return (
        <li className="list-none">
            {item.type === "link" && (
                <Anchor
                    href={itemHref(item.link, ctx.base)}
                    aria-current={isActive ? "page" : undefined}
                    {...(isExternalLink(item.link) ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    onClick={() => ctx.onNavigate?.()}
                    className={className}
                    {...railLabel}
                    {...dragProps}
                >
                    {content}
                </Anchor>
            )}
            {item.type === "action" && (
                <button
                    type="button"
                    onClick={() => {
                        item.onClick();
                        ctx.onNavigate?.();
                    }}
                    className={className}
                    {...railLabel}
                    {...dragProps}
                >
                    {content}
                </button>
            )}
            {item.type === "node" && (
                // A div, not a button, so the rename input can live inside it
                <div
                    role="button"
                    tabIndex={0}
                    aria-expanded={showChildren}
                    onClick={() => {
                        if (editing) return;
                        setShowChildren((prev) => !prev);
                        item.onClick?.();
                    }}
                    onKeyDown={(e) => {
                        if (editing || (e.key !== "Enter" && e.key !== " ")) return;
                        e.preventDefault();
                        setShowChildren((prev) => !prev);
                        item.onClick?.();
                    }}
                    className={className}
                    {...railLabel}
                    {...dragProps}
                >
                    {content}
                </div>
            )}
            {item.type === "node" && showChildren && <ItemList items={item.children} nested />}
            {extra && extra.length > 0 && <ItemList items={extra} nested />}
        </li>
    );
}

/** A list of rows; nested lists carry the guide line on their left. */
export function ItemList({ items, nested, children }: { items: NavItemData[]; nested?: boolean; children?: ReactNode }) {
    const { rail } = useContext(rowContext);
    return (
        <ul className={nested ? twMerge("list-none border-l", rail ? "ml-2" : "ml-4") : "list-none flex flex-col min-h-full"}>
            {items.map((child, index) => (
                <InnerNavItem key={itemKey(child, index)} item={child} />
            ))}
            {children}
        </ul>
    );
}

/** The label as an input while renaming: Enter or leaving saves, Escape cancels. */
function RenameInput({ label, onDone }: { label: string; onDone: (label: string | null) => void }) {
    const [value, setValue] = useState(label);
    // Escape unmounts the input, which blurs it: only the first of the two counts
    const finished = useRef(false);
    const finish = (result: string | null) => {
        if (finished.current) return;
        finished.current = true;
        onDone(result);
    };
    return (
        <input
            autoFocus
            aria-label={`Rename ${label}`}
            value={value}
            onFocus={(e) => e.currentTarget.select()}
            onChange={(e) => setValue(e.target.value)}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
                e.stopPropagation();
                if (e.key === "Enter") finish(value.trim() || label);
                if (e.key === "Escape") finish(null);
            }}
            onBlur={() => finish(value.trim() || label)}
            className="ml-2 min-w-0 flex-1 rounded border border-primary bg-background px-1 text-sm focus:outline-none"
        />
    );
}
