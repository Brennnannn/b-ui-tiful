import type { ReactNode } from "react";
import type { NavItemData } from "./nav-item";
import { isExternalLink } from "./nav-match";
import { Anchor } from "./nav-provider";
import { itemHref } from "./inner-nav-item";

// Internal (not in the barrel): one item of a Sequence preset, as a link or a button.

type SequenceEntryProps = {
    item: NavItemData;
    base: string;
    className: string;
    current?: "location" | "step";
    label?: string;
    children: ReactNode;
};

export function SequenceEntry({ item, base, className, current, label, children }: SequenceEntryProps) {
    const shared = { className, "aria-current": current, "aria-label": label, title: label };
    if (item.type === "link")
        return (
            <Anchor href={itemHref(item.link, base)} {...(isExternalLink(item.link) ? { target: "_blank", rel: "noopener noreferrer" } : {})} {...shared}>
                {children}
            </Anchor>
        );
    return (
        <button type="button" onClick={item.onClick} {...shared}>
            {children}
        </button>
    );
}
