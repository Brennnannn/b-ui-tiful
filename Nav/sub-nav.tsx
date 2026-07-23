import { cloneElement, createContext, isValidElement, ReactElement, useContext, useEffect, useState } from "react";
import { Link, Outlet } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { TableResults, TableRow, ForegroundFocus, Frame, Card, BearHeaderBumpProvider } from "@bear-behavior/ui";
import { NavItemProps } from "@bear-behavior/ui";
import { screenSizeCtx } from "@ui/context/bearContext";

// Header bump context for controlling margin offset
const HeaderBumpContext = createContext<string>("ml-14");

export const useHeaderBump = () => useContext(HeaderBumpContext);

interface SubNavProps {
    name: string;
    navItems: React.ReactNode[];
    sideActions?: React.ReactNode[];
}

/**
 * Renders a sidebar navigation layout with navigation items and content outlet.
 * Creates a two-column layout with a fixed-width sidebar containing navigation
 * items and optional side actions, alongside a flexible content area using Outlet.
 *
 * @param {string} name - The header title for the navigation sidebar
 * @param {React.ReactNode[]} navItems - Array of navigation item components to display
 * @param {React.ReactNode[]} [sideActions] - Optional array of action components below nav items
 *
 * @example
 * ```tsx
 * <SubNav
 *   name="Data Management"
 *   navItems={[
 *     <SubNavItem link="/data/users" text="Users" />,
 *     <SubNavItem link="/data/reports" text="Reports" />
 *   ]}
 * />
 * ```
 */
export function SubNav({ name, navItems = [], sideActions }: SubNavProps) {
    const size = screenSizeCtx();
    const [isOpen, setIsOpen] = useState(false);
    const headerBump = "ml-14";

    useEffect(() => {
        const handleClick = () => {
            if (isOpen) {
                setIsOpen(false);
            }
        };

        document.addEventListener('click', handleClick);

        return () => {
            document.removeEventListener('click', handleClick);
        };
    }, [isOpen]);

    if (size < 1) return (
        <BearHeaderBumpProvider headerBump={headerBump} appProvider={HeaderBumpContext.Provider}>
            <Frame format='mobile-nav'>
                {isOpen && <ForegroundFocus onClick={() => setIsOpen(false)} />}
                <div className="absolute z-50">
                    <Card
                        className="rounded-md w-12 h-12 mt-2 flex items-center justify-center cursor-pointer hover:bg-hover-2 transition-colors"
                        onClick={(e) => {
                            e.stopPropagation();
                            setIsOpen(!isOpen);
                        }}
                    >
                        {isOpen ? (
                            <X className="h-6 w-6" />
                        ) : (
                            <Menu className="h-6 w-6" />
                        )}
                    </Card>
                    {isOpen &&
                        <div className="absolute top-full mt-2 left-0 w-64">
                            <SubNavMenu
                                name={name}
                                navItems={navItems}
                                sideActions={sideActions}
                            />
                        </div>
                    }
                </div>
                <div className="flex flex-col h-full w-full overflow-hidden">
                    <Outlet />
                </div>
            </Frame>
        </BearHeaderBumpProvider>
    );

    return (
        <BearHeaderBumpProvider headerBump={headerBump} appProvider={HeaderBumpContext.Provider}>
            <Frame className='gap-4 !flex-row' format="cornered-start">
                <SubNavMenu
                    name={name}
                    navItems={navItems}
                    sideActions={sideActions}
                />
                <Outlet />
            </Frame>
        </BearHeaderBumpProvider>
    );
};

export function SubNavMenu({ name, navItems = [], sideActions }: SubNavProps) {
    return (
        <div className="w-[200px] flex flex-col flex-shrink-0">
            <Card>
                <TableResults headers={[name]} overflow={false}>
                    {navItems}
                </TableResults>
            </Card>
            <div className="flex flex-col gap-2 mt-2">
                {sideActions}
            </div>
        </div>
    )
}

/**
 * Renders a clickable navigation item in a table row format.
 * Used within SubNav sidebar for navigation options. Displays an icon and text,
 * and navigates to the specified link when clicked.
 *
 * @param {string} link - The URL path to navigate to when clicked
 * @param {React.ReactNode} [child] - Optional icon element to display
 * @param {string} text - The text label for the navigation item
 *
 * @example
 * ```tsx
 * <SubNavItem
 *   link="/data/users"
 *   text="Users"
 *   child={<Users />}
 * />
 * ```
 */
export function SubNavItem({ link, child, text }: NavItemProps) {
    return (
        <TableRow
            key={text}
            className="px-0 py-0">
            <Link to={link} className="flex flex-row items-center cursor-pointer hover:bg-hover-2 px-6 py-4">
                <div className="h-4 w-4"
                    title={`Navigate to ${text}`}>
                    {isValidElement(child)    //Inject styling into icon
                        ? cloneElement(child as ReactElement<{ className?: string }>, { className: "h-4 w-4" })
                        : child}
                </div>
                <div className='ml-2 text-nowrap overflow-ellipsis' title={text}>
                    {text}
                </div>
            </Link>
        </TableRow>
    );
};