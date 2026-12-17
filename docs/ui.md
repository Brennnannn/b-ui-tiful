# ui

Generated from the source's JSDoc by `scripts/docs.mjs`. Don't edit by hand.

## ui/alert.tsx

```ts
export type AlertTone = "warning" | "error" | "info" | "success";
```

```ts
type AlertFullProps = {
    tone?: AlertTone;
    children: React.ReactNode;
    className?: string;
};
```

```ts
export function AlertFull({ tone = "warning", children, className }: AlertFullProps)
```
A box with a border in the tone's colour, holding whatever it's given: the base of `Alert`, and the shape
for anything custom. Built on `Card`. Inside `AlertHandler`'s stack it gets a dismiss X.

@example
```tsx
<AlertFull tone="info">
  <MyCustomLayout />
</AlertFull>
```

```ts
type AlertProps = {
    tone?: AlertTone;
    /** A bold first line. Without it, the body is the whole message. */
    title?: React.ReactNode;
    /** The message. */
    children?: React.ReactNode;
    /** Buttons (or links) under the message. */
    actions?: React.ReactNode;
    className?: string;
};
```

```ts
export function Alert({ tone = "warning", title, children, actions, className }: AlertProps)
```
A message with the tone's icon: an optional bold `title`, the body, and optional `actions`
underneath. Something the reader should know before acting; it doesn't block anything itself.
Built on `AlertFull`.

@example
```tsx
<Alert>Untried since the last change.</Alert>
<Alert tone="error" title="Couldn't save">The rule has errors.</Alert>
<Alert title="2 sessions use this connection" actions={<Button onClick={remove}>Remove anyway</Button>}>
  They stop when it's removed.
</Alert>
```

## ui/alert-handler.tsx

```ts
type AlertEntry = {
    id: string;
    content: ReactNode;
    /** Milliseconds it stays once shown. 0 keeps it until dismissed. */
    duration: number;
    /** Bumped on every fire, so a replaced alert remounts and its time starts over. */
    seq: number;
};
```

```ts
export type FireAlertOptions = {
    /** Milliseconds the alert stays once it's on screen (default 5000). 0 keeps it until dismissed. */
    duration?: number;
    /** Firing again with the same id replaces that alert instead of adding another. */
    id?: string;
};
```

```ts
export function fireAlert(content: ReactNode, options: FireAlertOptions = {}): string
```
Shows an alert in the corner stack drawn by `AlertHandler`. Pass an `Alert` (a message with a
title and actions) or an `AlertFull` (a toned box for custom content); both get a dismiss X in
the stack. Anything else renders as given, and can close itself with `useAlertDismiss()`.
Returns the alert's id, for `dismissAlert`.

Alerts fired before an `AlertHandler` mounts wait and show once it does.

@example
```tsx
fireAlert(<Alert tone="success" title="Saved" />);
fireAlert(<Alert tone="error" title="Couldn't save">{message}</Alert>, { duration: 0 });
const id = fireAlert(<AlertFull tone="info">Uploading…</AlertFull>, { duration: 0 });
dismissAlert(id);
```

```ts
export function dismissAlert(id: string)
```
Removes an alert fired with `fireAlert`, whether it's showing or still waiting.

```ts
export function clearAlerts()
```
Removes every alert fired with `fireAlert`, showing or waiting (a "Clear all" button).

```ts
export function useAlertDismiss()
```
Inside an alert in `AlertHandler`'s stack: a function that dismisses it. Elsewhere: null.
For custom alert content that needs its own close control.

```ts
type AlertPosition = "bottom-right" | "bottom-left" | "top-right" | "top-left";
```

```ts
type AlertHandlerProps = {
    /** Which corner the stack sits in (default bottom-right). */
    position?: AlertPosition;
    /** How many show at once (default 3). The rest wait, their time not started, and show as others leave. */
    max?: number;
    /**
     * Under the stack while the pointer is over it or focus is in it (a "Clear all" button, a link to
     * a history). Not shown when there are no alerts.
     */
    footer?: ReactNode;
    /** Holds every alert's time while true (say, while a history of them is open). */
    paused?: boolean;
    /** Classes merged onto the stack, e.g. to lift it above a bottom panel. */
    className?: string;
};
```

```ts
export function AlertHandler({ position = "bottom-right", max = 3, footer, paused: pausedProp = false, className }: AlertHandlerProps)
```
Draws the alerts fired with `fireAlert` as a stack in a corner of the screen. Mount it once,
high in the app (beside the router); with none mounted, fired alerts wait. Each alert's time
starts when it appears, and pauses while the pointer is over the stack, the window is hidden,
or `paused` is set. `footer` shows under the stack while you're over it.

@example
```tsx
<App />
<AlertHandler />
<AlertHandler footer={<Button onClick={clearAlerts}>Clear all</Button>} />
```

## ui/button.tsx

```ts
type ButtonScheme = "default" | "primary" | "anti";
```

```ts
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  scheme?: ButtonScheme;
  /** Sits below a blank line the height of a field label, so it lines up with the inputs in a row of fields. */
  formInline?: boolean;
}
```

```ts
export function Button({
  scheme = "default",
  className = "",
  onClick,
  type = "button",
  disabled,
  formInline = false,
  ...props
}: ButtonProps)
```
Renders a styled button with three color scheme variants, the same height as a form field
(`--field-h`) in every scheme. Cursor and hover effects are only applied when the button is
interactive (has an `onClick`, is a `type="submit"`, or is nested inside an anchor).

In a row of labeled fields, `formInline` puts it below a blank line the height of a field label,
so its top and bottom line up with the inputs.

@param {"default" | "primary" | "anti"} [scheme="default"] - Color scheme: bordered neutral, filled primary, or filled error
@param {string} [className] - Additional Tailwind classes merged onto the button
@param {() => void} [onClick] - Click handler
@param {React.ReactNode} children - Button content
@param {boolean} [disabled] - Disables the button and dims it to 60% brightness
@param {"button" | "submit" | "reset"} [type="button"] - HTML button type
@param {boolean} [formInline=false] - Sits under a blank line as tall as a field label, lining up with
the inputs beside it in a row of fields. Put the row in `items-start` so an error under one field
doesn't move it. `className` still goes on the button.

@example
```tsx
<Button scheme="primary" onClick={handleSave}>Save</Button>
<Button scheme="anti" type="submit">Delete</Button>

<div className="row items-start">
  <FormField fieldName="email" label="Email" />
  <Button formInline scheme="primary" type="submit">Invite</Button>
</div>
```

## ui/card.tsx

```ts
export type CardProps = React.HTMLAttributes<HTMLDivElement> & {
  scroll?: boolean | "y" | "x" | "both";
  ref?: React.Ref<HTMLDivElement>;
};
```
Renders a surface-colored card with a drop shadow and rounded corners, padded by the theme's
`--card-pad` (12, 16 and 20px by default; scales with the screen). Pass `p-0` for edge-to-edge
content, or any `p-*`/`px-*` to set it. Accepts all standard `div` HTML attributes.

With `scroll`, the card itself is the scroll box, with its padding inside: the scrollbar sits at
the card's edge and content scrolls under the padding (as `Layout` does for a page). The card
needs a bounded height to scroll: `flex-1` in a `page` Layout, or a fixed `h-*`/`max-h-*`.
For a fixed header over a scrolling body, use `p-0` and give the header and a `Scroll` body
`p-(--card-pad)` instead.

@param {boolean | "y" | "x" | "both"} [scroll=false] - Scroll the card's content; `true` is `"y"`
@param {string} [className] - Additional Tailwind classes merged onto the card
@param {React.ReactNode} [children] - Content rendered inside the card

@example
```tsx
<Card className="flex flex-col gap-2">
  <h2>Title</h2>
  <p>Body content</p>
</Card>

<Card scroll className="max-h-64">
  <LongList />
</Card>
```

```ts
export function Card({
  className,
  scroll = false,
  ...props
}: CardProps)
```

## ui/carousel.tsx

```ts
type CarouselApi = UseEmblaCarouselType[1]
```

```ts
type UseCarouselParameters = Parameters<typeof useEmblaCarousel>
```

```ts
type CarouselOptions = UseCarouselParameters[0]
```

```ts
type CarouselPlugin = UseCarouselParameters[1]
```

```ts
type CarouselProps = {
  opts?: CarouselOptions
  plugins?: CarouselPlugin
  orientation?: "horizontal" | "vertical"
  setApi?: (api: CarouselApi) => void
}
```

```ts
type CarouselContextProps = {
  carouselRef: ReturnType<typeof useEmblaCarousel>[0]
  api: ReturnType<typeof useEmblaCarousel>[1]
  scrollPrev: () => void
  scrollNext: () => void
  canScrollPrev: boolean
  canScrollNext: boolean
} & CarouselProps
```

```ts
function Carousel({
  orientation = "horizontal",
  opts,
  setApi,
  plugins,
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & CarouselProps)
```
Root carousel container powered by Embla Carousel.
Provides carousel context (scroll state, API) to child components.
Focusable, with keyboard navigation by arrow keys (left/right, or up/down when vertical) anywhere
inside it except in text fields. Pass `aria-label` to name it (default "Carousel").

@param {"horizontal" | "vertical"} [orientation="horizontal"] - Scroll direction
@param {CarouselOptions} [opts] - Embla carousel options passed directly to the engine
@param {CarouselPlugin} [plugins] - Embla plugins (e.g. autoplay)
@param {(api: CarouselApi) => void} [setApi] - Callback to receive the Embla API instance
@param {string} [className] - Additional Tailwind classes on the root div
@param {React.ReactNode} children - Must include `CarouselContent` and optionally `CarouselPrevious`/`CarouselNext`

@example
```tsx
<Carousel>
  <CarouselContent>
    <CarouselItem>Slide 1</CarouselItem>
    <CarouselItem>Slide 2</CarouselItem>
  </CarouselContent>
  <CarouselPrevious />
  <CarouselNext />
</Carousel>
```

```ts
function CarouselContent({ className, ...props }: React.HTMLAttributes<HTMLDivElement>)
```
The scrollable viewport inside `Carousel`. Wraps slides in a flex row or column.
Must be a direct child of `Carousel`.

@param {string} [className] - Additional classes merged onto the inner flex container

@example
```tsx
<CarouselContent>
  <CarouselItem>...</CarouselItem>
</CarouselContent>
```

```ts
function CarouselItem({ className, ...props }: React.HTMLAttributes<HTMLDivElement>)
```
A single slide within `CarouselContent`. Takes the full carousel width by default.

@param {string} [className] - Additional classes merged onto the slide wrapper

@example
```tsx
<CarouselItem>
  <img src="/photo.jpg" alt="slide" />
</CarouselItem>
```

```ts
function CarouselPrevious({ className, ...props }: React.ComponentProps<typeof Button>)
```
A circular previous-slide button absolutely positioned to the left of `Carousel`.
Disabled automatically when there is no previous slide.

@param {string} [className] - Additional classes merged onto the button

@example
```tsx
<CarouselPrevious />
```

```ts
function CarouselNext({ className, ...props }: React.ComponentProps<typeof Button>)
```
A circular next-slide button absolutely positioned to the right of `Carousel`.
Disabled automatically when there is no next slide.

@param {string} [className] - Additional classes merged onto the button

@example
```tsx
<CarouselNext />
```

## ui/disclosure.tsx

```ts
type DisclosureProps = {
    title: React.ReactNode;
    children: React.ReactNode;
    defaultOpen?: boolean;
    open?: boolean;
    onOpenChange?: (open: boolean) => void;
    className?: string;
};
```

```ts
export function Disclosure({ title, children, defaultOpen = false, open, onOpenChange, className }: DisclosureProps)
```
A collapsible section: a clickable title row with a rotating chevron that shows or hides its
children. Built on native `<details>`/`<summary>`, so keyboard and screen-reader support come
from the browser. Uncontrolled by default (`defaultOpen`); pass `open` and `onOpenChange` when a
parent needs to drive it.

@example
```tsx
<Disclosure title="Endpoints used (12)">
  <EndpointList />
</Disclosure>
```

## ui/foreground-focus.tsx

```ts
interface ForegroundFocusProps {
    onClick?: () => void;
}
```

```ts
export function ForegroundFocus({ onClick }: ForegroundFocusProps)
```
A full-screen backdrop overlay with blur and gray tint effect.
Used to create focus on foreground elements by dimming the background.

@param {function} [onClick] - Optional click handler for closing the backdrop

@example
```tsx
<ForegroundFocus onClick={() => setIsOpen(false)} />
```

## ui/layout.tsx

```ts
export type LayoutMode = "page" | "vertical" | "horizontal";
```
What a layout does with the space it's given:
- `"page"`: the space you see is the space you get. Nothing scrolls, and content larger than
  the layout is clipped. Children stack in a column; one that should fill what's left takes
  `flex-1` (or is a `Scroll`, which scrolls its own content).
- `"vertical"`: unlimited height. Children stack in a column, and the layout scrolls vertically
  when they're taller than it.
- `"horizontal"`: unlimited width. Children sit in a row, and the layout scrolls sideways when
  they're wider than it.

```ts
export type LayoutElement = "main" | "div" | "section";
```
Elements a Layout's root can be.

```ts
type LayoutProps = React.HTMLAttributes<HTMLDivElement> & {
    mode: LayoutMode;
    /**
     * The root element. Default `"main"`: the page's one Layout is its main landmark (what screen
     * readers jump to past the navs). Use `"div"` (or `"section"`) for a Layout that isn't the
     * page's content, such as one in a side tray, so a page never has two.
     */
    as?: LayoutElement;
    /** The page's header. Sits in its own row above the content, outside the scroll box. */
    header?: ReactNode;
    /**
     * The menu control drawn before the header. Defaults to what `LayoutMenuProvider` provides;
     * `null` hides it on this layout.
     */
    menu?: ReactNode | null;
    ref?: React.Ref<HTMLDivElement>;
};
```

```ts
export function LayoutMenuProvider({ menu, children }: { menu?: ReactNode; children?: ReactNode })
```
Provides a menu control (typically a nav's hamburger toggle) to every `Layout` below it. Each
Layout draws it at the start of its header row, beside the page's `header`, so the page never
passes it in and never makes room for it. A nav provides it only while it needs one (say, an
inner nav below `sm`); pages under no provider just show their header.

@param menu - The control to draw, or `null`/nothing for none
@param children - The pages whose Layouts show it

@example
```tsx
const toggle = isPhone ? <MenuToggle isOpen={open} onClick={() => setOpen(v => !v)} /> : null;
<LayoutMenuProvider menu={toggle}>
  <Outlet />
</LayoutMenuProvider>
```

```ts
export function useLayoutMenu(): ReactNode
```
Returns the menu control from the nearest `LayoutMenuProvider`, or `null` outside one.

@example
```ts
const menu = useLayoutMenu();
```

```ts
export function Layout({ mode, as: Root = "main", header, menu, className, ...props }: LayoutProps)
```
The root of a page or pane: it fills the space it's given and declares, through `mode`, what
happens when its content doesn't fit. It drives that page's layout, so don't nest one Layout in
another unless you know what you're doing: a scrolling layout inside another one has unlimited
space and never scrolls, and a `page` inside a scrolling one has no size to be bounded by. For a
region that scrolls inside a page or a component, use `Scroll`.

- **Fills its parent** in a flex parent (`flex-1`) or a block one (`h-full w-full`).
- **Header row:** `header`, with the menu control from `LayoutMenuProvider` before it, sits in a
  row above the content and outside the scroll box, so it stays put in every mode. With a menu
  and no header the row holds just the menu; with neither there is no row. Write the header the
  same for every screen: the menu shows up beside it only where a nav provides one.
- **Padding** sits inside the scroll box, so a scrolling layout's scrollbar is at its edge and
  content scrolls under the padding. The amount is the theme's `--layout-pad` (8, 16 and 24px
  by default; tune `--layout-pad-base`/`-sm`/`-lg`). `p-0` (or any `p-*`) replaces it on the
  content; the header row keeps the token.
- **Children** don't shrink below their content, except one given `flex-1`, which takes what's
  left and can shrink to fit (the theme sets `min-height: 0` on a layout's direct children).
  Fill with `flex-1`, not `h-full`: `h-full` next to siblings is taller than the layout, and the
  overflow (its border included) is cut off.
- **Landmark:** the root element is `<main>` by default (`as` changes it). A page has one
  Layout, so that one is its main content, header row included; navs around it are not.
- `className`, `ref` and the other attributes go on the content box (the one with `data-layout`),
  inside the root. The tree is the same with or without a header row, so the row appearing (a
  nav's menu below `sm`) never remounts the page.

@param mode - `"page"`, `"vertical"` or `"horizontal"`; see `LayoutMode`
@param as - The root element: `"main"` (default), `"div"` or `"section"`
@param header - The page's header, drawn in the header row
@param menu - Overrides the provided menu control; `null` hides it
@param className - Classes merged onto the content box (e.g. `gap-4`, or `p-0` for no padding)

@example
```tsx
<Layout mode="page" header={<SearchHeader ... />}>
  <TableResults headers={["Name"]}>{rows}</TableResults>
</Layout>

<Layout mode="vertical">
  <LongForm />
</Layout>
```

## ui/panel.tsx

```ts
export type PanelSide = "top" | "left" | "right" | "bottom";
```
Which edge of the Panel the panel zone sits on.

```ts
export type PanelElement = "header" | "nav" | "aside" | "footer" | "div" | "section";
```
Elements the panel zone can be.

```ts
type PanelProps = {
    side: PanelSide;
    /** What goes in the panel zone (a nav, a tray). `null` or left out: no zone, the main area fills. */
    panel?: ReactNode;
    /** The zone's size as a Tailwind class: a width on the left and right (`w-64`), a height on the top and bottom (`h-16`). Left out, it sizes to its content. */
    size?: string;
    /**
     * A handle on the zone's inner edge resizes it (drag, arrow keys, double-click resets). A `left`
     * or `right` zone resizes on `lg` screens and up; a `top` or `bottom` one at every size.
     */
    resizable?: boolean;
    /** The smallest size, in px, a resize goes to. Default 180. */
    minSize?: number;
    /** The largest size, in px, a resize goes to. Default half the Panel. */
    maxSize?: number;
    /**
     * The zone's size in px, for a caller that keeps it (to remember it, or open at it). With it,
     * a resize reports through `onResize` and the zone stays at `panelSize` until the caller changes it.
     */
    panelSize?: number;
    /** Called with each new size while resizing (px). */
    onResize?: (size: number) => void;
    /**
     * With it, a drag can go below `minSize`, and letting go there calls this (to close the panel).
     * Without it, a drag stops at `minSize`.
     */
    onCollapse?: () => void;
    /**
     * With it, a Panel with no zone keeps a thin handle at its edge: dragging it out calls this with
     * the size dragged to (to open the panel), and the drag carries on as a resize once the zone shows.
     */
    onExpand?: (size: number) => void;
    /** The edge handle's tooltip and accessible name, with `onExpand`. Default "Drag to open". */
    expandLabel?: string;
    /** The zone floats over the main area instead of taking space from it. */
    overlay?: boolean;
    /** The zone's element. Default by side: `top` `<header>`, `bottom` `<nav>`, `left` and `right` `<aside>`. */
    as?: PanelElement;
    /** Classes merged onto the zone. */
    panelClassName?: string;
    /** Classes merged onto the main area. */
    mainClassName?: string;
    /** Classes merged onto the Panel's root. */
    className?: string;
    /** The main area: the page, or another Panel. */
    children?: ReactNode;
};
```

```ts
export function Panel({
    side,
    panel,
    size,
    resizable = false,
    minSize = 180,
    maxSize: maxSizeProp,
    panelSize,
    onResize,
    onCollapse,
    onExpand,
    expandLabel = "Drag to open",
    overlay = false,
    as,
    panelClassName,
    mainClassName,
    className,
    children,
}: PanelProps)
```
A two-part flex: a panel zone on one `side` and the main area taking the rest. The base the navs
are built on (`OuterNavFull` is a `top` Panel, `InnerNavFull` a `left` one), and usable on its
own for trays (a terminal at the bottom, a chat on the right). It fills its parent like `Layout`.

- **No remounts:** the zone and the main area keep their places in the tree whatever the side
  (the side is a flex direction), so switching sides, the zone's element, or dropping the zone
  never remounts the main area and the page in it.
- **Resizing** (`resizable`): a handle on the zone's inner edge, VS Code style (a `left` or
  `right` zone on `lg` screens and up, a `top` or `bottom` one at every size). Drag it, or focus
  it and use the arrow keys (Home and End for the smallest and largest); double-click puts the
  size back to `size`. Between `minSize` and `maxSize` (default half the Panel). The Panel keeps
  the size itself unless the caller does (`panelSize` and `onResize`, to remember it).
- **Open and close by dragging** (a terminal pulled up from the bottom edge): `onExpand` leaves a
  handle at the edge while there's no zone, and `onCollapse` closes the zone when a drag lets go
  below `minSize`.
- **Overlay** (`overlay`): the zone floats over the main area, at its side.
- The main area is a plain `div` (a flex column, `relative`); the page's `Layout` is the `<main>`.

@param side - `"top"`, `"left"`, `"right"` or `"bottom"`
@param panel - The zone's content; none means no zone
@param size - The zone's size as a Tailwind class
@param resizable - Show a resize handle on `lg` screens and up
@param overlay - Float the zone over the main area
@param as - The zone's element, defaulting by side

@example
```tsx
<Panel side="bottom" size="h-48" resizable panel={<Terminal />}>
  <Layout mode="page">…</Layout>
</Panel>

// Opened and closed by dragging, its height kept by the app
<Panel side="bottom" resizable panel={open ? <Terminal /> : null}
  panelSize={height} onResize={setHeight} minSize={80}
  onExpand={(h) => { setHeight(h); setOpen(true); }} onCollapse={() => setOpen(false)}>
  …
</Panel>
```

## ui/scroll.tsx

```ts
type ScrollProps = React.HTMLAttributes<HTMLDivElement> & {
    axis?: "y" | "x" | "both";
    ref?: React.Ref<HTMLDivElement>;
};
```

```ts
export function Scroll({ axis = "y", className, ...props }: ScrollProps)
```
A region that scrolls inside a `page` Layout or inside a component (a table, a list in a card):
it takes the space left over in its flex parent (`flex-1 min-h-0 min-w-0`) and scrolls whatever
doesn't fit. Every ancestor up to the Layout must pass a bounded height down (`flex-1 min-h-0`,
not `h-full` or a bare wrapper), or the region grows to its content instead of scrolling.
For a whole page that scrolls, use `<Layout mode="vertical">` instead.

@example
```tsx
<Layout mode="page">
  <SearchHeader ... />
  <Scroll>
    <LongList />
  </Scroll>
</Layout>
```

## ui/sequence.tsx

```ts
type SequenceProps = {
    children: ReactNode;
    /** Drawn between items. Default: a muted chevron. */
    separator?: ReactNode;
    className?: string;
};
```

```ts
export function Sequence({ children, separator, className }: SequenceProps)
```
A row of items with a separator between each pair: the base of breadcrumbs (`ExplorerHeader`)
and steppers. Items are whatever you pass (text, buttons, `Anchor` links); separators are
hidden from screen readers.

@example
```tsx
<Sequence>
  <Anchor href="/org">Organization</Anchor>
  <Anchor href="/contacts">Contacts</Anchor>
  <span>Notes</span>
</Sequence>
<Sequence separator="/">{segments}</Sequence>
```
