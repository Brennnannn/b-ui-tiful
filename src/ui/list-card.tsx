import React from "react"
import { Card } from "@bear-behavior/ui"

interface ListCardProps {
    head?: React.ReactNode
    children?: React.ReactNode
}

/**
 * @param {React.ReactNode} [head] - Optional header content for the card
 * @param {React.ReactNode} [children] - The list items to display in the card
 * @description A card component that displays a scrollable list of items with an optional header. Shows "No results" if no children are provided.
 * @example
 * <ListCard head={<h3>My List</h3>}>
 *   <div>Item 1</div>
 *   <div>Item 2</div>
 * </ListCard>
 */
export function ListCard({ head, children }: ListCardProps) {
    const items = React.Children.toArray(children)

    return (
        <Card className="flex flex-col sm:flex-shrink-0 w-full sm:w-72 sm:h-[32rem] overflow-hidden ">
            {head && <>{head}</>}
            <div className="flex flex-1 flex-col min-h-0 overflow-y-auto scrollbar-hide gap-1 pt-2">
                {items.length > 0 ?
                    items.map((c) => c)
                    :
                    <span className="self-center text-text-muted text-s italic">No results</span>
                }
            </div>
        </Card>
    )
}