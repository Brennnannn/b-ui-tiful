import { useEffect, useState } from 'react';
import { supabaseCtx } from '../context/supabaseContext';

/**
 * Tag component displays a styled tag given text and an optional color.
 *
 * @component
 * @param {TagProps} props - The props for the Tag component.
 * @param {string} props.text - The text to display inside the tag.
 * @param {string} [props.color] - Optional hex color (e.g. #rrggbb) used for the tag background and text.
 * @param {React.ReactNode} [props.children] - Optional children to render after the tag text (e.g., icons).
 *
 * @example
 * ```tsx
 * <Tag text="Important" color="#ff0000">
 *   <IconComponent />
 * </Tag>
 * ```
 *
 * @remarks
 * - No longer fetches from the database; color and text must be provided by the caller.
 * - Renders a rounded, colored tag with optional children.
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
 * Tag component displays a styled tag fetched from Supabase by id, with optional children (e.g., icons).
 *
 * @component
 * @param {TagProps} props - The props for the Tag component.
 * @param {string} props.id - The id of the tag template to fetch from Supabase.
 * @param {React.ReactNode} [props.children] - Optional children to render after the tag name (e.g., icons).
 *
 * @example
 * ```tsx
 * <Tag id="tag-id">
 *   <IconComponent />
 * </Tag>
 * ```
 *
 * @remarks
 * - Fetches tag name and color from Supabase using the provided id.
 * - Renders a rounded, colored tag with optional children.
 * - Shows a loading skeleton while fetching.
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
    const supabase = supabaseCtx();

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
    }, [id, supabaseCtx]);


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

