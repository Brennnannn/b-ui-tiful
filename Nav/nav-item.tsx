import { cloneElement, isValidElement, ReactElement } from "react";
import { Link } from "react-router-dom";
import { screenSizeCtx } from "../context/bearContext";
import { SIZE } from "../constants";

export type NavItemData = {
    label: string;
    link?: string;
    onClick?: () => void;
    icon?: React.ReactNode;
    children?: NavItemData[];
};

/**
 * Renders a navigation item with an optional icon and label.
 * Navigates via `item.link` when provided, or fires `item.onClick` otherwise.
 * Adapts display based on screen size - shows label on large screens only.
 *
 * @param {NavItemData} item - The nav item to render
 *
 * @example
 * ```tsx
 * <NavItem item={{ link: "/admin/clients", label: "Clients", icon: <Users /> }} />
 * ```
 */
export function NavItem({ item }: { item: NavItemData }) {
    const { size } = screenSizeCtx();
    const { link, label, icon, onClick } = item;

    const className = "flex flex-col sm:flex-row items-center px-3 my-2 rounded-md text-xs sm:text-sm justify-center font-medium text-text hover:bg-hover-1 transition-colors";

    const content = (
        <>
            <div className="h-5 sm:h-4 w-5 sm:w-4">
                {isValidElement(icon)    //Inject styling into icon
                    ? cloneElement(icon as ReactElement<{ className?: string }>, { className: "h-5 w-5" })
                    : icon}
            </div>

            {size > SIZE.SM &&
                <div className='sm:ml-2'>
                    {label}
                </div>
            }
        </>
    );

    if (link) return (
        <Link to={link} className={className} title={`Navigate to ${label}`}>
            {content}
        </Link>
    );

    return (
        <button type="button" onClick={onClick} className={className} title={label}>
            {content}
        </button>
    );
};
