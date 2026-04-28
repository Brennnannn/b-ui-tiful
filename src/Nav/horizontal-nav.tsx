import { NavItemProps } from "@/Auth-Nav/Navigation/components/nav-item";
import { TableResults, TableRow } from "@bear-behavior/ui";
import { cloneElement, isValidElement, ReactElement } from "react";
import { Link } from "react-router-dom";

interface horizontalNavProps {
    headers: string[];
    navItems: React.ReactNode[];
}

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