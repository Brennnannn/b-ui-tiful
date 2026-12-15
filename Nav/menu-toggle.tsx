import { Menu, X } from "lucide-react";
import { twMerge } from "tailwind-merge";

type MenuToggleProps = {
    isOpen: boolean;
    onClick: () => void;
    /** What it opens, for screen readers. Default `"menu"`. */
    label?: string;
    className?: string;
};

/**
 * A hamburger button that turns into an X while what it controls is open. Controlled: the caller
 * owns `isOpen` and flips it in `onClick`. The navs use it for their phone menus (`InnerNavFull`
 * puts it in the page's header row through `LayoutMenuProvider`).
 *
 * @param isOpen - Whether what it controls is open
 * @param onClick - Called on press; the caller flips `isOpen`
 * @param label - What it opens, read as "Open menu" / "Close menu"
 *
 * @example
 * ```tsx
 * const [open, setOpen] = useState(false);
 * <MenuToggle isOpen={open} onClick={() => setOpen((v) => !v)} />
 * ```
 */
export function MenuToggle({ isOpen, onClick, label = "menu", className }: MenuToggleProps) {
    return (
        <button
            type="button"
            aria-expanded={isOpen}
            aria-label={`${isOpen ? "Close" : "Open"} ${label}`}
            onClick={(e) => {
                e.stopPropagation();
                onClick();
            }}
            className={twMerge(
                "relative z-50 flex h-10 w-10 items-center justify-center rounded-md bg-surface shadow cursor-pointer hover:bg-hover-2 transition-colors",
                className,
            )}
        >
            {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
    );
}
