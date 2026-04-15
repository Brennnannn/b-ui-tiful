import { createContext, useReducer } from "react";
import { inputValue } from "./form-fields";
import { validator } from "./form-validations";

type Primitive = string | number | boolean | bigint | symbol | null | undefined | Date;

export type FieldPath<T> = T extends Primitive
    ? never
    : {
        [K in keyof T & string]: T[K] extends Primitive | Array<any>
        ? K
        : K | `${K}.${FieldPath<T[K]>}`
    }[keyof T & string];

export interface FormContextType {
    field: any;
    setField: React.Dispatch<any>;
    errors?: string[];
    setErrors: (params: SetErrorParams) => void;
}

export interface SetErrorParams {
    errors: validator[];
    messages?: string[];
}

export interface FormFullContextType {
    form: Record<string, any>;
    dispatch: React.Dispatch<{ type: string; value: inputValue }>;
}

export const FormContext = createContext<((field: string) => FormContextType) | null>(null);  //Create a context to provide our form state and dispatch function to child components
export const FormFullContext = createContext<FormFullContextType | null>(null);

interface FormWrapperProps<TForm extends Record<string, any>> {
    initial: TForm;
    children: React.ReactNode;
    className?: string;
    onSubmit?: (form: TForm) => void;
}

export function FormWrapper<TForm extends Record<string, any>>({ initial, children, className, onSubmit }: FormWrapperProps<TForm>) {

    type FieldError = {  //Error payload, keyed by field in reducer action
        messages?: string[];
        validation: validator;
    }

    type ErrorState = Record<string, FieldError | null>;

    const getByPath = (obj: any, path: string) => {
        return path.split(".").reduce<any>((acc, key) => (acc == null ? undefined : acc[key]), obj);
    }

    const setByPath = (obj: any, path: string, value: inputValue) => {
        const keys = path.split(".");
        const root = Array.isArray(obj) ? [...obj] : { ...obj };
        let cursor = root;

        for (let i = 0; i < keys.length - 1; i++) {
            const key = keys[i]!;
            const current = cursor[key];
            cursor[key] = Array.isArray(current)
                ? [...current]
                : (current && typeof current === "object")
                    ? { ...current }
                    : {};
            cursor = cursor[key];
        }

        const lastKey = keys[keys.length - 1]!;
        cursor[lastKey] = value;
        return root;
    }

    type FormAction = { type: string; value: inputValue };

    const [form, dispatch] = useReducer(
        (state: TForm, action: FormAction) => setByPath(state, action.type, action.value),
        initial
    );  //Use useReducer to manage our form state, initialized with the provided initial values
    const [errors, dispatchErrors] = useReducer(
        (state: ErrorState, action: { type: string; value: FieldError | null }) => ({ ...state, [action.type]: action.value }),
        {} as ErrorState
    );  //State to hold validation errors for our form fields
    //export const FormContext = createContext<[fieldsType, React.Dispatch<Action>] | null>(null);  //Create a context to provide our form state and dispatch function to child components

    const scopedContext = (fieldName: string) => {
        return {
            field: getByPath(form, fieldName), //Get the value of the specified field
            setField: (input: inputValue) => dispatch({ type: fieldName, value: input }), //dispatch the specified field
            errors: errors[fieldName]?.messages, //Get the error message for the specified field
            setErrors: ({ errors, messages }: SetErrorParams) => {  //Function to set validation errors for the specified field
                const newError: FieldError = {
                    messages,
                    validation: (value) => validator({ value, conditions: errors })
                };
                dispatchErrors({ type: fieldName, value: newError });
            }
        } as FormContextType;
    }

    const attemptSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        let hasErrors = false;
        for (const field in errors) {
            const error = errors[field];
            if (error) {
                const validationError = error.validation(getByPath(form, field));
                if (validationError) {
                    hasErrors = true;
                    dispatchErrors({ type: field, value: { ...error, messages: validationError } });
                }
            }
        }
        if (!hasErrors) onSubmit?.(form);
    }

    return (
        <FormFullContext.Provider value={{ form, dispatch }}>
            <FormContext.Provider value={scopedContext}>
                <form className={className}
                    onSubmit={e => attemptSubmit(e)}
                >
                    {children}
                </form>
            </FormContext.Provider>
        </FormFullContext.Provider>

    )
}