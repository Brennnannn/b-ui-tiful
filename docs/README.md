# b-ui-tiful: guide for agents

React 19 + Tailwind CSS 4 components. This folder is the package's API, extracted from the
source's JSDoc: this file covers setup and the conventions that cut across components, and the
index at the bottom lists one file per source folder with everything it exports. Read only the
files a task needs. When an entry's docs aren't enough, the source ships beside them
(`node_modules/b-ui-tiful/<folder>/<file>.tsx`).

Prefer these components over native elements or new ones when they cover the case.

## Install

```sh
pnpm add b-ui-tiful
```

Peer dependencies: `react` and `react-dom` ^19.2. No router is required. `@mdxeditor/editor` ^4.3 is an optional peer, needed only for `b-ui-tiful/note`.

## Alerts

`Alert` is a message with an icon, an optional `title` and optional `actions`; `AlertFull` is the plain toned box under it. To show them in a corner stack, mount `<AlertHandler />` once, high in the app, then fire from anywhere:

```tsx
import { Alert, AlertHandler, fireAlert } from "b-ui-tiful";

<App />
<AlertHandler />

fireAlert(<Alert tone="success" title="Saved" />);                 // goes after 5 s
fireAlert(<Alert tone="error" title="Couldn't save">{msg}</Alert>, { duration: 0 }); // stays until dismissed
```

## Markdown notes

`NoteFull` is a plain-text note unless you give it an editor. The markdown one has its own import path, so apps that don't use it never install or bundle it:

```tsx
import { NoteFull } from "b-ui-tiful";
import { MarkdownEditor } from "b-ui-tiful/note"; // needs @mdxeditor/editor installed

<NoteFull title="Notes" editor={MarkdownEditor} content={notes} updateContent={setNotes} />
```

`MarkdownEditor` loads on first render.

## Links, routing and auth pages

The package doesn't depend on a router. Without one, its links are plain `<a>` elements and the navs
read `window.location`. With React Router, mount the ready-made adapter once, inside the router:

```tsx
import { RouterNavProvider } from "b-ui-tiful/react-router";

<BrowserRouter>
  <RouterNavProvider>
    <App />
  </RouterNavProvider>
</BrowserRouter>
```

Any other router: `NavProvider` with its link component (taking `href`), a `useLocation` hook
returning `{ pathname, hash }`, and optionally a `useNavigate` hook.

## Navs

`OuterNavFull` is the app's main bar around everything; `InnerNavFull` is a sidebar around the pages
under a section. Both take `NavItemData` (`navLink`, `navAction`, `navNode`), highlight the current
item from the URL, and handle every screen size (phones: the bar moves to the bottom, or a menu with
`mobile="menu"`; the sidebar becomes a drawer opened from the page's header row, so pages use
`<Layout header={…}>`).

```tsx
<OuterNavFull logo={<Anchor href="/"><Logo /></Anchor>} navItems={[[navLink({ link: "/admin", label: "Admin", icon: <Shield /> })]]}>
  <Routes>
    <Route path="/admin/*" element={
      <InnerNavFull name="Admin" navItems={[navLink({ link: "clients", label: "Clients" })]}>
        <Outlet />
      </InnerNavFull>
    } />
  </Routes>
</OuterNavFull>
```

Links follow React Router's rule: `/x` is absolute, `x` is relative to the link the nav around it
matched (`clients` above is `/admin/clients`). Pages add to their navs with `useInnerNavActions`
(buttons under the sidebar), `useInnerNavLinks` (links under the current item) and
`useOuterNavCenter` (the bar's middle). `Panel` is the two-part layout under both navs, also for trays.
Breadcrumbs (`ExplorerHeader`) and steppers (`Stepper`) take the same items.

The auth pages (`SignIn`, `SignUp`, `ForgotPassword`, `ResetPassword`, `ProvideCode`) take only their handlers. Set the logo, footer, link paths and an optional captcha once with `AuthProvider`. They and `ErrorPage` are page content, not whole pages: put them in the app's `<Layout mode="vertical">`.

## Page layout

Every page or pane renders one `Layout` at its root. It fills its parent, and `mode` says what
happens when the content doesn't fit:

- `page`: the space you see is the space you get. Nothing scrolls; a child that should fill what's
  left takes `flex-1`, or is a `Scroll` (which scrolls its own content), like `TableResults`.
- `vertical`: the layout scrolls vertically, with its padding inside the scroll box.
- `horizontal`: children in a row; the layout scrolls sideways.

```tsx
<Layout mode="page">
  <SearchHeader … />
  <TableResults headers={["Name"]}>{rows}</TableResults>
</Layout>
```

Fill with `flex-1`, not `h-full`: `h-full` next to a sibling is taller than the layout and gets
cut off. Don't nest Layouts.

Spacing scales with the screen through two tokens in `theme.css`: `--layout-pad` (a Layout's edge:
8, 16, 24px) and `--card-pad` (inside a `Card`, table cells, form array items: 12, 16, 20px). Tune
them by overriding `--layout-pad-base`/`-sm`/`-lg` and `--card-pad-base`/`-sm`/`-lg`. Use them in
your own components as `p-(--card-pad)`. Controls (buttons, inputs, tags, alerts) keep fixed padding.

`theme.css` also sets the page's text color and makes a plain `border` use the trim color, so
`text-text` and `border-trim` aren't needed on elements. A `Card` that should scroll takes
`scroll` (it needs a bounded height, e.g. `flex-1` in a page or `max-h-64`).

Nothing is flex by default. For the app's own containers, `theme.css` adds three shortcut
utilities: `stack` (`flex flex-col gap-2`), `row` (`flex flex-row items-center gap-2`) and
`center` (`flex items-center justify-center`). A plain utility beside one overrides its part:
`stack gap-4`, `row items-start`, `row flex-wrap`. They exist only when the app imports `theme.css`.

## Forms

```tsx
<FormWrapper initial={{ email: "", seconds: "30" }} onSubmit={save} onChange={autosave}>
  <FormField fieldName="email" label="Email" type="email" required validation={email} />
  <FormField fieldName="seconds" label="Auto-off" inputMode="numeric"
    validation={numberRange(1, 600)} info="Seconds, 1 to 600" />
  <Button type="submit">Save</Button>
</FormWrapper>
```

- `required` checks for a value and marks the label with `*`. `validation` adds other checks and
  doesn't mark the field.
- `info` is the field's help text: an icon beside the label with the text as a tooltip, which
  screen readers read with the input. There's no always-visible help line; write one yourself
  under the field if a screen needs it.
- Validation runs after a field is first left, then as you type; a field showing an error re-checks
  as you type.
- The form is `noValidate`: the package's validators are the only checks. Don't rely on HTML
  `min`/`max`/`pattern`; use a validator (`numberRange`, `matchesPattern`, your own function).
- `onChange` gets the whole form after each change, for saving as you type.

## Paging results

`SearchPagination` draws the controls and reports the page to show; the app holds the rows.
`usePagination` keeps the page.

```tsx
const pager = usePagination(25);

// Server paging: fetch one page and the total
const load = async ({ from, to }: PageChange) => {
  const { data, count } = await supabase.from("clients").select("*", { count: "exact" }).range(from, to);
  setRows(data ?? []);
  setTotal(count ?? 0);
};

<TableResults headers={["Name"]}>{rows.map(/* TableRow */)}</TableResults>
<SearchPagination
  total={total}
  page={pager.page}
  pageSize={pager.pageSize}
  onPageChange={(change) => { pager.setPage(change.page); void load(change); }}
/>
```

For client paging, keep every row and pass `page={pager.page} pageSize={pager.pageSize}` to
`TableResults` as well. On a new search, call `pager.reset()`.

## Styling

Components are styled with Tailwind CSS 4 utility classes built on a set of color tokens. Import the theme after Tailwind in your app's CSS:

```css
@import "tailwindcss";
@import "b-ui-tiful/theme.css";
```

That one import points Tailwind at the package's components (so their classes are generated) and sets default light and dark values for every token. To retheme, override the variables after it:

```css
:root {
  --background: #ffffff;
  --surface: #f2f3f5;
  --text: #1c1d21;
  --text-muted: #6b6f7a;
  --trim: rgb(0 0 0 / 0.1);
}

@theme {
  --color-primary: #2f6fed;
}
```

Tokens: `primary`, `secondary`, `background`, `surface`, `hover-1`, `hover-2`, `hover-3`, `text`, `text-muted`, `trim`, `error`, `warning`, `success`. The note editor's own stylesheet is imported by the component and loads with it.

## Use

```tsx
import { Button, Card, Layout } from "b-ui-tiful";

export function Example() {
  return (
    <Layout mode="vertical">
      <Card>
        <Button onClick={() => alert("hi")}>Hello</Button>
      </Card>
    </Layout>
  );
}
```

## Develop (working on the package itself)

```sh
pnpm install
pnpm check-types
pnpm lint
pnpm test        # vitest + Testing Library in jsdom; pnpm test:watch while working
pnpm build
```

Tests live in `test/` (outside the published folders). `prepublishOnly` runs all four.

`index.ts` is a barrel of `export * from './…'` lines only, one per component file (package-internal helpers such as `Auth/use-captcha.tsx` and `Facets/misc/note-editor.tsx` stay out of it). `note.ts` is the same kind of barrel for the `b-ui-tiful/note` entry. Keep it that way: consumers that serve the package per file depend on it.

`docs/` is generated: run `pnpm run docs` after changing JSDoc, a signature or a props type.
`prepublishOnly` fails when it's out of date (`pnpm docs:check`).

## Index

One file per source folder. Read only the ones the task needs.

- [Auth.md](Auth.md): CaptchaRender, AuthPaths, AuthConfig, AuthProvider, useAuthConfig, SignIn, signUpFormShape, SignUp, ForgotPassword, ResetPassword, ProvideCode, ErrorPage
- [context.md](context.md): useScreenSize, ScreenSizeProvider, useScreenSizeCtx, useScreenTier
- [Facets.md](Facets.md): NoteEditorProps, NoteEditorComponent, NoteFull, TagFull, ProfileCardFull, ProfilePicture, MarkdownEditor
- [Forms.md](Forms.md): inputValue, FormField, TitleField, CheckboxField, SelectOption, SelectField, SliderOption, SliderField, FormArray, useArrayFieldPath, ArrayField, Path, PathValue, FormContextType, FormValidation, SetErrorParams, FormFullContextType, FormContext, FormAction, useFormFull, FormWrapper, Validator, validator, required, minLength, maxLength, hasSpecialChar, hasNumber, hasUpperCase, hasLowerCase, numberRange, matchesPattern, email, phone, url, eq, pastDate
- [Nav.md](Nav.md): LinkComponentProps, LinkComponent, NavLocation, NavConfig, NavProvider, useNavLocation, useNavGo, Anchor, NavItemData, navLink, navAction, navNode, NavMove, NavDropPlace, findNavItem, resolveNavDrop, applyNavMove, isExternalLink, resolveNavLink, NavMatch, matchNavItems, SequenceStatus, sequenceStatus, useNavBase, useInnerNavActions, useInnerNavLinks, useOuterNavCenter, MenuToggle, InnerNavDisplay, InnerNav, InnerNavFull, OuterNavVariant, OuterNav, OuterNavFull, useSequenceStatus, Stepper, RouterLink, RouterNavProvider
- [Query.md](Query.md): PathItem, tracePath, pathItems, ExplorerHeader, SearchHeader, TableResults, TableRow, DEFAULT_PAGE_SIZE, PageChange, pageRange, lastPage, usePagination, SearchPagination, PriorityList, adjustPriority
- [root.md](root.md): BREAKPOINTS, BreakpointKey, SIZE
- [Time.md](Time.md): CalendarDay, CalendarMonth, CalendarWeek
- [ui.md](ui.md): AlertTone, AlertFull, Alert, FireAlertOptions, fireAlert, dismissAlert, clearAlerts, useAlertDismiss, AlertHandler, Button, CardProps, Card, CarouselApi, Carousel, CarouselContent, CarouselItem, CarouselPrevious, CarouselNext, Disclosure, ForegroundFocus, LayoutMode, LayoutElement, LayoutMenuProvider, useLayoutMenu, Layout, PanelSide, PanelElement, Panel, Scroll, Sequence
