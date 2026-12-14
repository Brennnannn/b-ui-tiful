# b-ui-tiful

React 19 + Tailwind CSS 4 components: frames and scroll regions, typed forms with validators, query headers and result tables, calendars, nav data, notes and tags, and auth pages.

Formerly `@bear-behavior/ui`. Version 2.4.0 is the same API as `@bear-behavior/ui` 2.4.0; see [CHANGELOG.md](CHANGELOG.md).

## Install

```sh
pnpm add b-ui-tiful
```

Peer dependencies: `react` and `react-dom` ^19.2, `react-router-dom` ^7.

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
