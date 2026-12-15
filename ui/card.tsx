import { twMerge } from "tailwind-merge";

/**
 * Renders a surface-colored card with a drop shadow and rounded corners, padded by the theme's
 * `--card-pad` (12, 16 and 20px by default; scales with the screen). Pass `p-0` for edge-to-edge
 * content, or any `p-*`/`px-*` to set it. Accepts all standard `div` HTML attributes.
 *
 * With `scroll`, the card itself is the scroll box, with its padding inside: the scrollbar sits at
 * the card's edge and content scrolls under the padding (as `Layout` does for a page). The card
 * needs a bounded height to scroll: `flex-1` in a `page` Layout, or a fixed `h-*`/`max-h-*`.
 * For a fixed header over a scrolling body, use `p-0` and give the header and a `Scroll` body
 * `p-(--card-pad)` instead.
 *
 * @param {boolean | "y" | "x" | "both"} [scroll=false] - Scroll the card's content; `true` is `"y"`
 * @param {string} [className] - Additional Tailwind classes merged onto the card
 * @param {React.ReactNode} [children] - Content rendered inside the card
 *
 * @example
 * ```tsx
 * <Card className="flex flex-col gap-2">
 *   <h2>Title</h2>
 *   <p>Body content</p>
 * </Card>
 *
 * <Card scroll className="max-h-64">
 *   <LongList />
 * </Card>
 * ```
 */

export type CardProps = React.HTMLAttributes<HTMLDivElement> & {
  scroll?: boolean | "y" | "x" | "both";
  ref?: React.Ref<HTMLDivElement>;
};

const SCROLL_STYLE = {
  y: "overflow-y-auto overflow-x-hidden min-h-0",
  x: "overflow-x-auto overflow-y-hidden min-w-0",
  both: "overflow-auto min-h-0 min-w-0",
};

export function Card({
  className,
  scroll = false,
  ...props
}: CardProps) {
  const axis = scroll === true ? "y" : scroll || undefined;
  return (
    <div
      className={twMerge('bg-surface shadow rounded-md p-(--card-pad)', axis && SCROLL_STYLE[axis], className)}
      {...props}
    />
  );
};