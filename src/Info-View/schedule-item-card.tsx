import { useEffect, useState } from 'react';
import { useSupabase } from '../context/supabaseContext';
import { ActivityCard } from './activity-card';
import { twMerge } from 'tailwind-merge';

interface ScheduleItemRenderVars {
    name: string;
    description?: string;
    color: string;
    start: string;
    finish: string;
}

interface ScheduleItemCardProps {
    id: string | null;
    children?: React.ReactNode | ((vars: ScheduleItemRenderVars) => React.ReactNode);
    className?: string | undefined;
}

interface ScheduleItemData {
    start: string;
    finish: string;
    activity_id: string;
}

/**
 * Fetches a schedule item's `start`, `finish`, and `activity_id` from Supabase by `id`,
 * then delegates to `ActivityCard` for activity data and card styling.
 * Provides merged schedule + activity data to children via render-prop.
 * Shows a skeleton while loading; renders nothing if the item is not found.
 *
 * @param {string | null} id - UUID of the `schedule_items` row; null triggers the skeleton state
 * @param {React.ReactNode | ((vars: ScheduleItemRenderVars) => React.ReactNode)} [children] - Static content or render-prop
 * @param {string} [className] - Additional Tailwind classes passed through to `ActivityCard`
 * @renderProp {string} name - Activity name for this schedule item
 * @renderProp {string} [description] - Activity description
 * @renderProp {string} color - Activity hex color
 * @renderProp {string} start - ISO 8601 start time of the schedule item
 * @renderProp {string} finish - ISO 8601 finish time of the schedule item
 *
 * @example
 * ```tsx
 * <ScheduleItemCard id={itemId}>
 *   {({ name, start, finish }) => (
 *     <div>
 *       <h3>{name}</h3>
 *       <span>{start} – {finish}</span>
 *     </div>
 *   )}
 * </ScheduleItemCard>
 * ```
 */

export function ScheduleItemCard({ id, children, className }: ScheduleItemCardProps) {

    const [scheduleItemData, setScheduleItemData] = useState<ScheduleItemData | null>(null);
    const [loading, setLoading] = useState(true);
    const supabase = useSupabase();

    useEffect(() => {
        async function fetchScheduleItem() {
            if (id == null) {
                setLoading(false);
                return;
            }

            setLoading(true);

            const { data: itemData, error: itemError } = await supabase
                .from('schedule_items')
                .select('start, finish, activity_id')
                .eq('id', id)
                .single();

            if (itemError) {
                console.error('Error retrieving schedule item values: ', itemError);
                setScheduleItemData(null);
                setLoading(false);
                return;
            }

            if (!itemData) {
                console.error("No schedule item was found with the given ID");
                setScheduleItemData(null);
                setLoading(false);
                return;
            }

            setScheduleItemData({
                start: itemData.start,
                finish: itemData.finish,
                activity_id: itemData.activity_id,
            });

            setLoading(false);
        }

        fetchScheduleItem();
    }, [id, useSupabase]);

    if (loading || !scheduleItemData) {
        return (
            <div className={twMerge("p-2 animate-pulse w-20", className)}>
                <div className="h-2 w-1/3 rounded mb-2 bg-text/20" />
                <div className="h-4 w-2/3 rounded bg-trim/30" />
            </div>
        );
    }

    // Delegate to ActivityCard and merge our schedule item data with activity data
    return (
        <ActivityCard id={scheduleItemData.activity_id} className={className}>
            {(activityVars: { name: string; description?: string; color: string }) => {
                const merged: ScheduleItemRenderVars = {
                    name: activityVars.name,
                    description: activityVars.description,
                    color: activityVars.color,
                    start: scheduleItemData.start,
                    finish: scheduleItemData.finish,
                };

                // If children is a function (render-prop), call it with the merged vars.
                const renderedChildren = typeof children === 'function'
                    ? (children as (v: ScheduleItemRenderVars) => React.ReactNode)(merged)
                    : children;

                return <>{renderedChildren}</>;
            }}
        </ActivityCard>
    );
}