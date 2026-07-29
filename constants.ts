export const BREAKPOINTS = {
    xs: 620,
    sm: 770,
    md: 1280,
    lg: 1536,
    xl: 1920,
} as const;

export type BreakpointKey = keyof typeof BREAKPOINTS;

export const getTailwindBreakpoints = (): Record<string, string> => {
    return Object.entries(BREAKPOINTS).reduce<Record<string, string>>(
        (acc, [key, value]) => {
            acc[key] = `${value}px`;
            return acc;
        },
        {},
    );
};
