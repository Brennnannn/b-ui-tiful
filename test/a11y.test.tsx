import { beforeAll, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import type { ReactElement } from "react";
import {
    Alert, AlertFull, AuthProvider, Button, CalendarMonth, Card, Carousel, CarouselContent, CarouselItem,
    CarouselNext, CarouselPrevious, CheckboxField, Disclosure, ErrorPage, ExplorerHeader, ForgotPassword,
    FormField, FormWrapper, Layout, PriorityList, ProfileCardFull, SearchHeader, SearchPagination,
    SelectField, Sequence, SignIn, pathItems, OuterNavFull, InnerNavFull, Stepper, navLink, navNode, navAction, Panel, SignUp, SIZE, ScreenSizeProvider, TableResults, TableRow,
} from "../index";
import type { CarouselApi, PathItem } from "../index";

// Embla needs the observers jsdom lacks; they only have to exist
beforeAll(() => {
    class Observer { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } }
    globalThis.IntersectionObserver ??= Observer as unknown as typeof IntersectionObserver;
    globalThis.ResizeObserver ??= Observer as unknown as typeof ResizeObserver;
    window.matchMedia ??= ((query: string) => ({
        matches: false, media: query, onchange: null,
        addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia;
});

// jsdom has no layout or colours, so contrast can't be measured here; everything else axe checks
// (names, roles, ARIA, labels, list structure) runs against the rendered DOM.
async function violations(ui: ReactElement) {
    const { container } = render(<ScreenSizeProvider size={SIZE.LG}>{ui}</ScreenSizeProvider>);
    const result = await axe.run(container, { rules: { "color-contrast": { enabled: false } } });
    return result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
}

const root: PathItem = { name: "Root" };
const child: PathItem = { name: "Child", parent: root };

const cases: Record<string, () => ReactElement> = {
    "sign-in": () => <SignIn onSubmit={async () => ({})} />,
    "sign-up": () => <SignUp onSubmit={async () => ({})} />,
    "forgot-password": () => <ForgotPassword onSubmit={async () => ({})} />,
    "error page": () => <ErrorPage error="Page not found" link="/" />,
    "form fields": () => (
        <FormWrapper initial={{ name: "", tier: "", agree: false }} onSubmit={() => {}}>
            <FormField fieldName="name" label="Name" required info="Your full name" />
            <SelectField fieldName="tier" label="Tier" options={[{ value: "a", label: "A" }]} />
            <CheckboxField fieldName="agree" label="I agree" />
            <Button type="submit">Save</Button>
        </FormWrapper>
    ),
    "table and paging": () => (
        <>
            <TableResults headers={["Name", "Age"]}>
                <TableRow onClick={() => {}}><td>Ann</td><td>3</td></TableRow>
            </TableResults>
            <SearchPagination total={30} page={1} onPageChange={() => {}} />
        </>
    ),
    "search header": () => <SearchHeader title="Clients" searchQuery="" setSearchQuery={() => {}} onSearch={async () => {}} />,
    "explorer and sequence": () => (
        <>
            <ExplorerHeader items={pathItems(child, () => {})} />
            <Sequence><span>One</span><span>Two</span></Sequence>
        </>
    ),
    "navs": () => (
        <OuterNavFull logo={<span>Logo</span>} navItems={[[navLink({ link: "/a", label: "A", icon: <span>a</span> })]]} right={<span>Me</span>}>
            <InnerNavFull
                name="Data"
                navItems={[navLink({ link: "tags", label: "Tags" }), navNode({ label: "More", children: [navAction({ label: "Run", onClick: () => {} })] })]}
                sideActions={<Button onClick={() => {}}>Save</Button>}
                resizable
            >
                <Layout mode="vertical" header={<h1>Page</h1>}>
                    <Stepper items={[navLink({ link: "/one", label: "One" }), navLink({ link: "/two", label: "Two" })]} />
                </Layout>
            </InnerNavFull>
        </OuterNavFull>
    ),
    "panel tray": () => (
        <Panel side="bottom" size="h-48" resizable panel={<p>Terminal</p>}>
            <Layout mode="page">Body</Layout>
        </Panel>
    ),
    "alerts and cards": () => (
        <Layout mode="vertical">
            <Card>Plain</Card>
            <AlertFull tone="info">Custom</AlertFull>
            <Alert tone="error" title="Couldn't save" actions={<Button onClick={() => {}}>Retry</Button>}>Try again.</Alert>
            <Disclosure title="More">Hidden</Disclosure>
        </Layout>
    ),
    "calendar": () => <CalendarMonth date={new Date(2026, 11, 15)} onMonthChange={() => {}} />,
    "profile card": () => <ProfileCardFull firstName="Ann" lastName="Lee" />,
    "profile card, editable picture": () => <ProfileCardFull firstName="Ann" lastName="Lee" setProfileImage={() => {}} />,
    "priority list": () => <PriorityList items={["a", "b"]} renderItem={(id) => <span>{id}</span>} onChange={() => {}} />,
    "carousel": () => (
        <Carousel>
            <CarouselContent>
                <CarouselItem>One</CarouselItem>
                <CarouselItem>Two</CarouselItem>
            </CarouselContent>
            <CarouselPrevious />
            <CarouselNext />
        </Carousel>
    ),
};

describe("accessibility (axe)", () => {
    for (const [name, ui] of Object.entries(cases)) {
        it(`${name} has no violations`, async () => {
            expect(await violations(ui())).toEqual([]);
        });
    }
});

describe("auth captcha", () => {
    function Captcha({ onToken }: { onToken: (token: string | undefined) => void }) {
        return <button type="button" onClick={() => onToken("tok-1")}>Solve</button>;
    }
    const mounts = vi.fn();
    const captcha = ({ onToken }: { onToken: (token: string | undefined) => void }) => {
        mounts();
        return <Captcha onToken={onToken} />;
    };

    async function fill(user: ReturnType<typeof userEvent.setup>) {
        await user.type(screen.getByLabelText(/Email/), "a@b.co");
        await user.type(screen.getByLabelText(/^Password/), "secret123");
    }

    it("blocks submit until solved, passes the token, then remounts for the next attempt", async () => {
        const user = userEvent.setup();
        const onSubmit = vi.fn(async () => ({ error: "Wrong password" }));
        render(<AuthProvider captcha={captcha}><SignIn onSubmit={onSubmit} /></AuthProvider>);
        await fill(user);

        await user.click(screen.getByRole("button", { name: "Sign In" }));
        expect(onSubmit).not.toHaveBeenCalled();
        expect(screen.getByRole("alert")).toHaveTextContent("Please complete the verification check.");

        await user.click(screen.getByRole("button", { name: "Solve" }));
        const before = mounts.mock.calls.length;
        await user.click(screen.getByRole("button", { name: "Sign In" }));
        await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
        expect(onSubmit.mock.calls[0]).toEqual([{ email: "a@b.co", password: "secret123" }, "tok-1"]);
        expect(await screen.findByRole("alert")).toHaveTextContent("Wrong password");
        expect(mounts.mock.calls.length).toBeGreaterThan(before);

        // The used token is gone: the next submit needs a fresh solve
        await user.click(screen.getByRole("button", { name: "Sign In" }));
        expect(onSubmit).toHaveBeenCalledTimes(1);
        expect(screen.getByRole("alert")).toHaveTextContent("Please complete the verification check.");
    });

    it("submits without a token when no captcha is set", async () => {
        const user = userEvent.setup();
        const onSubmit = vi.fn(async () => ({}));
        const onSuccess = vi.fn();
        render(<SignIn onSubmit={onSubmit} onSuccess={onSuccess} />);
        await fill(user);
        await user.click(screen.getByRole("button", { name: "Sign In" }));
        await waitFor(() => expect(onSuccess).toHaveBeenCalled());
        expect(onSubmit.mock.calls[0]).toEqual([{ email: "a@b.co", password: "secret123" }, undefined]);
        expect(screen.queryByRole("alert")).toBeNull();
    });
});

describe("Carousel keyboard", () => {
    function setup(orientation: "horizontal" | "vertical") {
        let api: CarouselApi;
        render(
            <Carousel orientation={orientation} setApi={(a) => { api = a; }}>
                <CarouselContent>
                    <CarouselItem>One <input aria-label="Field" /></CarouselItem>
                    <CarouselItem>Two</CarouselItem>
                </CarouselContent>
            </Carousel>
        );
        return () => api!;
    }

    it("is focusable and moves with the arrow keys for its orientation", async () => {
        const user = userEvent.setup();
        const api = setup("vertical");
        await waitFor(() => expect(api()).toBeDefined());
        const next = vi.spyOn(api()!, "scrollNext");
        const prev = vi.spyOn(api()!, "scrollPrev");

        await user.tab();
        expect(screen.getByRole("region", { name: "Carousel" })).toHaveFocus();
        await user.keyboard("{ArrowRight}");
        expect(next).not.toHaveBeenCalled();
        await user.keyboard("{ArrowDown}");
        expect(next).toHaveBeenCalledTimes(1);
        await user.keyboard("{ArrowUp}");
        expect(prev).toHaveBeenCalledTimes(1);
    });

    it("leaves arrow keys to text fields inside a slide", async () => {
        const user = userEvent.setup();
        const api = setup("horizontal");
        await waitFor(() => expect(api()).toBeDefined());
        const next = vi.spyOn(api()!, "scrollNext");

        await user.click(screen.getByLabelText("Field"));
        await user.keyboard("{ArrowRight}");
        expect(next).not.toHaveBeenCalled();
    });
});
