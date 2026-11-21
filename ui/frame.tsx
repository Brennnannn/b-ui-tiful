import { createContext, useContext } from "react";
import { twMerge } from "tailwind-merge";

type FrameFormat =
    | "centered"
    | "full"
    | "cornered-start"
    | "cornered-end"
    | "mobile-nav";

/**
 * What a frame does with content taller than the space it's given:
 * - `"fit"` — the frame stays inside its bounds and passes a bounded height down. Content that
 *   can grow must sit in a `Scroll` region (`flex-1 min-h-0`), or it's clipped. Side-scrolling
 *   rows (`Scroll axis="x"`) live in `fit` frames, since they fill the height they're given.
 * - `"flow"` — the frame itself scrolls vertically, so its content can never be clipped.
 */
export type FrameMode = "fit" | "flow";

type FrameProps = React.HTMLAttributes<HTMLDivElement> & {
    format?: FrameFormat;
    mode: FrameMode;
};

export const FrameContext = createContext(false);

/**
 * Layout shell for a page or pane. Every routed page renders one at its root and declares a
 * `mode`, which answers "what happens when this page is taller than the screen" in one place.
 * Child frames detect a parent through `FrameContext` and drop redundant top padding.
 *
 * @param format - Layout variant (default `"full"`):
 *   - `"centered"` — max-width column, horizontally centered with responsive padding
 *   - `"full"` — fills the available height, no padding
 *   - `"cornered-start"` — fills the available height, padding on the top-left (standard page layout)
 *   - `"cornered-end"` — fills the available height, padding on the bottom-right
 *   - `"mobile-nav"` — full-height relative container for mobile drawer layouts
 * @param mode - `"fit"` (bounded, inner `Scroll` regions) or `"flow"` (the frame scrolls); see `FrameMode`
 * @param className - Classes merged onto the inner content div
 *
 * @example
 * ```tsx
 * <Frame format="centered" mode="flow">
 *   <MyFormContent />
 * </Frame>
 * ```
 */
export function Frame({ className, format = "full", mode, ...props }: FrameProps) {
    const hasParentFrame = useContext(FrameContext);

    const baseStyle = "flex flex-col gap-2 w-full";
    const modeStyle = mode === "flow" ? "overflow-y-auto overflow-x-hidden" : "overflow-hidden";

    let innerStyle: string;
    let outerStyle: string;

    switch (format) {
        case "centered":
            innerStyle = `max-h-full sm:max-w-2xl lg:max-w-4xl ${hasParentFrame ? "!pt-0" : ""} p-2 sm:p-4 lg:p-8`;
            outerStyle = "items-start justify-center";
            break;
        case "full":
            innerStyle = "h-full";
            outerStyle = "flex-1 min-h-0";
            break;
        case "cornered-start":
            innerStyle = `h-full pl-2 pt-2 sm:pl-4 sm:pt-4 lg:pl-8 lg:pt-8 ${hasParentFrame ? "!p-0" : ""}`;
            outerStyle = "flex-1 min-h-0";
            break;
        case "cornered-end":
            innerStyle = `h-full pr-2 pb-2 sm:pr-4 sm:pb-4 lg:pr-8 lg:pb-8`;
            outerStyle = "flex-1 min-h-0";
            break;
        case "mobile-nav":
            innerStyle = "h-full relative";
            outerStyle = "p-2";
            break;
    }

    return (
        <FrameContext.Provider value={true}>
            <div
                className={`flex items-start w-full overflow-hidden ${outerStyle}`}
            >
                <div className={twMerge(baseStyle, innerStyle, modeStyle, className)}>
                    {props.children}
                </div>
            </div>
        </FrameContext.Provider>
    );
}
