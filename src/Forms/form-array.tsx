import { createContext, useContext, useEffect } from "react";
import { FormField } from "./form-fields";
import { FormFullContext } from "./form-wrapper";
import { Button } from "../ui/button";
import { X } from "lucide-react";

interface ArrayFieldContextValue {
    getFieldPath: (fieldName: string) => string;
}

const ArrayFieldContext = createContext<ArrayFieldContextValue | null>(null);

interface FormArrayProps<TItem extends Record<string, any>> {
    fieldName: string;
    children: React.ReactNode;
    createItem: () => TItem;
    minimumItems?: number;
    className?: string;
    itemClassName?: string;
    itemHeader?: (index: number) => React.ReactNode;
    addLabel?: string;
    removeLabel?: string;
}

export function FormArray<TItem extends Record<string, any>>({
    fieldName,
    children,
    createItem,
    minimumItems = 1,
    className,
    itemClassName,
    itemHeader,
    addLabel = "Add",
}: FormArrayProps<TItem>) {
    const formContext = useContext(FormFullContext);

    if (!formContext) {
        throw new Error("FormArray must be used within a FormWrapper");
    }

    const { getFormField, insertArrayItem, removeArrayItem } = formContext;

    const items = getFormField(fieldName) as TItem[] | undefined;
    const normalizedItems = Array.isArray(items) ? items : [];

    useEffect(() => {
        if (minimumItems < 1) return;
        if (normalizedItems.length >= minimumItems) return;

        for (let i = normalizedItems.length; i < minimumItems; i++) {
            insertArrayItem(fieldName, createItem());
        }
    }, [createItem, fieldName, insertArrayItem, minimumItems]);

    return (
        <div className={className ?? "flex flex-col gap-4"}>
            {normalizedItems.map((_, index) => (
                <ArrayFieldContext.Provider
                    key={index}
                    value={{ getFieldPath: (childFieldName: string) => `${fieldName}.${index}.${childFieldName}` }}
                >
                    <div className={itemClassName ?? "border border-trim rounded-xl p-4 flex flex-col gap-2"}>
                        <div className="flex items-center justify-between">
                            <h3 className="font-medium text-sm">{itemHeader ? itemHeader(index) : `Item ${index + 1}`}</h3>
                            {normalizedItems.length > minimumItems && (
                                <X
                                    className="h-4 w-4 text-error cursor-pointer"
                                    onClick={() => removeArrayItem(fieldName, index)}
                                />
                            )}
                        </div>
                        {children}
                    </div>
                </ArrayFieldContext.Provider>
            ))}

            <Button
                className="self-start"
                onClick={() => insertArrayItem(fieldName, createItem())}>
                {addLabel}
            </Button>
        </div>
    )
}

interface ArrayFieldProps extends React.ComponentProps<typeof FormField> {
    fieldName: string;
}

export function ArrayField({ fieldName, ...props }: ArrayFieldProps) {
    const context = useContext(ArrayFieldContext);

    if (!context) {
        throw new Error("ArrayField must be used within a FormArray item");
    }

    return <FormField fieldName={context.getFieldPath(fieldName)} {...props} />;
}