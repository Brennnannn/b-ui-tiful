import { createContext, useEffect, useReducer, useState } from "react";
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
    dispatch: React.Dispatch<FormAction>;
    getFormField: (field: string) => any;
    setFormField: (field: string, value: any) => void;
    insertArrayItem: (field: string, value: any, index?: number) => void;
    removeArrayItem: (field: string, index: number) => void;
    validate: () => boolean;
}

export const FormContext = createContext<((field: string) => FormContextType) | null>(null);  //Create a context to provide our form state and dispatch function to child components
export const FormFullContext = createContext<FormFullContextType | null>(null);

export type FormAction =
    | { kind: "set"; type: string; value: any }
    | { kind: "reset"; value: Record<string, any> }
    | { kind: "array-insert"; type: string; value: any; index?: number }
    | { kind: "array-remove"; type: string; index: number };

interface FormWrapperProps<TForm extends Record<string, any>> {
    initial: TForm;
    children: React.ReactNode;
    className?: string;
    onSubmit?: (form: TForm) => void;
}

/**
 * Manages form state for a typed form object and exposes two contexts:
 * - `FormContext` (per-field binding used by `FormField`)
 * - `FormFullContext` (full form access used by `FormArray` and custom consumers)
 *
 * Runs all registered field validators on submit and blocks the `onSubmit` callback if any fail.
 * Resets form state and clears errors when `initial` reference changes.
 *
 * @param {TForm} initial - Initial form values; must be a stable reference to avoid reset loops
 * @param {React.ReactNode} children - Form field components (`FormField`, `FormArray`, etc.)
 * @param {string} [className] - Class applied to the underlying `<form>` element
 * @param {(form: TForm) => void} [onSubmit] - Callback invoked with the validated form; not called on validation failure
 *
 * @example
 * ```tsx
 * <FormWrapper initial={{ name: '', email: '' }} onSubmit={handleSave}>
 *   <FormField fieldName="name" label="Name" validation={required} />
 *   <FormField fieldName="email" label="Email" type="email" validation={email} />
 *   <Button type="submit">Save</Button>
 * </FormWrapper>
 * ```
 */
export function FormWrapper<TForm extends Record<string, any>>({ initial, children, className, onSubmit }: FormWrapperProps<TForm>) {

    type FieldError = {  //Error payload, keyed by field in reducer action
        messages?: string[];
        validation: validator;
    }

    type ErrorState = Record<string, FieldError | null>;
    type ErrorAction = {
        type?: string;
        value?: FieldError | null;
        reset?: boolean;
    };

    const getByPath = (obj: any, path: string) => {
        return path.split(".").reduce<any>((acc, key) => (acc == null ? undefined : acc[key]), obj);
    }

    const isArrayIndex = (segment: string) => /^\d+$/.test(segment);

    const setByPath = (obj: any, path: string, value: any) => {
        const keys = path.split(".");
        const root = Array.isArray(obj) ? [...obj] : { ...obj };
        let cursor = root;

        for (let i = 0; i < keys.length - 1; i++) {
            const key = keys[i]!;
            const nextKey = keys[i + 1]!;
            const current = cursor[key];
            cursor[key] = Array.isArray(current)
                ? [...current]
                : (current && typeof current === "object")
                    ? { ...current }
                    : isArrayIndex(nextKey)
                        ? []
                        : {};
            cursor = cursor[key];
        }

        const lastKey = keys[keys.length - 1]!;
        cursor[lastKey] = value;
        return root;
    }

    const insertByPath = (obj: any, path: string, value: any, index?: number) => {
        const current = getByPath(obj, path);
        const array = Array.isArray(current) ? [...current] : [];
        const safeIndex = index === undefined
            ? array.length
            : Math.max(0, Math.min(index, array.length));
        array.splice(safeIndex, 0, value);
        return setByPath(obj, path, array);
    }

    const removeByPath = (obj: any, path: string, index: number) => {
        const current = getByPath(obj, path);
        const array = Array.isArray(current) ? [...current] : [];
        if (index < 0 || index >= array.length) return obj;
        array.splice(index, 1);
        return setByPath(obj, path, array);
    }

    const [initialized, setInitialized] = useState<TForm>(initial);

    const [form, dispatch] = useReducer(
        (state: TForm, action: FormAction) => {
            if (action.kind === "reset") {
                return action.value as TForm;
            }
            if (action.kind === "array-insert") {
                return insertByPath(state, action.type, action.value, action.index);
            }
            if (action.kind === "array-remove") {
                return removeByPath(state, action.type, action.index);
            }
            return setByPath(state, action.type, action.value);
        },
        initial
    );  //Use useReducer to manage our form state, initialized with the provided initial values

    const [errors, dispatchErrors] = useReducer(
        (state: ErrorState, action: ErrorAction) => {
            if (action.reset) {
                return {} as ErrorState;
            }
            if (action.type) {
                return { ...state, [action.type]: action.value ?? null };
            }
            return state;
        },
        {} as ErrorState
    );  //State to hold validation errors for our form fields

    useEffect(() => {
        if (initialized !== initial) {
            dispatchErrors({ reset: true })
            dispatch({ kind: "reset", value: initial })
            setInitialized(initial);
        }
    }, [initial, initialized])

    const scopedContext = (fieldName: string) => {
        return {
            field: getByPath(form, fieldName), //Get the value of the specified field
            setField: (input: inputValue) => dispatch({ kind: "set", type: fieldName, value: input }), //dispatch the specified field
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

    const validate = (): boolean => {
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
        return !hasErrors;
    }

    const attemptSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (validate()) onSubmit?.(form);
    }

    return (
        <FormFullContext.Provider value={{
            form,
            dispatch,
            getFormField: (field) => getByPath(form, field),
            setFormField: (field, value) => dispatch({ kind: "set", type: field, value }),
            insertArrayItem: (field, value, index) => dispatch({ kind: "array-insert", type: field, value, index }),
            removeArrayItem: (field, index) => dispatch({ kind: "array-remove", type: field, index }),
            validate
        }}>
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