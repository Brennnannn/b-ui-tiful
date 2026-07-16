import { ActivityCard, ActivityRenderVars } from './activity-card';

export interface ScheduleItemRenderVars {
    name: string;
    description?: string;
    color: string;
    start: string;
    finish: string;
}

interface ScheduleItemCardProps {
    name?: string;
    description?: string;
    color?: string;
    start?: string;
    finish?: string;
    children?: React.ReactNode | ((vars: ScheduleItemRenderVars) => React.ReactNode);
    className?: string;
}

export function ScheduleItemCard({ name, description, color, start, finish, children, className }: ScheduleItemCardProps) {
    return (
        <ActivityCard name={name} description={description} color={color} className={className}>
            {(actVars: ActivityRenderVars) => {
                const merged: ScheduleItemRenderVars = {
                    ...actVars,
                    start: start ?? '',
                    finish: finish ?? '',
                };
                const renderedChildren = typeof children === 'function' ? children(merged) : children;
                return <>{renderedChildren}</>;
            }}
        </ActivityCard>
    );
}
