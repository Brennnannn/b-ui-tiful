import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { Card, ForegroundFocus } from "@bear-behavior/ui";

type MobileNavToggleProps = {
    children: React.ReactNode;
    align?: "left" | "right";
    className?: string;
};

/**
 * Renders a hamburger button that toggles a dropdown of arbitrary content, with a
 * dimmed backdrop and close-on-outside-click behavior built in.
 *
 * @param {"left" | "right"} [align="left"] - Which edge the dropdown opens from
 * @param {string} [className] - Additional Tailwind classes merged onto the dropdown container
 * @param {React.ReactNode} children - Content rendered inside the dropdown when open
 *
 * @example
 * ```tsx
 * <MobileNavToggle align="right" className="w-64">
 *   <Card>
 *     <ul className="divide-y divide-trim">
 *       <SideNavItem item={{ link: "/data/users", label: "Users" }} />
 *     </ul>
 *   </Card>
 * </MobileNavToggle>
 * ```
 */
export function MobileNavToggle({ children, align = "left", className = "" }: MobileNavToggleProps) {
    const [isOpen, setIsOpen] = useState(false);

    useEffect(() => {
        const handleClick = () => {
            if (isOpen) setIsOpen(false);
        };

        document.addEventListener("click", handleClick);
        return () => document.removeEventListener("click", handleClick);
    }, [isOpen]);

    return (
        <div className="relative">
            {isOpen && <ForegroundFocus onClick={() => setIsOpen(false)} />}
            <Card
                className="relative z-50 rounded-md w-12 h-12 flex items-center justify-center cursor-pointer hover:bg-hover-2 transition-colors"
                onClick={(e) => {
                    e.stopPropagation();
                    setIsOpen((prev) => !prev);
                }}
            >
                {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </Card>
            {isOpen &&
                <div className={`absolute top-full mt-2 z-50 ${align === "right" ? "right-0" : "left-0"} ${className}`}>
                    {children}
                </div>
            }
        </div>
    );
}
