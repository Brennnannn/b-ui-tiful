import { cloneElement } from 'react';
import { twMerge } from 'tailwind-merge';
import { Link } from 'react-router-dom';

type NoteFullProps = {
    title: string;
    icons?: React.ReactNode[];
    readonly?: boolean;
    content: string;
    updateContent: (content: string) => void;
}

/**
 * Renders a note card with a title, textarea for content, and optional header icons.
 * When `readonly` is true the textarea is non-editable and styled with a muted background.
 *
 * @example
 * <NoteFull title="Session Notes" icons={[<NoteVisibleIcon key="v" />]} content={notes} updateContent={setNotes} />
 */
export function NoteFull({ title, icons, readonly, content, updateContent }: NoteFullProps) {
    const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        updateContent(e.target.value);
    };

    return (
        <div className="bg-surface p-4 rounded-lg shadow border border-trim w-full">
            <div className="flex justify-between items-start mb-2">
                <h4 className="text-lg text-text font-medium">{title}</h4>
                {icons && icons.length > 0 && (
                    <div className="flex gap-2 items-center">
                        {icons}
                    </div>
                )}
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

// 1. Define the base props that they all share
type BaseIconProps = {
    icon: React.ReactNode;
    title?: string;
};

// 2. Define the three mutually exclusive states
type IconWithLink = BaseIconProps & {
    link: string;
    callback?: never;
};

type IconWithCallback = BaseIconProps & {
    callback: () => void;
    link?: never;
};

type IconWithNeither = BaseIconProps & {
    link?: never;
    callback?: never;
};

// 3. Combine them into a union
type IconProps = IconWithLink | IconWithCallback | IconWithNeither;

/**
 * Renders a single icon with an optional tooltip, click callback, or router link.
 * Pass `callback` for click-only actions or `link` for navigation; neither renders a static icon.
 *
 * @example
 * <NoteIcon icon={<Eye className="text-success" />} title="Visible" />
 * <NoteIcon icon={<Plus className="text-success" />} title="Add" callback={handleAdd} />
 */
export function NoteIcon({ icon, title, callback, link }: IconProps) {

    const iconElement = icon as React.ReactElement<React.HTMLAttributes<HTMLElement>>;

    const inner = (
        <div className={`flex gap-2 items-center ${callback || link ? 'cursor-pointer' : ''}`}
            onClick={callback}
        >
            <div title={title ? title : undefined}>
                {
                    cloneElement(iconElement, {
                        className: twMerge(iconElement.props.className, 'h-5 w-5')
                    })
                }
            </div>
        </div>
    );

    if (link) {
        return (
            <Link to={link}>
                {inner}
            </Link>
        );
    } else return inner;
}

export type NoteIconActionProps =
    | { callback: () => void; link?: never }
    | { link: string; callback?: never }
    | { callback?: never; link?: never }

/**
 * Dispatches to the correct `NoteIcon` variant based on whether `props` carries a `callback`, a `link`, or neither.
 * Centralises the discriminated-union branching so predefined icon components stay one-liners.
 *
 * @example
 * buildIcon(<Eye className="text-success" />, 'Visible', {})
 * buildIcon(<Plus className="text-success" />, 'Add', { callback: handleAdd })
 */
export function buildIcon(icon: React.ReactNode, title: string, props: NoteIconActionProps) {
    if ('link' in props && props.link !== undefined) {
        return <NoteIcon icon={icon} title={title} link={props.link} />;
    }
    if ('callback' in props && props.callback !== undefined) {
        return <NoteIcon icon={icon} title={title} callback={props.callback} />;
    }
    return <NoteIcon icon={icon} title={title} />;
}
