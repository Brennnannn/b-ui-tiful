import { Home } from "lucide-react";
import { twMerge } from "tailwind-merge";
import { Sequence } from "../ui/sequence";
import { navAction } from "../Nav/nav-item";
import type { NavItemData } from "../Nav/nav-item";
import { useSequenceStatus } from "../Nav/sequence-nav";
import { SequenceEntry } from "../Nav/sequence-entry";

export interface PathItem<TMeta = unknown> {
    name: string;
    children?: PathItem<TMeta>[];
    parent?: PathItem<TMeta>;
    meta?: TMeta;
}

interface ExplorerProps {
    /** The trail, root first: links (from the URL) or actions (`pathItems` for a tree kept in state). */
    items: NavItemData[];
    /** Drawn between segments. Default `/`; pass an icon (e.g. `<ChevronRight />`) for a chevron. */
    separator?: React.ReactNode;
    className?: string;
}

/**
 * Walks the `parent` chain of `item` and returns an ordered array from root to `item`.
 *
 * @param {PathItem<TMeta>} item - The current leaf node in the path tree
 *
 * @example
 * ```ts
 * tracePath(deepItem); // [root, child, deepItem]
 * ```
 */
export function tracePath<TMeta>(item: PathItem<TMeta>): PathItem<TMeta>[] {
    if (item.parent) {
        return [...tracePath(item.parent), item]
    } else {
        return [item]
    }
}

/**
 * Turns a `PathItem` into breadcrumb items for `ExplorerHeader`: one action per level from the root
 * down to `path`, each calling `onSelect` with its level. For trees kept in state rather than in the
 * URL (a folder picker).
 *
 * @param path - The current node
 * @param onSelect - Called with the level clicked
 *
 * @example
 * ```tsx
 * <ExplorerHeader items={pathItems(folder, setFolder)} />
 * ```
 */
export function pathItems<TMeta>(path: PathItem<TMeta>, onSelect: (item: PathItem<TMeta>) => void): NavItemData[] {
    return tracePath(path).map((level) => navAction({ label: level.name, onClick: () => onSelect(level) }));
}

/**
 * A breadcrumb bar, the Sequence preset for a trail: the first item drawn as a home icon (its label
 * as the tooltip and accessible name), then each level down to the current one, which is marked
 * `aria-current="location"`. Items after the current one are hidden, so a trail can hold more than
 * the URL has reached. The current item is the one the URL matches (longest wins), one marked
 * `active`, or the last. At the root, the bar is just the home icon.
 *
 * @param items - The trail, root first
 * @param separator - Between segments, default `/`
 *
 * @example
 * ```tsx
 * <ExplorerHeader items={[
 *   navLink({ link: "/docs", label: "Docs" }),
 *   navLink({ link: "/docs/guides", label: "Guides" }),
 *   navLink({ link: "/docs/guides/setup", label: "Setup" }),
 * ]} />
 * <ExplorerHeader items={pathItems(folder, setFolder)} separator={<ChevronRight className="h-4 w-4" />} />
 * ```
 */
export function ExplorerHeader({ items, separator = "/", className }: ExplorerProps) {
    const trail = useSequenceStatus(items).filter((entry) => entry.status !== "after");

    return (
        <nav aria-label="Path" className={twMerge("w-full px-3 py-1 border rounded-lg min-h-[42px] flex items-center", className)}>
            <Sequence separator={separator}>
                {trail.map(({ item, status, base }, index) =>
                    index === 0 ? (
                        <SequenceEntry
                            key={index}
                            item={item}
                            base={base}
                            label={item.label}
                            current={status === "current" ? "location" : undefined}
                            className="flex items-center text-text-muted cursor-pointer hover:text-primary transition-colors"
                        >
                            {item.icon ?? <Home className="h-5 w-5" />}
                        </SequenceEntry>
                    ) : (
                        <SequenceEntry
                            key={index}
                            item={item}
                            base={base}
                            current={status === "current" ? "location" : undefined}
                            className="px-2 py-1 rounded hover:bg-hover-1 transition-colors cursor-pointer text-sm font-medium"
                        >
                            {item.label}
                        </SequenceEntry>
                    ),
                )}
            </Sequence>
        </nav>
    );
}
