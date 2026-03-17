import { inputValue } from "./form-fields";

export type validator = (value: inputValue) => string[] | undefined;

interface validationParams {
    value: inputValue;
    conditions: validator[];
}

export const validator = ({ value, conditions }: validationParams) => {
    let error: string[] | undefined = undefined;
    for (const condition of conditions) {
        const conditionError = condition(value);
        if (conditionError) {
            error = error ? [...error, ...conditionError] : conditionError;
            break;
        }
    }
    return error;
}

export const required = (value: inputValue) => {
    if (!value || (typeof value === "string" && value.trim() === "")) return ["This field is required"];
    return undefined;
}

export const validEmail = (value: inputValue) => {
    if (!value || typeof value !== "string") return undefined;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(value)) return ["Please enter a valid email address"];
    return undefined;
}