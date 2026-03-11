import { useEffect, useState } from 'react';
import { supabaseCtx } from '../context/supabaseContext';
import { Card } from '../ui/card';

interface AdjustmentRenderVars {
    value: number | null;
    comment: string | null;
    time: Date;
    staff_first: string;
    staff_last: string;
    staff_image: string | null;
    category_name: string;
    category_min: number;
    category_max: number;
    category_default: number;
}

interface AdjustmentCardProps {
    id: string;
    children?: React.ReactNode | ((vars: AdjustmentRenderVars) => React.ReactNode);
    className?: string;
}

interface AdjustmentDetails {
    value: number | null;
    comment: string | null;
    time: Date;
    staff_first: string;
    staff_last: string;
    staff_image: string | null;
    category_name: string;
    category_min: number;
    category_max: number;
    category_default: number;
}

/**
 * AdjustmentCard component fetches and displays a score adjustment's details by ID.
 *
 * - Shows a skeleton loader while fetching.
 * - Renders nothing if the adjustment is not found.
 * - Provides all adjustment values via the render-prop pattern when children is a function.
 *
 * @param {AdjustmentCardProps} props - The props for AdjustmentCard.
 * @param {string} props.id - The adjustment ID to fetch from Supabase.
 * @param {React.ReactNode | ((vars: AdjustmentRenderVars) => React.ReactNode)} [props.children] - Optional static content or render-prop child.
 * @param {string} [props.className] - Optional additional className for the card.
 * @renderProp {number | null} value - Numeric adjustment value or null when unset.
 * @renderProp {string | null} comment - Notes associated with the adjustment.
 * @renderProp {Date} time - Date object representing when the adjustment was created.
 * @renderProp {string} staff_first - First name of the staff member who recorded the adjustment.
 * @renderProp {string} staff_last - Last name of the staff member who recorded the adjustment.
 * @renderProp {string | null} staff_image - URL of the staff member's profile picture when available.
 * @renderProp {string} category_name - Grade category name the adjustment targets.
 * @renderProp {number} category_min - Minimum permissible value for the category.
 * @renderProp {number} category_max - Maximum permissible value for the category.
 * @renderProp {number} category_default - Category default value.
 *
 * @example
 * <AdjustmentCard id="adjustment-id" className="p-4">
 *   {({ value, comment, staff_first, staff_last }) => (
 *     <div>
 *       <h3>{`${staff_first} ${staff_last}`}</h3>
 *       <p>{value ?? 'No score change'}</p>
 *       <p>{comment}</p>
 *     </div>
 *   )}
 * </AdjustmentCard>
 */
export function AdjustmentCard({ id, children, className }: AdjustmentCardProps) {
    const [adjustment, setAdjustment] = useState<AdjustmentDetails | null>(null);
    const [loading, setLoading] = useState(true);
    const supabase = supabaseCtx();

    useEffect(() => {
        async function fetchAdjustment() {
            if (!id) return;
            setLoading(true);

            // Fetch adjustment data
            const { data: adjustmentData, error: adjustmentError } = await supabase
                .from('score_adjustments')
                .select('grade_category_id, value, comment, created_by, created_at')
                .eq('id', id)
                .single();

            if (adjustmentError) console.error('Error retrieving adjustment: ', adjustmentError);
            if (adjustmentData) {
                // Fetch staff data
                const { data: staffData, error: staffError } = await supabase
                    .from('staff_profiles')
                    .select('first_name, last_name, profile_picture_url')
                    .eq('user_id', adjustmentData.created_by)
                    .single();
                if (staffError) console.error('Error retrieving staff data: ', staffError);


                // Fetch category data
                const { data: categoryData, error: categoryError } = await supabase
                    .from('grade_categories')
                    .select('name, min_value, max_value, default_value')
                    .eq('id', adjustmentData.grade_category_id)
                    .single();

                if (categoryError) console.error('Error retrieving category data: ', categoryError);

                // Combine all data
                setAdjustment({
                    value: adjustmentData.value ?? null,
                    comment: adjustmentData.comment ?? null,
                    time: new Date(adjustmentData.created_at),
                    staff_first: staffData?.first_name ?? '',
                    staff_last: staffData?.last_name ?? '',
                    staff_image: staffData?.profile_picture_url ?? null,
                    category_name: categoryData?.name ?? '',
                    category_min: categoryData?.min_value ?? 0,
                    category_max: categoryData?.max_value ?? 0,
                    category_default: categoryData?.default_value ?? 0,
                });
            }
            setLoading(false);
        }

        fetchAdjustment();
    }, [id, supabaseCtx]);

    if (!adjustment || loading) {
        return (
            <Card className="p-4 animate-pulse">
                <div className="h-4 w-1/4 rounded mb-2 bg-text/20" />
                <div className="h-6 w-1/2 rounded mb-2 bg-trim/30" />
                <div className="h-4 w-3/4 rounded bg-text/20" />
            </Card>
        );
    }

    const vars: AdjustmentRenderVars = {
        value: adjustment.value,
        comment: adjustment.comment,
        time: adjustment.time,
        staff_first: adjustment.staff_first,
        staff_last: adjustment.staff_last,
        staff_image: adjustment.staff_image,
        category_name: adjustment.category_name,
        category_min: adjustment.category_min,
        category_max: adjustment.category_max,
        category_default: adjustment.category_default,
    };

    // If children is a function (render-prop), call it with the adjustment vars.
    const renderedChildren = typeof children === 'function'
        ? (children as (v: AdjustmentRenderVars) => React.ReactNode)(vars)
        : children;

    return (
        <Card className={className}>
            {renderedChildren}
        </Card>
    );
}



