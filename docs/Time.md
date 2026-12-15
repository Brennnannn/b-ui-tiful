# Time

Generated from the source's JSDoc by `scripts/docs.mjs`. Don't edit by hand.

## Time/calendar-day.tsx

```ts
interface CalendarDayProps {
    date: Date;
    children?: React.ReactNode;
}
```

```ts
export function CalendarDay({ date, children }: CalendarDayProps)
```
Renders a 7-column monthly grid, offsetting the first cell to the correct weekday.
Children are distributed one-per-day in order; days with no child render as empty cells.
Adapts cell height between mobile and larger screens via `useScreenSizeCtx`.

@param {Date} date - Any date within the month to display
@param {React.ReactNode} [children] - One element per day; index 0 maps to the 1st of the month

@example
```tsx
<CalendarDay date={new Date(2025, 6, 1)}>
  {dayComponents}
</CalendarDay>
```

## Time/calendar-month.tsx

```ts
interface CalendarMonthProps {
    /** The currently selected month (any date within the month). */
    date: Date;
    /** Callback when the month changes. Receives the new month (first day of month). */
    onMonthChange?: (date: Date) => void;
    /** Earliest selectable month (any date within the month). Optional. */
    minDate?: Date;
    /** Latest selectable month (any date within the month). Optional. Defaults to current month. */
    maxDate?: Date;
}
```

```ts
export function CalendarMonth({
    date,
    onMonthChange,
    minDate,
    maxDate,
}: CalendarMonthProps)
```
Renders a month navigator with previous/next chevron buttons and the current month label.
Prev/next buttons are disabled when the adjacent month falls outside `minDate`/`maxDate`.
`onMonthChange` always receives the first day of the new month.

@param {Date} date - The currently displayed month (any date within it)
@param {(date: Date) => void} [onMonthChange] - Called with the first day of the new month when the user navigates
@param {Date} [minDate] - Earliest navigable month (inclusive; any date within the month)
@param {Date} [maxDate] - Latest navigable month (inclusive; any date within the month)

@example
```tsx
<CalendarMonth
  date={currentMonth}
  onMonthChange={setCurrentMonth}
  minDate={new Date(2020, 0, 1)}
/>
```

## Time/calendar-week.tsx

```ts
interface CalendarWeekProps {
    children?: React.ReactNode;
}
```

```ts
export function CalendarWeek({ children }: CalendarWeekProps)
```
Renders a 7-column weekly header row (Sun–Sat) with one child slot per day.
Only the first 7 children are used; additional children are ignored.

@param {React.ReactNode} [children] - Up to 7 elements, one per day column (Sun → Sat)

@example
```tsx
<CalendarWeek>
  {weekDayComponents}
</CalendarWeek>
```
