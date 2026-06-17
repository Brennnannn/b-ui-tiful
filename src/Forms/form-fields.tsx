import { InputHTMLAttributes, useContext, useEffect, useRef, useState } from "react";
import { twMerge } from "tailwind-merge";
import { FieldPath, FormContext, FormContextType } from "./form-wrapper";
import { required } from "./form-validations";
import { Info } from "lucide-react";

export type inputValue = InputHTMLAttributes<HTMLInputElement>["value"];

interface FormFieldProps<TForm extends Record<string, any> = Record<string, any>> extends InputHTMLAttributes<HTMLInputElement> {
    fieldName: FieldPath<TForm>;
    label?: string;
    info?: string;

    validation?: (value: inputValue) => string[] | undefined;
}

/**
 * A controlled input field that syncs with `FormWrapper` state.
 * Supports text, password, email, and textarea (via `type="textarea"`).
 * Runs validation after the field is first touched and on every subsequent change.
 * Renders a label with a required indicator (`*`) when a validation function is provided.
 *
 * @param {FieldPath<TForm>} fieldName - Dot-path key on the form state to bind to
 * @param {string} [label] - Display label; auto-derived from camelCase fieldName if omitted
 * @param {string} [info] - Tooltip text shown as an info icon next to the label
 * @param {(value: inputValue) => string[] | undefined} [validation] - Validation function; return error strings or undefined
 * @param {string} [type] - Input type; use `"textarea"` to render a `<textarea>` instead
 * @param {string} [className] - Additional classes merged onto the input element
 *
 * @example
 * ```tsx
 * <FormField fieldName="email" label="Email" type="email" validation={email} />
 * <FormField fieldName="notes" label="Notes" type="textarea" />
 * ```
 */
export function FormField<TForm extends Record<string, any> = Record<string, any>>({ fieldName, label, validation, info: info, ...inputProps }: FormFieldProps<TForm>) {
    const [touched, setTouched] = useState(false);
    const fieldContext = useContext(FormContext);
    if (!fieldContext) {
        throw new Error("FormField must be used within a FormWrapper");
    }
    const fieldNameString = String(fieldName);
    const { field, setField, errors, setErrors } = fieldContext(fieldNameString);

    const validationRef = useRef(validation);
    const setErrorsRef = useRef(setErrors);
    const validationRunnerRef = useRef((value: inputValue) => validationRef.current?.(value));

    const style = `px-1 block w-full rounded-lg 
                    border border-trim bg-background 
                    text-text placeholder-text-muted 
                    focus:border-primary focus:ring-primary`;

    useEffect(() => {
        validationRef.current = validation;
    }, [validation]);

    useEffect(() => {
        setErrorsRef.current = setErrors;
    }, [setErrors]);

    //const error = touched ? validation?.(inputProps.value) : null;  run through setErrors
    useEffect(() => {   //Instantiate validate for use by wrapper
        if (validationRef.current) {
            setErrorsRef.current({ errors: [validationRunnerRef.current] });
        }
    }, []);

    useEffect(() => {   //Run validation on change after field has been touched
        if (touched && validationRef.current) {
            const messages = validationRunnerRef.current(field);
            setErrorsRef.current({ errors: [validationRunnerRef.current], messages });
        }
    }, [field, touched]);

    const displayLabel = label ?? fieldNameString.replace(/([A-Z])/g, ' $1').trim();

    return (
        <div className="flex flex-col flex-1">
            <div className="flex flex-row gap-1 items-center" >
                {label && <label htmlFor={fieldNameString} className="text-sm font-medium text-text">
                    {displayLabel}{validation == undefined ? "" : "*"}
                </label>}
                {info && (
                    <div title={info}>
                        <Info className="h-3 w-3 text-text-muted cursor-pointer" />
                    </div>
                )}
            </div>

            {inputProps.type == 'textarea' ?
                <textarea
                    id={fieldNameString}
                    placeholder={inputProps.placeholder}
                    className={twMerge(style, inputProps.className)}
                    rows={5}
                    value={field}
                    onChange={e => setField(e.target.value)}
                    onBlur={() => setTouched(true)}
                />

                : <input
                    {...inputProps}
                    id={fieldNameString}
                    type={inputProps.type ?? "text"}
                    placeholder={inputProps.placeholder}
                    className={twMerge(style, inputProps.className)}
                    value={field}
                    onChange={e => setField(e.target.value)}
                    onBlur={() => setTouched(true)}
                />}
            <ErrorHandler messages={errors} />
        </div>
    )
}

interface ErrorHandlerProps {
    messages?: string[];
}

function ErrorHandler({ messages }: ErrorHandlerProps) {
    if (!messages || messages.length === 0) return null;
    return (
        <div className="mt-1 text-sm text-error">
            {messages.map((msg, idx) => (
                <div key={idx}>{msg}</div>
            ))}
        </div>
    )
}

/**
 * A `FormField` pre-configured with `label="Title"` and `required` validation.
 * Accepts all other `FormField` props; `label` and `validation` are fixed.
 *
 * @param {FieldPath<TForm>} fieldName - Dot-path key on the form state for the title field
 *
 * @example
 * ```tsx
 * <TitleField fieldName="title" />
 * ```
 */
export function TitleField<TForm extends Record<string, any> = Record<string, any>>({ ...props }: FormFieldProps<TForm>) {

    return (
        <FormField
            {...props}
            label="Title"
            validation={required}
        />
    )
}