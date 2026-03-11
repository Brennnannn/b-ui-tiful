import React from "react";

interface CalendarWeekProps {
    children?: React.ReactNode;
}

/**
 * CalendarWeek component displays the days of the week and distributes the first 7 children into each day slot.
 *
 * @component
 * @param {Object} props - The props for CalendarWeek.
 * @param {React.ReactNode[]} props.children - The elements to display in each day slot (first 7 used).
 *
 * @example
 * ```tsx
 * <CalendarWeek>
 *   <EventCard />
 *   <EventCard />
 *   <EventCard />
 *   <EventCard />
 *   <EventCard />
 *   <EventCard />
 *   <EventCard />
 * </CalendarWeek>
 * ```
 */

export function CalendarWeek({ children }: CalendarWeekProps) {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const childArray = React.Children.toArray(children).slice(0, 7);

    return (
        <div className="grid grid-cols-7 min-w-full sm:min-w-[400px]">
            {days.map((day, i) => (
                <div
                    key={day}
                    className={"bg-surface p-2 text-center text-sm text-text font-medium min-h-16 flex flex-col justify-start first:rounded-l-md last:rounded-r-md"}
                >
                    <h1>{day}</h1>
                    {childArray[i]}
                </div>
            ))}
        </div>
    );
};