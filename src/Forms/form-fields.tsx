import { InputHTMLAttributes, useContext, useEffect, useState } from "react";
import { twMerge } from "tailwind-merge";
import { FormContext, FormContextType } from "./form-wrapper";
import { required } from "./form-validations";

export type inputValue = InputHTMLAttributes<HTMLInputElement>["value"];

interface FormFieldProps extends InputHTMLAttributes<HTMLInputElement> {
    fieldName: string;
    label?: string;
    validation?: (value: inputValue) => string[] | undefined;
}

export function FormField({ fieldName, label, validation, ...inputProps }: FormFieldProps) {
    const [touched, setTouched] = useState(false);
    const fieldContext = useContext(FormContext);
    if (!fieldContext) {
        throw new Error("FormField must be used within a FormWrapper");
    }
    const { field, setField, errors, setErrors } = fieldContext(fieldName);

    //const error = touched ? validation?.(inputProps.value) : null;  run through setErrors
    useEffect(() => {   //Instantiate validate for use by wrapper
        if (validation) {
            setErrors({ errors: [validation] });
        }
    }, [validation]);

    useEffect(() => {   //Run validation on change after field has been touched
        if (touched && validation) {
            setErrors({ errors: [validation], messages: validation(field) });
        }
    }, [field, touched, validation, setErrors]);

    const displayLabel = label ?? fieldName.replace(/([A-Z])/g, ' $1').trim();

    return (
        <div className="flex flex-col flex-1">
            <label htmlFor={fieldName} className="text-sm font-medium text-text">
                {displayLabel}
            </label>
            <input
                {...inputProps}
                id={fieldName}
                type={inputProps.type ?? "text"}
                placeholder={inputProps.placeholder ?? displayLabel}
                className={twMerge(`
                    mt-1 block w-full rounded-md 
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

export function TitleField({ ...props }: FormFieldProps) {

    return (
        <FormField
            {...props}
            label="Title"
            validation={required}
        />
    )
}