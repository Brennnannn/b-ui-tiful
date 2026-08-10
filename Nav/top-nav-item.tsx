import { Link } from "react-router-dom";
import { NavItemData } from "@bear-behavior/ui";

/**
 * Renders a single top-level nav entry for `TopNav`'s desktop slots — an icon-and-label
 * pill styled for a horizontal header bar. Navigates via `item.link` when provided, or
 * fires `item.onClick` otherwise.
 *
 * @param {NavItemData} item - The nav item to render
 *
 * @example
 * ```tsx
 * <TopNavItem item={{ link: "/account", label: "My Account", icon: <CircleUser /> }} />
 * ```
 */
export function TopNavItem({ item }: { item: NavItemData }) {
    const { link, label, icon, onClick } = item;
    const className = "text-lg text-text flex font-medium px-1 py-2 font-sans items-center justify-center gap-2 cursor-pointer hover:bg-hover-2";

    if (link) return (
        <Link to={link} className={className}>
            {icon} {label}
        </Link>
    );

    return (
        <button type="button" onClick={onClick} className={className}>
            {icon} {label}
        </button>
    );
}
