import { Children, Fragment } from "react";
import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { twMerge } from "tailwind-merge";

type SequenceProps = {
    children: ReactNode;
    /** Drawn between items. Default: a muted chevron. */
    separator?: ReactNode;
    className?: string;
};

/**
 * A row of items with a separator between each pair: the base of breadcrumbs (`ExplorerHeader`)
 * and steppers. Items are whatever you pass (text, buttons, `Anchor` links); separators are
 * hidden from screen readers.
 *
 * @example
 * ```tsx
 * <Sequence>
 *   <Anchor href="/org">Organization</Anchor>
 *   <Anchor href="/contacts">Contacts</Anchor>
 *   <span>Notes</span>
 * </Sequence>
 * <Sequence separator="/">{segments}</Sequence>
 * ```
 */
export function Sequence({ children, separator, className }: SequenceProps) {
    const items = Children.toArray(children);
    const between = separator ?? <ChevronRight className="h-4 w-4" />;

    return (
        <div className={twMerge("flex flex-row flex-wrap items-center gap-1", className)}>
            {items.map((item, index) => (
                <Fragment key={index}>
                    {index > 0 && (
                        <span className="flex items-center text-text-muted mx-1" aria-hidden>
                            {between}
                        </span>
                    )}
                    {item}
                </Fragment>
            ))}
        </div>
    );
}
