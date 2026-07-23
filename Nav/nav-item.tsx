import { cloneElement, isValidElement, ReactElement } from "react";
import { Link } from "react-router-dom";
import { screenSizeCtx } from "@ui/context/bearContext";

export interface NavItemProps {
    link: string;
    child?: React.ReactNode;
    text: string;
}

/**
 * Renders a navigation item with an optional icon and text.
 * Creates a clickable link that navigates to the specified route.
 * Adapts display based on screen size - shows text on large screens only.
 *
 * @param {string} link - The URL path to navigate to when clicked
 * @param {React.ReactNode} [child] - Optional icon element to display
 * @param {string} text - The text label for the navigation item
 *
 * @example
 * ```tsx
 * <NavItem
 *   link="/admin/clients"
 *   text="Clients"
 *   child={<Users />}
 * />
 * ```
 */
export function NavItem({ link, child, text }: NavItemProps) {
    const size = screenSizeCtx();
    return (
        <Link to={link!}
            className="flex flex-col sm:flex-row items-center px-3 my-2 rounded-md text-xs sm:text-sm justify-center font-medium text-text hover:bg-hover-1 transition-colors"
            title={`Navigate to ${text}`}
        >

            <div className="h-5 sm:h-4 w-5 sm:w-4">
                {isValidElement(child)    //Inject styling into icon
                    ? cloneElement(child as ReactElement<{ className?: string }>, { className: "h-5 w-5" })
                    : child}
            </div>

            {size > 1 &&
                <div className='sm:ml-2'>
                    {text}
                </div>
            }
        </Link>
    );
};
