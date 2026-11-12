import { Plus } from "lucide-react";
import React, { useState } from "react";
import { TableResults, TableRow } from "@bear-behavior/ui";

type PriorityListProps = {
    items: string[];
    selectedId?: string;
    renderItem: (id: string, selected: boolean) => React.ReactNode;
    onChange: (items: string[]) => void;
    header?: string;
};

/**
 * An ordered list, top first, where one item is placed by clicking a "+" row between the others.
 * With `selectedId` the moved item is fixed (tag priority moves the tag being edited); without it,
 * clicking a row picks it (click it again to drop the pick), and a placement clears the pick.
 * `onChange` gets the whole new order; nothing is saved here.
 *
 * @param selectedId - The item every "+" row moves. Leave it out to let the user pick one.
 *
 * @example
 * <PriorityList items={ids} renderItem={(id) => <span>{names[id]}</span>} onChange={handleReorder} />
 */
export function PriorityList({ items, selectedId, renderItem, onChange, header = "Priority" }: PriorityListProps) {
    const [picked, setPicked] = useState<string | null>(null);
    const controlled = selectedId !== undefined;
    const moving = controlled ? selectedId : picked && items.includes(picked) ? picked : null;

    const handlePlace = (newIndex: number) => {
        if (!moving) return;
        onChange(adjustPriority(items, moving, newIndex));
        if (!controlled) setPicked(null);
    };

    const handlePick = (id: string) => setPicked((current) => (current === id ? null : id));

    // A "+" row before index i, unless the moving item is right there already (before or after it)
    const adjuster = (index: number) => moving && items[index] !== moving && items[index - 1] !== moving && (
        <TableRow key={`adjust-${index}`} className="flex !p-0 justify-center" onClick={() => handlePlace(index)}>
            <Plus className="h-4 w-4" />
        </TableRow>
    );

    return (
        <TableResults headers={[header]}>
            {items.map((id, index) => (
                <React.Fragment key={id}>
                    {adjuster(index)}
                    <TableRow
                        onClick={controlled ? undefined : () => handlePick(id)}
                        className={id === moving && !controlled ? "bg-hover-2" : undefined}
                    >
                        {renderItem(id, id === moving)}
                    </TableRow>
                </React.Fragment>
            ))}
            {adjuster(items.length)}
        </TableResults>
    );
}

/**
 * `items` with `id` moved to sit before what is now at `newIndex` (`items.length` places it last),
 * or added there when it isn't in the list yet.
 */
export function adjustPriority(items: string[], id: string, newIndex: number): string[] {
    const updated = [...items];
    const oldIndex = items.indexOf(id);
    if (oldIndex >= 0) updated.splice(oldIndex, 1);
    const adjustedIndex = oldIndex >= 0 && oldIndex < newIndex ? newIndex - 1 : newIndex;
    updated.splice(adjustedIndex, 0, id);
    return updated;
}
