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

export function BearSizeProvider({ size, children, appProvider }: BearSizeProviderProps) {
    return createElement(BearProvider<number, AppScreenSizeValue>, {
        value: size,
        children,
        context: screenSizeContext,
        appProvider,
        mapToAppValue: (screenSize) => ({ size: screenSize }),
    })
}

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

export function screenSizeCtx() {
    return bearCtx(screenSizeContext, 'Component requires screen size context')
}

export function headerBumpCtx(optional = false) {
    return bearCtx(headerBumpContext, 'Component requires header bump context', optional, '')
}
