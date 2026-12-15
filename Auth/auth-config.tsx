import { createContext, createElement, useContext } from "react";
import type { ReactNode } from "react";

/**
 * Renders a captcha widget. Call `onToken` with the token once it's solved, and with `undefined`
 * when it expires. The page remounts the widget after each submit, so a token is used once.
 */
export type CaptchaRender = (props: { onToken: (token: string | undefined) => void }) => ReactNode;

/** Where the auth pages link to. Each defaults to the path shown. */
export type AuthPaths = {
    /** The logo's link. Default `/`. */
    home: string;
    /** Default `/sign-in`. */
    signIn: string;
    /** Default `/sign-up`. */
    signUp: string;
    /** Default `/forgot-password`. */
    forgotPassword: string;
};

export type AuthConfig = {
    /** Shown above the card, linked to `paths.home`. Nothing when left out. */
    logo?: ReactNode;
    /** Shown at the bottom of the page (a company name, a privacy link). Nothing when left out. */
    footer?: ReactNode;
    paths?: Partial<AuthPaths>;
    /** With one, sign-in, sign-up and forgot-password require a solved captcha and pass its token to `onSubmit`. */
    captcha?: CaptchaRender;
};

const DEFAULT_PATHS: AuthPaths = {
    home: "/",
    signIn: "/sign-in",
    signUp: "/sign-up",
    forgotPassword: "/forgot-password",
};

const authConfigContext = createContext<AuthConfig>({});

/**
 * Sets the logo, footer, link paths and captcha for every auth page under it. Set it once around
 * the auth routes; the pages themselves take only their handlers.
 *
 * @example
 * ```tsx
 * <AuthProvider
 *   logo={<MyLogo className="text-primary" />}
 *   footer={<MyFooter />}
 *   captcha={({ onToken }) => (
 *     <Turnstile siteKey={key} onSuccess={onToken} onExpire={() => onToken(undefined)} />
 *   )}
 * >
 *   <Routes>...</Routes>
 * </AuthProvider>
 * ```
 */
export function AuthProvider({ children, ...config }: AuthConfig & { children?: ReactNode }) {
    return createElement(authConfigContext.Provider, { value: config }, children);
}

/** The current `AuthProvider` settings, with every path filled in. */
export function useAuthConfig(): AuthConfig & { paths: AuthPaths } {
    const config = useContext(authConfigContext);
    return { ...config, paths: { ...DEFAULT_PATHS, ...config.paths } };
}
