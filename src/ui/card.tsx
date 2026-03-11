import { twMerge } from "tailwind-merge";

/**
 * Renders a customizable card component with optional border radius, additional class names, and children content.
 *
 * @param {CardProps} props - The properties for the Card component.
 * @param {string} [props.className] - Additional CSS classes to apply to the card.
 * @param {React.ReactNode} props.children - The content to be displayed inside the card.
 * @returns {JSX.Element} The rendered card component.
 *
 * @example
 * ```tsx
 * <Card className="my-4">
 *   <p>This is a card content.</p>
 * </Card>
 * ```
 */

export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={twMerge('bg-surface shadow rounded-md', className)}
      {...props}
    />
  );
};