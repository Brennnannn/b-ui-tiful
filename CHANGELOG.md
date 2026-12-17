## [3.2.0] - 2026-12-17

New:
- `SliderField`: a choice between a few options as a segmented slider bound to a string field, with
  a primary highlight that slides to the selected one. Options take any content
  (`{ value, content, label? }`). Same height, border and focus ring as a `FormField`; a radio
  group for screen readers, with arrow keys, Home and End. `required` and `validation` work as on
  other fields.
- `Button` takes `formInline`: a blank line as tall as a field label above the button, so it lines
  up with the inputs in a row of fields (put the row in `items-start`).
- `FormWrapper` takes `validation`, rules by field path (`{ "billing.email": [required, email] }`)
  that run on every submit whether or not the field is rendered, for fields on a tab or page the
  user never opens. A rendered field runs them too as you type and shows `*` when they include
  `required`; a message for a field that isn't rendered is kept and shows when it renders.
- `FormWrapper` takes `onInvalid`, called with the failing paths when a submit is blocked (wrapper
  rules first), e.g. to open the tab that holds the first one.
- `theme.css` sets `--field-h` (2.25rem), the height every one-line form control shares.

Changed:
- `FormField` inputs and `SelectField` take the field height (`--field-h`, 2.25rem without
  theme.css) instead of growing from their text and padding. A textarea keeps its rows.
- `Button` is the field height in every scheme (was `py-2`: 42px bordered, 40px filled, and
  shorter inside smaller text). An `h-*` in `className` still sets its own height (the carousel's
  round buttons keep `h-8`); a button that wraps to two lines needs `h-auto py-2`.
- `SearchHeader`'s box is the field height too, so it matches its Search button.

Fixed:
- A field that React reuses for another path (switching tabs renders a different `FormField` in the
  same place) now checks the new path on submit. Before, the wrapper kept checking the old path
  with the new field's rules, and the new path wasn't checked at all.

## [3.1.0] - 2026-12-15

New:
- `Panel` takes `panelSize` and `onResize` (the caller keeps the size, to remember it or open at
  it), `maxSize` (default still half the Panel), `onCollapse` (a drag let go below `minSize` calls
  it, to close the zone) and `onExpand` with `expandLabel` (with no zone, a thin handle at the edge:
  dragging it out calls `onExpand` with the size, and the same drag carries on as a resize). For a
  terminal pulled up from the bottom of the window.
- `AlertHandler` takes `footer` (under the stack while the pointer is over it or focus is in it,
  e.g. Clear all) and `paused` (holds every alert's time). `clearAlerts()` removes every alert.
- `SearchHeader` without `onSearch` is a live filter: just the box (`type="search"`), no button
  and no search on mount; the caller filters on `searchQuery`. It also takes `className`.

Changed:
- `theme.css` follows `data-theme` on `<html>`, like the note editor: `"dark"` or `"light"` picks
  one, anything else (or none) follows the OS. Tailwind's `dark:` variant follows the same rule,
  and `color-scheme` is set to match, so native controls and scrollbars match too.
- `theme.css` scrollbars are thin, with a clear track (`scrollbar-width: thin`).
- `Panel` resizes a `top` or `bottom` zone at every screen size (a `left` or `right` one still
  from `lg`). Drags follow the pointer on the window, so they survive the handle remounting.

## [3.0.0] - 2026-12-15

The first release as `b-ui-tiful` (was `@bear-behavior/ui` 2.4.0).

Breaking:
- `BearSizeProvider` is now `ScreenSizeProvider` (file `context/screen-context.ts`). No alias.
- `BearHeaderBumpProvider` and `useHeaderBumpCtx` are removed, and `ProfileCardFull` no longer
  shifts itself on phones. A nav's menu control now goes through `LayoutMenuProvider`, and
  `Layout` draws it beside the page's new `header` prop in a real row: pass the page header as
  `<Layout header={…}>` and drop the `ml-14` / `useHeaderBumpCtx` code.
- The `validator` type is now `Validator`. The `validator({ value, conditions })` function keeps its name.
- Removed; they move to Bear's own UI package: `ListCard`, `SequenceItem`,
  `NoteIcon`/`buildIcon`/`NoteIconActionProps`, `ActivityCard`, `AdjustmentCard`, `EventCard`,
  `ScheduleItemCard` (and their `…Props`/`…RenderVars`), `TextLogoSVG`, `IconLogoSVG`, `PrivacyFooter`.
- `react-router-dom` is no longer a peer dependency, and `@marsidev/react-turnstile` is no longer a
  dependency. Package links are plain `<a>` unless the app sets `NavProvider` (or
  `RouterNavProvider` from `b-ui-tiful/react-router`).
- Auth pages: `captchaSiteKey` is gone; the captcha, logo, footer and link paths come from
  `AuthProvider`. With no provider there is no logo, footer or captcha.
- The markdown editor has its own import path. `NoteFull`'s `markdown` prop is replaced by
  `editor`: `import { MarkdownEditor } from "b-ui-tiful/note"`, then `<NoteFull editor={MarkdownEditor} />`.
  `@mdxeditor/editor` is now an optional peer dependency: install it only if you use `b-ui-tiful/note`.
- `Sequence` is now a generic row: `children` with a `separator` (default a chevron). It no longer
  takes `items` or renders router links.
- `ExplorerHeader` takes `items: NavItemData[]` (the trail, root first) instead of `path`/`setPath`.
  For a `PathItem` tree kept in state, pass `items={pathItems(path, setPath)}`. With links, the current
  segment comes from the URL; segments after it are hidden. At the root it shows its home button
  instead of "No path selected".
- `Layout` takes `header` (a row above the content, outside the scroll box in every mode) and
  `menu` (defaults to `LayoutMenuProvider`'s; `null` hides it). `className` and `ref` go on the
  content box (`[data-layout]`), which now always sits inside a root element.
- `Layout`'s root is `<main>` by default, the page's main landmark; `as="div"` (or `"section"`) for a
  Layout that isn't the page content (a side tray). Don't put the page in another `<main>`.
- `Frame` is replaced by `Layout` (no alias). `FrameMode`, `FrameContext` and `format` are gone.
  `Layout` always fills its parent and takes `mode`: `page` (was `fit`: bounded, nothing scrolls,
  clips), `vertical` (was `flow`: the layout scrolls vertically) or `horizontal` (scrolls sideways,
  children in a row; replaces `fit` + `<Scroll axis="x">`). Padding is on every side and inside the
  scroll box. `format="centered"`'s max-width column is now the child's job (`max-w-2xl mx-auto`);
  `mobile-nav` moves to the nav rework. Don't nest Layouts; use `Scroll` inside one.
- `theme.css`: a Layout's direct children default to `flex-shrink: 0; min-height: 0; min-width: 0`
  (zero specificity, so the child's own utilities win). Fill with `flex-1`, not `h-full`.
- `Card` has padding by default (`--card-pad`). Pass `p-0` for edge-to-edge content, or your own
  `p-*`. `TableResults` cells, `FormArray` items and `NoteFull` use `--card-pad` too (table cells
  were 24px on every screen).
- Auth pages and `ErrorPage` are page content, not whole pages: render them inside the app's
  `<Layout mode="vertical">` (it scrolls when the form is taller than the screen). The auth pages
  no longer set `h-screen`, the background or their own page padding (was 64px on every screen,
  which squeezed the form on phones); they keep 64px on top from `lg`. The form card uses `--card-pad`.
- Form fields: `validation` no longer marks a field required. Use `required` (it checks for a value
  and shows the `*`); `validation={required}` still marks it, so existing call sites keep their `*`.
  Fields' `id`s are generated (`useId`) instead of the field name, which is now the `name`
  attribute; select fields by label, not `#fieldName`.
- Auth pages: sign-up's email and password are now required (they showed `*` but accepted empty
  values).
- Paging: `SearchPagination` takes `total`, `page` (from 0), optional `pageSize` (default 10) and
  `onPageChange({ page, pageSize, from, to })` instead of `range`/`setRange`. It no longer jumps to
  the first page when `total` changes; call `usePagination().reset()` on a new search.
  `TableResults` takes `page` and `pageSize` instead of `range` and slices only when `pageSize` is set.

New:
- Alerts: `AlertFull` (a box on `Card` with a border in the tone's colour, any content) and `Alert`
  (icon, optional `title`, body, optional `actions`), tones `warning`, `error`, `info`, `success`.
- `AlertHandler`, `fireAlert`, `dismissAlert`, `useAlertDismiss`: mount `<AlertHandler />` once and
  `fireAlert(<Alert … />)` from anywhere shows it in a corner stack (3 at a time, the rest queued;
  each times out after `duration`, paused on hover or a hidden window).
- `CheckboxField`, and `useArrayFieldPath` for fields inside a `FormArray` item.
- Nav items take `id`, `active`, `rename`, `remove`, and a node takes `onClick`. Drag helpers:
  `NavMove`, `NavDropPlace`, `findNavItem`, `resolveNavDrop`, `applyNavMove`.
- `ExplorerHeader` takes a `separator` (default `/`) and renders through `Sequence`; its home
  button now sits in the row instead of over the padding.
- `NavProvider`, `Anchor`, `LinkComponent`, `LinkComponentProps`, `useNavLocation`, `useNavGo`:
  router-free links and location. `b-ui-tiful/react-router` exports `RouterNavProvider` and
  `RouterLink` for React Router 7 (`react-router-dom` is an optional peer).
- Navs: `OuterNavFull`/`OuterNav` (main bar: logo, item groups, center, right; below `sm` a bottom
  tab bar or a menu) and `InnerNavFull`/`InnerNav` (sidebar: title, item tree, side actions; docked
  from `lg`, a rail with an overlay from `sm`, a drawer from the page's header row below `sm`;
  drag and drop with `onMove`). Both highlight the current item from the URL (`matchNavItems`,
  `resolveNavLink`; link items take `end`), and relative links resolve against the link the nav
  around them matched (`useNavBase`). `MenuToggle`.
- Page hooks: `useInnerNavActions`, `useInnerNavLinks`, `useOuterNavCenter`.
- `Panel`: a panel zone on one side (`top`/`left`/`right`/`bottom`) beside the main area, with
  `resizable` (`lg` and up), `overlay` and a landmark element by side; the navs are built on it.
- `Stepper` and `useSequenceStatus` (`sequenceStatus`): the step row on the same core as
  `ExplorerHeader`; `pathItems` turns a `PathItem` into breadcrumb items. `useScreenTier`.
- `AuthProvider`, `useAuthConfig`, `AuthConfig`, `AuthPaths`, `CaptchaRender`.
- Spacing tokens in `theme.css` that scale with the screen. Tune `--layout-pad-base`/`-sm`/`-lg`
  (8, 16, 24px) and `--card-pad-base`/`-sm`/`-lg` (12, 16, 20px); components read the live
  `--layout-pad` and `--card-pad`, so one `p-*` class on an element replaces all three sizes.
- `Card` takes `scroll` (`true`/`"y"`, `"x"`, `"both"`; default off): the card itself scrolls, with
  its padding inside, so the scrollbar sits at its edge. It needs a bounded height.
- Fields take `required` (`FormField`, `SelectField`, `CheckboxField`; `CheckboxField` also takes
  `validation` and `info`). `FormWrapper` takes `onChange(form)`. New validator `numberRange(min, max)`.
- `docs/` ships with the package: the public API extracted from the source's JSDoc, one markdown
  file per folder plus an index and setup guide (`docs/README.md`), for agents to read instead of
  the source. `pnpm run docs` regenerates it; `prepublishOnly` fails when it's stale.
- `theme.css` utilities `stack`, `row` and `center`: opt-in flex shortcuts for the app's own
  containers (`flex flex-col gap-2`, `flex flex-row items-center gap-2`, `flex items-center
  justify-center`). Plain utilities beside them override their parts (`stack gap-4`). Nothing is
  flex by default.
- Tests: `pnpm test` (vitest + Testing Library). `prepublishOnly` runs check-types, lint, test, build.
- `usePagination(pageSize)`, `pageRange`, `lastPage`, `PageChange`, `DEFAULT_PAGE_SIZE`: server
  paging fetches `.range(from, to)` from the change and passes back the rows and the count.
- `b-ui-tiful/note` entry with `MarkdownEditor`; `NoteEditorProps` and `NoteEditorComponent` types
  for custom editors.

Changed:
- A field removed from a form drops its validator, so it can't block submit.
- `FormArray` fills to `minimumItems` once under strict mode.
- The note editor's dark mode follows `data-theme="dark"|"light"` on `<html>`, else the OS setting.
- `theme.css` sets the page's text color (`html { color: var(--color-text) }`), so text follows
  the theme, dark mode included, without `text-text` on each element. Elements with their own
  color class are unaffected.
- `theme.css` colors every scrollbar from the theme (`scrollbar-color`: a `--trim` thumb on a
  `--background` track), so dark mode no longer shows the browser's light scrollbars. Set
  `scrollbar-color` on an element to override it there.
- `FormWrapper`'s `<form>` is `noValidate`, so the browser's own bubble never runs alongside the
  package's validation.
- A field showing an error (after a failed submit) re-checks as you type, instead of only after you
  leave it.
- Accessibility: fields set `aria-required`, `aria-invalid` and `aria-describedby` (the `info` text and the error),
  errors are a polite live region, the `*` is hidden from screen readers, and the `info` icon is a
  focusable button. Clickable `TableRow`s are in the tab order and run on Enter or Space.
  `ExplorerHeader` is a `nav` with `aria-current` on the current segment. The calendar's month
  arrows and `SearchHeader`'s input have labels.
- Focus: `theme.css` gives every control one keyboard-focus outline in the primary color; text
  fields (inputs, selects, the search box, the note textarea) use a primary border and soft ring
  instead of the browser's outline.
- `SearchPagination` shows "from - to of total", moves to the last page when rows disappear under the
  current one, and its arrow buttons have labels.
- Auth pages render their error line only when there is one, as a live region (`role="alert"`).
  `ErrorPage` is an error `Alert` titled "Oops!" with the Return button as its action.
- `Button`'s `primary` and `anti` schemes use white text in both themes (was the background
  color in light mode, which read dark-on-dark).
- `Carousel` is focusable (named "Carousel" unless given `aria-label`), its arrow keys follow
  `orientation` (up/down when vertical), and arrow keys typed in a text field inside a slide no
  longer change the slide.
- `ProfilePicture`: when editable it's a real button ("Change profile picture") that works from
  the keyboard, with the file input beside it; the read-only picture no longer carries a stray
  `aria-label`. Tests run axe over the main components (contrast excepted: jsdom has no colours).
- `NoteFull`'s maximize toggle and `ProvideCode`'s "Sign out" are real `<button>`s.

## [2.4.0] - 2026-11-20

Breaking:
- `Frame` requires `mode: "fit" | "flow"`. `fit` keeps the old behavior (bounded, clips);
  `flow` makes the frame scroll vertically.
- `HorizontalScroller` and `Frame format="horizontal"` are removed, along with their wheel
  hijacking. Use `<Scroll axis="x">` inside a `fit` frame; side-scrolling is native (touch,
  trackpad, Shift+wheel, the scrollbar).
- `FormWrapper`'s `<form>` is layout-transparent (`display: contents`) unless given a
  `className` with a display utility.

New:
- `Scroll`: a scroll region (`flex-1 min-h-0 min-w-0`) with a declared `axis` (`y`, `x` or
  `both`). `TableResults` and `ListCard` scroll through it.

## [2.3.0] - 2026-11-12

- New `PriorityList` (with `adjustPriority`): a reorderable list with "+" rows, optionally
  picking the item to move by clicking it.
- `HorizontalScroller` lets a wheel through to a vertically scrollable child with room left.
- `FormField` takes `visible` for `type="password"`: a show/hide button. The auth forms keep
  their fields after a failed submit.
- Colors moved to theme tokens (note, tag, foreground-focus and others).

## [2.2.0] - 2026-10-20

- `SignIn`, `SignUp` and `ForgotPassword` take an optional `captchaSiteKey`. When set they render a
  Cloudflare Turnstile challenge (`@marsidev/react-turnstile`), refuse to submit without a token, and
  pass it to `onSubmit` as a second argument; the token resets after every attempt. Without it the
  forms behave as before.

## [2.1.0] - 2026-10-18

- New `Disclosure`: a collapsible section with a title row and a rotating chevron, built on
  native `<details>`/`<summary>`. Uncontrolled by default (`defaultOpen`), or controlled with
  `open`/`onOpenChange`.

## [2.0.0] - 2026-10-15

**Breaking:**
- `ProfileCardFull` no longer takes `tags`, `showTags` or `role`. Pass what goes under the
  name as `children` (a role line, tags, an integration's slot). The name row has a fixed
  height and the card grows vertically with its children, never horizontally; the picture
  stays top-aligned beside the name.
- The navigation components moved out of `ui`: `HorizontalNav`, `HorizontalNavItem`,
  `NavItem`/`NavItemProps`, `SubNav`, `SubNavItem` and `SubNavMenu` are removed. The nav
  data types `NavItemData`, `navNode`, `navLink` and `navAction` remain.
- `useHeaderBump` and `getTailwindBreakpoints` are removed. Read the context with
  `useHeaderBumpCtx()` and `useScreenSizeCtx()`, comparing against the new `SIZE` tiers;
  `useScreenSize()` measures the window for `BearSizeProvider`. (The readers are named
  `use…` so the React hooks lint rules check their call sites.)
- Forms are typed by the form's fields type. `FormFullContext` is no longer exported: read the
  form with `useFormFull<TForm>()`, passing the type the `FormWrapper` was given (so
  `useContext(FormFullContext)!` becomes `useFormFull<ClientFields>()`, and `form as X` casts go
  away). `form` is `TForm`, and `getFormField`/`setFormField`/`insertArrayItem` check the path
  and value against it (`Path<TForm>`/`PathValue<TForm, P>`, array indexes included, e.g.
  `notes.${number}.content`). `useFormFull` throws outside a `FormWrapper` instead of returning
  `null`. `FieldPath` is replaced by `Path`. The generic constraints on `FormWrapper`,
  `FormField`, `TitleField`, `SelectField` and `FormArray` are now `object` (were
  `Record<string, any>`), and `FormAction` values are `unknown`.
- Peer dependencies: `react-router-dom` is now `^7.0.0` (was `^6.22.2`), and
  `@supabase/supabase-js` is no longer a peer.

Added:
- `NoteFull` takes `markdown` for a markdown editor in place of the textarea, and
  `expanded`/`onToggleExpand` to maximize a note (Escape minimizes). The editor and its CSS
  load lazily.
- `ProvideCode`, and exported props types for `Card`, `ActivityCard`, `AdjustmentCard`,
  `EventCard` and `ScheduleItemCard`.

Fixed:
- `FormField` treats a `null`/missing value as empty. Before, a `null` field left the input
  uncontrolled, so it kept showing the previous form's text after a reset (for example a
  schedule's description after opening "new").

Integration slots load `ui` through Bear's import map, so a slot shares the app's copy of
`ui` and its peers.

## [1.0.1] - 2026-07-29

Dependencies should be external now. Import resolution patched. Linting
complete. Prototye-ledger removed.

## [1.0.0] - 2026-07-28

Initial release.
