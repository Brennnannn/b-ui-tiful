import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode, useState } from "react";
import { FormWrapper, FormField, SelectField, CheckboxField, FormArray, ArrayField, Button, required, email, useFormFull } from "../index";

const submit = () => userEvent.click(screen.getByRole("button", { name: "Save" }));

describe("FormWrapper + FormField", () => {
    it("binds typing to the form and submits it", async () => {
        const onSubmit = vi.fn();
        render(<FormWrapper initial={{ name: "" }} onSubmit={onSubmit}>
            <FormField fieldName="name" label="Name" />
            <Button type="submit">Save</Button>
        </FormWrapper>);
        await userEvent.type(screen.getByLabelText("Name"), "Ada");
        await submit();
        expect(onSubmit).toHaveBeenCalledWith({ name: "Ada" });
    });

    it("blocks submit and shows the message when validation fails", async () => {
        const onSubmit = vi.fn();
        render(<FormWrapper initial={{ email: "" }} onSubmit={onSubmit}>
            <FormField fieldName="email" label="Email" validation={required} />
            <Button type="submit">Save</Button>
        </FormWrapper>);
        await submit();
        expect(onSubmit).not.toHaveBeenCalled();
        expect(screen.getByText("This field is required")).toBeInTheDocument();
    });

    it("validates after the first blur, then on every change", async () => {
        render(<FormWrapper initial={{ email: "" }}>
            <FormField fieldName="email" label="Email" validation={email} />
        </FormWrapper>);
        const input = screen.getByLabelText(/^Email/);
        await userEvent.type(input, "nope");
        expect(screen.queryByText("Please enter a valid email address")).toBeNull();
        await userEvent.tab();
        expect(screen.getByText("Please enter a valid email address")).toBeInTheDocument();
        await userEvent.type(input, "@a.co");
        expect(screen.queryByText("Please enter a valid email address")).toBeNull();
    });

    it("drops a removed field's validator so it can't block submit", async () => {
        const onSubmit = vi.fn();
        function Toggle() {
            const [shown, setShown] = useState(true);
            return <FormWrapper initial={{ a: "" }} onSubmit={onSubmit}>
                {shown && <FormField fieldName="a" label="A" validation={required} />}
                <Button onClick={() => setShown(false)}>Hide</Button>
                <Button type="submit">Save</Button>
            </FormWrapper>;
        }
        render(<Toggle />);
        await userEvent.click(screen.getByRole("button", { name: "Hide" }));
        await submit();
        expect(onSubmit).toHaveBeenCalled();
    });

    it("resets values and errors when `initial` changes", async () => {
        function Reset() {
            const [initial, setInitial] = useState({ a: "" });
            return <>
                <FormWrapper initial={initial}>
                    <FormField fieldName="a" label="A" validation={required} />
                    <Button type="submit">Save</Button>
                </FormWrapper>
                <button onClick={() => setInitial({ a: "fresh" })}>reset</button>
            </>;
        }
        render(<Reset />);
        await submit();
        expect(screen.getByText("This field is required")).toBeInTheDocument();
        await userEvent.click(screen.getByRole("button", { name: "reset" }));
        expect(screen.getByLabelText(/^A/)).toHaveValue("fresh");
        expect(screen.queryByText("This field is required")).toBeNull();
    });

    it("writes nested paths", async () => {
        const onSubmit = vi.fn();
        render(<FormWrapper initial={{ contact: { name: "" } }} onSubmit={onSubmit}>
            <FormField fieldName="contact.name" label="Contact" />
            <Button type="submit">Save</Button>
        </FormWrapper>);
        await userEvent.type(screen.getByLabelText("Contact"), "Bo");
        await submit();
        expect(onSubmit).toHaveBeenCalledWith({ contact: { name: "Bo" } });
    });
});

describe("SelectField and CheckboxField", () => {
    it("bind a choice and a boolean", async () => {
        const onSubmit = vi.fn();
        render(<FormWrapper initial={{ interval: "", agree: false }} onSubmit={onSubmit}>
            <SelectField fieldName="interval" label="Interval" options={[{ label: "Month", value: "month" }, { label: "Year", value: "year" }]} />
            <CheckboxField fieldName="agree" label="Agree" />
            <Button type="submit">Save</Button>
        </FormWrapper>);
        await userEvent.selectOptions(screen.getByLabelText("Interval"), "year");
        await userEvent.click(screen.getByLabelText("Agree"));
        await submit();
        expect(onSubmit).toHaveBeenCalledWith({ interval: "year", agree: true });
    });
});

describe("FormArray", () => {
    it("fills to minimumItems once under StrictMode, and adds and removes items", async () => {
        const onSubmit = vi.fn();
        render(<StrictMode>
            <FormWrapper initial={{ people: [] as { name: string }[] }} onSubmit={onSubmit}>
                <FormArray fieldName="people" createItem={() => ({ name: "" })} minimumItems={1}>
                    <ArrayField fieldName="name" label="Name" />
                </FormArray>
                <Button type="submit">Save</Button>
            </FormWrapper>
        </StrictMode>);
        expect(screen.getAllByLabelText("Name")).toHaveLength(1);
        await userEvent.click(screen.getByRole("button", { name: /add/i }));
        expect(screen.getAllByLabelText("Name")).toHaveLength(2);
        await userEvent.type(screen.getAllByLabelText("Name")[1]!, "Cy");
        await submit();
        expect(onSubmit).toHaveBeenCalledWith({ people: [{ name: "" }, { name: "Cy" }] });
    });

    it("exposes the form through useFormFull", async () => {
        function Peek() {
            const { form, setFormField } = useFormFull<{ n: string }>();
            return <button onClick={() => setFormField("n", "set")}>{form.n || "empty"}</button>;
        }
        render(<FormWrapper initial={{ n: "" }}><Peek /></FormWrapper>);
        await userEvent.click(screen.getByRole("button", { name: "empty" }));
        expect(screen.getByRole("button", { name: "set" })).toBeInTheDocument();
    });
});
