import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";

export interface SequenceItem {
    title: string;
    link?: string;
}

export interface SequenceProps {
    items: SequenceItem[];
}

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