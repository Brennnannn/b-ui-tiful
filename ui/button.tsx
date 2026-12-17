import React, { useEffect, useRef, useState } from "react";
import { twMerge } from "tailwind-merge";
import { FIELD_HEIGHT } from "./field-style";

type ButtonScheme = "default" | "primary" | "anti";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  scheme?: ButtonScheme;
  /** Sits below a blank line the height of a field label, so it lines up with the inputs in a row of fields. */
  formInline?: boolean;
}

const schemes: Record<ButtonScheme, string> = {
  default: "border",
  // Filled schemes sit on a dark fill in both themes, so their text is always white
  primary: "bg-primary text-white",
  anti: "bg-error text-white",
};

/**
 * Renders a styled button with three color scheme variants, the same height as a form field
 * (`--field-h`) in every scheme. Cursor and hover effects are only applied when the button is
 * interactive (has an `onClick`, is a `type="submit"`, or is nested inside an anchor).
 *
 * In a row of labeled fields, `formInline` puts it below a blank line the height of a field label,
 * so its top and bottom line up with the inputs.
 *
 * @param {"default" | "primary" | "anti"} [scheme="default"] - Color scheme: bordered neutral, filled primary, or filled error
 * @param {string} [className] - Additional Tailwind classes merged onto the button
 * @param {() => void} [onClick] - Click handler
 * @param {React.ReactNode} children - Button content
 * @param {boolean} [disabled] - Disables the button and dims it to 60% brightness
 * @param {"button" | "submit" | "reset"} [type="button"] - HTML button type
 * @param {boolean} [formInline=false] - Sits under a blank line as tall as a field label, lining up with
 * the inputs beside it in a row of fields. Put the row in `items-start` so an error under one field
 * doesn't move it. `className` still goes on the button.
 *
 * @example
 * ```tsx
 * <Button scheme="primary" onClick={handleSave}>Save</Button>
 * <Button scheme="anti" type="submit">Delete</Button>
 *
 * <div className="row items-start">
 *   <FormField fieldName="email" label="Email" />
 *   <Button formInline scheme="primary" type="submit">Invite</Button>
 * </div>
 * ```
 */

export function Button({
  scheme = "default",
  className = "",
  onClick,
  type = "button",
  disabled,
  formInline = false,
  ...props
}: ButtonProps) {
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const [isInsideAnchor, setIsInsideAnchor] = useState(false);

  useEffect(() => {
    const button = buttonRef.current;
    if (!button) return;
    setIsInsideAnchor(Boolean(button.closest("a[href]")));
  }, []);

  const isInteractive = !disabled && (Boolean(onClick) || isInsideAnchor || type === "submit");

  const button = (
    <button
      ref={buttonRef}
      className={twMerge(
        "flex flex-row items-center px-4 rounded-lg brightness-90 disabled:brightness-60",
        FIELD_HEIGHT,
        isInteractive && "hover:brightness-100 cursor-pointer",
        schemes[scheme],
        className
      )}
      disabled={disabled}
      type={type}
      onClick={onClick}
      {...props}
    />
  );

  if (!formInline) return button;
  return (
    <div className="flex flex-col shrink-0">
      {/* A blank line in the label's type, so the offset follows the label's size */}
      <span aria-hidden="true" className="text-sm font-medium select-none">&nbsp;</span>
      {button}
    </div>
  );
}

