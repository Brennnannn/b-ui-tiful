import { describe, expect, it, vi, afterEach } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { Anchor, NavProvider, pathItems, SearchPagination, TableResults, TableRow, usePagination, AlertHandler, fireAlert, dismissAlert, clearAlerts, Alert, SearchHeader, Card, Layout, LayoutMenuProvider, Sequence } from "../index";
import type { PageChange, PathItem } from "../index";
import { ExplorerHeader } from "../index";

describe("Anchor", () => {
    it("is a plain <a> without a provider", () => {
        render(<Anchor href="/x">Go</Anchor>);
        expect(screen.getByRole("link", { name: "Go" })).toHaveAttribute("href", "/x");
    });

    it("renders through the app's link component", () => {
        const RouterLink = ({ href, ...props }: { href: string }) => <a data-router href={`#${href}`} {...props} />;
        render(<NavProvider link={RouterLink}><Anchor href="/x">Go</Anchor></NavProvider>);
        const link = screen.getByRole("link", { name: "Go" });
        expect(link).toHaveAttribute("data-router");
        expect(link).toHaveAttribute("href", "#/x");
    });
});

describe("SearchPagination", () => {
    function Pager({ total, onChange }: { total: number; onChange?: (c: PageChange) => void }) {
        const pager = usePagination(10);
        return <>
            <span data-testid="page">{pager.page}</span>
            <SearchPagination total={total} page={pager.page} pageSize={pager.pageSize}
                onPageChange={(c) => { pager.setPage(c.page); onChange?.(c); }} />
        </>;
    }

    it("is hidden when everything fits on the first page", () => {
        render(<Pager total={10} />);
        expect(screen.queryByRole("button", { name: "Next page" })).toBeNull();
    });

    it("emits the inclusive range of each page and disables at the ends", async () => {
        const onChange = vi.fn();
        render(<Pager total={25} onChange={onChange} />);
        expect(screen.getByText("1 - 10 of 25")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Previous page" })).toBeDisabled();

        await userEvent.click(screen.getByRole("button", { name: "Next page" }));
        await userEvent.click(screen.getByRole("button", { name: "Next page" }));
        expect(onChange).toHaveBeenLastCalledWith({ page: 2, pageSize: 10, from: 20, to: 29 });
        expect(screen.getByText("21 - 25 of 25")).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled();
    });

    it("moves to the last page when the total shrinks under the current one", async () => {
        const onChange = vi.fn();
        function Shrinking() {
            const [total, setTotal] = useState(50);
            return <><button onClick={() => setTotal(15)}>shrink</button><Pager total={total} onChange={onChange} /></>;
        }
        render(<Shrinking />);
        for (let i = 0; i < 4; i++) await userEvent.click(screen.getByRole("button", { name: "Next page" }));
        expect(screen.getByTestId("page")).toHaveTextContent("4");
        await userEvent.click(screen.getByRole("button", { name: "shrink" }));
        expect(onChange).toHaveBeenLastCalledWith({ page: 1, pageSize: 10, from: 10, to: 19 });
        expect(screen.getByTestId("page")).toHaveTextContent("1");
    });
});

describe("TableResults", () => {
    const rows = Array.from({ length: 12 }, (_, i) => <TableRow key={i}><span>Row {i}</span></TableRow>);

    it("shows every row without a page size", () => {
        render(<TableResults headers={["Name"]}>{rows}</TableResults>);
        expect(screen.getAllByRole("row")).toHaveLength(13);
    });

    it("slices client-side with page and pageSize", () => {
        render(<TableResults headers={["Name"]} page={1} pageSize={5}>{rows}</TableResults>);
        expect(screen.getByText("Row 5")).toBeInTheDocument();
        expect(screen.queryByText("Row 4")).toBeNull();
        expect(screen.queryByText("Row 10")).toBeNull();
    });

    it("shows the empty state", () => {
        render(<TableResults headers={["Name"]}>{[]}</TableResults>);
        expect(screen.getByText("No Results Found")).toBeInTheDocument();
    });
});

describe("AlertHandler", () => {
    afterEach(() => vi.useRealTimers());

    it("shows fired alerts up to max, queues the rest, and expires them", () => {
        vi.useFakeTimers();
        render(<AlertHandler max={2} />);
        act(() => {
            fireAlert(<Alert tone="info" title="One" />, { duration: 1000 });
            fireAlert(<Alert tone="info" title="Two" />, { duration: 1000 });
            fireAlert(<Alert tone="info" title="Three" />, { duration: 1000 });
        });
        expect(screen.getByText("One")).toBeInTheDocument();
        expect(screen.getByText("Two")).toBeInTheDocument();
        expect(screen.queryByText("Three")).toBeNull();
        expect(screen.getByText(/1 more/)).toBeInTheDocument();

        act(() => { vi.advanceTimersByTime(1100); });
        expect(screen.queryByText("One")).toBeNull();
        expect(screen.getByText("Three")).toBeInTheDocument();
        act(() => { vi.advanceTimersByTime(1100); });
        expect(screen.queryByText("Three")).toBeNull();
    });

    it("replaces an alert fired again with the same id, and dismisses by id", () => {
        render(<AlertHandler />);
        act(() => { fireAlert(<Alert title="Saving" />, { id: "save", duration: 0 }); });
        act(() => { fireAlert(<Alert title="Saved" />, { id: "save", duration: 0 }); });
        expect(screen.queryByText("Saving")).toBeNull();
        expect(screen.getByText("Saved")).toBeInTheDocument();
        act(() => dismissAlert("save"));
        expect(screen.queryByText("Saved")).toBeNull();
    });

    it("shows the footer while hovered, holds time while paused, and clears everything", async () => {
        vi.useFakeTimers();
        const { rerender } = render(<AlertHandler paused footer={<button onClick={clearAlerts}>Clear all</button>} />);
        act(() => {
            fireAlert(<Alert title="One" />, { duration: 1000 });
            fireAlert(<Alert title="Two" />, { duration: 1000 });
        });
        act(() => { vi.advanceTimersByTime(5000); });
        expect(screen.getByText("One")).toBeInTheDocument();
        expect(screen.queryByText("Clear all")).toBeNull();
        fireEvent.mouseEnter(screen.getByRole("region", { name: "Notifications" }));
        fireEvent.click(screen.getByText("Clear all"));
        expect(screen.queryByText("One")).toBeNull();
        expect(screen.queryByText("Two")).toBeNull();
        rerender(<AlertHandler footer={<button onClick={clearAlerts}>Clear all</button>} />);
        act(() => { fireAlert(<Alert title="Three" />, { duration: 1000 }); });
        // The cleared stack's hover doesn't carry over to the next one
        expect(screen.queryByText("Clear all")).toBeNull();
        act(() => { vi.advanceTimersByTime(1100); });
        expect(screen.queryByText("Three")).toBeNull();
    });
});

describe("SearchHeader", () => {
    it("is a live filter without onSearch: no button, typing goes straight to the caller", async () => {
        function Filter() {
            const [query, setQuery] = useState("");
            return <><SearchHeader title="rules" searchQuery={query} setSearchQuery={setQuery} /><p>query: {query}</p></>;
        }
        render(<Filter />);
        expect(screen.queryByRole("button", { name: "Search" })).toBeNull();
        await userEvent.type(screen.getByRole("searchbox", { name: "Search rules" }), "ab{Enter}");
        expect(screen.getByText("query: ab")).toBeInTheDocument();
        expect(screen.getByRole("searchbox")).not.toBeDisabled();
    });
});

describe("Card / Layout / Sequence", () => {
    it("pads a card by default, lets p-0 replace it, and scrolls only when asked", () => {
        const { container } = render(<><Card>a</Card><Card className="p-0">b</Card><Card scroll>c</Card><Card scroll="x">d</Card></>);
        const [a, b, c, d] = Array.from(container.children);
        expect(a).toHaveClass("p-(--card-pad)");
        expect(a!.className).not.toMatch(/overflow/);
        expect(b).toHaveClass("p-0");
        expect(b).not.toHaveClass("p-(--card-pad)");
        expect(c).toHaveClass("overflow-y-auto");
        expect(d).toHaveClass("overflow-x-auto");
    });

    it("marks the layout mode and lets a padding class replace the token", () => {
        const { container } = render(<Layout mode="page" className="p-0" />);
        const el = container.querySelector("[data-layout]")!;
        expect(el).toHaveAttribute("data-layout", "page");
        expect(el).toHaveClass("overflow-hidden", "p-0");
        expect(el).not.toHaveClass("p-(--layout-pad)");
    });

    it("draws no header row without a header or a menu", () => {
        const { container } = render(<Layout mode="vertical"><p>body</p></Layout>);
        expect(container.querySelector("[data-layout-header]")).toBeNull();
        expect(container.querySelector("[data-layout]")).toHaveAttribute("data-layout", "vertical");
    });

    it("is the page's main landmark unless told otherwise", () => {
        const { container, rerender } = render(<Layout mode="page" header="Title" />);
        expect(container.firstElementChild!.tagName).toBe("MAIN");
        expect(screen.getByRole("main")).toContainElement(container.querySelector("[data-layout-header]") as HTMLElement);
        rerender(<Layout mode="page" as="div" />);
        expect(screen.queryByRole("main")).toBeNull();
    });

    it("keeps the page mounted when the menu row appears", () => {
        const Page = () => <input aria-label="draft" defaultValue="" />;
        const { rerender } = render(<LayoutMenuProvider menu={null}><Layout mode="vertical"><Page /></Layout></LayoutMenuProvider>);
        const input = screen.getByLabelText("draft") as HTMLInputElement;
        input.value = "typed";
        rerender(<LayoutMenuProvider menu={<button>Menu</button>}><Layout mode="vertical"><Page /></Layout></LayoutMenuProvider>);
        expect(screen.getByLabelText("draft")).toBe(input);
        expect(input.value).toBe("typed");
    });

    it("puts the header in a row outside the scroll box, and the provided menu before it", () => {
        const { container } = render(
            <LayoutMenuProvider menu={<button>Menu</button>}>
                <Layout mode="vertical" header={<h1>Title</h1>} className="p-0"><p>body</p></Layout>
            </LayoutMenuProvider>,
        );
        const row = container.querySelector("[data-layout-header]")!;
        const body = container.querySelector("[data-layout]")!;
        expect(row.textContent).toBe("MenuTitle");
        expect(body.contains(row)).toBe(false);
        expect(body).toHaveClass("overflow-y-auto", "flex-1", "p-0");
        expect(body.textContent).toBe("body");
    });

    it("shows the menu alone with no header, and menu={null} hides it", () => {
        const { container, rerender } = render(
            <LayoutMenuProvider menu={<button>Menu</button>}><Layout mode="page" /></LayoutMenuProvider>,
        );
        expect(container.querySelector("[data-layout-header]")!.textContent).toBe("Menu");
        rerender(<LayoutMenuProvider menu={<button>Menu</button>}><Layout mode="page" menu={null} /></LayoutMenuProvider>);
        expect(container.querySelector("[data-layout-header]")).toBeNull();
        rerender(<LayoutMenuProvider><Layout mode="horizontal" header="Title" /></LayoutMenuProvider>);
        expect(container.querySelector("[data-layout-header]")!.textContent).toBe("Title");
    });

    it("puts a separator between items only", () => {
        render(<Sequence separator={<i>/</i>}><span>A</span><span>B</span><span>C</span></Sequence>);
        expect(screen.getAllByText("/")).toHaveLength(2);
    });
});

describe("accessibility", () => {
    it("runs a clickable row from the keyboard", async () => {
        const onClick = vi.fn();
        render(<TableResults headers={["Name"]}><TableRow onClick={onClick}><span>Ada</span></TableRow></TableResults>);
        await userEvent.tab();
        expect(screen.getByText("Ada").closest("tr")).toHaveFocus();
        await userEvent.keyboard("{Enter}");
        await userEvent.keyboard(" ");
        expect(onClick).toHaveBeenCalledTimes(2);
    });

    it("leaves a plain row out of the tab order", () => {
        render(<TableResults headers={["Name"]}><TableRow><span>Ada</span></TableRow></TableResults>);
        expect(screen.getByText("Ada").closest("tr")).not.toHaveAttribute("tabindex");
    });

    it("marks the explorer's current segment", () => {
        const root: PathItem = { name: "Home" };
        const leaf: PathItem = { name: "Docs", parent: root };
        render(<ExplorerHeader items={pathItems(leaf, () => {})} />);
        expect(screen.getByRole("navigation", { name: "Path" })).toBeInTheDocument();
        expect(screen.getByRole("button", { name: "Docs" })).toHaveAttribute("aria-current", "location");
        expect(screen.getByRole("button", { name: "Home" })).not.toHaveAttribute("aria-current");
    });
});
