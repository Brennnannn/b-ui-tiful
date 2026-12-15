import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { ReactNode } from "react";
import { twMerge } from "tailwind-merge";

// ---------------------------------------------------------------------------------------------
// The store. Module-level, so `fireAlert` works from anywhere (a click handler, a fetch's catch,
// code outside React) without a hook. `AlertHandler` subscribes to it and draws what's in it.
// ---------------------------------------------------------------------------------------------

type AlertEntry = {
    id: string;
    content: ReactNode;
    /** Milliseconds it stays once shown. 0 keeps it until dismissed. */
    duration: number;
    /** Bumped on every fire, so a replaced alert remounts and its time starts over. */
    seq: number;
};

export type FireAlertOptions = {
    /** Milliseconds the alert stays once it's on screen (default 5000). 0 keeps it until dismissed. */
    duration?: number;
    /** Firing again with the same id replaces that alert instead of adding another. */
    id?: string;
};

const NONE: AlertEntry[] = [];
let entries: AlertEntry[] = NONE;
let nextId = 0;
let nextSeq = 0;
const listeners = new Set<() => void>();

function setEntries(next: AlertEntry[]) {
    entries = next;
    listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}

/**
 * Shows an alert in the corner stack drawn by `AlertHandler`. Pass an `Alert` (a message with a
 * title and actions) or an `AlertFull` (a toned box for custom content); both get a dismiss X in
 * the stack. Anything else renders as given, and can close itself with `useAlertDismiss()`.
 * Returns the alert's id, for `dismissAlert`.
 *
 * Alerts fired before an `AlertHandler` mounts wait and show once it does.
 *
 * @example
 * ```tsx
 * fireAlert(<Alert tone="success" title="Saved" />);
 * fireAlert(<Alert tone="error" title="Couldn't save">{message}</Alert>, { duration: 0 });
 * const id = fireAlert(<AlertFull tone="info">Uploading…</AlertFull>, { duration: 0 });
 * dismissAlert(id);
 * ```
 */
export function fireAlert(content: ReactNode, options: FireAlertOptions = {}): string {
    const id = options.id ?? `alert-${++nextId}`;
    const entry: AlertEntry = { id, content, duration: options.duration ?? 5000, seq: ++nextSeq };
    const at = entries.findIndex((existing) => existing.id === id);
    // Replacing keeps its place in the queue; a new one goes to the back
    setEntries(at === -1 ? [...entries, entry] : entries.map((existing, i) => (i === at ? entry : existing)));
    return id;
}

/** Removes an alert fired with `fireAlert`, whether it's showing or still waiting. */
export function dismissAlert(id: string) {
    if (entries.some((entry) => entry.id === id)) {
        setEntries(entries.filter((entry) => entry.id !== id));
    }
}

/** Removes every alert fired with `fireAlert`, showing or waiting (a "Clear all" button). */
export function clearAlerts() {
    if (entries.length > 0) setEntries(NONE);
}

// ---------------------------------------------------------------------------------------------
// Dismiss context: lets the content of a stacked alert close itself. `AlertFull` uses it to show
// its X; outside the stack it's null and nothing extra renders.
// ---------------------------------------------------------------------------------------------

const dismissContext = createContext<(() => void) | null>(null);

/**
 * Inside an alert in `AlertHandler`'s stack: a function that dismisses it. Elsewhere: null.
 * For custom alert content that needs its own close control.
 */
export function useAlertDismiss() {
    return useContext(dismissContext);
}

// ---------------------------------------------------------------------------------------------
// The handler.
// ---------------------------------------------------------------------------------------------

type AlertPosition = "bottom-right" | "bottom-left" | "top-right" | "top-left";

const POSITION_STYLE: Record<AlertPosition, string> = {
    "bottom-right": "bottom-4 right-4",
    "bottom-left": "bottom-4 left-4",
    "top-right": "top-4 right-4",
    "top-left": "top-4 left-4",
};

type AlertHandlerProps = {
    /** Which corner the stack sits in (default bottom-right). */
    position?: AlertPosition;
    /** How many show at once (default 3). The rest wait, their time not started, and show as others leave. */
    max?: number;
    /**
     * Under the stack while the pointer is over it or focus is in it (a "Clear all" button, a link to
     * a history). Not shown when there are no alerts.
     */
    footer?: ReactNode;
    /** Holds every alert's time while true (say, while a history of them is open). */
    paused?: boolean;
    /** Classes merged onto the stack, e.g. to lift it above a bottom panel. */
    className?: string;
};

/**
 * Draws the alerts fired with `fireAlert` as a stack in a corner of the screen. Mount it once,
 * high in the app (beside the router); with none mounted, fired alerts wait. Each alert's time
 * starts when it appears, and pauses while the pointer is over the stack, the window is hidden,
 * or `paused` is set. `footer` shows under the stack while you're over it.
 *
 * @example
 * ```tsx
 * <App />
 * <AlertHandler />
 * <AlertHandler footer={<Button onClick={clearAlerts}>Clear all</Button>} />
 * ```
 */
export function AlertHandler({ position = "bottom-right", max = 3, footer, paused: pausedProp = false, className }: AlertHandlerProps) {
    const all = useSyncExternalStore(subscribe, () => entries, () => NONE);
    const [hovered, setHovered] = useState(false);
    const [focused, setFocused] = useState(false);
    const hidden = useDocumentHidden();
    const paused = hovered || hidden || pausedProp;

    if (all.length === 0) {
        // The pointer can't leave a stack that's gone, so start the next one unhovered
        if (hovered) setHovered(false);
        if (focused) setFocused(false);
        return null;
    }

    const showing = all.slice(0, max);
    const waiting = all.length - showing.length;

    return (
        <div
            role="region"
            aria-label="Notifications"
            className={twMerge(
                "fixed z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2",
                POSITION_STYLE[position],
                className,
            )}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            onFocus={() => setFocused(true)}
            onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false);
            }}
        >
            {showing.map((entry) => (
                <StackedAlert key={`${entry.id}:${entry.seq}`} entry={entry} paused={paused} />
            ))}
            {waiting > 0 && <p className="self-end text-xs text-text-muted">+{waiting} more</p>}
            {footer != null && (hovered || focused) && <div className="flex flex-row flex-wrap items-center justify-end gap-1">{footer}</div>}
        </div>
    );
}

/** One alert in the stack: runs its own timer while showing, and provides its dismiss. */
function StackedAlert({ entry, paused }: { entry: AlertEntry; paused: boolean }) {
    // Time left, kept across pauses. A replaced alert remounts (see `seq`), so it starts fresh.
    const remaining = useRef(entry.duration);

    useEffect(() => {
        if (paused || entry.duration <= 0) return;
        const started = Date.now();
        const timer = setTimeout(() => dismissAlert(entry.id), remaining.current);
        return () => {
            clearTimeout(timer);
            remaining.current -= Date.now() - started;
        };
    }, [paused, entry.id, entry.duration]);

    return (
        <dismissContext.Provider value={() => dismissAlert(entry.id)}>
            {entry.content}
        </dismissContext.Provider>
    );
}

/** Whether the page is hidden (another tab, a minimized window), tracking changes. */
function useDocumentHidden() {
    return useSyncExternalStore(
        (onChange) => {
            document.addEventListener("visibilitychange", onChange);
            return () => document.removeEventListener("visibilitychange", onChange);
        },
        () => document.hidden,
        () => false,
    );
}
