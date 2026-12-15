# context

Generated from the source's JSDoc by `scripts/docs.mjs`. Don't edit by hand.

## context/screen-context.ts

```ts
type ScreenSizeValue = {
    size: number;
}
```

```ts
type ContextProviderProps<TContextValue> = {
    value: TContextValue;
    children?: ReactNode;
    context: Context<TContextValue | null>;
}
```

```ts
type ScreenSizeProviderProps = {
    size: number;
    children: ReactNode;
}
```

```ts
export function useScreenSize(): number
```
Computes the current screen-size tier (`SIZE.BASE`..`SIZE.XXL`) from `window.innerWidth`,
updating on resize. Single shared implementation — mount its result into `ScreenSizeProvider`.

@example
```tsx
const screenSize = useScreenSize();
<ScreenSizeProvider size={screenSize}>
  <App />
</ScreenSizeProvider>
```

```ts
export function ScreenSizeProvider({ size, children }: ScreenSizeProviderProps)
```
Publishes the current screen size breakpoint as `{ size: number }` to `useScreenSizeCtx()` consumers.

@param {number} size - Breakpoint value (0 = mobile, 1 = sm, 2 = md, etc.)
@param {React.ReactNode} children - Components that call `useScreenSizeCtx()`

@example
```tsx
<ScreenSizeProvider size={screenSize}>
  <App />
</ScreenSizeProvider>
```

```ts
export function useScreenSizeCtx()
```
Returns the current screen size as `{ size: number }` from context.
Throws if called outside a `ScreenSizeProvider`.

@example
```ts
const { size } = useScreenSizeCtx(); // 0 = mobile, 1 = sm, 2+ = larger
```

```ts
export function useScreenTier(): number
```
The screen-size tier from the nearest `ScreenSizeProvider`, or measured from the window when
there is none (like `useScreenSize`). The navs and `Panel` use it, so they work with or without
the provider.

@example
```ts
const size = useScreenTier();
const isPhone = size < SIZE.SM;
```
