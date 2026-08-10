import { cloneElement, isValidElement, ReactElement } from "react";
import { Link } from "react-router-dom";
import { NavItemData } from "@bear-behavior/ui";

/**
 * Renders a clickable navigation item as a plain `<li>` row — no table semantics, so it
 * nests freely inside a recursive tree (`SideNav`) or a flat dropdown list alike.
 * Navigates via `item.link` when provided, or fires `item.onClick` otherwise.
 *
 * @param {NavItemData} item - The nav item to render
 *
 * @example
 * ```tsx
 * <SideNavItem item={{ link: "/data/users", label: "Users", icon: <Users /> }} />
 * ```
 */
export function SideNavItem({ item }: { item: NavItemData }) {
    const { link, label, icon, onClick } = item;

    const content = (
        <>
            <div className="h-4 w-4" title={`Navigate to ${label}`}>
                {isValidElement(icon) //Inject styling into icon
                    ? cloneElement(
                          icon as ReactElement<{ className?: string }>,
                          { className: "h-4 w-4" },
                      )
                    : icon}
            </div>
            <div className="ml-2 text-nowrap overflow-ellipsis" title={label}>
                {label}
            </div>
        </>
    );

    return (
        <li className="list-none">
            {link ? (
                <Link
                    to={link}
                    className="flex flex-row items-center cursor-pointer hover:bg-hover-2 px-6 py-4"
                >
                    {content}
                </Link>
            ) : (
                <button
                    type="button"
                    onClick={onClick}
                    className="flex flex-row items-center cursor-pointer hover:bg-hover-2 px-6 py-4 w-full text-left"
                >
                    {content}
                </button>
            )}
        </li>
    );
}
