import React from 'react';

interface LedgerProps {
    children: React.ReactNode;
}

interface LedgerItemProps {
    bold?: boolean;
    children: React.ReactNode;
}

export function Ledger({ children }: LedgerProps) {
    return (
        <div className="flex flex-col text-sm pt-4 pb-2 border-b-2">
            {children}
        </div>
    );
}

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