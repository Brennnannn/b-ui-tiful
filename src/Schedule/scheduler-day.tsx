import type { ScheduleAssignment, TagTemplate } from "@bear-behavior/types"
import { monthIdentifier } from "@bear-behavior/util";
import { isSameDay, parseISO } from "date-fns";
import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { useSupabase } from "../context/supabaseContext";

const isAssignmentEqual = (a: Partial<ScheduleAssignment>, b: Partial<ScheduleAssignment>): boolean => {
    return a.schedule_id === b.schedule_id &&
        a.client_id == b.client_id &&
        a.tag_id == b.tag_id &&
        a.schedule_id == b.schedule_id &&
        a.assignment_type === b.assignment_type &&
        (a.assignment_type === 'date'
            ? a.date === b.date
            : a.week_day === b.week_day);
};

interface DaySchedulesProps {
    day?: number | null;
    date?: Date | null;
    currentMonth: Date;
    scheduleForm: Map<number, Partial<ScheduleAssignment>[]>;
    scheduleDispatch: (assignments: Map<number, Partial<ScheduleAssignment>[]>) => void;
    selectedSchedule: Partial<ScheduleAssignment> | null;
    entityType: 'client' | 'tag';
    entityId: string;
}

/**
 * Renders the assignment list for a single calendar cell (one weekday column or one date cell).
 * Clicking the cell (when a schedule is selected) adds a new assignment.
 * Each assignment can be removed individually via the inline × button.
 * Tag-derived assignments on a client calendar are shown read-only (no remove button).
 *
 * @param {number | null} day - Weekday index (0 = Sun … 6 = Sat) for recurring assignments, or null for date-specific
 * @param {Date | null} date - Specific calendar date for date assignments, or null for weekday mode
 * @param {Date} currentMonth - The month currently visible in the calendar (used to key the schedule map)
 * @param {Map<number, Partial<ScheduleAssignment>[]>} scheduleForm - Map keyed by month identifier (-1 = weekdays)
 * @param {(assignments: Map<number, Partial<ScheduleAssignment>[]>) => void} scheduleDispatch - Updates the schedule map in parent state
 * @param {Partial<ScheduleAssignment> | null} selectedSchedule - The schedule to assign on next cell click; null disables click
 * @param {"client" | "tag"} entityType - Whether assignments belong to a client or tag
 * @param {string} entityId - UUID of the client or tag being scheduled
 *
 * @example
 * ```tsx
 * <DaySchedules
 *   day={1}
 *   date={null}
 *   currentMonth={currentMonth}
 *   scheduleForm={form}
 *   scheduleDispatch={dispatch}
 *   selectedSchedule={selected}
 *   entityType="client"
 *   entityId={clientId}
 * />
 * ```
 */
export const DaySchedules = ({
    day,
    date,
    currentMonth,
    scheduleForm,
    scheduleDispatch,
    selectedSchedule,
    entityType,
    entityId
}: DaySchedulesProps) => {
    const supabase = useSupabase();
    const [dayAssignments, setDayAssignments] = useState<Partial<ScheduleAssignment>[] | undefined>([]);
    const monthKey = day !== null ? -1 : monthIdentifier(currentMonth);
    const monthdispatch = (assignments: Partial<ScheduleAssignment>[]) => {
        const newMap = new Map(scheduleForm);
        newMap.set(monthKey, assignments);
        scheduleDispatch(newMap);
    };
    const monthForm = scheduleForm.get(monthKey);

    useEffect(() => {
        const scopeSchedules = async () => {
            if (monthForm) {    //If assignments exist in that month
                const dayOrDate = monthForm
                    .filter((assignment) =>
                        (assignment.week_day === day && assignment.assignment_type === 'weekday')
                        || (assignment.assignment_type === 'date' && isSameDay(parseISO(assignment.date!), date ?? 0)))

                const prioritized = await prioritySort(dayOrDate, supabase);
                setDayAssignments(prioritized);
            }
        }
        scopeSchedules();
    }, [monthForm, day, date, supabase])

    return (
        <div
            className={`w-full h-full ${selectedSchedule == null ? 'cursor-default' : 'cursor-pointer hover:bg-hover-1'}`}
            onClick={() => handleAddAssignment(
                selectedSchedule?.id ?? '',
                entityId,
                day ?? null,
                date ?? null,
                monthForm!,
                monthdispatch,
                entityType
            )}>
            <ul className="truncate overflow-hidden whitespace-nowrap text-xs p-1">
                {dayAssignments && dayAssignments.length > 0 &&
                    dayAssignments
                        .map((assignment, idx) => (
                            <ScheduleEntry
                                key={idx}
                                assignment={assignment}
                                removeCallback={
                                    (entityType == 'client' && assignment.tag_id)
                                        ? undefined : () => {
                                            const filteredAssignments = monthForm?.filter(a =>
                                                !isAssignmentEqual(a, assignment)
                                            ) || [];
                                            monthdispatch(filteredAssignments);
                                        }}
                            />
                        ))
                }
            </ul>
        </div>
    );
};

async function prioritySort(
    schedules: Partial<ScheduleAssignment>[],
    supabase: ReturnType<typeof useSupabase>
): Promise<Partial<ScheduleAssignment>[]> {
    //Seperate items with client_id and tag_id into clientSchedules and tagSchedules

    const [clients, tags]: [Partial<ScheduleAssignment>[], Partial<ScheduleAssignment>[]] = [[], []];
    for (const sched of schedules) {
        if (sched.client_id != null) clients.push(sched);
        if (sched.tag_id != null) tags.push(sched);
    }

    clients.sort((a, b) => (a.priority ?? 0) - (b.priority ?? 0));

    if (tags.length > 0) {
        const { data: priorityData, error: priorityError } = await supabase
            .from('tag_templates')
            .select('priority, id')
            .in('id', tags.map((t) => t.tag_id))
        if (priorityError) console.error('Error retrieving tag priority: ', priorityError);

        tags.sort((a, b) =>
            ((priorityData!.find((p) => p.id == a.tag_id)?.priority) ?? 0)
            - ((priorityData!.find((p) => p.id == b.tag_id)?.priority) ?? 0))
    }

    return [...clients, ...tags];

}

interface ScheduleEntryProps {
    assignment: Partial<ScheduleAssignment>;
    removeCallback?: () => void;
}

const ScheduleEntry = ({ assignment, removeCallback }: ScheduleEntryProps) => {
    const supabase = useSupabase();
    const [scheduleName, setScheduleName] = useState<string>('');
    const [tag, setTag] = useState<Partial<TagTemplate>>();

    useEffect(() => {
        (async () => {
            const { data: scheduleData, error: scheduleError } = await supabase
                .from('schedules')
                .select('name')
                .eq('id', assignment.schedule_id)
                .single();

            if (scheduleError) console.error("Error retreiving schedule name: ", scheduleError);
            setScheduleName(scheduleData?.name || '');

            if (assignment.tag_id) {
                const { data: tagData, error: tagError } = await supabase
                    .from('tag_templates')
                    .select('color, name')
                    .eq('id', assignment.tag_id)
                    .single();

                if (tagError) console.error("Error retreiving tag details: ", tagError);
                setTag(tagData as Partial<TagTemplate>);
            } else setTag(undefined);
        })()
    }, [assignment, supabase]);

    return (
        <li key={assignment.id} className="relative group">
            <button
                title={tag ? `${scheduleName} from ${tag.name ?? 'tag'}` : scheduleName}
                type="button"
                disabled={!removeCallback}
                className="w-full flex items-center justify-between px-1 py-0.5 rounded transition-colors duration-200"
                style={tag ? { color: tag.color ?? undefined } : {}}
                onClick={(e) => {
                    removeCallback?.();
                    e.stopPropagation();
                }}
            >
                <span className="truncate">{scheduleName}</span>
                {removeCallback &&
                    <span className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 ml-2 flex items-center">
                        <X className="w-3 h-3 text-error" />
                    </span>
                }
            </button>
        </li>
    )
}

const handleAddAssignment = async (
    scheduleID: string | null,
    entityID: string,
    day: number | null,
    date: Date | null,
    monthForm: Partial<ScheduleAssignment>[],
    monthCallback: ((assignments: Partial<ScheduleAssignment>[]) => void),
    entityType: 'client' | 'tag'
) => {  //Set new struct

    if (scheduleID) {
        const entityField = entityType === 'client' ? 'client_id' : 'tag_id';
        const newAssignment: Partial<ScheduleAssignment> = {
            schedule_id: scheduleID,
            [entityField]: entityID ?? ''
        }

        if (date) {
            newAssignment.assignment_type = 'date'
            newAssignment.date = date.toISOString();
        } else {
            newAssignment.assignment_type = 'weekday'
            newAssignment.week_day = day;
        }

        if (monthForm) {  //If the month has assignments

            newAssignment.priority = 1 + monthForm    //Find what priority the new schedule is at
                .filter(
                    (assignment) => {
                        // Only consider assignments from the same entity type
                        const sameEntity = entityType === 'client'
                            ? assignment.client_id != null
                            : assignment.tag_id != null;

                        return sameEntity && (
                            (newAssignment.assignment_type === 'date' &&
                                isSameDay(parseISO(assignment.date!), parseISO(newAssignment.date!)))
                            ||
                            (newAssignment.assignment_type === 'weekday' &&
                                assignment.week_day === newAssignment.week_day)
                        );
                    }
                )
                .reduce((max, assignment) => {
                    const priority = assignment.priority ?? 0;
                    return priority > max ? priority : max;
                }, 0);

            let updatedAssignments;
            if (newAssignment.assignment_type == 'date') {
                updatedAssignments = monthForm.filter(  //Look through those assignments
                    (assignment) =>
                        !(assignment.assignment_type === 'date' &&  //Remove if same type
                            isSameDay(parseISO(assignment.date!), parseISO(newAssignment.date!)) && //And same date
                            assignment.schedule_id == newAssignment.schedule_id && //And same schedule
                            assignment.tag_id == newAssignment.tag_id &&
                            assignment.client_id == newAssignment.client_id
                        )
                );
            } else if (newAssignment.assignment_type == 'weekday') {
                updatedAssignments = monthForm.filter(
                    (assignment) =>
                        !(assignment.assignment_type === 'weekday' &&
                            assignment.week_day == newAssignment.week_day &&
                            assignment.schedule_id == newAssignment.schedule_id &&
                            assignment.tag_id == newAssignment.tag_id &&
                            assignment.client_id == newAssignment.client_id
                        )
                );
            } else { updatedAssignments = monthForm; } //Edge case should never be used, present for type safety

            if (newAssignment.schedule_id !== '') { //Make sure it's a real schedule

                updatedAssignments.push(newAssignment);

                monthCallback(updatedAssignments);  //Are we adding new?
            }
        }
    }
};