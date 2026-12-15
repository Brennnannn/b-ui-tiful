import { Suspense, useEffect } from 'react';
import type { ComponentType, LazyExoticComponent } from 'react';
import { Maximize, Minimize } from 'lucide-react';

/** What `NoteFull` passes to its `editor`. */
export type NoteEditorProps = {
    content: string;
    updateContent: (content: string) => void;
    readonly?: boolean;
    expanded?: boolean;
    /** Rendered in place of the editor when `content` cannot be parsed by it. */
    fallback: React.ReactNode;
};

/** An editor body for `NoteFull`, such as `MarkdownEditor` from `b-ui-tiful/note`. */
export type NoteEditorComponent = ComponentType<NoteEditorProps> | LazyExoticComponent<ComponentType<NoteEditorProps>>;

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

/**
 * Renders a note card with a title, textarea for content, and optional header icons.
 * When `readonly` is true the textarea is non-editable and styled with a muted background.
 * Pass an `editor` (e.g. `MarkdownEditor` from `b-ui-tiful/note`) to swap the textarea for it, and
 * `onToggleExpand` to let the note be maximized (Escape minimizes).
 *
 * @example
 * <NoteFull title="Session Notes" icons={[<NoteVisibleIcon key="v" />]} content={notes} updateContent={setNotes} />
 * <NoteFull title="Session Notes" editor={MarkdownEditor} expanded={open} onToggleExpand={() => setOpen(!open)} content={notes} updateContent={setNotes} />
 */
export function NoteFull({
    title,
    icons,
    readonly,
    editor: Editor,
    expanded = false,
    onToggleExpand,
    content,
    updateContent,
}: NoteFullProps) {
    useEffect(() => {
        if (!expanded || !onToggleExpand) return;
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key !== 'Escape') return;
            // Escape inside an editor popup (link dialog, menus) only closes that popup.
            if (e.target instanceof Element && e.target.closest('.mdxeditor-popup-container')) return;
            onToggleExpand();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [expanded, onToggleExpand]);

    const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        updateContent(e.target.value);
    };

    const sizing = expanded ? 'flex-1 min-h-0' : 'min-h-[100px]';

    const textarea = (
        <textarea
            value={content}
            onChange={handleContentChange}
            readOnly={readonly}
            placeholder={readonly ? '' : 'Enter your note content here...'}
            className={`w-full ${sizing} p-2 border rounded-md transition-colors focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/30 ${readonly ? 'bg-hover-1 text-text-muted cursor-default' : 'bg-background'
                }`}
        />
    );

    return (
        <div className={`bg-surface p-(--card-pad) rounded-lg shadow border w-full ${expanded ? 'flex flex-col h-full min-h-0' : ''}`}>
            <div className="flex justify-between items-start mb-2">
                <h4 className="text-lg font-medium">{title}</h4>
                {((icons && icons.length > 0) || onToggleExpand) && (
                    <div className="flex gap-2 items-center">
                        {icons}
                        {onToggleExpand && (
                            <button
                                type="button"
                                title={expanded ? 'Minimize' : 'Maximize'}
                                aria-label={expanded ? 'Minimize note' : 'Maximize note'}
                                onClick={onToggleExpand}
                                className="cursor-pointer"
                            >
                                {expanded ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}
                            </button>
                        )}
                    </div>
                )}
            </div>
            {Editor ? (
                <Suspense fallback={<div className={`w-full ${sizing} rounded-md bg-hover-1 animate-pulse`} />}>
                    <Editor
                        content={content}
                        updateContent={updateContent}
                        readonly={readonly}
                        expanded={expanded}
                        fallback={textarea}
                    />
                </Suspense>
            ) : textarea}
        </div>
    );
}
