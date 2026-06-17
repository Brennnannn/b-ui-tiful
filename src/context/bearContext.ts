import { createContext, createElement, useContext } from 'react'
import type { Context, Provider, ReactNode } from 'react'

type AppScreenSizeValue = {
    size: number;
}

type BearProviderProps<TContextValue, TAppValue = TContextValue> = {
    value: TContextValue;
    children: ReactNode;
    context: Context<TContextValue | null>;
    appProvider?: Provider<TAppValue>;
    mapToAppValue?: (value: TContextValue) => TAppValue;
}

type BearSizeProviderProps = {
    size: number;
    children: ReactNode;
    appProvider?: Provider<AppScreenSizeValue>;
}

type BearHeaderBumpProviderProps = {
    headerBump: string;
    children: ReactNode;
    appProvider?: Provider<string>;
}

const screenSizeContext = createContext<number | null>(null)
const headerBumpContext = createContext<string | null>(null)

/**
 * Generic context bridge that wraps children in a UI-layer context and optionally
 * in an app-layer context provider. Use the specialized `BearSizeProvider` and
 * `BearHeaderBumpProvider` helpers instead of this directly in most cases.
 *
 * @param {TContextValue} value - Value to publish into the UI context
 * @param {React.ReactNode} children - Components that consume the context
 * @param {Context<TContextValue | null>} context - The UI-layer context to provide
 * @param {Provider<TAppValue>} [appProvider] - Optional app-layer context provider to wrap around children
 * @param {(value: TContextValue) => TAppValue} [mapToAppValue] - Maps the UI value to the app-layer shape when the two differ
 *
 * @example
 * ```tsx
 * <BearProvider value={42} context={myContext}>
 *   <App />
 * </BearProvider>
 * ```
 */
export function BearProvider<TContextValue, TAppValue = TContextValue>({
    value,
    children,
    context,
    appProvider,
    mapToAppValue,
}: BearProviderProps<TContextValue, TAppValue>) {
    const uiChildren = createElement(context.Provider, { value }, children)

    if (!appProvider) {
        return uiChildren
    }

    const appValue = mapToAppValue ? mapToAppValue(value) : (value as unknown as TAppValue)

    return createElement(appProvider, { value: appValue }, uiChildren)
}

/**
 * Publishes the current screen size breakpoint integer to `screenSizeCtx()` consumers.
 * Also forwards the value to an optional app-level `appProvider` as `{ size: number }`.
 *
 * @param {number} size - Breakpoint value (0 = mobile, 1 = sm, 2 = md, etc.)
 * @param {React.ReactNode} children - Components that call `screenSizeCtx()`
 * @param {Provider<AppScreenSizeValue>} [appProvider] - Optional app-layer context provider for cross-package access
 *
 * @example
 * ```tsx
 * <BearSizeProvider size={screenSize} appProvider={AppScreenSizeContext.Provider}>
 *   <App />
 * </BearSizeProvider>
 * ```
 */
export function BearSizeProvider({ size, children, appProvider }: BearSizeProviderProps) {
    return createElement(BearProvider<number, AppScreenSizeValue>, {
        value: size,
        children,
        context: screenSizeContext,
        appProvider,
        mapToAppValue: (screenSize) => ({ size: screenSize }),
    })
}

/**
 * Publishes a CSS margin class string (e.g. `"ml-14"`) used to offset content below a fixed header.
 * Consumed by `headerBumpCtx()`. Also forwards to an optional app-level provider.
 *
 * @param {string} headerBump - Tailwind margin class to apply below the fixed header (e.g. `"ml-14"`)
 * @param {React.ReactNode} children - Components that call `headerBumpCtx()`
 * @param {Provider<string>} [appProvider] - Optional app-layer context provider for cross-package access
 *
 * @example
 * ```tsx
 * <BearHeaderBumpProvider headerBump="ml-14" appProvider={AppHeaderBumpContext.Provider}>
 *   <App />
 * </BearHeaderBumpProvider>
 * ```
 */
export function BearHeaderBumpProvider({ headerBump, children, appProvider }: BearHeaderBumpProviderProps) {
    return createElement(BearProvider<string>, {
        value: headerBump,
        children,
        context: headerBumpContext,
        appProvider,
    })
}

function bearCtx<TValue>(
    context: Context<TValue | null>,
    errorMessage: string,
    optional = false,
    fallbackValue?: TValue,
) {
    const value = useContext(context)

    if (value === null) {
        if (optional) {
            return fallbackValue as TValue
        }

        throw new Error(errorMessage)
    }

    return value
}

/**
 * Returns the current screen size breakpoint integer from context.
 * Throws if called outside a `BearSizeProvider`.
 *
 * @example
 * ```ts
 * const size = screenSizeCtx(); // 0 = mobile, 1 = sm, 2+ = larger
 * ```
 */
export function screenSizeCtx() {
    return bearCtx(screenSizeContext, 'Component requires screen size context')
}

/**
 * Returns the header bump margin class string from context (e.g. `"ml-14"`).
 * Pass `optional = true` to return `""` instead of throwing when no provider is present.
 *
 * @param {boolean} [optional=false] - When true, returns `""` instead of throwing outside a provider
 *
 * @example
 * ```ts
 * const bump = headerBumpCtx(true); // "" if no provider
 * ```
 */
export function headerBumpCtx(optional = false) {
    return bearCtx(headerBumpContext, 'Component requires header bump context', optional, '')
}
