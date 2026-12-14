# b-ui-tiful

React 19 + Tailwind CSS 4 components: frames and scroll regions, typed forms with validators, query headers and result tables, calendars, nav data, notes and tags, and auth pages.

Formerly `@bear-behavior/ui`. Version 2.4.0 is the same API as `@bear-behavior/ui` 2.4.0; see [CHANGELOG.md](CHANGELOG.md).

## Install

```sh
pnpm add b-ui-tiful
```

Peer dependencies: `react` and `react-dom` ^19.2, `react-router-dom` ^7.

## Styling

Components are styled with Tailwind utility classes and ship no stylesheet of their own (the note editor's CSS loads with it). Your app's Tailwind build must scan the package, and your theme must define the color tokens the classes use.

```css
@import "tailwindcss";
@source "../node_modules/b-ui-tiful";

@theme {
  --color-primary: #0353a4;
  --color-secondary: #ffb800;
  --color-background: var(--background);
  --color-surface: var(--surface);
  --color-hover-1: var(--hover-1);
  --color-hover-2: var(--hover-2);
  --color-hover-3: var(--hover-3);
  --color-text: var(--text);
  --color-text-muted: var(--text-muted);
  --color-trim: var(--trim);
  --color-error: #dc2626;
  --color-warning: #d97706;
  --color-success: #16a34a;
}
```

## Use

```tsx
import { Button, Card, Frame } from "b-ui-tiful";

export function Example() {
  return (
    <Frame mode="flow">
      <Card>
        <Button onClick={() => alert("hi")}>Hello</Button>
      </Card>
    </Frame>
  );
}
```

## Develop

```sh
pnpm install
pnpm check-types
pnpm lint
pnpm build
```

`index.ts` is a barrel of `export * from './…'` lines only, one per component file. Keep it that way: consumers that serve the package per file depend on it.
