import { InputHTMLAttributes, useContext, useEffect, useRef, useState } from "react";
import { twMerge } from "tailwind-merge";
import { FieldPath, FormContext, FormContextType } from "./form-wrapper";
import { required } from "./form-validations";

export type inputValue = InputHTMLAttributes<HTMLInputElement>["value"];

interface FormFieldProps<TForm extends Record<string, any> = Record<string, any>> extends InputHTMLAttributes<HTMLInputElement> {
    fieldName: FieldPath<TForm>;
    label?: string;
    validation?: (value: inputValue) => string[] | undefined;
}

export function FormField<TForm extends Record<string, any> = Record<string, any>>({ fieldName, label, validation, ...inputProps }: FormFieldProps<TForm>) {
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
            {label && <label htmlFor={fieldNameString} className="text-sm font-medium text-text">
                {displayLabel}
            </label>}
            <input
                {...inputProps}
                id={fieldNameString}
                type={inputProps.type ?? "text"}
                placeholder={inputProps.placeholder}
                className={twMerge(`
                    px-1 block w-full rounded-lg 
                    border border-trim bg-background 
                    text-text placeholder-textMuted 
                    focus:border-primary focus:ring-primary`,
                    inputProps.className)}
                value={field}
                onChange={e => setField(e.target.value)}
                onBlur={() => setTouched(true)}
            />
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

export function TitleField<TForm extends Record<string, any> = Record<string, any>>({ ...props }: FormFieldProps<TForm>) {

    return (
        <FormField
            {...props}
            label="Title"
            validation={required}
        />
    )
}