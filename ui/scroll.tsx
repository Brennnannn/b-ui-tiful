import { twMerge } from "tailwind-merge";

type ScrollProps = React.HTMLAttributes<HTMLDivElement> & {
    axis?: "y" | "x" | "both";
    ref?: React.Ref<HTMLDivElement>;
};

const AXIS_STYLE: Record<NonNullable<ScrollProps["axis"]>, string> = {
    y: "overflow-y-auto overflow-x-hidden",
    x: "overflow-x-auto overflow-y-hidden",
    both: "overflow-auto",
};

/**
 * The scroll region of a `fit` frame: takes the space left over in its flex parent
 * (`flex-1 min-h-0 min-w-0`) and scrolls whatever doesn't fit. Every ancestor up to the
 * `Frame` must pass a bounded height down (`flex-1 min-h-0`, not `h-full` or a bare wrapper),
 * or the region grows to its content instead of scrolling.
 *
 * @example
 * ```tsx
 * <Frame format="centered" mode="fit">
 *   <SearchHeader ... />
 *   <Scroll>
 *     <LongList />
 *   </Scroll>
 * </Frame>
 * ```
 */
export function Scroll({ axis = "y", className, ...props }: ScrollProps) {
    return <div className={twMerge("flex-1 min-h-0 min-w-0", AXIS_STYLE[axis], className)} {...props} />;
}
