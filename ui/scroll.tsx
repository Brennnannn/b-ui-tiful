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
 * A region that scrolls inside a `page` Layout or inside a component (a table, a list in a card):
 * it takes the space left over in its flex parent (`flex-1 min-h-0 min-w-0`) and scrolls whatever
 * doesn't fit. Every ancestor up to the Layout must pass a bounded height down (`flex-1 min-h-0`,
 * not `h-full` or a bare wrapper), or the region grows to its content instead of scrolling.
 * For a whole page that scrolls, use `<Layout mode="vertical">` instead.
 *
 * @example
 * ```tsx
 * <Layout mode="page">
 *   <SearchHeader ... />
 *   <Scroll>
 *     <LongList />
 *   </Scroll>
 * </Layout>
 * ```
 */
export function Scroll({ axis = "y", className, ...props }: ScrollProps) {
    return <div className={twMerge("flex-1 min-h-0 min-w-0", AXIS_STYLE[axis], className)} {...props} />;
}
