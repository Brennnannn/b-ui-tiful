import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from "lucide-react";
import { twMerge } from "tailwind-merge";
import { Card } from "./card";
import { useAlertDismiss } from "./alert-handler";

export type AlertTone = "warning" | "error" | "info" | "success";

// The tone is the border (and `Alert`'s icon); the box keeps `Card`'s surface, so it's opaque
// when it floats over the page in `AlertHandler`'s stack.
const tones: Record<AlertTone, { box: string; icon: string; Icon: typeof Info }> = {
    warning: { box: "border border-warning", icon: "text-warning", Icon: TriangleAlert },
    error: { box: "border border-error", icon: "text-error", Icon: CircleAlert },
    info: { box: "border", icon: "text-text-muted", Icon: Info },
    success: { box: "border border-success", icon: "text-success", Icon: CircleCheck },
};

type AlertFullProps = {
    tone?: AlertTone;
    children: React.ReactNode;
    className?: string;
};

/**
 * A box with a border in the tone's colour, holding whatever it's given: the base of `Alert`, and the shape
 * for anything custom. Built on `Card`. Inside `AlertHandler`'s stack it gets a dismiss X.
 *
 * @example
 * ```tsx
 * <AlertFull tone="info">
 *   <MyCustomLayout />
 * </AlertFull>
 * ```
 */
export function AlertFull({ tone = "warning", children, className }: AlertFullProps) {
    const dismiss = useAlertDismiss();
    return (
        <Card role="alert" className={twMerge("relative p-3 text-sm", tones[tone].box, dismiss && "pr-9", className)}>
            {children}
            {dismiss && (
                <button
                    type="button"
                    onClick={dismiss}
                    aria-label="Dismiss"
                    title="Dismiss"
                    className="absolute right-2 top-2 rounded p-1 text-text-muted hover:text-text hover:bg-hover-2 cursor-pointer"
                >
                    <X className="h-4 w-4" />
                </button>
            )}
        </Card>
    );
}

type AlertProps = {
    tone?: AlertTone;
    /** A bold first line. Without it, the body is the whole message. */
    title?: React.ReactNode;
    /** The message. */
    children?: React.ReactNode;
    /** Buttons (or links) under the message. */
    actions?: React.ReactNode;
    className?: string;
};

/**
 * A message with the tone's icon: an optional bold `title`, the body, and optional `actions`
 * underneath. Something the reader should know before acting; it doesn't block anything itself.
 * Built on `AlertFull`.
 *
 * @example
 * ```tsx
 * <Alert>Untried since the last change.</Alert>
 * <Alert tone="error" title="Couldn't save">The rule has errors.</Alert>
 * <Alert title="2 sessions use this connection" actions={<Button onClick={remove}>Remove anyway</Button>}>
 *   They stop when it's removed.
 * </Alert>
 * ```
 */
export function Alert({ tone = "warning", title, children, actions, className }: AlertProps) {
    const { icon, Icon } = tones[tone];
    return (
        <AlertFull tone={tone} className={className}>
            <div className="flex flex-row items-start gap-2">
                <Icon className={twMerge("mt-0.5 h-4 w-4 shrink-0", icon)} aria-hidden />
                <div className="flex min-w-0 flex-col gap-1">
                    {title && <div className="font-medium">{title}</div>}
                    {children && <div className={title ? "text-text-muted" : undefined}>{children}</div>}
                    {actions && <div className="mt-1 flex flex-row flex-wrap gap-2">{actions}</div>}
                </div>
            </div>
        </AlertFull>
    );
}
