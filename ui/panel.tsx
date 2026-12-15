import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent, PointerEvent, ReactNode } from "react";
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
    /** A handle on the zone's inner edge resizes it (drag, arrow keys, double-click resets), on `lg` screens and up. */
    resizable?: boolean;
    /** The smallest size, in px, a resize goes to. Default 180. The largest is half the Panel. */
    minSize?: number;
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

const TAG: Record<PanelSide, PanelElement> = { top: "header", bottom: "nav", left: "aside", right: "aside" };

const KEY_STEP = 16;

/**
 * A two-part flex: a panel zone on one `side` and the main area taking the rest. The base the navs
 * are built on (`OuterNavFull` is a `top` Panel, `InnerNavFull` a `left` one), and usable on its
 * own for trays (a terminal at the bottom, a chat on the right). It fills its parent like `Layout`.
 *
 * - **No remounts:** the zone and the main area keep their places in the tree whatever the side
 *   (the side is a flex direction), so switching sides, the zone's element, or dropping the zone
 *   never remounts the main area and the page in it.
 * - **Resizing** (`resizable`): a handle on the zone's inner edge, VS Code style, on `lg` screens
 *   and up. Drag it, or focus it and use the arrow keys (Home and End for the smallest and
 *   largest); double-click puts the size back to `size`. Between `minSize` and half the Panel.
 *   Not remembered across reloads.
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
 * ```
 */
export function Panel({
    side,
    panel,
    size,
    resizable = false,
    minSize = 180,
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
    const drag = useRef<{ start: number; from: number } | null>(null);

    const horizontal = side === "left" || side === "right";
    const sign = side === "left" || side === "top" ? 1 : -1;
    const canResize = resizable && tier >= SIZE.LG && panel != null;
    const Zone = as ?? TAG[side];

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
        const root = rootRef.current?.getBoundingClientRect();
        return root ? Math.max(minSize, (horizontal ? root.width : root.height) / 2) : Number.MAX_SAFE_INTEGER;
    };
    const current = () => {
        const zone = zoneRef.current?.getBoundingClientRect();
        return dragged ?? (zone ? (horizontal ? zone.width : zone.height) : minSize);
    };
    const clamp = (value: number) => Math.round(Math.min(maxSize(), Math.max(minSize, value)));

    const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture?.(e.pointerId);
        drag.current = { start: horizontal ? e.clientX : e.clientY, from: current() };
    };
    const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
        if (!drag.current) return;
        const delta = (horizontal ? e.clientX : e.clientY) - drag.current.start;
        setDragged(clamp(drag.current.from + delta * sign));
    };
    const onPointerUp = () => {
        drag.current = null;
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
        setDragged(clamp(next));
    };

    const style = canResize && dragged !== null ? (horizontal ? { width: dragged } : { height: dragged }) : undefined;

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
                            aria-valuenow={dragged ?? measured}
                            aria-valuemin={minSize}
                            onPointerDown={onPointerDown}
                            onPointerMove={onPointerMove}
                            onPointerUp={onPointerUp}
                            onPointerCancel={onPointerUp}
                            onDoubleClick={() => setDragged(null)}
                            onKeyDown={onKeyDown}
                            className={twMerge("absolute z-10 touch-none hover:bg-primary/30 focus-visible:bg-primary/30", HANDLE[side])}
                        />
                    )}
                </Zone>
            ) : null}
            <div key="main" data-panel-main className={twMerge("relative flex flex-col flex-1 min-h-0 min-w-0", mainClassName)}>
                {children}
            </div>
        </div>
    );
}
