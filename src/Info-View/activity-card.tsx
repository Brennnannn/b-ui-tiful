import { useEffect, useState } from 'react';
import { supabaseCtx } from '../context/supabaseContext';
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
 * ActivityCard component fetches and displays an activity's name, description, and color by ID.
 *
 * - Shows a skeleton loader while fetching.
 * - Renders nothing if the activity is not found.
 * - Provides the activity name, description, and color to children via render-prop.
 * - Styles the card using the activity's color for border, text, and a faded background.
 *
 * @param {ActivityCardProps} props - The props for ActivityCard.
 * @param {string} props.id - The activity ID to fetch from Supabase.
 * @param {React.ReactNode | Function} [props.children] - Optional children or render-prop function receiving { name, description, color }.
 * @param {string} [props.className] - Optional additional CSS classes.
 * @renderProp {string} name - Title of the activity supplied to render props.
 * @renderProp {string} [description] - Optional description supplied to render props.
 * @renderProp {string} color - Hex color string representing the activity accent.
 *
 * @example
 * <ActivityCard id="activity-id">
 *   {({ name, description, color }) => (
 *     <div>
 *       <h3>{name}</h3>
 *       <p>{description}</p>
 *     </div>
 *   )}
 * </ActivityCard>
 */

export function ActivityCard({ id, children, className, ...props }: ActivityCardProps) {
    const [activity, setActivity] = useState<ActivityDetails | null>(null);
    const [loading, setLoading] = useState(true);
    const supabase = supabaseCtx();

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
    }, [id, supabaseCtx]);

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
