import { createContext, useReducer } from "react";
import { inputValue } from "./form-fields";
import { validator } from "./form-validations";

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

export const FormContext = createContext<((field: PropertyKey) => FormContextType) | null>(null);  //Create a context to provide our form state and dispatch function to child components

interface FormWrapperProps {
    initial: any;
    children: React.ReactNode;
    onSubmit?: (form: any) => void;
}

export function FormWrapper({ initial, children, onSubmit }: FormWrapperProps) {

    type fieldsType = typeof initial;   //Get the type of our initial object
    type Action = { type: keyof fieldsType; value: fieldsType[keyof fieldsType] };  //Define an action type that can update any field in our state
    type FieldError = {  //Error payload, keyed by field in reducer action
        messages?: string[];
        validation: validator;
    }

    type ErrorState = Record<keyof fieldsType, FieldError | null>;

    function reducer<T>(state: T, action: { type: keyof T; value: T[keyof T] }): T {
        return { ...state, [action.type]: action.value } as T;
    }

    const [form, dispatch] = useReducer(reducer<fieldsType>, initial);  //Use useReducer to manage our form state, initialized with the provided initial values
    const [errors, dispatchErrors] = useReducer(reducer<ErrorState>, {} as ErrorState);  //State to hold validation errors for our form fields
    //export const FormContext = createContext<[fieldsType, React.Dispatch<Action>] | null>(null);  //Create a context to provide our form state and dispatch function to child components

    const scopedContext = (fieldName: keyof fieldsType) => {
        return {
            field: (form as fieldsType)[fieldName], //Get the value of the specified field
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
            const error = errors[field as keyof fieldsType];
            if (error) {
                const validationError = error.validation(form[field as keyof fieldsType]);
                if (validationError) {
                    hasErrors = true;
                    dispatchErrors({ type: field as keyof fieldsType, value: { ...error, messages: validationError } });
                }
            }
        }
        if (!hasErrors) onSubmit?.(form);
    }

    return (
        <FormContext.Provider value={scopedContext}>
            <form
                onSubmit={e => attemptSubmit(e)}
            >
                {children}
            </form>
        </FormContext.Provider>

    )
}