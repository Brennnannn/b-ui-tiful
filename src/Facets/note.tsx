import { useEffect, useState } from 'react';
import { NoteTemplate } from '@bear-behavior/types';
import { Eye, EyeOff, Lock, Unlock } from 'lucide-react';
import { useSupabase } from '../context/supabaseContext';

interface NoteFullProps {
    title: string;
    isClientVisible: boolean;
    isRequired: boolean;
    showStatus: boolean;
    readonly?: boolean
    content: string;
    updateContent: (content: string) => void;
}

/**
 * Renders a note card with a title, textarea for content, and optional visibility/required status icons.
 * When `readonly` is true the textarea is non-editable and styled with a muted background.
 *
 * @param {string} title - Heading shown at the top of the card
 * @param {boolean} isClientVisible - Controls the eye/eye-off status icon when `showStatus` is true
 * @param {boolean} isRequired - Controls the lock/unlock status icon when `showStatus` is true
 * @param {boolean} showStatus - Whether to render the visibility and required status icons
 * @param {boolean} [readonly] - When true, disables textarea editing
 * @param {string} content - Current note text
 * @param {(content: string) => void} updateContent - Called on each textarea change with the new text
 *
 * @example
 * ```tsx
 * <NoteFull
 *   title="Session Notes"
 *   isClientVisible={true}
 *   isRequired={false}
 *   showStatus
 *   content={notes}
 *   updateContent={setNotes}
 * />
 * ```
 */
export function NoteFull({
    title,
    isClientVisible,
    isRequired,
    showStatus,
    readonly,
    content,
    updateContent,
}: NoteFullProps) {

    const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        updateContent(e.target.value);
    };

    return (
        <div className="bg-surface p-4 rounded-lg shadow border border-trim w-full">
            <div className="flex justify-between items-start mb-2">
                <h4 className="text-lg text-text font-medium">{title}</h4>
                {showStatus && <Status isRequired={!!isRequired} clientVisible={!!isClientVisible} />}
            </div>
            <textarea
                value={content}
                onChange={handleContentChange}
                readOnly={readonly}
                placeholder={readonly ? '' : 'Enter your note content here...'}
                className={`w-full min-h-[100px] p-2 border rounded-md transition-colors focus:border-blue-500 focus:ring-2 focus:ring-blue-200 ${readonly ? 'bg-gray-100 text-text-muted cursor-default' : 'bg-background text-text'
                    }`}
            />
        </div>
    );
}

interface NoteProps {
    id?: string;
    templateID?: string;
    readonly?: boolean;
    showStatus?: boolean;
    content: string;
    updateContent: (content: string) => void;
}

/**
 * Fetches a note template (and optionally an existing note's content) from Supabase,
 * then renders a `NoteFull`. Shows a skeleton while loading.
 * Either `id` (existing note) or `templateID` must be supplied; providing neither renders nothing.
 *
 * @param {string} [id] - ID of an existing `client_notes` row; pre-fills content and resolves the template
 * @param {string} [templateID] - ID of a `note_templates` row used when creating a new note
 * @param {boolean} [readonly=false] - Passed through to `NoteFull` to disable editing
 * @param {boolean} [showStatus=false] - Whether to render visibility/required status icons
 * @param {string} content - Controlled note text
 * @param {(content: string) => void} updateContent - Called with the new text on change (or pre-fill from Supabase)
 *
 * @example
 * ```tsx
 * <Note templateID="template-123" content={text} updateContent={setText} />
 * <Note id="note-456" content={text} updateContent={setText} readonly showStatus />
 * ```
 */
export function Note({
    id,
    templateID,
    readonly = false,
    showStatus = false,
    content,
    updateContent
}: NoteProps) {

    const supabase = useSupabase();
    const [template, setTemplate] = useState<Partial<NoteTemplate> | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        (async () => {
            let templateLocal = templateID;
            if (!id && !templateID) return;
            if (id) {
                const { data: noteData, error: noteError } = await supabase
                    .from('client_notes')
                    .select('content, note_template_id')
                    .eq('id', id)
                    .single();
                if (noteError || !noteData) throw noteError;
                templateLocal = noteData.note_template_id;
                updateContent(noteData.content || '');
            }

            if (templateLocal) {
                const { data: templateData, error: templateError } = await supabase
                    .from('note_templates')
                    .select('id, title, is_required, client_visible')
                    .eq('id', templateLocal)
                    .single();
                if (templateError) throw templateError;
                setTemplate(templateData);
            }
            setLoading(false);
        })();
    }, [id, templateID, showStatus, useSupabase]);



    if (loading || (!id && !templateID)) {
        return (
            <div className="bg-background p-4 rounded-lg shadow border border-trim animate-pulse">
                <div className="flex justify-between items-start mb-2">
                    <div className="h-6 bg-gray-200 rounded w-3/4"></div>
                    <div className="flex gap-2">
                        <div className="h-5 w-5 bg-gray-200 rounded"></div>
                        <div className="h-5 w-5 bg-gray-200 rounded"></div>
                    </div>
                </div>
                <div className="w-full min-h-[100px] bg-gray-200 rounded-md"></div>
            </div>
        );
    }

    return (
        <NoteFull
            title={template?.title ?? ''}
            isClientVisible={template?.client_visible ?? false}
            isRequired={template?.is_required ?? false}
            showStatus={showStatus}
            readonly={readonly}
            content={content}
            updateContent={updateContent}
        />
    )
}

// Status helper component
function Status({ isRequired, clientVisible }: { isRequired: boolean; clientVisible: boolean }) {
    return (
        <div className="flex gap-2 items-center cursor-pointer">
            {isRequired ? (
                <div title="Required">
                    <Lock className="text-text h-5 w-5" />
                </div>
            ) : (
                <div title="Not Required">
                    <Unlock className="text-text h-5 w-5" />
                </div>
            )}
            {clientVisible ? (
                <div title="Visible to Client">
                    <Eye className="text-success h-5 w-5" />
                </div>
            ) : (
                <div title="Not Visible to Client">
                    <EyeOff className="text-error h-5 w-5" />
                </div>
            )}
        </div>
    );
}