import { lazy } from "react";

/**
 * The markdown editor for `NoteFull`, from `b-ui-tiful/note`. It loads on first render, so
 * importing it costs nothing until a note uses it. Needs `@mdxeditor/editor` installed (an
 * optional peer dependency of b-ui-tiful).
 *
 * @example
 * ```tsx
 * import { NoteFull } from "b-ui-tiful";
 * import { MarkdownEditor } from "b-ui-tiful/note";
 *
 * <NoteFull title="Notes" editor={MarkdownEditor} content={notes} updateContent={setNotes} />
 * ```
 */
export const MarkdownEditor = lazy(() => import("./note-editor").then((m) => ({ default: m.NoteEditor })));
