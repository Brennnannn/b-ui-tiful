import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { FormWrapper, FormField, SliderField, Button, required, email } from "../index";

const submit = () => userEvent.click(screen.getByRole("button", { name: "Save" }));

describe("FormWrapper validation", () => {
    type Tabs = { name: string; billing: { email: string } };
    const tabsInitial: Tabs = { name: "", billing: { email: "" } };

    function TabbedForm({ onSubmit, onInvalid }: { onSubmit: (form: Tabs) => void; onInvalid?: (paths: string[]) => void }) {
        const [tab, setTab] = useState<"general" | "billing">("general");
        return (
            <FormWrapper<Tabs>
                initial={tabsInitial}
                validation={{ "billing.email": [required, email] }}
                onInvalid={(paths) => { onInvalid?.(paths); if (paths[0] === "billing.email") setTab("billing"); }}
                onSubmit={onSubmit}
            >
                <Button onClick={() => setTab(tab === "general" ? "billing" : "general")}>Switch</Button>
                {tab === "general"
                    ? <FormField<Tabs> fieldName="name" label="Name" required />
                    : <FormField<Tabs> fieldName="billing.email" label="Email" />}
                <Button type="submit">Save</Button>
            </FormWrapper>
        );
    }

    it("checks a field that never rendered and reports it to onInvalid", async () => {
        const onSubmit = vi.fn();
        const onInvalid = vi.fn();
        render(<TabbedForm onSubmit={onSubmit} onInvalid={onInvalid} />);
        await userEvent.type(screen.getByLabelText(/^Name/), "Ada");
        await submit();
        expect(onSubmit).not.toHaveBeenCalled();
        expect(onInvalid).toHaveBeenCalledWith(["billing.email"]);
        // onInvalid opened the tab: the kept message shows, and the label is marked from the wrapper's `required`
        expect(screen.getByText("This field is required")).toBeInTheDocument();
        expect(screen.getByText(/^Email/)).toHaveTextContent("Email*");
        expect(screen.getByLabelText(/^Email/)).toHaveAttribute("aria-required", "true");
    });

    it("runs the wrapper rules as a rendered field is typed in, then submits", async () => {
        const onSubmit = vi.fn();
        render(<TabbedForm onSubmit={onSubmit} />);
        await userEvent.type(screen.getByLabelText(/^Name/), "Ada");
        await submit();
        await userEvent.type(screen.getByLabelText(/^Email/), "x");
        expect(screen.getByText("Please enter a valid email address")).toBeInTheDocument();
        await userEvent.type(screen.getByLabelText(/^Email/), "@y.co");
        expect(screen.queryByText("Please enter a valid email address")).not.toBeInTheDocument();
        await submit();
        expect(onSubmit).toHaveBeenCalledWith({ name: "Ada", billing: { email: "x@y.co" } });
    });

    it("keeps a wrapper rule's message while its field is hidden", async () => {
        render(<TabbedForm onSubmit={vi.fn()} />);
        await userEvent.type(screen.getByLabelText(/^Name/), "Ada");
        await submit();
        await userEvent.click(screen.getByRole("button", { name: "Switch" }));
        await userEvent.click(screen.getByRole("button", { name: "Switch" }));
        expect(screen.getByText("This field is required")).toBeInTheDocument();
    });

    it("still lets a hidden field with only its own rules stay out of the check", async () => {
        const onSubmit = vi.fn();
        const show = (on: boolean) => on && <FormField fieldName="b" label="B" required />;
        render(<FormWrapper initial={{ a: "", b: "" }} onSubmit={onSubmit}>
            <FormField fieldName="a" label="A" />
            {show(false)}
            <Button type="submit">Save</Button>
        </FormWrapper>);
        await submit();
        expect(onSubmit).toHaveBeenCalled();
    });
});

describe("SliderField", () => {
    const options = [
        { value: "agent", content: "Agent" },
        { value: "mechanical", content: <span>Mechanical</span> },
        { value: "icon", content: <svg />, label: "Icon only" },
    ];

    it("is a labelled radio group that sets the field on click", async () => {
        const onSubmit = vi.fn();
        render(<FormWrapper initial={{ kind: "agent" }} onSubmit={onSubmit}>
            <SliderField fieldName="kind" label="Kind" options={options} />
            <Button type="submit">Save</Button>
        </FormWrapper>);
        const group = screen.getByRole("radiogroup", { name: "Kind" });
        expect(group.className).toContain("h-[var(--field-h,2.25rem)]");
        expect(screen.getByRole("radio", { name: "Agent" })).toHaveAttribute("aria-checked", "true");
        expect(screen.getByRole("radio", { name: "Icon only" })).toBeInTheDocument();
        await userEvent.click(screen.getByRole("radio", { name: "Mechanical" }));
        expect(screen.getByRole("radio", { name: "Mechanical" })).toHaveAttribute("aria-checked", "true");
        await submit();
        expect(onSubmit).toHaveBeenCalledWith({ kind: "mechanical" });
    });

    it("has one tab stop and moves the choice with arrow keys, Home and End", async () => {
        render(<FormWrapper initial={{ kind: "agent" }}>
            <SliderField fieldName="kind" label="Kind" options={options} />
        </FormWrapper>);
        await userEvent.tab();
        expect(screen.getByRole("radio", { name: "Agent" })).toHaveFocus();
        await userEvent.keyboard("{ArrowRight}");
        expect(screen.getByRole("radio", { name: "Mechanical" })).toHaveFocus();
        expect(screen.getByRole("radio", { name: "Mechanical" })).toHaveAttribute("aria-checked", "true");
        await userEvent.keyboard("{End}");
        expect(screen.getByRole("radio", { name: "Icon only" })).toHaveAttribute("aria-checked", "true");
        await userEvent.keyboard("{ArrowRight}");
        expect(screen.getByRole("radio", { name: "Agent" })).toHaveAttribute("aria-checked", "true");
        expect(screen.getAllByRole("radio").filter(radio => radio.tabIndex === 0)).toHaveLength(1);
    });

    it("blocks an empty submit when required", async () => {
        const onSubmit = vi.fn();
        render(<FormWrapper initial={{ kind: "" }} onSubmit={onSubmit}>
            <SliderField fieldName="kind" label="Kind" options={options} required />
            <Button type="submit">Save</Button>
        </FormWrapper>);
        expect(screen.getByText(/^Kind/)).toHaveTextContent("Kind*");
        await submit();
        expect(onSubmit).not.toHaveBeenCalled();
        expect(screen.getByRole("radiogroup")).toHaveAttribute("aria-invalid", "true");
        expect(screen.getByText("This field is required")).toBeInTheDocument();
    });
});

describe("Button height and formInline", () => {
    it("is the field height in every scheme", () => {
        render(<><Button>Plain</Button><Button scheme="primary">Filled</Button><Button scheme="anti">Anti</Button></>);
        for (const button of screen.getAllByRole("button")) {
            expect(button.className).toContain("h-[var(--field-h,2.25rem)]");
            expect(button.className).not.toMatch(/\bpy-2\b/);
        }
    });

    it("lets a className height win (the carousel's round buttons)", () => {
        render(<Button className="h-8">Round</Button>);
        const button = screen.getByRole("button", { name: "Round" });
        expect(button.className).toContain("h-8");
        expect(button.className).not.toContain("--field-h");
    });

    it("formInline puts a label-sized spacer above it", () => {
        render(<Button formInline>Invite</Button>);
        const spacer = screen.getByRole("button", { name: "Invite" }).previousElementSibling!;
        expect(spacer).toHaveAttribute("aria-hidden", "true");
        expect(spacer.className).toContain("text-sm");
    });

    it("renders a bare button without it, inside a form too", () => {
        const { container } = render(<FormWrapper initial={{}}><Button>Plain</Button></FormWrapper>);
        expect(container.querySelector("form")!.firstElementChild!.tagName).toBe("BUTTON");
    });
});
