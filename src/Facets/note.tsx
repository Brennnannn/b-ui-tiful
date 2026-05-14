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
 * @param {string} title - The title of the note
 * @param {boolean} isClientVisible - Whether the note is visible to the client
 * @param {boolean} isRequired - Whether the note is required
 * @param {boolean} showStatus - Whether to show the status indicators
 * @param {boolean} readonly - Whether the note is read-only
 * @param {string} content - The content of the note
 * @param {(content: string) => void} updateContent - Function to update the note content
 * @description A component that renders a full note with title, content textarea, and status indicators for visibility and requirement.
 * @example
 * <NoteFull
 *   title="Client Note"
 *   isClientVisible={true}
 *   isRequired={false}
 *   showStatus={true}
 *   readonly={false}
 *   content="This is a note"
 *   updateContent={(newContent) => setContent(newContent)}
 * />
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
 * @param {string} [id] - The ID of the existing note
 * @param {string} [templateID] - The ID of the note template
 * @param {boolean} [readonly=false] - Whether the note is read-only
 * @param {boolean} [showStatus=false] - Whether to show the status indicators
 * @param {string} content - The content of the note
 * @param {(content: string) => void} updateContent - Function to update the note content
 * @description A component that fetches a note template from Supabase and renders the note using NoteFull. If an ID is provided, it loads the existing note content.
 * @example
 * <Note
 *   templateID="template-123"
 *   content=""
 *   updateContent={(newContent) => setContent(newContent)}
 * />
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