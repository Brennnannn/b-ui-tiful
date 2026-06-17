import { useEffect, useState } from 'react';
import { useSupabase } from '../context/supabaseContext';

/**
 * Renders a rounded pill tag from explicit text and color props (no Supabase fetch).
 * When `color` is a 7-character hex string, the background is set to the color at 12% opacity
 * while the text uses the full color. Shows a loading-style skeleton when `text` is omitted.
 *
 * @param {string} [text] - Display text; omitting renders a skeleton placeholder
 * @param {string | null} [color] - Hex color string (e.g. `"#e53935"`) for background tint and text
 * @param {React.ReactNode} [children] - Optional content appended after the tag text (e.g. a remove icon)
 *
 * @example
 * ```tsx
 * <TagFull text="High Priority" color="#e53935" />
 * <TagFull text="VIP" color="#1565c0"><X className="h-3 w-3" /></TagFull>
 * ```
 */

interface TagFullProps {
    text?: string;
    color?: string | null;
    children?: React.ReactNode;
}

export function TagFull({ text, color, children }: TagFullProps) {
    // If no text provided, show a small skeleton placeholder
    if (!text) {
        return (
            <div className="px-3 py-1 rounded-full text-sm font-medium shadow bg-gray-200 text-gray-400 animate-pulse">
                ...
            </div>
        );
    }

    // Compute a translucent background when a solid hex color is provided (#rrggbb)
    const bg = color && color.length === 7 ? color + '20' : color || undefined;
    const style: React.CSSProperties = bg ? { backgroundColor: bg, color: color || undefined } : {};

    return (
        <div
            className="flex flex-row px-2 sm:px-3 py-0 sm:py-1 rounded-full text-xs sm:text-sm font-medium shadow items-center"
            style={style}
        >
            {text} {children}
        </div>
    );
};



/**
 * Fetches a tag's name and color from the `tag_templates` Supabase table by `id`
 * and renders a colored pill badge. Shows a pulsing skeleton while loading.
 *
 * @param {string} id - UUID of the `tag_templates` row
 * @param {React.ReactNode} [children] - Optional content appended after the tag name (e.g. a remove icon)
 *
 * @example
 * ```tsx
 * <Tag id="abc-123" />
 * <Tag id="abc-123"><X className="h-3 w-3 cursor-pointer" onClick={remove} /></Tag>
 * ```
 */


interface TagProps {
    id: string;
    children?: React.ReactNode;
}

type TagTemplate = {
    name: string;
    color: string;
};

export function Tag({ id, children }: TagProps) {
    const [tag, setTag] = useState<TagTemplate | null>(null);
    const supabase = useSupabase();

    useEffect(() => {
        let isMounted = true;
        async function fetchTag() {
            const { data: tagData, error: tagError } = await supabase
                .from('tag_templates')
                .select('name,color')
                .eq('id', id)
                .limit(1)
                .single();

            if (tagError) console.error("Error loading tag: ", tagError);
            else if (isMounted) {
                setTag(tagData);
            }
        }
        fetchTag();
        return () => { isMounted = false; };
    }, [id, useSupabase]);


    if (!tag) {
        return (
            <div className="px-3 py-1 rounded-full text-sm font-medium shadow bg-gray-200 text-gray-400 animate-pulse">
                ...
            </div>
        );
    }

    const bg = tag.color.length === 7 ? tag.color + '20' : tag.color;
    return (
        <div
            className="flex flex-row px-3 py-1 rounded-full text-sm font-medium shadow items-center"
            style={{ backgroundColor: bg, color: tag.color }}
        >
            {tag.name} {children}
        </div>
    );
};

