import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { twMerge } from "tailwind-merge";
import { Sequence } from "../ui/sequence";
import type { NavItemData } from "./nav-item";
import { sequenceStatus } from "./nav-match";
import type { SequenceStatus } from "./nav-match";
import { useNavLocation } from "./nav-provider";
import { useNavBase } from "./nav-scope";
import { SequenceEntry } from "./sequence-entry";

/**
 * The shared core of the Sequence presets (`ExplorerHeader`, `Stepper`): each item with its status
 * against the current one (see `sequenceStatus`: `active: true`, else the URL's match, else the
 * last), and the base its relative links resolve against. A new preset decides which statuses it
 * shows and how each draws.
 *
 * @example
 * ```tsx
 * const steps = useSequenceStatus(items);
 * <Sequence>{steps.filter((s) => s.status !== "after").map(({ item }) => <span key={item.label}>{item.label}</span>)}</Sequence>
 * ```
 */
export function useSequenceStatus(items: NavItemData[]): { item: NavItemData; status: SequenceStatus; base: string }[] {
    const location = useNavLocation();
    const base = useNavBase();
    const statuses = sequenceStatus(items, location, base);
    return items.map((item, index) => ({ item, status: statuses[index]!, base }));
}

type StepperProps = {
    /** The steps, in order. */
    items: NavItemData[];
    /** Drawn between steps. Default: a muted chevron. */
    separator?: ReactNode;
    className?: string;
};

/**
 * A row of every step in a fixed flow (sign-up: Organization, Contacts, Notes), built on
 * `Sequence`: done steps (before the current one) with a check, the current one highlighted
 * (`aria-current="step"`), later ones muted. Steps are links or actions. The current step is the
 * one the URL matches, or one marked `active`.
 *
 * @param items - The steps
 * @param separator - Between steps
 *
 * @example
 * ```tsx
 * <Stepper items={[
 *   navLink({ link: "/register/organization", label: "Organization" }),
 *   navLink({ link: "/register/contacts", label: "Contacts" }),
 *   navLink({ link: "/register/notes", label: "Notes" }),
 * ]} />
 * ```
 */
export function Stepper({ items, separator, className }: StepperProps) {
    const steps = useSequenceStatus(items);
    return (
        <nav aria-label="Steps" className={className}>
            <Sequence separator={separator}>
                {steps.map(({ item, status, base }, index) => (
                    <SequenceEntry
                        key={item.id ?? index}
                        item={item}
                        base={base}
                        current={status === "current" ? "step" : undefined}
                        className={twMerge(
                            "flex items-center gap-1 rounded px-2 py-1 text-sm cursor-pointer hover:bg-hover-1 transition-colors",
                            status === "current" && "font-semibold text-primary",
                            status === "after" && "text-text-muted",
                        )}
                    >
                        {status === "before" && <Check className="h-4 w-4 text-success" aria-hidden />}
                        {item.label}
                    </SequenceEntry>
                ))}
            </Sequence>
        </nav>
    );
}
