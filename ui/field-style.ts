// Internal (not in the barrel): the look shared by every text-entry control in the package.

/** A text control's focus: the border turns primary with a soft ring, and the theme's outline is hidden. */
export const FIELD_FOCUS = "focus:outline-hidden focus:border-primary focus:ring-2 focus:ring-primary/30";

/** The same focus look for a control made of several focusable parts (the slider): it shows while focus is anywhere inside. */
export const FIELD_FOCUS_WITHIN = "focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/30";

/**
 * The height every one-line field shares (inputs, selects, the slider, an inline button), from
 * theme.css's `--field-h`; 2.25rem when theme.css isn't loaded. Border included (border-box).
 */
export const FIELD_HEIGHT = "h-[var(--field-h,2.25rem)]";

/** The box every one-line field shares: height, rounded border and background. */
export const FIELD_BOX = `${FIELD_HEIGHT} rounded-lg border bg-background`;
