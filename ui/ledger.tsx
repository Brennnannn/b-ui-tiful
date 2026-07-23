import React from 'react';

interface LedgerProps {
    children: React.ReactNode;
}

interface LedgerItemProps {
    bold?: boolean;
    children: React.ReactNode;
}

/**
 * Renders a small ledger block with a bottom border, suitable for displaying
 * line-item summaries or totals. Wraps `LedgerItem` children.
 *
 * @param {React.ReactNode} children - One or more `LedgerItem` elements
 *
 * @example
 * ```tsx
 * <Ledger>
 *   <LedgerItem><span>Subtotal</span><span>$100</span></LedgerItem>
 *   <LedgerItem bold><span>Total</span><span>$100</span></LedgerItem>
 * </Ledger>
 * ```
 */
export function Ledger({ children }: LedgerProps) {
    return (
        <div className="flex flex-col text-sm pt-4 pb-2 border-b-2">
            {children}
        </div>
    );
}

/**
 * Renders a single row inside a `Ledger`, distributing children between
 * left and right sides with `justify-between`. Each direct child becomes a `<span>`.
 *
 * @param {boolean} [bold] - When true, applies `font-bold` to the row
 * @param {React.ReactNode} children - Typically two nodes: a label and a value
 *
 * @example
 * ```tsx
 * <LedgerItem bold>
 *   <span>Total</span>
 *   <span>$42.00</span>
 * </LedgerItem>
 * ```
 */
export function LedgerItem({ children, bold }: LedgerItemProps) {
    const childArray = React.Children.toArray(children);

    return (
        <div className={`flex flex-row justify-between ${bold ? ' font-bold' : ''}`}>
            {childArray.map((child, i) => (
                <span key={i}>{child}</span>
            ))}
        </div>
    );
}