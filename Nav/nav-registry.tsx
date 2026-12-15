import { createContext, useContext, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import type { NavItemData } from "./nav-item";

// Internal (not in the barrel): the store a nav shares with the pages under it.

export type NavKind = "outer" | "inner";
export type Slot = "actions" | "links" | "center";

/** One page's contribution to a nav, kept in the nav's registry while the page is mounted. */
export type NavEntry = {
    key: string;
    /** Mount order: outer pages mount before the pages inside them, so they sort first. */
    seq: number;
    slot: Slot;
    node?: ReactNode;
    items?: NavItemData[];
    /** The base the page sits under (the link its nav matched), for merging its links. */
    base: string;
};

/** The store a nav and the pages under it share. Internal: the navs create it. */
export class NavRegistry {
    private entries = new Map<string, NavEntry>();
    private listeners = new Set<() => void>();
    private snapshot: NavEntry[] = [];

    subscribe = (listener: () => void) => {
        this.listeners.add(listener);
        return () => {
            this.listeners.delete(listener);
        };
    };

    getSnapshot = () => this.snapshot;

    set(entry: NavEntry) {
        this.entries.set(entry.key, entry);
        this.emit();
    }

    remove(key: string) {
        if (this.entries.delete(key)) this.emit();
    }

    private emit() {
        this.snapshot = [...this.entries.values()].sort((a, b) => a.seq - b.seq);
        this.listeners.forEach((listener) => listener());
    }
}

export type Scope = { kind: NavKind; registry: NavRegistry; base: string; parent: Scope | null };

export const scopeContext = createContext<Scope | null>(null);

/**
 * Wraps a nav's main area: what's under it sits at `base`, and the page hooks there reach this
 * nav's `registry`. Internal: `OuterNavFull` and `InnerNavFull` mount it.
 */
export function NavScope({ kind, registry, base, children }: { kind: NavKind; registry: NavRegistry; base: string; children?: ReactNode }) {
    const parent = useContext(scopeContext);
    return <scopeContext.Provider value={{ kind, registry, base, parent }}>{children}</scopeContext.Provider>;
}

/**
 * Reads what pages added to a nav. Internal: the navs call it with their own registry.
 */
export function useNavEntries(registry: NavRegistry | null, slot: Slot): NavEntry[] {
    const empty = registry ?? EMPTY;
    const all = useSyncExternalStore(empty.subscribe, empty.getSnapshot, empty.getSnapshot);
    return all.filter((entry) => entry.slot === slot);
}

const EMPTY = new NavRegistry();

export function findScope(scope: Scope | null, kind: NavKind): Scope | null {
    while (scope && scope.kind !== kind) scope = scope.parent;
    return scope;
}

