import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { FormWrapper, FormField, CheckboxField, SelectField, Button, required, email, numberRange, TitleField } from "../index";

const submit = () => userEvent.click(screen.getByRole("button", { name: "Save" }));

describe("required", () => {
    it("marks the label, sets aria-required and blocks an empty submit", async () => {
        const onSubmit = vi.fn();
        render(<FormWrapper initial={{ name: "" }} onSubmit={onSubmit}>
            <FormField fieldName="name" label="Name" required />
            <Button type="submit">Save</Button>
        </FormWrapper>);
        const input = screen.getByLabelText(/^Name/);
        expect(input.closest("div")!.parentElement!.querySelector("label")).toHaveTextContent("Name*");
        expect(input).toHaveAttribute("aria-required", "true");
        await submit();
        expect(onSubmit).not.toHaveBeenCalled();
        expect(input).toHaveAttribute("aria-invalid", "true");
        expect(screen.getByText("This field is required")).toBeInTheDocument();
    });

    it("runs ahead of validation, which then checks a filled value", async () => {
        render(<FormWrapper initial={{ email: "" }}>
            <FormField fieldName="email" label="Email" required validation={email} />
            <Button type="submit">Save</Button>
        </FormWrapper>);
        await submit();
        expect(screen.getByText("This field is required")).toBeInTheDocument();
        await userEvent.type(screen.getByLabelText(/^Email/), "x");
        expect(screen.getByText("Please enter a valid email address")).toBeInTheDocument();
    });

    it("isn't implied by validation alone, but validation={required} still marks", () => {
        render(<FormWrapper initial={{ a: "", b: "" }}>
            <FormField fieldName="a" label="Seconds" validation={numberRange(1, 600)} />
            <FormField fieldName="b" label="Old" validation={required} />
        </FormWrapper>);
        expect(screen.getByText("Seconds")).not.toHaveTextContent("*");
        expect(screen.getByLabelText("Seconds")).not.toHaveAttribute("aria-required");
        expect(screen.getByText(/^Old/)).toHaveTextContent("Old*");
    });

    it("works on selects, checkboxes and TitleField", async () => {
        const onSubmit = vi.fn();
        render(<FormWrapper initial={{ plan: "", terms: false, title: "" }} onSubmit={onSubmit}>
            <SelectField fieldName="plan" label="Plan" required options={[{ label: "Pro", value: "pro" }]} placeholder="Pick" />
            <CheckboxField fieldName="terms" label="I accept" required />
            <TitleField fieldName="title" />
            <Button type="submit">Save</Button>
        </FormWrapper>);
        await submit();
        expect(screen.getAllByText("This field is required")).toHaveLength(3);
        await userEvent.selectOptions(screen.getByLabelText(/^Plan/), "pro");
        await userEvent.click(screen.getByLabelText(/^I accept/));
        await userEvent.type(screen.getByLabelText(/^Title/), "Hi");
        await submit();
        expect(onSubmit).toHaveBeenCalledWith({ plan: "pro", terms: true, title: "Hi" });
    });
});

describe("info", () => {
    it("describes the input with the info text, and the error once there is one", async () => {
        render(<FormWrapper initial={{ s: "" }}>
            <FormField fieldName="s" label="Seconds" info="Between 1 and 600" validation={numberRange(1, 600)} />
        </FormWrapper>);
        const input = screen.getByLabelText("Seconds");
        const info = screen.getByRole("button", { name: "Between 1 and 600" });
        expect(input.getAttribute("aria-describedby")).toBe(info.id);
        await userEvent.type(input, "0");
        await userEvent.tab();
        const error = screen.getByText("Must be between 1 and 600");
        expect(input.getAttribute("aria-describedby")!.split(" ")).toEqual([info.id, error.parentElement!.id]);
    });
});

describe("FormWrapper", () => {
    it("is noValidate, so browser constraints don't run", () => {
        const { container } = render(<FormWrapper initial={{}}><span /></FormWrapper>);
        expect(container.querySelector("form")).toHaveAttribute("novalidate");
    });

    it("calls onChange after each change, not on mount or reset", async () => {
        const onChange = vi.fn();
        function Wrapped() {
            const [initial, setInitial] = useState({ name: "" });
            return <>
                <FormWrapper initial={initial} onChange={onChange}><FormField fieldName="name" label="Name" /></FormWrapper>
                <button onClick={() => setInitial({ name: "reset" })}>reset</button>
            </>;
        }
        render(<Wrapped />);
        expect(onChange).not.toHaveBeenCalled();
        await userEvent.type(screen.getByLabelText("Name"), "ab");
        expect(onChange).toHaveBeenCalledTimes(2);
        expect(onChange).toHaveBeenLastCalledWith({ name: "ab" });
        await userEvent.click(screen.getByRole("button", { name: "reset" }));
        expect(onChange).toHaveBeenCalledTimes(2);
    });

    it("gives fields unique ids, so two forms with the same names keep their own labels", () => {
        render(<>
            <FormWrapper initial={{ name: "a" }}><FormField fieldName="name" label="First" /></FormWrapper>
            <FormWrapper initial={{ name: "b" }}><FormField fieldName="name" label="Second" /></FormWrapper>
        </>);
        expect(screen.getByLabelText("First")).toHaveValue("a");
        expect(screen.getByLabelText("Second")).toHaveValue("b");
        expect(screen.getByLabelText("First")).toHaveAttribute("name", "name");
    });

    it("makes the info tooltip reachable as a labelled button", () => {
        render(<FormWrapper initial={{ a: "" }}><FormField fieldName="a" label="A" info="What this is" /></FormWrapper>);
        expect(screen.getByRole("button", { name: "What this is" })).toHaveAttribute("type", "button");
    });
});
