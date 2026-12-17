# Forms

Generated from the source's JSDoc by `scripts/docs.mjs`. Don't edit by hand.

## Forms/form-fields.tsx

```ts
export type inputValue = InputHTMLAttributes<HTMLInputElement>["value"];
```

```ts
type FieldCommonProps = {
    label?: string;
    /** Help text on an info icon beside the label (a tooltip). Screen readers read it with the input. */
    info?: string;
    /** Must have a value: adds the `required` check ahead of `validation` and marks the label with `*`. */
    required?: boolean;
    /** Checks the value; return messages to show, or undefined. Doesn't mark the field required. */
    validation?: Validator;
};
```
Props every field takes on top of its element's own.

```ts
type FieldLabelProps = {
    /** The input the label names. Without it the label is a plain span with `labelId`, for a control that uses `aria-labelledby`. */
    htmlFor?: string;
    labelId?: string;
    infoId: string;
    label?: string;
    info?: string;
    required?: boolean;
};
```

```ts
type FieldTypeProps =
    | { type: 'password'; visible?: boolean }
    | { type?: Exclude<HTMLInputTypeAttribute, 'password'> | 'textarea'; visible?: never };
```
A password field may offer a show/hide toggle (`visible`, default true); no other type takes it.

```ts
type FormFieldProps<TForm extends object = Record<string, unknown>> = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'required'> & FieldTypeProps & FieldCommonProps & {
    fieldName: Path<TForm>;
};
```

```ts
export function FormField<TForm extends object = Record<string, unknown>>({ fieldName, label, validation, required, info, visible = true, ...inputProps }: FormFieldProps<TForm>)
```
A controlled input field that syncs with `FormWrapper` state.
Supports text, password, email, and textarea (via `type="textarea"`).
Runs validation after the field is first touched and on every subsequent change.
`required` marks the label with `*` and checks for a value; `validation` adds other checks
without marking it (`validation={required}` still marks it, for older call sites).

@param {Path<TForm>} fieldName - Dot-path key on the form state to bind to
@param {string} [label] - Display label; auto-derived from camelCase fieldName if omitted
@param {string} [info] - Tooltip text shown as an info icon next to the label
@param {boolean} [required] - Must have a value; shows `*`
@param {(value: inputValue) => string[] | undefined} [validation] - Validation function; return error strings or undefined
@param {string} [type] - Input type; use `"textarea"` to render a `<textarea>` instead
@param {boolean} [visible=true] - `type="password"` only: an eye button at the end of the field shows or hides the text
@param {string} [className] - Additional classes merged onto the input element

@example
```tsx
<FormField fieldName="email" label="Email" type="email" required validation={email} />
<FormField fieldName="seconds" inputMode="numeric" validation={numberRange(1, 600)} info="Seconds, 1 to 600" />
<FormField fieldName="notes" label="Notes" type="textarea" />
<FormField fieldName="password" type="password" visible={false} />
```

```ts
type ErrorHandlerProps = {
    id: string;
    messages?: string[];
};
```

```ts
export function TitleField<TForm extends object = Record<string, unknown>>({ ...props }: FormFieldProps<TForm>)
```
A `FormField` pre-configured with `label="Title"` and `required`.
Accepts all other `FormField` props; `label` and `required` are fixed.

@param {Path<TForm>} fieldName - Dot-path key on the form state for the title field

@example
```tsx
<TitleField fieldName="title" />
```

```ts
type CheckboxFieldProps<TForm extends object = Record<string, unknown>> = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'checked' | 'required'> & FieldCommonProps & {
    fieldName: Path<TForm>;
};
```

```ts
export function CheckboxField<TForm extends object = Record<string, unknown>>({ fieldName, label, info, required, validation, className, ...inputProps }: CheckboxFieldProps<TForm>)
```
A controlled checkbox bound to a boolean on `FormWrapper` state, with its label beside it.

@param {Path<TForm>} fieldName - Dot-path key on the form state; holds a boolean
@param {string} [label] - Display label; auto-derived from camelCase fieldName if omitted
@param {string} [info] - Tooltip text shown as an info icon next to the label
@param {boolean} [required] - Must be checked (e.g. accepting terms); shows `*`

@example
```tsx
<CheckboxField fieldName="projectRule" label="Project rule" />
<CheckboxField fieldName="terms" label="I accept the terms" required />
```

```ts
export type SelectOption = {
    label: string;
    value: string;
};
```
A single choice rendered by `SelectField`.

```ts
type SelectFieldProps<TForm extends object = Record<string, unknown>> = Omit<SelectHTMLAttributes<HTMLSelectElement>, 'children' | 'required'> & FieldCommonProps & {
    fieldName: Path<TForm>;
    options: SelectOption[];
    placeholder?: string;
};
```

```ts
export function SelectField<TForm extends object = Record<string, unknown>>({ fieldName, label, validation, required, info, options, placeholder, ...selectProps }: SelectFieldProps<TForm>)
```
A controlled dropdown field that syncs with `FormWrapper` state, matching `FormField`'s
validation and error-display behavior (validates after first touch, then on every change).
`required` marks the label with `*`.

@param {Path<TForm>} fieldName - Dot-path key on the form state to bind to
@param {SelectOption[]} options - Choices rendered as `<option>` elements
@param {string} [label] - Display label; auto-derived from camelCase fieldName if omitted
@param {string} [info] - Tooltip text shown as an info icon next to the label
@param {string} [placeholder] - Disabled placeholder option shown when no value is selected
@param {(value: inputValue) => string[] | undefined} [validation] - Validation function; return error strings or undefined
@param {string} [className] - Additional classes merged onto the select element

@example
```tsx
<SelectField
  fieldName="interval"
  label="Interval"
  options={[{ label: 'Month', value: 'month' }, { label: 'Year', value: 'year' }]}
  required
/>
```

```ts
export type SliderOption = {
    value: string;
    /** What the option shows: text, an icon, any component. Keep it to one line; the slider is a field's height. */
    content: ReactNode;
    /** The option's name for screen readers when `content` isn't plain text (an icon alone, say). */
    label?: string;
};
```
One choice of a `SliderField`.

```ts
type SliderFieldProps<TForm extends object = Record<string, unknown>> = FieldCommonProps & {
    fieldName: Path<TForm>;
    options: SliderOption[];
    disabled?: boolean;
    /** Classes merged onto the slider's track. */
    className?: string;
};
```

```ts
export function SliderField<TForm extends object = Record<string, unknown>>({ fieldName, label, info, required, validation, options, disabled, className }: SliderFieldProps<TForm>)
```
A choice between a few options as a segmented slider, bound to a string on `FormWrapper` state:
the selected option sits on a primary highlight that slides between them. Options take any
content (text, an icon and text, a component). It has the same height, border and focus ring as
a `FormField`, so it lines up with inputs in a row. Validation and `required` work as on other
fields; with no value set, no option is highlighted.

A radio group for screen readers and keyboards: Tab reaches the selected option, arrow keys
(and Home/End) move the choice.

@param {Path<TForm>} fieldName - Dot-path key on the form state; holds the selected option's `value`
@param {SliderOption[]} options - The choices, left to right: `{ value, content, label? }`
@param {string} [label] - Display label; auto-derived from camelCase fieldName if omitted
@param {string} [info] - Tooltip text shown as an info icon next to the label
@param {boolean} [required] - Must have a value; shows `*`
@param {(value: inputValue) => string[] | undefined} [validation] - Validation function; return error strings or undefined
@param {boolean} [disabled] - No option can be picked (a disabled `<fieldset>` around it does the same)
@param {string} [className] - Classes merged onto the track

@example
```tsx
<SliderField<RuleForm>
  fieldName="kind"
  label="Kind"
  options={[
    { value: "agent", content: <><Bot className="h-4 w-4" /> Agent</> },
    { value: "mechanical", content: <><Terminal className="h-4 w-4" /> Mechanical</> },
  ]}
/>
```

## Forms/form-array.tsx

```ts
type ArrayFieldContextValue = {
    getFieldPath: (fieldName: string) => string;
};
```

```ts
type FormArrayProps<TItem extends object> = {
    fieldName: string;
    children: React.ReactNode;
    createItem: () => TItem;
    minimumItems?: number;
    className?: string;
    itemClassName?: string;
    itemHeader?: (index: number) => React.ReactNode;
    addLabel?: string;
    removeLabel?: string;
};
```

```ts
export function FormArray<TItem extends object>({
    fieldName,
    children,
    createItem,
    minimumItems = 1,
    className,
    itemClassName,
    itemHeader,
    addLabel = "Add",
}: FormArrayProps<TItem>)
```
Renders a dynamic list of repeated form item groups backed by an array field in `FormWrapper`.
Each item is wrapped in an `ArrayFieldContext` so nested `ArrayField` components resolve paths automatically.
Enforces `minimumItems` by pre-populating the array on mount.

@param {string} fieldName - Dot-path key on the form state that holds the array
@param {React.ReactNode} children - Field components (use `ArrayField` inside to get scoped paths)
@param {() => TItem} createItem - Factory that returns a fresh blank item object
@param {number} [minimumItems=1] - Minimum number of items to keep; remove button is hidden when at this count
@param {string} [className] - Class override for the outer container (default: `flex flex-col gap-4`)
@param {string} [itemClassName] - Class override for each item card
@param {(index: number) => React.ReactNode} [itemHeader] - Optional render function for per-item headings
@param {string} [addLabel="Add"] - Label for the add button

@example
```tsx
<FormArray fieldName="contacts" createItem={() => ({ name: '', phone: '' })}>
  <ArrayField fieldName="name" label="Name" />
  <ArrayField fieldName="phone" label="Phone" />
</FormArray>
```

```ts
export function useArrayFieldPath()
```
Resolves a leaf key to its full path within the current `FormArray` item, for fields
`ArrayField` doesn't cover (a `SelectField`, or one that reads a sibling's value).

@example
```tsx
const path = useArrayFieldPath();
<SelectField fieldName={path("type")} options={options} />
```

```ts
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
```

```ts
type ArrayFieldProps = DistributiveOmit<React.ComponentProps<typeof FormField<Record<string, unknown>>>, "fieldName"> & {
    fieldName: string;
};
```

```ts
export function ArrayField({ fieldName, ...props }: ArrayFieldProps)
```
A `FormField` variant for use inside a `FormArray` item.
Automatically prefixes `fieldName` with the parent array path and index,
so you pass only the leaf key (e.g. `"name"` not `"contacts.0.name"`).

@param {string} fieldName - Leaf field key within the current array item
@param {string} [label] - Display label for the input
@param {(value: inputValue) => string[] | undefined} [validation] - Optional validation function

@example
```tsx
<FormArray fieldName="contacts" createItem={() => ({ name: '' })}>
  <ArrayField fieldName="name" label="Name" required />
</FormArray>
```

## Forms/form-wrapper.tsx

```ts
type Leaf = string | number | boolean | bigint | symbol | null | undefined | Date | File | Blob
    | Map<unknown, unknown> | Set<unknown> | ((...args: never[]) => unknown);
```
Values a path stops at: it never descends into these.

```ts
type MaxDepth = 6;
```
How deep `Path` descends before stopping; keeps recursive shapes like `Json` finite.

```ts
export type Path<T, D extends 0[] = []> = D["length"] extends MaxDepth ? never
    : T extends Leaf ? never
    : T extends ReadonlyArray<infer U>
        ? `${number}` | `${number}.${Path<NonNullable<U>, [...D, 0]>}`
        : {
            [K in keyof T & string]: K | `${K}.${Path<NonNullable<T[K]>, [...D, 0]>}`
        }[keyof T & string];
```
Every dot-path into `T`, including array indexes: for `{ notes: { content: string }[] }` that's
`"notes" | `notes.${number}` | `notes.${number}.content``. An untyped form (`Record<string, unknown>`) gives `string`.

```ts
type Missing<T> = [Extract<T, null | undefined>] extends [never] ? never : undefined;
```
Adds `undefined` when `T` may be missing, since a path through it reads `undefined`.

```ts
export type PathValue<T, P extends string> =
    T extends ReadonlyArray<infer U>
        ? P extends `${number}.${infer R}` ? PathValue<NonNullable<U>, R> | Missing<U>
        : P extends `${number}` ? U
        : never
    : P extends `${infer K}.${infer R}`
        ? K extends keyof T ? PathValue<NonNullable<T[K]>, R> | Missing<T[K]> : never
    : P extends keyof T ? T[P]
    : never;
```
The value at dot-path `P` in `T` (see `Path`).

```ts
type ArrayItem<V> = NonNullable<V> extends ReadonlyArray<infer U> ? U : unknown extends V ? unknown : never;
```
The item type of the array at a path; `unknown` for an untyped form.

```ts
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
```
Per-field binding handed to `FormField`/`SelectField` by `FormContext`.

```ts
export type FormValidation<TForm extends object> = { [P in Path<TForm>]?: Validator | Validator[] };
```
Rules kept on the `FormWrapper` itself, by field path: one validator or a list (the first that
fails gives the message). They run on every submit whether or not the field is rendered.

```ts
export type SetErrorParams = {
    errors: Validator[];
    messages?: string[];
};
```

```ts
export type FormFullContextType<TForm extends object = Record<string, unknown>> = {
    form: TForm;
    dispatch: React.Dispatch<FormAction>;
    getFormField: <P extends Path<TForm>>(field: P) => PathValue<TForm, P>;
    setFormField: <P extends Path<TForm>>(field: P, value: PathValue<TForm, P>) => void;
    insertArrayItem: <P extends Path<TForm>>(field: P, value: ArrayItem<PathValue<TForm, P>>, index?: number) => void;
    removeArrayItem: (field: Path<TForm>, index: number) => void;
    validate: () => boolean;
};
```
Full form access returned by `useFormFull<TForm>()`, typed by the form's fields type.

```ts
export const FormContext = createContext<((field: string) => FormContextType) | null>(null);
```

```ts
type FormFullStore = {
    form: object;
    dispatch: React.Dispatch<FormAction>;
    getFormField: (field: string) => unknown;
    setFormField: (field: string, value: unknown) => void;
    insertArrayItem: (field: string, value: unknown, index?: number) => void;
    removeArrayItem: (field: string, index: number) => void;
    validate: () => boolean;
};
```
What the provider actually holds: paths and values unchecked. `useFormFull<TForm>()` types it.

```ts
export type FormAction =
    | { kind: "set"; type: string; value: unknown }
    | { kind: "reset"; value: object }
    | { kind: "array-insert"; type: string; value: unknown; index?: number }
    | { kind: "array-remove"; type: string; index: number };
```

```ts
export function useFormFull<TForm extends object>(): FormFullContextType<TForm>
```
Full access to the enclosing `FormWrapper`'s state, typed by the form's fields type. Pass the same
type the `FormWrapper` was given; paths and values passed to `setFormField`/`getFormField` are checked against it.

@example
```tsx
const { form, setFormField } = useFormFull<ClientFields>();
setFormField(`notes.${index}.content`, value);
```

```ts
type Indexable = Record<string, unknown>;
```
An object or array viewed as string-keyed, for path walking.

```ts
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
```

```ts
export function FormWrapper<TForm extends object>({ initial, children, className, onSubmit, onChange, validation, onInvalid }: FormWrapperProps<TForm>)
```
Manages form state for a typed form object and exposes two contexts:
- `FormContext` (per-field binding used by `FormField`)
- the full form, read with `useFormFull<TForm>()` (used by `FormArray` and custom consumers)

Runs all registered field validators on submit and blocks the `onSubmit` callback if any fail.
Resets form state and clears errors when `initial` reference changes. The `<form>` is
`noValidate`: the package's validators are the only checks, so a stray `required` or `min`
attribute can't pop up the browser's own bubble in a different style.

@param {TForm} initial - Initial form values; must be a stable reference to avoid reset loops
@param {React.ReactNode} children - Form field components (`FormField`, `FormArray`, etc.)
The `<form>` is layout-transparent (`display: contents`) by default, so its children lay out
as if it weren't there and a parent's height chain passes straight through. Passing a
`className` with a display utility (e.g. `flex flex-col gap-2`) gives it a box of its own.

@param {string} [className] - Classes merged onto the underlying `<form>` element
@param {(form: TForm) => void} [onSubmit] - Callback invoked with the validated form; not called on validation failure
@param {(form: TForm) => void} [onChange] - Called with the form after every change, for apps that save as you type
@param {FormValidation<TForm>} [validation] - Rules by field path, checked on every submit even when the field isn't
rendered. A field's own `required`/`validation` only exist while it's rendered (so a hidden or conditional field can't
block submit); put rules here for fields that may never render, like the fields on a tab the user never opens.
A rendered field runs these too as you type, shows their messages, and shows `*` when they include `required`.
A message for a field that isn't rendered is kept and shows when the field renders.
@param {(paths: Path<TForm>[]) => void} [onInvalid] - Called with the failing paths when a submit is blocked, e.g. to
open the tab that holds the first one

@example
```tsx
<FormWrapper initial={{ name: '', email: '' }} onSubmit={handleSave}>
  <FormField fieldName="name" label="Name" required />
  <FormField fieldName="email" label="Email" type="email" required validation={email} />
  <Button type="submit">Save</Button>
</FormWrapper>

// A form split over tabs: rules on the wrapper check every tab, and a blocked submit opens the first failing one
<FormWrapper
  initial={initial}
  validation={{ name: required, "billing.email": [required, email] }}
  onInvalid={(paths) => setTab(tabOf(paths[0]))}
  onSubmit={save}
>
  {tab === "general" ? <GeneralFields /> : <BillingFields />}
</FormWrapper>
```

## Forms/form-validations.ts

```ts
export type Validator = (value: inputValue) => string[] | undefined;
```

```ts
interface validationParams {
    value: inputValue;
    conditions: Validator[];
}
```

```ts
export const validator = ({ value, conditions }: validationParams) => …
```

```ts
export const required = (value: inputValue) => …
```

```ts
export const minLength = (min: number): Validator => …
```

```ts
export const maxLength = (max: number): Validator => …
```

```ts
export const hasSpecialChar = (value: inputValue) => …
```

```ts
export const hasNumber = (value: inputValue) => …
```

```ts
export const hasUpperCase = (value: inputValue) => …
```

```ts
export const hasLowerCase = (value: inputValue) => …
```

```ts
export const numberRange = (min?: number, max?: number): Validator => …
```
A number within `[min, max]` (either end optional, both inclusive). Text that isn't a number
fails with "Must be a number". Pair it with a `type="text" inputMode="numeric"` field: the
package's validation replaces the browser's own number checks.

@example
```tsx
<FormField fieldName="seconds" inputMode="numeric" validation={numberRange(1, 600)} />
```

```ts
export const matchesPattern = (pattern: RegExp, message: string): Validator => …
```

```ts
export const email = (value: inputValue) => …
```

```ts
export const phone = (value: inputValue) => …
```

```ts
export const url = (value: inputValue) => …
```

```ts
export const eq = (password: string): Validator => …
```

```ts
export const pastDate = (value: inputValue) => …
```
