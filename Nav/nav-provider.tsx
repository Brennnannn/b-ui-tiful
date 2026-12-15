import { createContext, createElement, useCallback, useContext, useSyncExternalStore } from "react";
import type { AnchorHTMLAttributes, ComponentType, ReactNode } from "react";

/** The props a link component gets: anchor attributes, always with an `href`. */
export type LinkComponentProps = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string };

/** An app's link component, such as a router's `Link` adapted to take `href`. */
export type LinkComponent = ComponentType<LinkComponentProps>;

/** Where the app is: the path (`/admin/data`) and the hash (`#section`, or `""`). */
export type NavLocation = { pathname: string; hash: string };

/**
 * How the package reaches the app's router. Every part is optional; what's left out falls back to
 * the browser (plain `<a>`, `window.location`, `location.assign`).
 */
export type NavConfig = {
    /** The component every package link renders through. */
    link?: LinkComponent;
    /** A hook returning the current location. Called on every render of every nav, so it must be a real hook (the router's `useLocation`). */
    useLocation?: () => NavLocation;
    /** A hook returning a function that goes to an `href` (the router's `useNavigate`). */
    useNavigate?: () => (href: string) => void;
};

function subscribeLocation(onChange: () => void) {
    window.addEventListener("popstate", onChange);
    window.addEventListener("hashchange", onChange);
    return () => {
        window.removeEventListener("popstate", onChange);
        window.removeEventListener("hashchange", onChange);
    };
}

const readPathname = () => window.location.pathname;
const readHash = () => window.location.hash;

/** Without a router: `window.location`, read again on back/forward and on `hashchange`. */
function useBrowserLocation(): NavLocation {
    const pathname = useSyncExternalStore(subscribeLocation, readPathname, () => "/");
    const hash = useSyncExternalStore(subscribeLocation, readHash, () => "");
    return { pathname, hash };
}

function useBrowserNavigate() {
    return useCallback((href: string) => window.location.assign(href), []);
}

type ResolvedConfig = {
    link: LinkComponent | null;
    useLocation: () => NavLocation;
    useNavigate: () => (href: string) => void;
};

const BROWSER: ResolvedConfig = { link: null, useLocation: useBrowserLocation, useNavigate: useBrowserNavigate };

const navContext = createContext<ResolvedConfig>(BROWSER);

/**
 * Connects the package to the app's router: the link component every package link renders
 * through, and the hooks the navs use to see where the app is (to highlight the current item)
 * and to go somewhere. The package doesn't depend on a router: without a provider, links are plain
 * `<a>` elements (a full page load) and the location is `window.location`.
 *
 * Mount it once, at the app's root, inside the router. React Router apps can use
 * `RouterNavProvider` from `b-ui-tiful/react-router` instead of writing the adapter.
 *
 * @param link - The app's link component, adapted to take `href`
 * @param useLocation - A hook returning `{ pathname, hash }`
 * @param useNavigate - A hook returning `(href) => void`
 *
 * @example
 * ```tsx
 * import { Link, useLocation, useNavigate } from "react-router-dom";
 * const RouterLink: LinkComponent = ({ href, ...props }) => <Link to={href} {...props} />;
 *
 * <NavProvider link={RouterLink} useLocation={useLocation} useNavigate={useNavigate}>
 *   <App />
 * </NavProvider>
 * ```
 */
export function NavProvider({ children, ...config }: NavConfig & { children?: ReactNode }) {
    const value: ResolvedConfig = {
        link: config.link ?? null,
        useLocation: config.useLocation ?? BROWSER.useLocation,
        useNavigate: config.useNavigate ?? BROWSER.useNavigate,
    };
    return createElement(navContext.Provider, { value }, children);
}

/**
 * The app's current location, from `NavProvider`'s `useLocation`, or `window.location` without one.
 *
 * @example
 * ```ts
 * const { pathname, hash } = useNavLocation();
 * ```
 */
export function useNavLocation(): NavLocation {
    return useContext(navContext).useLocation();
}

/**
 * A function that goes to an `href`, through `NavProvider`'s `useNavigate`, or a full page load
 * without one.
 *
 * @example
 * ```ts
 * const go = useNavGo();
 * go("/admin/clients");
 * ```
 */
export function useNavGo(): (href: string) => void {
    return useContext(navContext).useNavigate();
}

/**
 * A link that goes through the app's `NavProvider` link component, or a plain `<a>` without one.
 *
 * @example
 * ```tsx
 * <Anchor href="/sign-in" className="underline">Sign in</Anchor>
 * ```
 */
export function Anchor(props: LinkComponentProps) {
    const component = useContext(navContext).link;
    return component ? createElement(component, props) : <a {...props} />;
}
