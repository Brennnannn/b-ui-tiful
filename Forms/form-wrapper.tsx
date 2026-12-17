import { createContext, useContext, useEffect, useEffectEvent, useReducer, useState } from "react";
import { twMerge } from "tailwind-merge";
import { inputValue } from "./form-fields";
import { validator, required as requiredValidator, type Validator } from "./form-validations";

/** Values a path stops at: it never descends into these. */
type Leaf = string | number | boolean | bigint | symbol | null | undefined | Date | File | Blob
    | Map<unknown, unknown> | Set<unknown> | ((...args: never[]) => unknown);

/** How deep `Path` descends before stopping; keeps recursive shapes like `Json` finite. */
type MaxDepth = 6;

/**
 * Every dot-path into `T`, including array indexes: for `{ notes: { content: string }[] }` that's
 * `"notes" | `notes.${number}` | `notes.${number}.content``. An untyped form (`Record<string, unknown>`) gives `string`.
 */
export type Path<T, D extends 0[] = []> = D["length"] extends MaxDepth ? never
    : T extends Leaf ? never
    : T extends ReadonlyArray<infer U>
        ? `${number}` | `${number}.${Path<NonNullable<U>, [...D, 0]>}`
        : {
            [K in keyof T & string]: K | `${K}.${Path<NonNullable<T[K]>, [...D, 0]>}`
        }[keyof T & string];

/** Adds `undefined` when `T` may be missing, since a path through it reads `undefined`. */
type Missing<T> = [Extract<T, null | undefined>] extends [never] ? never : undefined;

/** The value at dot-path `P` in `T` (see `Path`). */
export type PathValue<T, P extends string> =
    T extends ReadonlyArray<infer U>
        ? P extends `${number}.${infer R}` ? PathValue<NonNullable<U>, R> | Missing<U>
        : P extends `${number}` ? U
        : never
    : P extends `${infer K}.${infer R}`
        ? K extends keyof T ? PathValue<NonNullable<T[K]>, R> | Missing<T[K]> : never
    : P extends keyof T ? T[P]
    : never;

/** The item type of the array at a path; `unknown` for an untyped form. */
type ArrayItem<V> = NonNullable<V> extends ReadonlyArray<infer U> ? U : unknown extends V ? unknown : never;

/** Per-field binding handed to `FormField`/`SelectField` by `FormContext`. */
export type FormContextType = {
    field: inputValue;
    setField: (value: inputValue) => void;
    errors?: string[];
    setErrors: (params: SetErrorParams) => void;
    /** Drops the field's validator, so a field that's no longer rendered can't block submit. */
    clearErrors: () => void;
    /** Registers the field's validator for the submit check, keeping any message already shown for it. */
    register: (validation: Validator) => void;
    /** Runs the wrapper's own `validation` rules for this field (undefined when it has none or they pass). */
    formCheck: Validator;
    /** The wrapper's `validation` rules for this field include `required`. */
    formRequired: boolean;
};

/**
 * Rules kept on the `FormWrapper` itself, by field path: one validator or a list (the first that
 * fails gives the message). They run on every submit whether or not the field is rendered.
 */
export type FormValidation<TForm extends object> = { [P in Path<TForm>]?: Validator | Validator[] };

export type SetErrorParams = {
    errors: Validator[];
    messages?: string[];
};

/** Full form access returned by `useFormFull<TForm>()`, typed by the form's fields type. */
export type FormFullContextType<TForm extends object = Record<string, unknown>> = {
    form: TForm;
    dispatch: React.Dispatch<FormAction>;
    getFormField: <P extends Path<TForm>>(field: P) => PathValue<TForm, P>;
    setFormField: <P extends Path<TForm>>(field: P, value: PathValue<TForm, P>) => void;
    insertArrayItem: <P extends Path<TForm>>(field: P, value: ArrayItem<PathValue<TForm, P>>, index?: number) => void;
    removeArrayItem: (field: Path<TForm>, index: number) => void;
    validate: () => boolean;
};

export const FormContext = createContext<((field: string) => FormContextType) | null>(null);  //Create a context to provide our form state and dispatch function to child components
/** What the provider actually holds: paths and values unchecked. `useFormFull<TForm>()` types it. */
type FormFullStore = {
    form: object;
    dispatch: React.Dispatch<FormAction>;
    getFormField: (field: string) => unknown;
    setFormField: (field: string, value: unknown) => void;
    insertArrayItem: (field: string, value: unknown, index?: number) => void;
    removeArrayItem: (field: string, index: number) => void;
    validate: () => boolean;
};

const FormFullContext = createContext<FormFullStore | null>(null);

export type FormAction =
    | { kind: "set"; type: string; value: unknown }
    | { kind: "reset"; value: object }
    | { kind: "array-insert"; type: string; value: unknown; index?: number }
    | { kind: "array-remove"; type: string; index: number };

/**
 * Full access to the enclosing `FormWrapper`'s state, typed by the form's fields type. Pass the same
 * type the `FormWrapper` was given; paths and values passed to `setFormField`/`getFormField` are checked against it.
 *
 * @example
 * ```tsx
 * const { form, setFormField } = useFormFull<ClientFields>();
 * setFormField(`notes.${index}.content`, value);
 * ```
 */
export function useFormFull<TForm extends object>(): FormFullContextType<TForm> {
    const context = useContext(FormFullContext);
    if (!context) {
        throw new Error("useFormFull must be used within a FormWrapper");
    }
    // The context can't carry the wrapper's generic; the caller names the type the wrapper was given
    return context as unknown as FormFullContextType<TForm>;
}

/** An object or array viewed as string-keyed, for path walking. */
type Indexable = Record<string, unknown>;

const isArrayIndex = (segment: string) => /^\d+$/.test(segment);

const getByPath = (obj: unknown, path: string): unknown => {
    return path.split(".").reduce<unknown>((acc, key) => (acc == null ? undefined : (acc as Indexable)[key]), obj);
}

const setByPath = <T,>(obj: T, path: string, value: unknown): T => {
    const keys = path.split(".");
    const root = (Array.isArray(obj) ? [...obj] : { ...obj }) as Indexable;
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
        cursor = cursor[key] as Indexable;
    }

    const lastKey = keys[keys.length - 1]!;
    cursor[lastKey] = value;
    return root as T;
}

const insertByPath = <T,>(obj: T, path: string, value: unknown, index?: number): T => {
    const current = getByPath(obj, path);
    const array: unknown[] = Array.isArray(current) ? [...current] : [];
    const safeIndex = index === undefined
        ? array.length
        : Math.max(0, Math.min(index, array.length));
    array.splice(safeIndex, 0, value);
    return setByPath(obj, path, array);
}

const removeByPath = <T,>(obj: T, path: string, index: number): T => {
    const current = getByPath(obj, path);
    const array: unknown[] = Array.isArray(current) ? [...current] : [];
    if (index < 0 || index >= array.length) return obj;
    array.splice(index, 1);
    return setByPath(obj, path, array);
}

type FormWrapperProps<TForm extends object> = {
    initial: TForm;
    children: React.ReactNode;
    className?: string;
    onSubmit?: (form: TForm) => void;
    /** Called with the whole form after each change (typing, `setFormField`, array edits); not on a reset from a new `initial`. */
    onChange?: (form: TForm) => void;
    /** Rules by field path that run on every submit, rendered or not (a field on a tab that never opened). */
    validation?: FormValidation<TForm>;
    /** Called with the failing paths when a submit is blocked: wrapper rules first, in their order, then rendered fields. */
    onInvalid?: (paths: Path<TForm>[]) => void;
};

/**
 * Manages form state for a typed form object and exposes two contexts:
 * - `FormContext` (per-field binding used by `FormField`)
 * - the full form, read with `useFormFull<TForm>()` (used by `FormArray` and custom consumers)
 *
 * Runs all registered field validators on submit and blocks the `onSubmit` callback if any fail.
 * Resets form state and clears errors when `initial` reference changes. The `<form>` is
 * `noValidate`: the package's validators are the only checks, so a stray `required` or `min`
 * attribute can't pop up the browser's own bubble in a different style.
 *
 * @param {TForm} initial - Initial form values; must be a stable reference to avoid reset loops
 * @param {React.ReactNode} children - Form field components (`FormField`, `FormArray`, etc.)
 * The `<form>` is layout-transparent (`display: contents`) by default, so its children lay out
 * as if it weren't there and a parent's height chain passes straight through. Passing a
 * `className` with a display utility (e.g. `flex flex-col gap-2`) gives it a box of its own.
 *
 * @param {string} [className] - Classes merged onto the underlying `<form>` element
 * @param {(form: TForm) => void} [onSubmit] - Callback invoked with the validated form; not called on validation failure
 * @param {(form: TForm) => void} [onChange] - Called with the form after every change, for apps that save as you type
 * @param {FormValidation<TForm>} [validation] - Rules by field path, checked on every submit even when the field isn't
 * rendered. A field's own `required`/`validation` only exist while it's rendered (so a hidden or conditional field can't
 * block submit); put rules here for fields that may never render, like the fields on a tab the user never opens.
 * A rendered field runs these too as you type, shows their messages, and shows `*` when they include `required`.
 * A message for a field that isn't rendered is kept and shows when the field renders.
 * @param {(paths: Path<TForm>[]) => void} [onInvalid] - Called with the failing paths when a submit is blocked, e.g. to
 * open the tab that holds the first one
 *
 * @example
 * ```tsx
 * <FormWrapper initial={{ name: '', email: '' }} onSubmit={handleSave}>
 *   <FormField fieldName="name" label="Name" required />
 *   <FormField fieldName="email" label="Email" type="email" required validation={email} />
 *   <Button type="submit">Save</Button>
 * </FormWrapper>
 *
 * // A form split over tabs: rules on the wrapper check every tab, and a blocked submit opens the first failing one
 * <FormWrapper
 *   initial={initial}
 *   validation={{ name: required, "billing.email": [required, email] }}
 *   onInvalid={(paths) => setTab(tabOf(paths[0]))}
 *   onSubmit={save}
 * >
 *   {tab === "general" ? <GeneralFields /> : <BillingFields />}
 * </FormWrapper>
 * ```
 */
export function FormWrapper<TForm extends object>({ initial, children, className, onSubmit, onChange, validation, onInvalid }: FormWrapperProps<TForm>) {

    type FieldError = {  //Error payload, keyed by field in reducer action
        messages?: string[];
        /** The rendered field's check; absent while the field isn't rendered (its message may still be kept). */
        validation?: Validator;
    }

    type ErrorState = Record<string, FieldError | null>;
    type ErrorAction = {
        type?: string;
        value?: FieldError | null;
        /** Sets the field's validator and keeps its message (a field rendering). */
        register?: Validator;
        reset?: boolean;
    };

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
                // Messages go; each field's validator stays (fields register it once, on mount)
                return Object.fromEntries(Object.entries(state).map(([field, error]) => [field, error && { ...error, messages: undefined }])) as ErrorState;
            }
            if (action.type && action.register) {
                return { ...state, [action.type]: { messages: state[action.type]?.messages, validation: action.register } };
            }
            if (action.type) {
                return { ...state, [action.type]: action.value ?? null };
            }
            return state;
        },
        {} as ErrorState
    );  //State to hold validation errors for our form fields

    // A new `initial` resets the form and its errors, adjusted during render (no extra pass through an effect)
    if (initialized !== initial) {
        dispatchErrors({ reset: true })
        dispatch({ kind: "reset", value: initial })
        setInitialized(initial);
    }

    // Every new form value is a change, except the ones that are `initial` itself (mount, reset)
    const notifyChange = useEffectEvent((next: TForm) => onChange?.(next));
    useEffect(() => {
        if (form !== initialized) notifyChange(form);
    }, [form, initialized]);

    const rulesFor = (fieldName: string): Validator[] => {
        const rules = (validation as Record<string, Validator | Validator[] | undefined> | undefined)?.[fieldName];
        return rules === undefined ? [] : Array.isArray(rules) ? rules : [rules];
    }
    const formCheck = (fieldName: string, value: inputValue) => {
        const rules = rulesFor(fieldName);
        return rules.length ? validator({ value, conditions: rules }) : undefined;
    }

    const scopedContext = (fieldName: string): FormContextType => {
        return {
            field: getByPath(form, fieldName) as inputValue, //Get the value of the specified field
            setField: (input: inputValue) => dispatch({ kind: "set", type: fieldName, value: input }), //dispatch the specified field
            errors: errors[fieldName]?.messages, //Get the error message for the specified field
            setErrors: ({ errors, messages }: SetErrorParams) => {  //Function to set validation errors for the specified field
                const newError: FieldError = {
                    messages,
                    validation: (value) => validator({ value, conditions: errors })
                };
                dispatchErrors({ type: fieldName, value: newError });
            },
            // A field with wrapper rules keeps its message when it stops rendering, to show again when it's back
            clearErrors: () => dispatchErrors({
                type: fieldName,
                value: rulesFor(fieldName).length && errors[fieldName]?.messages ? { messages: errors[fieldName]?.messages } : null
            }),
            register: (fieldValidation: Validator) => dispatchErrors({ type: fieldName, register: fieldValidation }),
            formCheck: (value) => formCheck(fieldName, value),
            formRequired: rulesFor(fieldName).includes(requiredValidator)
        };
    }

    /** Checks every rendered field and every wrapper rule; returns the failing paths. */
    const findInvalid = (): string[] => {
        const invalid: string[] = [];
        // Wrapper rules first (in their order), then rendered fields; a rendered field's check already includes its wrapper rules
        const paths = [...new Set([...Object.keys(validation ?? {}), ...Object.keys(errors)])];
        for (const field of paths) {
            const error = errors[field];
            const value = getByPath(form, field) as inputValue;
            if (!error?.validation && !rulesFor(field).length) continue;
            const messages = error?.validation ? error.validation(value) : formCheck(field, value);
            if (messages) invalid.push(field);
            if (messages || error?.messages) dispatchErrors({ type: field, value: { ...error, messages } });
        }
        return invalid;
    }

    const validate = (): boolean => findInvalid().length === 0;

    const attemptSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const invalid = findInvalid();
        if (invalid.length === 0) onSubmit?.(form);
        else onInvalid?.(invalid as Path<TForm>[]);
    }

    // Stored untyped: `useFormFull<TForm>()` restores the type on the way out
    const full: FormFullStore = {
        form,
        dispatch,
        getFormField: (field) => getByPath(form, field),
        setFormField: (field, value) => dispatch({ kind: "set", type: field, value }),
        insertArrayItem: (field, value, index) => dispatch({ kind: "array-insert", type: field, value, index }),
        removeArrayItem: (field, index) => dispatch({ kind: "array-remove", type: field, index }),
        validate
    };

    return (
        <FormFullContext.Provider value={full}>
            <FormContext.Provider value={scopedContext}>
                <form className={twMerge("contents", className)}
                    noValidate
                    onSubmit={e => attemptSubmit(e)}
                >
                    {children}
                </form>
            </FormContext.Provider>
        </FormFullContext.Provider>

    )
}
