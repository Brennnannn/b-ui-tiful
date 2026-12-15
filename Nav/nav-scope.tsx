import { useContext, useId, useLayoutEffect, useState } from "react";
import type { ReactNode } from "react";
import type { NavItemData } from "./nav-item";
import { findScope, scopeContext } from "./nav-registry";
import type { NavKind, Slot } from "./nav-registry";

/**
 * The path the navs around this point matched, the base their relative links resolve against: the
 * innermost nav's match, or `""` outside any nav. A nav's own links resolve against the base around
 * the nav, and the pages in its main area sit at the link it matched.
 *
 * @example
 * ```ts
 * const base = useNavBase(); // "/admin/data" inside an inner nav that matched "data" under "/admin"
 * ```
 */
export function useNavBase(): string {
    return useContext(scopeContext)?.base ?? "";
}

let mountSeq = 0;

function useNavEntry(kind: NavKind, slot: Slot, value: { node?: ReactNode; items?: NavItemData[] }) {
    const scope = findScope(useContext(scopeContext), kind);
    const key = useId();
    // Taken on the first render, which runs in tree order: an outer page before the pages in it
    const [seq] = useState(() => ++mountSeq);

    // Every render, so the nav always shows the page's latest content (no stale callbacks)
    useLayoutEffect(() => {
        scope?.registry.set({ key, seq, slot, base: scope.base, ...value });
    });
    useLayoutEffect(() => () => scope?.registry.remove(key), [scope, key]);
}

/**
 * Adds actions (buttons, a form's Save and Delete) to the bottom of the nearest `InnerNavFull`'s
 * sidebar while the calling page is mounted. The nav's own `sideActions` come first, then each page
 * from the outermost in. `node` renders in the nav, outside the page's context providers, so pass
 * what it needs as props and callbacks; it always shows the latest render's version.
 * Does nothing outside an `InnerNavFull`.
 *
 * @param node - What to show
 *
 * @example
 * ```tsx
 * function TagPage() {
 *   const form = useTagForm();
 *   useInnerNavActions(<Button onClick={form.save} disabled={!form.dirty}>Save</Button>);
 *   return <Layout mode="vertical">…</Layout>;
 * }
 * ```
 */
export function useInnerNavActions(node: ReactNode) {
    useNavEntry("inner", "actions", { node });
}

/**
 * Adds links to the nearest `InnerNavFull` while the calling page is mounted, as children of the
 * nav item this page sits under (the one the nav matched), or at the end of the list when it
 * matched none. Relative links resolve from that item's link. They highlight like the nav's own
 * items, can't be dragged, and go away when the page unmounts.
 * Does nothing outside an `InnerNavFull`.
 *
 * @param items - The links (or actions, or nodes) to add
 *
 * @example
 * ```tsx
 * // Under an item linking to /admin/data/tags
 * useInnerNavLinks([
 *   navLink({ link: `${id}/details`, label: "Details" }),
 *   navLink({ link: `${id}/schedule`, label: "Schedule" }),
 * ]);
 * ```
 */
export function useInnerNavLinks(items: NavItemData[]) {
    useNavEntry("inner", "links", { items });
}

/**
 * Shows `node` in the middle of the nearest `OuterNavFull`'s bar while the calling page is mounted
 * (a page title, a breadcrumb, a search box). Several pages' content shows side by side, outermost
 * first. Like `useInnerNavActions`, it renders in the nav, outside the page's providers.
 * Does nothing outside an `OuterNavFull`.
 *
 * @param node - What to show
 *
 * @example
 * ```tsx
 * useOuterNavCenter(<ExplorerHeader items={trail} />);
 * ```
 */
export function useOuterNavCenter(node: ReactNode) {
    useNavEntry("outer", "center", { node });
}
