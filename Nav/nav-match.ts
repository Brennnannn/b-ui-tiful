import type { NavItemData } from "./nav-item";
import type { NavLocation } from "./nav-provider";

/** Whether a link goes to another site (`https://…`, `mailto:…`, `//host/…`) rather than a path in the app. */
export function isExternalLink(link: string): boolean {
    return /^[a-z][a-z0-9+.-]*:/i.test(link) || link.startsWith("//");
}

/** Collapses `.`, `..`, doubled and trailing slashes: `/a/./b/../c/` → `/a/c`. Always starts with `/`. */
function normalizePath(path: string): string {
    const out: string[] = [];
    for (const part of path.split("/")) {
        if (part === "" || part === ".") continue;
        if (part === "..") out.pop();
        else out.push(part);
    }
    return "/" + out.join("/");
}

/**
 * Turns an item's `link` into the full path it goes to, by React Router's rule: `/x` is absolute,
 * `x` is relative to `base` (the path the nav around it matched; `""` at the top), `""` is the base
 * itself. A query or hash stays on the end. External links come back unchanged.
 *
 * @example
 * ```ts
 * resolveNavLink("tags", "/admin/data") // "/admin/data/tags"
 * resolveNavLink("/help", "/admin")     // "/help"
 * resolveNavLink("#usage", "/docs")     // "/docs#usage"
 * ```
 */
export function resolveNavLink(link: string, base = ""): string {
    if (isExternalLink(link)) return link;
    const cut = link.search(/[?#]/);
    const path = cut < 0 ? link : link.slice(0, cut);
    const rest = cut < 0 ? "" : link.slice(cut);
    const full = path.startsWith("/") ? path : `${base}/${path}`;
    return normalizePath(full) + rest;
}

/** The result of matching a nav tree against the location. */
export type NavMatch = {
    /** Items to highlight: the matched link (one per level at most), hash links on the current hash, and items whose `active` is `true`. */
    active: Set<NavItemData>;
    /** Nodes with a highlighted item somewhere under them: they open. */
    open: Set<NavItemData>;
    /** The path of the deepest link matched from the URL (the base for what's under this nav), or `null`. */
    matched: string | null;
};

type Best = { length: number; chain: NavItemData[]; path: string };

/** The URL's winner among `items`: the longest matching link, looking through nodes. */
function bestMatch(items: NavItemData[], pathname: string, base: string): Best | null {
    const top = normalizePath(base || "/");
    let best: Best | null = null;
    for (const item of items) {
        let found: Best | null = null;
        if (item.type === "link" && !isExternalLink(item.link) && !item.link.includes("#")) {
            const resolved = resolveNavLink(item.link, base);
            const cut = resolved.search(/[?#]/);
            const path = cut < 0 ? resolved : resolved.slice(0, cut);
            // A link to the base itself (`/` at the top, `""` nested) would match everything under it
            const exact = item.end === true || path === top;
            if (pathname === path || (!exact && pathname.startsWith(path === "/" ? "/" : path + "/")))
                found = { length: path.length, chain: [item], path };
        } else if (item.type === "node") {
            const inner = bestMatch(item.children, pathname, base);
            if (inner) found = { ...inner, chain: [item, ...inner.chain] };
        }
        if (found && (!best || found.length > best.length)) best = found;
    }
    return best;
}

/**
 * Works out which items of a nav tree are current, from the location:
 * - A link is current when the path equals its resolved link or is under it (`/admin/data` for
 *   `/admin`). Among siblings the longest match wins, so only one item per level lights up.
 * - A link to the nav's own base (`/` at the top, `""` nested), or with `end: true`, is current
 *   only on its exact path.
 * - A link with a hash is current when the hash matches: `#part` on any path (heading links light
 *   up on click and on reload), `/docs#usage` only on `/docs`. Hash links never set the base.
 * - A node opens when something under it is current.
 * - An item's own `active` (`true` or `false`) overrides all of this for that item.
 *
 * @example
 * ```ts
 * const { active, open, matched } = matchNavItems(items, { pathname: "/admin/data/tags", hash: "" });
 * ```
 */
export function matchNavItems(items: NavItemData[], location: NavLocation, base = ""): NavMatch {
    const active = new Set<NavItemData>();
    const open = new Set<NavItemData>();
    const best = bestMatch(items, location.pathname, base);
    if (best) best.chain.forEach((item) => (item.type === "node" ? open : active).add(item));

    const walk = (list: NavItemData[], parents: NavItemData[]) => {
        for (const item of list) {
            if (item.type === "link" && item.link.includes("#") && !isExternalLink(item.link)) {
                const resolved = resolveNavLink(item.link, base);
                const at = resolved.indexOf("#");
                const samePage = item.link.startsWith("#") || resolved.slice(0, at).split("?")[0] === location.pathname;
                if (samePage && resolved.slice(at) === location.hash) active.add(item);
            }
            if (item.active === true) active.add(item);
            if (item.active === false) active.delete(item);
            if (active.has(item)) parents.forEach((parent) => open.add(parent));
            if (item.type === "node") walk(item.children, [...parents, item]);
        }
    };
    walk(items, []);

    return { active, open, matched: best?.path ?? null };
}

/** Where a step sits relative to the current one. */
export type SequenceStatus = "before" | "current" | "after";

/**
 * The status of each item in a flat sequence (a breadcrumb or a stepper): the current one is the
 * item `active: true`, else the one the URL matches (longest wins), else the last item. The ones
 * before it are `before`, the ones after `after`.
 *
 * @example
 * ```ts
 * sequenceStatus(steps, { pathname: "/register/contacts", hash: "" }) // ["before", "current", "after"]
 * ```
 */
export function sequenceStatus(items: NavItemData[], location: NavLocation, base = ""): SequenceStatus[] {
    let current = items.findIndex((item) => item.active === true);
    if (current < 0) {
        const best = bestMatch(items, location.pathname, base);
        current = best ? items.indexOf(best.chain[0]!) : items.length - 1;
    }
    return items.map((_, index) => (index < current ? "before" : index === current ? "current" : "after"));
}
