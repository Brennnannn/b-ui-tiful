import { HTMLInputTypeAttribute, InputHTMLAttributes, SelectHTMLAttributes, useContext, useEffect, useId, useRef, useState } from "react";
import { twMerge } from "tailwind-merge";
import { Path, FormContext } from "./form-wrapper";
import { required as requiredValidator, type Validator } from "./form-validations";
import { Eye, EyeOff, Info } from "lucide-react";
import { FIELD_FOCUS } from "../ui/field-style";

export type inputValue = InputHTMLAttributes<HTMLInputElement>["value"];

const inputStyle = twMerge("px-1 block w-full rounded-lg border bg-background placeholder-text-muted", FIELD_FOCUS);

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
    const fieldContext = useContext(FormContext);
    if (!fieldContext) {
        throw new Error("Form fields must be used within a FormWrapper");
    }
    const { field, setField, errors, setErrors, clearErrors } = fieldContext(fieldName);

    const validationRef = useRef(validation);
    const requiredRef = useRef(required);
    const setErrorsRef = useRef(setErrors);
    const clearErrorsRef = useRef(clearErrors);
    // `required` first, then the field's own validation; reads the refs, so later prop changes apply
    const validationRunnerRef = useRef((value: inputValue) =>
        (requiredRef.current ? requiredValidator(value) : undefined) ?? validationRef.current?.(value));

    useEffect(() => {
        validationRef.current = validation;
        requiredRef.current = required;
    }, [validation, required]);

    useEffect(() => {
        setErrorsRef.current = setErrors;
        clearErrorsRef.current = clearErrors;
    }, [setErrors, clearErrors]);

    useEffect(() => {   //Register the runner for the wrapper's submit check; unmounting drops it, so a hidden or removed field can't block submit
        setErrorsRef.current({ errors: [validationRunnerRef.current] });
        return () => clearErrorsRef.current();
    }, []);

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
        isRequired: !!required || validation === requiredValidator,
        /** ARIA for the input: required, invalid, and the info text and error it's described by. */
        aria: (info?: string) => ({
            "aria-required": !!required || validation === requiredValidator || undefined,
            "aria-invalid": hasErrors || undefined,
            "aria-describedby": [info ? infoId : "", hasErrors ? errorId : ""].filter(Boolean).join(" ") || undefined,
        }),
    };
}


type FieldLabelProps = {
    htmlFor: string;
    infoId: string;
    label?: string;
    info?: string;
    required?: boolean;
};

/** Internal label + optional info-icon row shared by every field component. Not exported. */
function FieldLabel({ htmlFor, infoId, label, info, required }: FieldLabelProps) {
    if (!label && !info) return null;
    return (
        <div className="flex flex-row gap-1 items-center" >
            {label && <label htmlFor={htmlFor} className="text-sm font-medium">
                {label}{required ? <span aria-hidden="true">*</span> : null}
            </label>}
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
                        className={twMerge(inputStyle, toggles && "pr-8", inputProps.className)}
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
                className={twMerge(inputStyle, selectProps.className)}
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
