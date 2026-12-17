import { HTMLInputTypeAttribute, InputHTMLAttributes, KeyboardEvent, ReactNode, SelectHTMLAttributes, useContext, useEffect, useId, useRef, useState } from "react";
import { twMerge } from "tailwind-merge";
import { Path, FormContext } from "./form-wrapper";
import { required as requiredValidator, type Validator } from "./form-validations";
import { Eye, EyeOff, Info } from "lucide-react";
import { FIELD_FOCUS, FIELD_FOCUS_WITHIN, FIELD_HEIGHT } from "../ui/field-style";

export type inputValue = InputHTMLAttributes<HTMLInputElement>["value"];

const inputStyle = twMerge("px-1 block w-full rounded-lg border bg-background placeholder-text-muted", FIELD_FOCUS);
/** One-line controls (inputs, selects) also share the field height; a textarea keeps its rows. */
const lineStyle = twMerge(inputStyle, FIELD_HEIGHT);

/** Props every field takes on top of its element's own. */
type FieldCommonProps = {
    label?: string;
    /** Help text on an info icon beside the label (a tooltip). Screen readers read it with the input. */
    info?: string;
    /** Must have a value: adds the `required` check ahead of `validation` and marks the label with `*`. */
    required?: boolean;
    /** Checks the value; return messages to show, or undefined. Doesn't mark the field required. */
    validation?: Validator;
};

/**
 * Internal binding shared by every field component (`FormField`, `SelectField`, ...): reads the
 * current value and setter from `FormContext`, and wires up the "validate after first touch, then
 * on every change" behavior. Not exported; field components are the only intended consumers.
 */
function useFieldBinding(fieldName: string, validation?: Validator, required?: boolean) {
    const [touched, setTouched] = useState(false);
    // React keeps the component when a swap renders a field for another path in the same place
    // (switching tabs, say): start untouched for the new path
    const [boundName, setBoundName] = useState(fieldName);
    if (boundName !== fieldName) {
        setBoundName(fieldName);
        setTouched(false);
    }
    const fieldContext = useContext(FormContext);
    if (!fieldContext) {
        throw new Error("Form fields must be used within a FormWrapper");
    }
    const { field, setField, errors, setErrors, clearErrors, register, formCheck, formRequired } = fieldContext(fieldName);

    const validationRef = useRef(validation);
    const requiredRef = useRef(required);
    const setErrorsRef = useRef(setErrors);
    const clearErrorsRef = useRef(clearErrors);
    const registerRef = useRef(register);
    const formCheckRef = useRef(formCheck);
    // `required` first, then the field's own validation, then the wrapper's rules for it; reads the refs, so later prop changes apply
    const validationRunnerRef = useRef((value: inputValue) =>
        (requiredRef.current ? requiredValidator(value) : undefined) ?? validationRef.current?.(value) ?? formCheckRef.current(value));

    useEffect(() => {
        validationRef.current = validation;
        requiredRef.current = required;
    }, [validation, required]);

    useEffect(() => {
        setErrorsRef.current = setErrors;
        clearErrorsRef.current = clearErrors;
        registerRef.current = register;
        formCheckRef.current = formCheck;
    }, [setErrors, clearErrors, register, formCheck]);

    useEffect(() => {   //Register the runner for the wrapper's submit check (keeping a message from an earlier submit); unmounting or moving to another path drops it, so a hidden or removed field can't block submit
        registerRef.current(validationRunnerRef.current);
        // The ref still holds the old path's clear when the path changes (cleanups run before the effect that updates it)
        return () => clearErrorsRef.current();
    }, [fieldName]);

    // Whether the field is showing an error (from a failed submit, say): then it re-checks as you type, before any blur
    const showingErrorRef = useRef(false);
    useEffect(() => {
        showingErrorRef.current = !!errors && errors.length > 0;
    }, [errors]);

    useEffect(() => {   //Run validation on change after field has been touched, or while it shows an error
        if (touched || showingErrorRef.current) {
            const messages = validationRunnerRef.current(field);
            setErrorsRef.current({ errors: [validationRunnerRef.current], messages });
        }
    }, [field, touched]);

    // Unique ids, so two forms with the same field names on one page don't share labels
    const id = useId();
    const infoId = `${id}-info`;
    const errorId = `${id}-error`;
    const hasErrors = !!errors && errors.length > 0;

    return {
        field, setField, errors, onBlur: () => setTouched(true), id, infoId, errorId,
        isRequired: !!required || validation === requiredValidator || formRequired,
        /** ARIA for the input: required, invalid, and the info text and error it's described by. */
        aria: (info?: string) => ({
            "aria-required": !!required || validation === requiredValidator || formRequired || undefined,
            "aria-invalid": hasErrors || undefined,
            "aria-describedby": [info ? infoId : "", hasErrors ? errorId : ""].filter(Boolean).join(" ") || undefined,
        }),
    };
}


type FieldLabelProps = {
    /** The input the label names. Without it the label is a plain span with `labelId`, for a control that uses `aria-labelledby`. */
    htmlFor?: string;
    labelId?: string;
    infoId: string;
    label?: string;
    info?: string;
    required?: boolean;
};

/** Internal label + optional info-icon row shared by every field component. Not exported. */
function FieldLabel({ htmlFor, labelId, infoId, label, info, required }: FieldLabelProps) {
    if (!label && !info) return null;
    const text = <>{label}{required ? <span aria-hidden="true">*</span> : null}</>;
    return (
        <div className="flex flex-row gap-1 items-center" >
            {label && (htmlFor
                ? <label htmlFor={htmlFor} id={labelId} className="text-sm font-medium">{text}</label>
                : <span id={labelId} className="text-sm font-medium">{text}</span>)}
            {info && (
                // A button so keyboard and screen-reader users can reach the tooltip text too
                <button type="button" id={infoId} title={info} aria-label={info} className="rounded-sm cursor-help">
                    <Info className="h-3 w-3 text-text-muted" />
                </button>
            )}
        </div>
    );
}

/** A password field may offer a show/hide toggle (`visible`, default true); no other type takes it. */
type FieldTypeProps =
    | { type: 'password'; visible?: boolean }
    | { type?: Exclude<HTMLInputTypeAttribute, 'password'> | 'textarea'; visible?: never };

type FormFieldProps<TForm extends object = Record<string, unknown>> = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'required'> & FieldTypeProps & FieldCommonProps & {
    fieldName: Path<TForm>;
};

/**
 * A controlled input field that syncs with `FormWrapper` state.
 * Supports text, password, email, and textarea (via `type="textarea"`).
 * Runs validation after the field is first touched and on every subsequent change.
 * `required` marks the label with `*` and checks for a value; `validation` adds other checks
 * without marking it (`validation={required}` still marks it, for older call sites).
 *
 * @param {Path<TForm>} fieldName - Dot-path key on the form state to bind to
 * @param {string} [label] - Display label; auto-derived from camelCase fieldName if omitted
 * @param {string} [info] - Tooltip text shown as an info icon next to the label
 * @param {boolean} [required] - Must have a value; shows `*`
 * @param {(value: inputValue) => string[] | undefined} [validation] - Validation function; return error strings or undefined
 * @param {string} [type] - Input type; use `"textarea"` to render a `<textarea>` instead
 * @param {boolean} [visible=true] - `type="password"` only: an eye button at the end of the field shows or hides the text
 * @param {string} [className] - Additional classes merged onto the input element
 *
 * @example
 * ```tsx
 * <FormField fieldName="email" label="Email" type="email" required validation={email} />
 * <FormField fieldName="seconds" inputMode="numeric" validation={numberRange(1, 600)} info="Seconds, 1 to 600" />
 * <FormField fieldName="notes" label="Notes" type="textarea" />
 * <FormField fieldName="password" type="password" visible={false} />
 * ```
 */
export function FormField<TForm extends object = Record<string, unknown>>({ fieldName, label, validation, required, info, visible = true, ...inputProps }: FormFieldProps<TForm>) {
    const fieldNameString = String(fieldName);
    const { field, setField, errors, onBlur, id, infoId, errorId, isRequired, aria } = useFieldBinding(fieldNameString, validation, required);
    const [shown, setShown] = useState(false);
    const toggles = inputProps.type === 'password' && visible;

    const displayLabel = label ?? fieldNameString.replace(/([A-Z])/g, ' $1').trim();

    return (
        <div className="flex flex-col flex-1">
            <FieldLabel htmlFor={id} infoId={infoId} label={displayLabel} info={info} required={isRequired} />

            {inputProps.type == 'textarea' ?
                <textarea
                    id={id}
                    name={fieldNameString}
                    {...aria(info)}
                    placeholder={inputProps.placeholder}
                    className={twMerge(inputStyle, inputProps.className)}
                    rows={5}
                    value={field ?? ''}
                    onChange={e => setField(e.target.value)}
                    onBlur={onBlur}
                />

                : <div className="relative">
                    <input
                        {...inputProps}
                        id={id}
                        name={fieldNameString}
                        {...aria(info)}
                        // A shown password is a text field holding the same value
                        type={toggles && shown ? "text" : inputProps.type ?? "text"}
                        placeholder={inputProps.placeholder}
                        className={twMerge(lineStyle, toggles && "pr-8", inputProps.className)}
                        value={field ?? ''}
                        onChange={e => setField(e.target.value)}
                        onBlur={onBlur}
                    />
                    {toggles && (
                        <button
                            type="button"
                            title={shown ? "Hide" : "Show"}
                            aria-label={shown ? "Hide password" : "Show password"}
                            aria-pressed={shown}
                            onClick={() => setShown((value) => !value)}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-text-muted hover:text-text cursor-pointer"
                        >
                            {shown ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                    )}
                </div>}
            <ErrorHandler id={errorId} messages={errors} />
        </div>
    )
}

type ErrorHandlerProps = {
    id: string;
    messages?: string[];
};

function ErrorHandler({ id, messages }: ErrorHandlerProps) {
    if (!messages || messages.length === 0) return null;
    return (
        <div id={id} aria-live="polite" className="mt-1 text-sm text-error">
            {messages.map((msg, idx) => (
                <div key={idx}>{msg}</div>
            ))}
        </div>
    )
}

/**
 * A `FormField` pre-configured with `label="Title"` and `required`.
 * Accepts all other `FormField` props; `label` and `required` are fixed.
 *
 * @param {Path<TForm>} fieldName - Dot-path key on the form state for the title field
 *
 * @example
 * ```tsx
 * <TitleField fieldName="title" />
 * ```
 */
export function TitleField<TForm extends object = Record<string, unknown>>({ ...props }: FormFieldProps<TForm>) {

    return (
        <FormField
            {...props}
            label="Title"
            required
        />
    )
}

type CheckboxFieldProps<TForm extends object = Record<string, unknown>> = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'checked' | 'required'> & FieldCommonProps & {
    fieldName: Path<TForm>;
};

/**
 * A controlled checkbox bound to a boolean on `FormWrapper` state, with its label beside it.
 *
 * @param {Path<TForm>} fieldName - Dot-path key on the form state; holds a boolean
 * @param {string} [label] - Display label; auto-derived from camelCase fieldName if omitted
 * @param {string} [info] - Tooltip text shown as an info icon next to the label
 * @param {boolean} [required] - Must be checked (e.g. accepting terms); shows `*`
 *
 * @example
 * ```tsx
 * <CheckboxField fieldName="projectRule" label="Project rule" />
 * <CheckboxField fieldName="terms" label="I accept the terms" required />
 * ```
 */
export function CheckboxField<TForm extends object = Record<string, unknown>>({ fieldName, label, info, required, validation, className, ...inputProps }: CheckboxFieldProps<TForm>) {
    const fieldNameString = String(fieldName);
    const { field, setField, errors, onBlur, id, infoId, errorId, isRequired, aria } = useFieldBinding(fieldNameString, validation, required);

    const displayLabel = label ?? fieldNameString.replace(/([A-Z])/g, ' $1').trim();

    return (
        <div className="flex flex-col">
            <div className="flex flex-row gap-2 items-center">
                <input
                    {...inputProps}
                    id={id}
                    name={fieldNameString}
                    {...aria(info)}
                    type="checkbox"
                    className={twMerge("h-4 w-4 accent-primary cursor-pointer", className)}
                    checked={Boolean(field)}
                    // The binding is typed for input values; a checkbox stores a boolean
                    onChange={e => setField(e.target.checked as unknown as inputValue)}
                    onBlur={onBlur}
                />
                <FieldLabel htmlFor={id} infoId={infoId} label={displayLabel} info={info} required={isRequired} />
            </div>
            <ErrorHandler id={errorId} messages={errors} />
        </div>
    )
}

/** A single choice rendered by `SelectField`. */
export type SelectOption = {
    label: string;
    value: string;
};

type SelectFieldProps<TForm extends object = Record<string, unknown>> = Omit<SelectHTMLAttributes<HTMLSelectElement>, 'children' | 'required'> & FieldCommonProps & {
    fieldName: Path<TForm>;
    options: SelectOption[];
    placeholder?: string;
};

/**
 * A controlled dropdown field that syncs with `FormWrapper` state, matching `FormField`'s
 * validation and error-display behavior (validates after first touch, then on every change).
 * `required` marks the label with `*`.
 *
 * @param {Path<TForm>} fieldName - Dot-path key on the form state to bind to
 * @param {SelectOption[]} options - Choices rendered as `<option>` elements
 * @param {string} [label] - Display label; auto-derived from camelCase fieldName if omitted
 * @param {string} [info] - Tooltip text shown as an info icon next to the label
 * @param {string} [placeholder] - Disabled placeholder option shown when no value is selected
 * @param {(value: inputValue) => string[] | undefined} [validation] - Validation function; return error strings or undefined
 * @param {string} [className] - Additional classes merged onto the select element
 *
 * @example
 * ```tsx
 * <SelectField
 *   fieldName="interval"
 *   label="Interval"
 *   options={[{ label: 'Month', value: 'month' }, { label: 'Year', value: 'year' }]}
 *   required
 * />
 * ```
 */
export function SelectField<TForm extends object = Record<string, unknown>>({ fieldName, label, validation, required, info, options, placeholder, ...selectProps }: SelectFieldProps<TForm>) {
    const fieldNameString = String(fieldName);
    const { field, setField, errors, onBlur, id, infoId, errorId, isRequired, aria } = useFieldBinding(fieldNameString, validation, required);

    const displayLabel = label ?? fieldNameString.replace(/([A-Z])/g, ' $1').trim();

    return (
        <div className="flex flex-col flex-1">
            <FieldLabel htmlFor={id} infoId={infoId} label={displayLabel} info={info} required={isRequired} />

            <select
                {...selectProps}
                id={id}
                name={fieldNameString}
                {...aria(info)}
                className={twMerge(lineStyle, selectProps.className)}
                value={field ?? ''}
                onChange={e => setField(e.target.value)}
                onBlur={onBlur}
            >
                {placeholder && <option value="" disabled>{placeholder}</option>}
                {options.map(option => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                ))}
            </select>
            <ErrorHandler id={errorId} messages={errors} />
        </div>
    )
}

/** One choice of a `SliderField`. */
export type SliderOption = {
    value: string;
    /** What the option shows: text, an icon, any component. Keep it to one line; the slider is a field's height. */
    content: ReactNode;
    /** The option's name for screen readers when `content` isn't plain text (an icon alone, say). */
    label?: string;
};

type SliderFieldProps<TForm extends object = Record<string, unknown>> = FieldCommonProps & {
    fieldName: Path<TForm>;
    options: SliderOption[];
    disabled?: boolean;
    /** Classes merged onto the slider's track. */
    className?: string;
};

/**
 * A choice between a few options as a segmented slider, bound to a string on `FormWrapper` state:
 * the selected option sits on a primary highlight that slides between them. Options take any
 * content (text, an icon and text, a component). It has the same height, border and focus ring as
 * a `FormField`, so it lines up with inputs in a row. Validation and `required` work as on other
 * fields; with no value set, no option is highlighted.
 *
 * A radio group for screen readers and keyboards: Tab reaches the selected option, arrow keys
 * (and Home/End) move the choice.
 *
 * @param {Path<TForm>} fieldName - Dot-path key on the form state; holds the selected option's `value`
 * @param {SliderOption[]} options - The choices, left to right: `{ value, content, label? }`
 * @param {string} [label] - Display label; auto-derived from camelCase fieldName if omitted
 * @param {string} [info] - Tooltip text shown as an info icon next to the label
 * @param {boolean} [required] - Must have a value; shows `*`
 * @param {(value: inputValue) => string[] | undefined} [validation] - Validation function; return error strings or undefined
 * @param {boolean} [disabled] - No option can be picked (a disabled `<fieldset>` around it does the same)
 * @param {string} [className] - Classes merged onto the track
 *
 * @example
 * ```tsx
 * <SliderField<RuleForm>
 *   fieldName="kind"
 *   label="Kind"
 *   options={[
 *     { value: "agent", content: <><Bot className="h-4 w-4" /> Agent</> },
 *     { value: "mechanical", content: <><Terminal className="h-4 w-4" /> Mechanical</> },
 *   ]}
 * />
 * ```
 */
export function SliderField<TForm extends object = Record<string, unknown>>({ fieldName, label, info, required, validation, options, disabled, className }: SliderFieldProps<TForm>) {
    const fieldNameString = String(fieldName);
    const { field, setField, errors, onBlur, id, infoId, errorId, isRequired, aria } = useFieldBinding(fieldNameString, validation, required);
    const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);

    const displayLabel = label ?? fieldNameString.replace(/([A-Z])/g, ' $1').trim();
    const labelId = `${id}-label`;
    const selected = options.findIndex(option => option.value === field);

    const choose = (index: number) => {
        const option = options[index];
        if (!option) return;
        setField(option.value);
        optionRefs.current[index]?.focus();
    };

    const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
        const from = selected < 0 ? 0 : selected;
        const last = options.length - 1;
        const to = e.key === "ArrowRight" || e.key === "ArrowDown" ? (from + 1) % options.length
            : e.key === "ArrowLeft" || e.key === "ArrowUp" ? (from - 1 + options.length) % options.length
            : e.key === "Home" ? 0
            : e.key === "End" ? last
            : undefined;
        if (to === undefined) return;
        e.preventDefault();
        choose(to);
    };

    return (
        <div className="flex flex-col flex-1">
            <FieldLabel labelId={labelId} infoId={infoId} label={displayLabel} info={info} required={isRequired} />
            <div
                id={id}
                role="radiogroup"
                aria-labelledby={displayLabel ? labelId : undefined}
                aria-disabled={disabled || undefined}
                {...aria(info)}
                onKeyDown={onKeyDown}
                // Touched once focus leaves the whole group, not when it moves between options
                onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) onBlur(); }}
                className={twMerge("relative grid grid-flow-col auto-cols-fr p-0.5 rounded-lg border bg-background", FIELD_HEIGHT, FIELD_FOCUS_WITHIN, className)}
            >
                {selected >= 0 && (
                    <span
                        aria-hidden="true"
                        className="absolute inset-y-0.5 left-0.5 rounded-md bg-primary transition-transform duration-200 ease-out motion-reduce:transition-none"
                        style={{ width: `calc((100% - 0.25rem) / ${options.length})`, transform: `translateX(${selected * 100}%)` }}
                    />
                )}
                {options.map((option, index) => {
                    const checked = index === selected;
                    return (
                        <button
                            key={option.value}
                            ref={el => { optionRefs.current[index] = el; }}
                            type="button"
                            role="radio"
                            aria-checked={checked}
                            aria-label={option.label}
                            disabled={disabled}
                            // One tab stop: the selected option, or the first when none is
                            tabIndex={checked || (selected < 0 && index === 0) ? 0 : -1}
                            onClick={() => choose(index)}
                            className={twMerge(
                                "relative flex flex-row items-center justify-center gap-2 min-w-0 px-3 rounded-md text-sm whitespace-nowrap overflow-hidden",
                                "focus:outline-hidden transition-colors cursor-pointer disabled:cursor-default disabled:opacity-60",
                                checked ? "text-white" : "text-text-muted enabled:hover:text-text"
                            )}
                        >
                            {option.content}
                        </button>
                    );
                })}
            </div>
            <ErrorHandler id={errorId} messages={errors} />
        </div>
    )
}
