import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";

export interface SequenceItem {
    title: string;
    link?: string;
}

export interface SequenceProps {
    items: SequenceItem[];
}

/**
 * Renders a horizontal breadcrumb-style sequence of linked items separated by chevron icons.
 * Each item links to `item.link` when provided, or falls back to the title lowercased and trimmed.
 *
 * @param {SequenceItem[]} items - Ordered list of breadcrumb entries
 *
 * @example
 * ```tsx
 * <Sequence
 *   items={[
 *     { title: 'Admin', link: '/admin' },
 *     { title: 'Clients', link: '/admin/clients' },
 *     { title: 'Alice' },
 *   ]}
 * />
 * ```
 */
export function Sequence({ items }: SequenceProps) {
    return (
        <div className="flex flex-row justify-between">
            {items.map((item, index) => (
                <div key={`${item.title}-${index}`} className="flex items-center">
                    <Link
                        to={item.link ?? item.title.toLowerCase().trim()}
                    >
                        <div className="group flex items-center px-2 py-1 text-center transition-all">
                            <span className="group-hover:underline">{item.title}</span>
                        </div>
                    </Link>
                    {index < items.length - 1 && (
                        <ChevronRight className="text-text-muted" />
                    )}
                </div>
            ))
            }
        </div>
    )
}