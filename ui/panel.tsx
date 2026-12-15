import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent as ReactPointerEvent, ReactNode } from "react";
import { twMerge } from "tailwind-merge";
import { SIZE } from "../constants";
import { useScreenTier } from "../context/screen-context";

/** Which edge of the Panel the panel zone sits on. */
export type PanelSide = "top" | "left" | "right" | "bottom";

/** Elements the panel zone can be. */
export type PanelElement = "header" | "nav" | "aside" | "footer" | "div" | "section";

type PanelProps = {
    side: PanelSide;
    /** What goes in the panel zone (a nav, a tray). `null` or left out: no zone, the main area fills. */
    panel?: ReactNode;
    /** The zone's size as a Tailwind class: a width on the left and right (`w-64`), a height on the top and bottom (`h-16`). Left out, it sizes to its content. */
    size?: string;
    /**
     * A handle on the zone's inner edge resizes it (drag, arrow keys, double-click resets). A `left`
     * or `right` zone resizes on `lg` screens and up; a `top` or `bottom` one at every size.
     */
    resizable?: boolean;
    /** The smallest size, in px, a resize goes to. Default 180. */
    minSize?: number;
    /** The largest size, in px, a resize goes to. Default half the Panel. */
    maxSize?: number;
    /**
     * The zone's size in px, for a caller that keeps it (to remember it, or open at it). With it,
     * a resize reports through `onResize` and the zone stays at `panelSize` until the caller changes it.
     */
    panelSize?: number;
    /** Called with each new size while resizing (px). */
    onResize?: (size: number) => void;
    /**
     * With it, a drag can go below `minSize`, and letting go there calls this (to close the panel).
     * Without it, a drag stops at `minSize`.
     */
    onCollapse?: () => void;
    /**
     * With it, a Panel with no zone keeps a thin handle at its edge: dragging it out calls this with
     * the size dragged to (to open the panel), and the drag carries on as a resize once the zone shows.
     */
    onExpand?: (size: number) => void;
    /** The edge handle's tooltip and accessible name, with `onExpand`. Default "Drag to open". */
    expandLabel?: string;
    /** The zone floats over the main area instead of taking space from it. */
    overlay?: boolean;
    /** The zone's element. Default by side: `top` `<header>`, `bottom` `<nav>`, `left` and `right` `<aside>`. */
    as?: PanelElement;
    /** Classes merged onto the zone. */
    panelClassName?: string;
    /** Classes merged onto the main area. */
    mainClassName?: string;
    /** Classes merged onto the Panel's root. */
    className?: string;
    /** The main area: the page, or another Panel. */
    children?: ReactNode;
};

const DIRECTION: Record<PanelSide, string> = {
    top: "flex-col",
    bottom: "flex-col-reverse",
    left: "flex-row",
    right: "flex-row-reverse",
};

const OVERLAY: Record<PanelSide, string> = {
    top: "absolute inset-x-0 top-0",
    bottom: "absolute inset-x-0 bottom-0",
    left: "absolute inset-y-0 left-0",
    right: "absolute inset-y-0 right-0",
};

const HANDLE: Record<PanelSide, string> = {
    top: "inset-x-0 -bottom-1 h-2 cursor-row-resize",
    bottom: "inset-x-0 -top-1 h-2 cursor-row-resize",
    left: "inset-y-0 -right-1 w-2 cursor-col-resize",
    right: "inset-y-0 -left-1 w-2 cursor-col-resize",
};

/** The edge handle with no zone (`onExpand`): a strip along the Panel's edge. */
const EDGE: Record<PanelSide, string> = {
    top: "inset-x-0 top-0 h-1.5 cursor-row-resize",
    bottom: "inset-x-0 bottom-0 h-1.5 cursor-row-resize",
    left: "inset-y-0 left-0 w-1.5 cursor-col-resize",
    right: "inset-y-0 right-0 w-1.5 cursor-col-resize",
};

const TAG: Record<PanelSide, PanelElement> = { top: "header", bottom: "nav", left: "aside", right: "aside" };

const KEY_STEP = 16;
/** How far an edge drag goes before `onExpand` fires. */
const EXPAND_AT = 24;

/**
 * A two-part flex: a panel zone on one `side` and the main area taking the rest. The base the navs
 * are built on (`OuterNavFull` is a `top` Panel, `InnerNavFull` a `left` one), and usable on its
 * own for trays (a terminal at the bottom, a chat on the right). It fills its parent like `Layout`.
 *
 * - **No remounts:** the zone and the main area keep their places in the tree whatever the side
 *   (the side is a flex direction), so switching sides, the zone's element, or dropping the zone
 *   never remounts the main area and the page in it.
 * - **Resizing** (`resizable`): a handle on the zone's inner edge, VS Code style (a `left` or
 *   `right` zone on `lg` screens and up, a `top` or `bottom` one at every size). Drag it, or focus
 *   it and use the arrow keys (Home and End for the smallest and largest); double-click puts the
 *   size back to `size`. Between `minSize` and `maxSize` (default half the Panel). The Panel keeps
 *   the size itself unless the caller does (`panelSize` and `onResize`, to remember it).
 * - **Open and close by dragging** (a terminal pulled up from the bottom edge): `onExpand` leaves a
 *   handle at the edge while there's no zone, and `onCollapse` closes the zone when a drag lets go
 *   below `minSize`.
 * - **Overlay** (`overlay`): the zone floats over the main area, at its side.
 * - The main area is a plain `div` (a flex column, `relative`); the page's `Layout` is the `<main>`.
 *
 * @param side - `"top"`, `"left"`, `"right"` or `"bottom"`
 * @param panel - The zone's content; none means no zone
 * @param size - The zone's size as a Tailwind class
 * @param resizable - Show a resize handle on `lg` screens and up
 * @param overlay - Float the zone over the main area
 * @param as - The zone's element, defaulting by side
 *
 * @example
 * ```tsx
 * <Panel side="bottom" size="h-48" resizable panel={<Terminal />}>
 *   <Layout mode="page">…</Layout>
 * </Panel>
 *
 * // Opened and closed by dragging, its height kept by the app
 * <Panel side="bottom" resizable panel={open ? <Terminal /> : null}
 *   panelSize={height} onResize={setHeight} minSize={80}
 *   onExpand={(h) => { setHeight(h); setOpen(true); }} onCollapse={() => setOpen(false)}>
 *   …
 * </Panel>
 * ```
 */
export function Panel({
    side,
    panel,
    size,
    resizable = false,
    minSize = 180,
    maxSize: maxSizeProp,
    panelSize,
    onResize,
    onCollapse,
    onExpand,
    expandLabel = "Drag to open",
    overlay = false,
    as,
    panelClassName,
    mainClassName,
    className,
    children,
}: PanelProps) {
    const tier = useScreenTier();
    const rootRef = useRef<HTMLDivElement>(null);
    const zoneRef = useRef<HTMLElement>(null);
    const [dragged, setDragged] = useState<number | null>(null);
    const [measured, setMeasured] = useState(0);

    const horizontal = side === "left" || side === "right";
    const sign = side === "left" || side === "top" ? 1 : -1;
    const tierAllows = !horizontal || tier >= SIZE.LG;
    const canResize = resizable && tierAllows && panel != null;
    const canExpand = onExpand != null && tierAllows && panel == null;
    const Zone = as ?? TAG[side];
    const controlled = panelSize !== undefined;
    const shown = controlled ? panelSize : dragged;

    // The zone's size as drawn, for the handle's aria values (a callback, so it never sets state in render)
    useEffect(() => {
        const zone = zoneRef.current;
        if (!canResize || !zone || typeof ResizeObserver === "undefined") return;
        const observer = new ResizeObserver(([entry]) => {
            if (entry) setMeasured(Math.round(horizontal ? entry.contentRect.width : entry.contentRect.height));
        });
        observer.observe(zone);
        return () => observer.disconnect();
    }, [canResize, horizontal]);

    const maxSize = () => {
        if (maxSizeProp !== undefined) return Math.max(minSize, maxSizeProp);
        const root = rootRef.current?.getBoundingClientRect();
        return root ? Math.max(minSize, (horizontal ? root.width : root.height) / 2) : Number.MAX_SAFE_INTEGER;
    };
    const current = () => {
        const zone = zoneRef.current?.getBoundingClientRect();
        return shown ?? (zone ? (horizontal ? zone.width : zone.height) : minSize);
    };
    const clamp = (value: number, floor = minSize) => Math.round(Math.min(maxSize(), Math.max(floor, value)));
    const resize = (size: number) => (controlled ? onResize?.(size) : (setDragged(size), onResize?.(size)));

    // A drag listens on the window, so it carries on when its handle remounts (the edge handle
    // becoming the zone's when `onExpand` opens it)
    const startDrag = (e: ReactPointerEvent<HTMLDivElement>, from: number, expanding: boolean) => {
        e.preventDefault();
        const start = horizontal ? e.clientX : e.clientY;
        let opened = !expanding;
        let last = from;
        const onMove = (ev: PointerEvent) => {
            const size = from + ((horizontal ? ev.clientX : ev.clientY) - start) * sign;
            if (!opened) {
                if (size < EXPAND_AT) return;
                opened = true;
                last = clamp(size, onCollapse ? 0 : minSize);
                onExpand?.(last);
                return;
            }
            last = clamp(size, onCollapse ? 0 : minSize);
            resize(last);
        };
        const onUp = () => {
            window.removeEventListener("pointermove", onMove);
            window.removeEventListener("pointerup", onUp);
            window.removeEventListener("pointercancel", onUp);
            if (opened && onCollapse && last < minSize) onCollapse();
        };
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
        window.addEventListener("pointercancel", onUp);
    };

    const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
        const grow = horizontal ? (side === "left" ? "ArrowRight" : "ArrowLeft") : side === "top" ? "ArrowDown" : "ArrowUp";
        const shrink = horizontal ? (side === "left" ? "ArrowLeft" : "ArrowRight") : side === "top" ? "ArrowUp" : "ArrowDown";
        let next: number | null = null;
        if (e.key === grow) next = current() + KEY_STEP;
        else if (e.key === shrink) next = current() - KEY_STEP;
        else if (e.key === "Home") next = minSize;
        else if (e.key === "End") next = maxSize();
        if (next === null) return;
        e.preventDefault();
        resize(clamp(next));
    };

    const style = (canResize || controlled) && shown != null ? (horizontal ? { width: shown } : { height: shown }) : undefined;

    return (
        <div
            ref={rootRef}
            data-panel={side}
            className={twMerge("relative flex flex-1 min-h-0 min-w-0 h-full w-full overflow-hidden", DIRECTION[side], className)}
        >
            {panel != null ? (
                <Zone
                    key="zone"
                    ref={zoneRef as React.Ref<never>}
                    data-panel-zone
                    style={style}
                    className={twMerge(
                        "relative flex shrink-0 min-h-0 min-w-0",
                        horizontal ? "flex-col" : "flex-row",
                        overlay ? `${OVERLAY[side]} z-30` : "",
                        size,
                        panelClassName,
                    )}
                >
                    {panel}
                    {canResize && (
                        <div
                            role="separator"
                            tabIndex={0}
                            aria-label="Resize panel"
                            aria-orientation={horizontal ? "vertical" : "horizontal"}
                            aria-valuenow={shown ?? measured}
                            aria-valuemin={minSize}
                            onPointerDown={(e) => startDrag(e, current(), false)}
                            onDoubleClick={() => (controlled ? undefined : setDragged(null))}
                            onKeyDown={onKeyDown}
                            className={twMerge("absolute z-10 touch-none hover:bg-primary/30 focus-visible:bg-primary/30", HANDLE[side])}
                        />
                    )}
                </Zone>
            ) : canExpand ? (
                <div
                    key="edge"
                    role="separator"
                    aria-label={expandLabel}
                    title={expandLabel}
                    aria-orientation={horizontal ? "vertical" : "horizontal"}
                    onPointerDown={(e) => startDrag(e, 0, true)}
                    className={twMerge("group absolute z-30 touch-none", EDGE[side])}
                >
                    <div className="absolute inset-0 transition-colors group-hover:bg-primary/60" />
                </div>
            ) : null}
            <div key="main" data-panel-main className={twMerge("relative flex flex-col flex-1 min-h-0 min-w-0", mainClassName)}>
                {children}
            </div>
        </div>
    );
}
