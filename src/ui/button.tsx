import React from "react";
import { useNavigate } from "react-router-dom";
import { Plus, ArrowLeftToLine } from "lucide-react";
import { twMerge } from "tailwind-merge";

type ButtonScheme = "default" | "primary" | "anti";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  scheme?: ButtonScheme;
}

const schemes: Record<ButtonScheme, string> = {
  default: "border border-trim text-text",
  primary: "bg-primary text-background dark:text-text",
  anti: "bg-error text-background dark:text-text",
};

/**
 * A customizable button component with Tailwind schemes.
 *
 * @param {"default" | "primary" | "anti"} [scheme] - The color scheme for the button.
 * @param {string} [className] - Additional Tailwind classes to apply.
 * @param {function} [onClick] - Callback for button click.
 * @param {React.ReactNode} children - Button content.
 * @param {boolean} [disabled] - Whether the button is disabled.
 *
 * @example
 * <Button scheme="primary" onClick={() => alert('Clicked!')}>Submit</Button>
 */

export function Button({
  scheme = "default",
  className = "",
  ...props
}: ButtonProps) {
  return (
    <button
      className={twMerge(
        'flex flex-row items-center px-4 py-2 rounded-lg brightness-90 enabled:hover:brightness-100 enabled:cursor-pointer disabled:brightness-60 text-text',
        schemes[scheme],
        className
      )}
      {...props}
    />
  );
}

/**
 * Button to create a new item of a given type.
 * @param {string} type - The type of item to create (e.g., "client", "note").
 */
export function CreateNewButton({ type }: { type: string }) {
  const navigate = useNavigate();
  return (
    <Button scheme="primary" onClick={() => navigate("new")}>
      <Plus className="mr-2" />
      <span>Create new {type}</span>
    </Button>
  );
}

/**
 * Button to go back to the search page.
 */
export function BackToSearchButton() {
  const navigate = useNavigate();
  return (
    <Button onClick={() => navigate(-1)}>
      <ArrowLeftToLine className="mr-2" />
      <span>Back to search</span>
    </Button>
  );
}