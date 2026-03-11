import { format, addMonths, isBefore, isAfter, startOfMonth } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button, Card } from "@bear-behavior/ui";
import { screenSizeCtx } from "../context/bearContext";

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

/**
 * CalendarMonth component displays a month selector with previous/next controls.
 *
 * @component
 * @param {Object} props - The props for CalendarMonth.
 * @param {Date} props.date - The currently selected month (any date within the month).
 * @param {(date: Date) => void} [props.onMonthChange] - Callback when the month changes. Receives the new month (first day of month).
 * @param {Date} [props.minDate] - Earliest selectable month (any date within the month). Optional.
 * @param {Date} [props.maxDate] - Latest selectable month (any date within the month). Optional.
 *
 * @example
 * ```tsx
 * <CalendarMonth
 *   date={new Date()}
 *   onMonthChange={handleMonthChange}
 *   minDate={new Date(2020, 0, 1)}
 *   maxDate={new Date(2025, 11, 31)}
 * />
 * ```
 */

export function CalendarMonth({
    date,
    onMonthChange,
    minDate,
    maxDate,
}: CalendarMonthProps) {
    const size = screenSizeCtx();
    const currentMonth = startOfMonth(date);
    const effectiveMax = maxDate ? startOfMonth(maxDate) : undefined;
    const effectiveMin = minDate ? startOfMonth(minDate) : undefined;

    const prevMonth = addMonths(currentMonth, -1);
    const nextMonth = addMonths(currentMonth, 1);

    const canGoPrev = !effectiveMin || !isBefore(prevMonth, effectiveMin);
    const canGoNext = !effectiveMax || !isAfter(nextMonth, effectiveMax);

    const handlePreviousMonth = () => {
        if (canGoPrev && onMonthChange) {
            onMonthChange(prevMonth);
        }
    };

    const handleNextMonth = () => {
        if (canGoNext && onMonthChange) {
            onMonthChange(nextMonth);
        }
    };

    return (
        <Card className={`p-2 ${size < 1 ? 'w-full justify-between' : ''} flex items-center space-x-2`}>
            <Button
                onClick={handlePreviousMonth}
                disabled={!canGoPrev}
            >
                <ChevronLeft className="h-4 w-4" />
            </Button>


            <span className="text-lg text-text font-medium">
                {format(currentMonth, "MMMM yyyy")}
            </span>
            <Button
                onClick={handleNextMonth}
                disabled={!canGoNext}
            >
                <ChevronRight className="h-4 w-4" />
            </Button>
        </Card>


    );
};