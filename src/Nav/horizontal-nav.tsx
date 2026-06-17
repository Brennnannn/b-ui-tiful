import { NavItemProps } from "@/Auth-Nav/Navigation/components/nav-item";
import { TableResults, TableRow } from "@bear-behavior/ui";
import { cloneElement, isValidElement, ReactElement } from "react";
import { Link } from "react-router-dom";

interface horizontalNavProps {
    headers: string[];
    navItems: React.ReactNode[];
}

/**
 * Renders a horizontal navigation bar as a single-row table.
 * Each item in `navItems` is cloned with a `key` and `idx` prop before rendering.
 * Use `HorizontalNavItem` as the item component.
 *
 * @param {string[]} headers - Column header labels for the underlying table
 * @param {React.ReactNode[]} navItems - Navigation item elements (typically `HorizontalNavItem`)
 *
 * @example
 * ```tsx
 * <HorizontalNav
 *   headers={['Clients', 'Reports']}
 *   navItems={[
 *     <HorizontalNavItem link="/clients" text="Clients" />,
 *     <HorizontalNavItem link="/reports" text="Reports" />,
 *   ]}
 * />
 * ```
 */
export function HorizontalNav({ headers, navItems }: horizontalNavProps) {
    return (
        <TableResults
            headers={headers}
        >
            <TableRow className="!p-0">
                {navItems.map((item, idx) =>
                    isValidElement(item)
                        ? cloneElement(item as ReactElement, { key: idx, idx })
                        : item
                )}
            </TableRow>
        </TableResults>
    )
}

/**
 * Renders a single navigation cell for use inside `HorizontalNav`.
 * Displays an icon and text label in a row; clicking navigates to `link`.
 *
 * @param {string} link - The URL path to navigate to when clicked
 * @param {React.ReactNode} [child] - Optional icon element; receives `className="h-4 w-4"` injected automatically
 * @param {string} text - The text label for the navigation item
 *
 * @example
 * ```tsx
 * <HorizontalNavItem link="/reports" text="Reports" child={<BarChart />} />
 * ```
 */
export function HorizontalNavItem({ link, child, text }: NavItemProps) {
    return (
        <Link to={link} className="flex flex-row items-center cursor-pointer hover:bg-hover-1  px-6 py-4">
            <div className="h-4 w-4"
                title={`Navigate to ${text}`}>
                {isValidElement(child)    //Inject styling into icon
                    ? cloneElement(child as ReactElement, { className: "h-4 w-4" })
                    : child}
            </div>
            <div className='ml-2 text-nowrap overflow-ellipsis'>
                {text}
            </div>
        </Link >
    );
}