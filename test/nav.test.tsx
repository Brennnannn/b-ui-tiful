import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import type { ReactNode } from "react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import {
    ExplorerHeader, InnerNavFull, Layout, NavProvider, OuterNavFull, Panel, SIZE, ScreenSizeProvider, Stepper,
    matchNavItems, navAction, navLink, navNode, resolveNavLink, sequenceStatus, useInnerNavActions,
    useInnerNavLinks, useNavBase, useOuterNavCenter,
} from "../index";
import type { LinkComponent, LinkComponentProps, NavItemData, NavLocation } from "../index";
import { RouterNavProvider } from "../react-router";

const at = (pathname: string, hash = ""): NavLocation => ({ pathname, hash });

/** jsdom has no layout: give every element a 1000×800 box for the code that measures. */
function withLayout() {
    const rect = { x: 0, y: 0, top: 0, left: 0, right: 1000, bottom: 800, width: 1000, height: 800, toJSON: () => ({}) };
    return vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue(rect as DOMRect);
}

/** Links that don't leave the test document (jsdom can't navigate). */
const StayLink: LinkComponent = ({ onClick, ...props }: LinkComponentProps) => (
    <a {...props} onClick={(e) => { e.preventDefault(); onClick?.(e); }} />
);

/** A fixed location, as an app's router would give. */
function Located({ path, hash = "", size = SIZE.LG, children }: { path: string; hash?: string; size?: number; children: ReactNode }) {
    return (
        <ScreenSizeProvider size={size}>
            <NavProvider link={StayLink} useLocation={() => at(path, hash)}>{children}</NavProvider>
        </ScreenSizeProvider>
    );
}

describe("resolveNavLink", () => {
    it("follows React Router's rule", () => {
        expect(resolveNavLink("tags", "/admin/data")).toBe("/admin/data/tags");
        expect(resolveNavLink("/help", "/admin")).toBe("/help");
        expect(resolveNavLink("", "/admin")).toBe("/admin");
        expect(resolveNavLink("../x", "/a/b")).toBe("/a/x");
        expect(resolveNavLink("tags/", "")).toBe("/tags");
        expect(resolveNavLink("#usage", "/docs")).toBe("/docs#usage");
        expect(resolveNavLink("https://example.com/a", "/x")).toBe("https://example.com/a");
    });
});

describe("matchNavItems", () => {
    const home = navLink({ link: "/", label: "Home" });
    const admin = navLink({ link: "/admin", label: "Admin" });
    const users = navLink({ link: "/admin/users", label: "Users" });
    const tags = navLink({ link: "tags", label: "Tags" });
    const data = navNode({ label: "Data", children: [tags] });

    it("lights the longest match among siblings, one per level", () => {
        const { active, matched } = matchNavItems([home, admin, users], at("/admin/users/5"));
        expect([...active]).toEqual([users]);
        expect(matched).toBe("/admin/users");
    });

    it("matches the base link only exactly", () => {
        expect([...matchNavItems([home, admin], at("/other")).active]).toEqual([]);
        expect([...matchNavItems([home, admin], at("/")).active]).toEqual([home]);
        expect([...matchNavItems([navLink({ link: "", label: "Overview" })], at("/admin/x"), "/admin").active]).toEqual([]);
    });

    it("honours end: true", () => {
        const exact = navLink({ link: "/admin", label: "Admin", end: true });
        expect(matchNavItems([exact], at("/admin/x")).active.size).toBe(0);
        expect(matchNavItems([exact], at("/admin")).active.has(exact)).toBe(true);
    });

    it("opens a node holding the match and resolves children against the base", () => {
        const { active, open, matched } = matchNavItems([data], at("/admin/tags/9"), "/admin");
        expect(active.has(tags)).toBe(true);
        expect(open.has(data)).toBe(true);
        expect(matched).toBe("/admin/tags");
    });

    it("matches hash links on the hash, without setting the base", () => {
        const usage = navLink({ link: "#usage", label: "Usage" });
        const { active, matched } = matchNavItems([usage], at("/docs/a", "#usage"));
        expect(active.has(usage)).toBe(true);
        expect(matched).toBeNull();
        expect(matchNavItems([navLink({ link: "/docs#usage", label: "U" })], at("/other", "#usage")).active.size).toBe(0);
    });

    it("lets an explicit active override the URL", () => {
        const off = { ...admin, active: false };
        const on = { ...home, active: true };
        expect([...matchNavItems([off, on], at("/admin")).active]).toEqual([on]);
    });

    it("never matches external links", () => {
        expect(matchNavItems([navLink({ link: "https://x.com/admin", label: "X" })], at("/admin")).active.size).toBe(0);
    });
});

describe("sequenceStatus", () => {
    const steps = ["/r/org", "/r/contacts", "/r/notes"].map((link) => navLink({ link, label: link }));
    it("splits around the URL's step, or the last", () => {
        expect(sequenceStatus(steps, at("/r/contacts"))).toEqual(["before", "current", "after"]);
        expect(sequenceStatus(steps, at("/elsewhere"))).toEqual(["before", "before", "current"]);
        expect(sequenceStatus([steps[0]!, { ...steps[1]!, active: true }, steps[2]!], at("/r/notes"))).toEqual(["before", "current", "after"]);
    });
});

describe("Panel", () => {
    function Counter() {
        const [n, setN] = useState(0);
        return <button onClick={() => setN(n + 1)}>count {n}</button>;
    }

    it("defaults the zone's element by side and never remounts the main area", async () => {
        function Switcher() {
            const [side, setSide] = useState<"top" | "bottom" | "left">("top");
            const [shown, setShown] = useState(true);
            return (
                <>
                    <button onClick={() => setSide("bottom")}>bottom</button>
                    <button onClick={() => setSide("left")}>left</button>
                    <button onClick={() => setShown(false)}>drop</button>
                    <Panel side={side} panel={shown ? <span>zone</span> : null}>
                        <Counter />
                    </Panel>
                </>
            );
        }
        const { container } = render(<Switcher />);
        expect(screen.getByText("zone").parentElement!.tagName).toBe("HEADER");
        await userEvent.click(screen.getByText("count 0"));
        await userEvent.click(screen.getByText("bottom"));
        expect(screen.getByText("zone").parentElement!.tagName).toBe("NAV");
        await userEvent.click(screen.getByText("left"));
        expect(screen.getByText("zone").parentElement!.tagName).toBe("ASIDE");
        await userEvent.click(screen.getByText("drop"));
        expect(screen.queryByText("zone")).toBeNull();
        expect(screen.getByText("count 1")).toBeInTheDocument();
        expect(container.querySelector("[data-panel]")).toHaveClass("flex-row");
    });

    it("resizes with the keyboard on lg screens, within the limits, and resets on double-click", async () => {
        const layout = withLayout();
        render(
            <ScreenSizeProvider size={SIZE.LG}>
                <Panel side="left" size="w-64" resizable minSize={180} panel={<span>nav</span>}>
                    main
                </Panel>
            </ScreenSizeProvider>,
        );
        const handle = screen.getByRole("separator", { name: "Resize panel" });
        const zone = screen.getByText("nav").parentElement!;
        handle.focus();
        await userEvent.keyboard("{Home}");
        expect(zone.style.width).toBe("180px");
        await userEvent.keyboard("{ArrowRight}");
        expect(zone.style.width).toBe("196px");
        await userEvent.keyboard("{ArrowLeft}{ArrowLeft}");
        expect(zone.style.width).toBe("180px");
        await userEvent.keyboard("{End}");
        expect(zone.style.width).toBe("500px");
        fireEvent.doubleClick(handle);
        expect(zone.style.width).toBe("");
        layout.mockRestore();
    });

    it("has no handle below lg", () => {
        render(
            <ScreenSizeProvider size={SIZE.MD}>
                <Panel side="left" resizable panel={<span>nav</span>}>main</Panel>
            </ScreenSizeProvider>,
        );
        expect(screen.queryByRole("separator")).toBeNull();
    });

    it("resizes a bottom zone below lg", () => {
        render(
            <ScreenSizeProvider size={SIZE.SM}>
                <Panel side="bottom" resizable panel={<span>terminal</span>}>main</Panel>
            </ScreenSizeProvider>,
        );
        expect(screen.getByRole("separator", { name: "Resize panel" })).toBeInTheDocument();
    });

    it("opens from the edge, resizes through the caller, and collapses when let go below minSize", () => {
        function Tray() {
            const [open, setOpen] = useState(false);
            const [height, setHeight] = useState(200);
            return (
                <ScreenSizeProvider size={SIZE.SM}>
                    <Panel side="bottom" resizable minSize={80} maxSize={600} panelSize={height} onResize={setHeight}
                        onExpand={(h) => { setHeight(h); setOpen(true); }} onCollapse={() => setOpen(false)}
                        expandLabel="Drag up for a terminal" panel={open ? <span>terminal</span> : null}>
                        main
                    </Panel>
                </ScreenSizeProvider>
            );
        }
        render(<Tray />);
        const edge = screen.getByRole("separator", { name: "Drag up for a terminal" });
        // Dragging up from the bottom edge: under the threshold nothing opens, past it the zone shows
        fireEvent.pointerDown(edge, { clientY: 800 });
        fireEvent.pointerMove(window, { clientY: 790 });
        expect(screen.queryByText("terminal")).toBeNull();
        fireEvent.pointerMove(window, { clientY: 700 });
        const zone = screen.getByText("terminal").parentElement!;
        expect(zone.style.height).toBe("100px");
        // The same drag carries on as a resize after the edge handle is gone
        fireEvent.pointerMove(window, { clientY: 500 });
        expect(zone.style.height).toBe("300px");
        fireEvent.pointerMove(window, { clientY: 100 });
        expect(zone.style.height).toBe("600px");
        fireEvent.pointerUp(window);
        expect(screen.getByText("terminal")).toBeInTheDocument();
        // Dragged below minSize and let go: closed, and the edge handle is back
        fireEvent.pointerDown(screen.getByRole("separator", { name: "Resize panel" }), { clientY: 200 });
        fireEvent.pointerMove(window, { clientY: 760 });
        fireEvent.pointerUp(window);
        expect(screen.queryByText("terminal")).toBeNull();
        expect(screen.getByRole("separator", { name: "Drag up for a terminal" })).toBeInTheDocument();
    });
});

const dataItems: NavItemData[] = [
    navLink({ link: "tags", label: "Tags", icon: <span>t</span> }),
    navNode({ label: "Settings", children: [navLink({ link: "settings/general", label: "General" })] }),
];

function AdminShell({ path, size, children }: { path: string; size?: number; children?: ReactNode }) {
    return (
        <Located path={path} size={size}>
            <OuterNavFull navItems={[[navLink({ link: "/admin", label: "Admin", icon: <span>a</span> }), navLink({ link: "/", label: "Home" })]]}>
                <InnerNavFull name="Data" navItems={dataItems} sideActions={<button>Own action</button>}>
                    {children}
                </InnerNavFull>
            </OuterNavFull>
        </Located>
    );
}

describe("InnerNavFull and OuterNavFull", () => {
    it("highlights from the URL, resolves relative links from the outer match, opens nodes", () => {
        render(<AdminShell path="/admin/settings/general" />);
        const main = screen.getByRole("navigation", { name: "Main" });
        expect(within(main).getByRole("link", { name: "Admin" })).toHaveAttribute("aria-current", "page");
        expect(within(main).getByRole("link", { name: "Home" })).not.toHaveAttribute("aria-current");

        const side = screen.getByRole("navigation", { name: "Data" });
        expect(within(side).getByRole("link", { name: "Tags" })).toHaveAttribute("href", "/admin/tags");
        expect(within(side).getByRole("link", { name: "General" })).toHaveAttribute("aria-current", "page");
        expect(within(side).getByRole("button", { name: "Settings" })).toHaveAttribute("aria-expanded", "true");
    });

    it("gives pages the base of each nav", () => {
        function ShowBase() {
            return <p>base {useNavBase()}</p>;
        }
        render(<AdminShell path="/admin/tags/4"><ShowBase /></AdminShell>);
        expect(screen.getByText("base /admin/tags")).toBeInTheDocument();
    });

    it("shows page actions after its own, outer pages first, and drops them on unmount", async () => {
        function Inner() {
            useInnerNavActions(<button>Inner save</button>);
            return null;
        }
        function Outer() {
            const [show, setShow] = useState(true);
            useInnerNavActions(<button onClick={() => setShow(false)}>Outer close</button>);
            return show ? <Inner /> : null;
        }
        render(<AdminShell path="/admin/tags"><Outer /></AdminShell>);
        const side = screen.getByRole("navigation", { name: "Data" }).parentElement!;
        const labels = within(side).getAllByRole("button").map((b) => b.textContent).filter((t) => /save|close|Own/.test(t ?? ""));
        expect(labels).toEqual(["Own action", "Outer close", "Inner save"]);
        await userEvent.click(screen.getByRole("button", { name: "Outer close" }));
        expect(screen.queryByRole("button", { name: "Inner save" })).toBeNull();
    });

    it("always shows the page's latest content", async () => {
        function Page() {
            const [n, setN] = useState(0);
            useInnerNavActions(<button onClick={() => setN(n + 1)}>clicked {n}</button>);
            return null;
        }
        render(<AdminShell path="/admin/tags"><Page /></AdminShell>);
        await userEvent.click(screen.getByRole("button", { name: "clicked 0" }));
        await userEvent.click(screen.getByRole("button", { name: "clicked 1" }));
        expect(screen.getByRole("button", { name: "clicked 2" })).toBeInTheDocument();
    });

    it("merges page links under the matched item, resolved from it, lit from the URL", () => {
        function TagPage() {
            useInnerNavLinks([navLink({ link: "4/details", label: "Details" }), navLink({ link: "4/schedule", label: "Schedule" })]);
            return null;
        }
        render(<AdminShell path="/admin/tags/4/details"><TagPage /></AdminShell>);
        const side = screen.getByRole("navigation", { name: "Data" });
        const details = within(side).getByRole("link", { name: "Details" });
        expect(details).toHaveAttribute("href", "/admin/tags/4/details");
        expect(details).toHaveAttribute("aria-current", "page");
        expect(within(side).getByRole("link", { name: "Tags" })).not.toHaveAttribute("aria-current");
        expect(details.closest("ul")!.closest("li")).toContainElement(within(side).getByRole("link", { name: "Tags" }));
    });

    it("puts page content in the outer bar's middle", () => {
        function Page() {
            useOuterNavCenter(<span>Page title</span>);
            return null;
        }
        render(<AdminShell path="/admin"><Page /></AdminShell>);
        expect(within(screen.getByRole("banner")).getByText("Page title")).toBeInTheDocument();
    });

    it("collapses to a rail and back on lg screens", async () => {
        render(<AdminShell path="/admin/tags" />);
        await userEvent.click(screen.getByRole("button", { name: "Collapse Data" }));
        const rail = screen.getByRole("navigation", { name: "Data" });
        expect(within(rail).getByRole("link", { name: "Tags" })).toHaveAttribute("title", "Tags");
        expect(within(rail).queryByText("Tags")).toBeNull();
        await userEvent.click(screen.getByRole("button", { name: "Expand Data" }));
        expect(within(screen.getByRole("navigation", { name: "Data" })).getByText("Tags")).toBeInTheDocument();
    });

    it("between sm and lg, opens over the page from the rail and closes on Escape", async () => {
        render(<AdminShell path="/admin/tags" size={SIZE.MD} />);
        expect(document.querySelector('[data-inner-nav="rail"]')).not.toBeNull();
        await userEvent.click(screen.getByRole("button", { name: "Expand Data" }));
        expect(document.querySelector('[data-inner-nav="full"]')).not.toBeNull();
        await userEvent.keyboard("{Escape}");
        expect(document.querySelector('[data-inner-nav="full"]')).toBeNull();
    });

    it("on phones, moves the bar to the bottom and the sidebar into the page's header row", async () => {
        function Page() {
            const [n, setN] = useState(0);
            return <Layout mode="page" header={<h1>Tags</h1>}><button onClick={() => setN(n + 1)}>count {n}</button></Layout>;
        }
        render(<AdminShell path="/admin/tags" size={SIZE.BASE}><Page /></AdminShell>);
        expect(screen.queryByRole("banner")).toBeNull();
        const bar = screen.getByRole("navigation", { name: "Main" });
        expect(within(bar).getByRole("link", { name: "Admin" })).toHaveAttribute("title", "Admin");
        expect(screen.queryByRole("navigation", { name: "Data" })).toBeNull();

        const header = document.querySelector("[data-layout-header]")!;
        await userEvent.click(within(header as HTMLElement).getByRole("button", { name: "Open Data" }));
        const drawer = screen.getByRole("navigation", { name: "Data" });
        await userEvent.click(within(drawer).getByRole("link", { name: "Tags" }));
        expect(screen.queryByRole("navigation", { name: "Data" })).toBeNull();
    });

    it("site-style phones keep a top bar with a menu holding every item", async () => {
        render(
            <Located path="/" size={SIZE.BASE}>
                <OuterNavFull mobile="menu" logo={<span>Logo</span>} navItems={[[navLink({ link: "/docs", label: "Docs" })]]} right={<span>Account</span>}>
                    <p>page</p>
                </OuterNavFull>
            </Located>,
        );
        expect(within(screen.getByRole("banner")).getByText("Logo")).toBeInTheDocument();
        await userEvent.click(screen.getByRole("button", { name: "Open menu" }));
        const menu = screen.getByRole("navigation", { name: "Menu" });
        expect(within(menu).getByRole("link", { name: "Docs" })).toBeInTheDocument();
        expect(screen.getByText("Account")).toBeInTheDocument();
    });

    it("drags within the nav and reports the move", () => {
        const layout = withLayout();
        const onMove = vi.fn();
        const items = [navLink({ id: "a", link: "/a", label: "A" }), navLink({ id: "b", link: "/b", label: "B" })];
        render(
            <Located path="/">
                <InnerNavFull name="Tree" navItems={items} onMove={onMove}>page</InnerNavFull>
            </Located>,
        );
        const a = screen.getByRole("link", { name: "A" });
        const b = screen.getByRole("link", { name: "B" });
        const data = { effectAllowed: "", setData: () => {} };
        // jsdom's drag events carry no pointer position, so a drop lands after the row
        fireEvent.dragStart(a, { dataTransfer: data });
        fireEvent.dragOver(b, { dataTransfer: data });
        fireEvent.drop(b, { dataTransfer: data });
        expect(onMove).toHaveBeenCalledWith({ id: "a", parentId: null, index: 1 });
        layout.mockRestore();
    });
});

describe("Sequence presets", () => {
    const trail = [
        navLink({ link: "/docs", label: "Docs" }),
        navLink({ link: "/docs/guides", label: "Guides" }),
        navLink({ link: "/docs/guides/setup", label: "Setup" }),
    ];

    it("ExplorerHeader shows the trail to the URL's level, home first", () => {
        render(<Located path="/docs/guides"><ExplorerHeader items={trail} /></Located>);
        expect(screen.getByRole("link", { name: "Docs" })).toHaveAttribute("title", "Docs");
        expect(screen.getByRole("link", { name: "Guides" })).toHaveAttribute("aria-current", "location");
        expect(screen.queryByRole("link", { name: "Setup" })).toBeNull();
    });

    it("ExplorerHeader runs actions", async () => {
        const onClick = vi.fn();
        render(<ExplorerHeader items={[navAction({ label: "Root", onClick: () => {} }), navAction({ label: "Folder", onClick })]} />);
        await userEvent.click(screen.getByRole("button", { name: "Folder" }));
        expect(onClick).toHaveBeenCalled();
        expect(screen.getByRole("button", { name: "Folder" })).toHaveAttribute("aria-current", "location");
    });

    it("Stepper marks done, current and later steps", () => {
        render(<Located path="/docs/guides"><Stepper items={trail} /></Located>);
        expect(screen.getByRole("link", { name: "Guides" })).toHaveAttribute("aria-current", "step");
        expect(screen.getByRole("link", { name: "Setup" })).toHaveClass("text-text-muted");
        expect(screen.getByRole("link", { name: "Docs" }).querySelector("svg")).not.toBeNull();
    });
});

describe("RouterNavProvider", () => {
    it("renders router links and follows the router's location", async () => {
        function Go() {
            return null;
        }
        render(
            <MemoryRouter initialEntries={["/a"]}>
                <RouterNavProvider>
                    <ScreenSizeProvider size={SIZE.LG}>
                        <OuterNavFull navItems={[[navLink({ link: "/a", label: "A" }), navLink({ link: "/b", label: "B" })]]}>
                            <Routes>
                                <Route path="*" element={<Go />} />
                            </Routes>
                        </OuterNavFull>
                    </ScreenSizeProvider>
                </RouterNavProvider>
            </MemoryRouter>,
        );
        expect(screen.getByRole("link", { name: "A" })).toHaveAttribute("aria-current", "page");
        await act(async () => {
            await userEvent.click(screen.getByRole("link", { name: "B" }));
        });
        expect(screen.getByRole("link", { name: "B" })).toHaveAttribute("aria-current", "page");
        expect(screen.getByRole("link", { name: "A" })).not.toHaveAttribute("aria-current");
    });
});
