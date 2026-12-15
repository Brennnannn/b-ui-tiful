import { Link, useLocation, useNavigate } from "react-router-dom";
import type { ReactNode } from "react";
import { NavProvider } from "./nav-provider";
import type { LinkComponent, LinkComponentProps, NavLocation } from "./nav-provider";

/** React Router's `Link`, taking `href` like every package link. */
export const RouterLink: LinkComponent = ({ href, ...props }: LinkComponentProps) => <Link to={href} {...props} />;

function useRouterLocation(): NavLocation {
    const { pathname, hash } = useLocation();
    return { pathname, hash };
}

function useRouterNavigate() {
    const navigate = useNavigate();
    return (href: string) => navigate(href);
}

/**
 * `NavProvider` for React Router (`react-router-dom` 7): package links render as router `Link`s,
 * and the navs read the router's location. Mount it inside the router, around the app. Imported
 * from `b-ui-tiful/react-router`, so apps without React Router never load it.
 *
 * @example
 * ```tsx
 * import { RouterNavProvider } from "b-ui-tiful/react-router";
 *
 * <BrowserRouter>
 *   <RouterNavProvider>
 *     <App />
 *   </RouterNavProvider>
 * </BrowserRouter>
 * ```
 */
export function RouterNavProvider({ children }: { children?: ReactNode }) {
    return (
        <NavProvider link={RouterLink} useLocation={useRouterLocation} useNavigate={useRouterNavigate}>
            {children}
        </NavProvider>
    );
}
