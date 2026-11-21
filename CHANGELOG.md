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
