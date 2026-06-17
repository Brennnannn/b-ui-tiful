import { useEffect, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { ActivityCard } from '@bear-behavior/ui';
import { twMerge } from 'tailwind-merge';
import { useSupabase } from '../context/supabaseContext';

type EventCardProps = {
    id: string | null;
    className?: string;
    children?: React.ReactNode | ((vars: { name: string; description?: string; color: string; start?: string; finish?: string; is_graded: boolean }) => React.ReactNode);
}

type EventRow = {
    start?: string | null;
    finish?: string | null;
    schedule_item_id?: string | null;
    activity_id?: string | null;
    is_graded: boolean;
}

/**
 * Fetches an event row from Supabase by `id`, merges its timing with the linked activity
 * via `ActivityCard`, and renders either custom children or a default name + time summary.
 * Shows a skeleton while loading; shows nothing when the event is not found.
 *
 * @param {string | null} id - UUID of the `events` row; null triggers the skeleton state
 * @param {string} [className] - Additional Tailwind classes on the card wrapper
 * @param {React.ReactNode | ((vars: { name: string; description?: string; color: string; start?: string; finish?: string; is_graded: boolean }) => React.ReactNode)} [children] - Static content or render-prop
 * @renderProp {string} name - Activity name linked to the event
 * @renderProp {string} [description] - Activity description
 * @renderProp {string} color - Activity hex color
 * @renderProp {string} [start] - ISO 8601 start timestamp from the event row
 * @renderProp {string} [finish] - ISO 8601 finish timestamp from the event row
 * @renderProp {boolean} is_graded - Whether this event period is graded
 *
 * @example
 * ```tsx
 * <EventCard id={eventId} className="p-4">
 *   {({ name, start, finish }) => (
 *     <div>
 *       <h3>{name}</h3>
 *       <p>{start} → {finish}</p>
 *     </div>
 *   )}
 * </EventCard>
 * ```
 */
export function EventCard({ id, children, className }: EventCardProps) {
    const supabase = useSupabase();
    const [eventRow, setEventRow] = useState<EventRow | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let mounted = true;
        setLoading(true);

        async function fetchEvent() {
            if (!id) {
                if (mounted) {
                    setEventRow(null);
                    setLoading(false);
                }
                return;
            }

            try {
                const { data, error } = await supabase
                    .from('events')
                    .select('start, finish, schedule_item_id, activity_id, is_graded')
                    .eq('id', id)
                    .single();

                if (error) {
                    console.error('Error fetching event row:', error);
                    if (mounted) setEventRow(null);
                    return;
                }

                if (mounted) setEventRow(data ?? null);
            } catch (err) {
                console.error('Unexpected error fetching event:', err);
                if (mounted) setEventRow(null);
            } finally {
                if (mounted) setLoading(false);
            }
        }

        fetchEvent();
        return () => { mounted = false; };
    }, [id, supabase]);

    if (loading || !eventRow) {
        return (
            <div className={twMerge("border-b rounded-md shadow-md animate-pulse bg-background", className)}>
                <div className="flex flex-row justify-between items-center h-full">
                    <div className="h-6 w-1/3 rounded bg-text/20 mb-2" />
                    <div className="h-4 w-1/4 rounded bg-trim/40" />
                </div>
            </div>
        );
    }

    return (
        <ActivityCard id={eventRow.activity_id ?? null} className={twMerge("border-b rounded-md shadow-md", className)}>
            {(vars: { name: string; description?: string; color: string }) => {
                const merged = {
                    name: vars.name,
                    description: vars.description,
                    color: vars.color,
                    start: eventRow.start ?? undefined,
                    finish: eventRow.finish ?? undefined,
                    is_graded: eventRow.is_graded,
                };

                return typeof children === 'function' ? (children as (v: typeof merged) => React.ReactNode)(merged) : (
                    <div className="flex flex-col justify-between">
                        <h2 className="text-lg font-medium">{merged.name}</h2>
                        <div className="text-sm">
                            {merged.start ? format(parseISO(merged.start), 'h:mm a') : ''} - {merged.finish ? format(parseISO(merged.finish), 'h:mm a') : 'now'}
                        </div>
                    </div>
                );
            }}
        </ActivityCard>
    );
}