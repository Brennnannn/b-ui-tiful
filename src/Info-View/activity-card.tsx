import { useEffect, useState } from 'react';
import { useSupabase } from '../context/supabaseContext';
import { Card } from '../ui/card';
import { twMerge } from 'tailwind-merge';

interface ActivityRenderVars {
    name: string;
    description?: string;
    color: string;
}

interface ActivityCardProps {
    id: string | null;
    children?: React.ReactNode | ((vars: ActivityRenderVars) => React.ReactNode);
    className?: string | undefined;
}

interface ActivityDetails {
    name: string;
    color: string;
    description: string;
}

/**
 * Fetches an activity's name, description, and color from Supabase by `id` and renders
 * a colored card. Shows a skeleton while loading; renders nothing if the activity is not found.
 * Styles the card border, text, and background tint from the activity's hex color.
 *
 * @param {string | null} id - UUID of the `activities` row; null triggers the skeleton state
 * @param {React.ReactNode | ((vars: ActivityRenderVars) => React.ReactNode)} [children] - Static content or render-prop
 * @param {string} [className] - Additional Tailwind classes on the card
 * @renderProp {string} name - Activity title
 * @renderProp {string} [description] - Activity description text
 * @renderProp {string} color - Hex color string (e.g. `"#1565c0"`)
 *
 * @example
 * ```tsx
 * <ActivityCard id="act-123">
 *   {({ name, description, color }) => (
 *     <div>
 *       <h3>{name}</h3>
 *       <p>{description}</p>
 *     </div>
 *   )}
 * </ActivityCard>
 * ```
 */

export function ActivityCard({ id, children, className, ...props }: ActivityCardProps) {
    const [activity, setActivity] = useState<ActivityDetails | null>(null);
    const [loading, setLoading] = useState(true);
    const supabase = useSupabase();

    useEffect(() => {
        async function fetchActivity() {
            if (id == null) {
                setLoading(false);
                return;
            }

            setLoading(true);

            const { data: activityData, error: activityError } = await supabase
                .from('activities')
                .select('name, color, description')
                .eq('id', id)
                .single();

            if (activityError) {
                console.error('Error retrieving activity values: ', activityError);
                setActivity(null);
                setLoading(false);
                return;
            }

            if (!activityData) {
                console.error("No activity was found with the given ID");
                setActivity(null);
                setLoading(false);
                return;
            }

            setActivity({
                name: activityData.name ?? '',
                color: activityData.color ?? '#000000',
                description: activityData.description ?? '',
            });

            setLoading(false);
        }

        fetchActivity();
    }, [id, useSupabase]);

    if (loading || !activity) {
        return (
            <Card className={twMerge("p-2 animate-pulse w-20", className)} {...props}>
                <div className="h-2 w-1/3 rounded mb-2 bg-text/20" />
                <div className="h-4 w-2/3 rounded bg-trim/30" />
            </Card>
        );
    }

    const color = activity.color || undefined;
    const bg = color ? color + '20' : undefined;
    const borderColor = color || undefined;

    const vars: ActivityRenderVars = {
        name: activity.name,
        description: activity.description,
        color: activity.color
    };

    // If children is a function (render-prop), call it with the activity vars.
    const renderedChildren = typeof children === 'function'
        ? (children as (v: ActivityRenderVars) => React.ReactNode)(vars)
        : children;

    return (
        <Card
            className={twMerge("p-2 border-b flex flex-row", className)}
            style={{
                backgroundColor: bg,
                borderColor,
                color,
            }}
        >
            {renderedChildren}
        </Card>
    );
}
