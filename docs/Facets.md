# Facets

Generated from the source's JSDoc by `scripts/docs.mjs`. Don't edit by hand.

## Facets/misc/note.tsx

```ts
export type NoteEditorProps = {
    content: string;
    updateContent: (content: string) => void;
    readonly?: boolean;
    expanded?: boolean;
    /** Rendered in place of the editor when `content` cannot be parsed by it. */
    fallback: React.ReactNode;
};
```
What `NoteFull` passes to its `editor`.

```ts
export type NoteEditorComponent = ComponentType<NoteEditorProps> | LazyExoticComponent<ComponentType<NoteEditorProps>>;
```
An editor body for `NoteFull`, such as `MarkdownEditor` from `b-ui-tiful/note`.

```ts
type NoteFullProps = {
    title: string;
    icons?: React.ReactNode[];
    readonly?: boolean;
    /**
     * Edits `content` with this instead of the plain textarea. `MarkdownEditor` from
     * `b-ui-tiful/note` is the markdown one; it loads on first render.
     */
    editor?: NoteEditorComponent;
    /** Fills the parent's height; with `MarkdownEditor`, also shows the formatting toolbar when editable. */
    expanded?: boolean;
    /** Supplying this adds the maximize/minimize icon; the parent owns `expanded` and the surrounding layout. */
    onToggleExpand?: () => void;
    content: string;
    updateContent: (content: string) => void;
}
```

```ts
export function NoteFull({
    title,
    icons,
    readonly,
    editor: Editor,
    expanded = false,
    onToggleExpand,
    content,
    updateContent,
}: NoteFullProps)
```
Renders a note card with a title, textarea for content, and optional header icons.
When `readonly` is true the textarea is non-editable and styled with a muted background.
Pass an `editor` (e.g. `MarkdownEditor` from `b-ui-tiful/note`) to swap the textarea for it, and
`onToggleExpand` to let the note be maximized (Escape minimizes).

@example
<NoteFull title="Session Notes" icons={[<NoteVisibleIcon key="v" />]} content={notes} updateContent={setNotes} />
<NoteFull title="Session Notes" editor={MarkdownEditor} expanded={open} onToggleExpand={() => setOpen(!open)} content={notes} updateContent={setNotes} />

## Facets/misc/tag.tsx

```ts
interface TagFullProps {
    text?: string;
    color?: string | null;
    children?: React.ReactNode;
}
```
Renders a rounded pill tag from explicit text and color props (no Supabase fetch).
When `color` is a 7-character hex string, the background is set to the color at 12% opacity
while the text uses the full color. Shows a loading-style skeleton when `text` is omitted.

@param {string} [text] - Display text; omitting renders a skeleton placeholder
@param {string | null} [color] - Hex color string (e.g. `"#e53935"`) for background tint and text
@param {React.ReactNode} [children] - Optional content appended after the tag text (e.g. a remove icon)

@example
```tsx
<TagFull text="High Priority" color="#e53935" />
<TagFull text="VIP" color="#1565c0"><X className="h-3 w-3" /></TagFull>
```

```ts
export function TagFull({ text, color, children }: TagFullProps)
```

## Facets/User/profile-card.tsx

```ts
type ProfileCardFullProps = {
    firstName: string;
    lastName: string;
    imageReadOnly?: boolean;
    profileImage?: File | string | null;
    setProfileImage?: (file: File | string | null) => void;
    children?: React.ReactNode;
};
```

```ts
export function ProfileCardFull({
    firstName,
    lastName,
    imageReadOnly = false,
    profileImage,
    setProfileImage,
    children,
}: ProfileCardFullProps)
```
A profile card: the picture beside a fixed-height name row, with `children` under the name
(a role line, tags, an integration's slot). The card grows vertically with what's under the
name, never horizontally; the picture stays top-aligned beside the name.

@example
```tsx
<ProfileCardFull firstName="Ada" lastName="Lovelace">
  <span className="italic">client</span>
</ProfileCardFull>
```

## Facets/User/profile-picture.tsx

```ts
type ProfilePictureProps = {
    imageUrl: string | null | undefined;
    setImageUrl?: (url: string) => void;
    readonly?: boolean;
    size?: 'sm' | 'md' | 'lg';
};
```

```ts
export function ProfilePicture({
    imageUrl,
    setImageUrl,
    readonly = true,
    size = 'md',
}: ProfilePictureProps)
```

## Facets/misc/note-markdown.tsx (import from `b-ui-tiful/note`)

```ts
export const MarkdownEditor = lazy(() => import("./note-editor").then((m) => ({ default: m.NoteEditor })));
```
The markdown editor for `NoteFull`, from `b-ui-tiful/note`. It loads on first render, so
importing it costs nothing until a note uses it. Needs `@mdxeditor/editor` installed (an
optional peer dependency of b-ui-tiful).

@example
```tsx
import { NoteFull } from "b-ui-tiful";
import { MarkdownEditor } from "b-ui-tiful/note";

<NoteFull title="Notes" editor={MarkdownEditor} content={notes} updateContent={setNotes} />
```
