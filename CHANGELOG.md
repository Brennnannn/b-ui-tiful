## [2.0.0] - 2026-10-08

**Breaking:**
- `ProfileCardFull` no longer takes `tags`, `showTags` or `role`. Pass what goes under the
  name as `children` (a role line, tags, an integration's slot). The name row has a fixed
  height and the card grows vertically with its children, never horizontally; the picture
  stays top-aligned beside the name.
- The navigation components moved out of `ui`: `HorizontalNav`, `HorizontalNavItem`,
  `NavItem`/`NavItemProps`, `SubNav`, `SubNavItem` and `SubNavMenu` are removed. The nav
  data types `NavItemData`, `navNode`, `navLink` and `navAction` remain.
- `useHeaderBump` and `getTailwindBreakpoints` are removed. Use `headerBumpCtx()` and
  `screenSizeCtx()`/`useScreenSize()`, comparing against the new `SIZE` tiers.
- Peer dependencies: `react-router-dom` is now `^7.0.0` (was `^6.22.2`), and
  `@supabase/supabase-js` is no longer a peer.

Added:
- `NoteFull` takes `markdown` for a markdown editor in place of the textarea, and
  `expanded`/`onToggleExpand` to maximize a note (Escape minimizes). The editor and its CSS
  load lazily.
- `ProvideCode`, and exported props types for `Card`, `ActivityCard`, `AdjustmentCard`,
  `EventCard` and `ScheduleItemCard`.

Integration slots load `ui` through Bear's import map, so a slot shares the app's copy of
`ui` and its peers.

## [1.0.1] - 2026-07-29

Dependencies should be external now. Import resolution patched. Linting
complete. Prototye-ledger removed.

## [1.0.0] - 2026-07-28

Initial release.
