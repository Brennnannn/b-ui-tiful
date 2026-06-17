import { useEffect, useState } from 'react';
import type { Schedule, ScheduleAssignment } from '@bear-behavior/types';
import { monthIdentifier } from '@bear-behavior/util';
import { TableRow, UniversalSearch, Card, CalendarDay, CalendarWeek, CalendarMonth } from '@bear-behavior/ui';
import { useSupabase } from '../context/supabaseContext';
import { useParams } from 'react-router-dom';
import { DaySchedules } from './scheduler-day';
import { SupabaseClient } from '@supabase/supabase-js';

interface SchedulerFormProps {
    entityType: 'client' | 'tag';
    entityId?: string;
    scheduleForm: Map<number, Partial<ScheduleAssignment>[]>;
    scheduleDispatch: (assignments: Map<number, Partial<ScheduleAssignment>[]>) => void;
    clientTags?: string[];
}

/**
 * Renders a full scheduling interface: a schedule search panel on the left and
 * a month navigator + weekly header + monthly day grid on the right.
 * Loads existing assignments from Supabase on mount and on month change.
 * For client entities, also loads tag-derived assignments when `clientTags` is provided.
 * Click a day cell while a schedule is selected to assign it; use `DaySchedules` remove buttons to unassign.
 *
 * @param {"client" | "tag"} entityType - Whether assignments belong to a client or a tag
 * @param {string} [entityId] - Entity UUID; falls back to the `id` route param when omitted
 * @param {Map<number, Partial<ScheduleAssignment>[]>} scheduleForm - Controlled assignment map (-1 = weekdays, other keys = month identifiers)
 * @param {(assignments: Map<number, Partial<ScheduleAssignment>[]>) => void} scheduleDispatch - Updates the assignment map in parent state
 * @param {string[]} [clientTags] - Tag IDs whose assignments should be shown read-only on a client calendar
 *
 * @example
 * ```tsx
 * <SchedulerForm
 *   entityType="client"
 *   scheduleForm={form.assignments}
 *   scheduleDispatch={setAssignments}
 *   clientTags={profile.tagIds}
 * />
 * ```
 */
export function SchedulerForm({ entityType, entityId: propEntityId, scheduleForm, scheduleDispatch, clientTags }: SchedulerFormProps) {
    const supabase = useSupabase();
    const { id: routeId } = useParams();
    const id = propEntityId ?? routeId;
    const [schedules, setSchedules] = useState<Partial<Schedule>[]>([]);
    const [selectedSchedule, setSelectedSchedule] = useState<Partial<Schedule> | null>(null);
    const [currentMonth, setCurrentMonth] = useState<Date>(new Date());

    useEffect(() => {
        const loadAllSchedules = async () => {
            const updatedForm = await loadScheduleItems();
            await loadTagSchedules(updatedForm);
        };
        loadAllSchedules();
    }, [currentMonth, clientTags, supabase])

    const loadScheduleItems = async (localForm?: Map<number, Partial<ScheduleAssignment>[]>) => { // At month change and load
        const monthKey = monthIdentifier(currentMonth);
        // Use explicit UTC month start and the start of next month as an exclusive upper bound
        const startOfMonthUTC = new Date(Date.UTC(currentMonth.getFullYear(), currentMonth.getMonth(), 1));
        const nextMonthStartUTC = new Date(Date.UTC(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1));

        // Start with current form state
        const newMap = new Map(localForm ?? scheduleForm);

        if (id !== 'new') {    //New entity code - load schedules from DB if an existing entity
            if (scheduleForm.get(-1) === undefined) {    //Get week day items
                const entityField = entityType === 'client' ? 'client_id' : 'tag_id';
                const { data: weekdayData, error: weekdayError } = await supabase
                    .from('schedule_assignments')
                    .select('*')
                    .eq(entityField, id)
                    .eq('assignment_type', 'weekday');

                if (weekdayError) console.error('Error retrieving weekday assignments: ', weekdayError);
                newMap.set(-1, weekdayData as Partial<ScheduleAssignment>[]);
            }

            if (scheduleForm.get(monthKey) === undefined) { //If that month has been previously utilized
                const entityField = entityType === 'client' ? 'client_id' : 'tag_id';
                const { data: dateAssignments, error: dateError } = await supabase
                    .from('schedule_assignments')
                    .select('*')
                    .eq(entityField, id)
                    .eq('assignment_type', 'date')
                    // Query for dates >= startOfMonthUTC and < nextMonthStartUTC (exclusive end)
                    .gte('date', startOfMonthUTC.toISOString())
                    .lt('date', nextMonthStartUTC.toISOString());

                if (dateError) console.error('Error retrieving date assignments: ', dateError);
                newMap.set(monthKey, dateAssignments as Partial<ScheduleAssignment>[]);
            }
        } else {    //New entity case - Create empty array for visible items
            if (scheduleForm.get(-1) === undefined) {
                newMap.set(-1, []);
            }
            if (scheduleForm.get(monthKey) === undefined) {
                newMap.set(monthKey, []);
            }
        }

        // Single dispatch call with all updates
        scheduleDispatch(newMap);
        return newMap; // Return the updated map for chaining
    }

    const loadTagSchedules = async (localForm?: Map<number, Partial<ScheduleAssignment>[]>) => {
        if (entityType == 'client' && clientTags) {
            // Start with current form state (will include updates from loadScheduleItems if called sequentially)
            const newMap = new Map(localForm ?? scheduleForm);

            const { data: weekdayTagData, error: weekdayTagError } = await supabase
                .from('schedule_assignments')
                .select('*')
                .in('tag_id', clientTags)
                .eq('assignment_type', 'weekday');

            if (weekdayTagError) console.error('Error retrieving weekday assignments: ', weekdayTagError);

            const prevWeekday = (newMap.get(-1) ?? []).filter(a => !a.tag_id);  // Keep only client-direct schedules
            newMap.set(-1,
                [
                    ...prevWeekday,
                    ...weekdayTagData as Partial<ScheduleAssignment>[]
                ])

            const monthKey = monthIdentifier(currentMonth);
            // Use explicit UTC month start and the start of next month as an exclusive upper bound
            const startOfMonthUTC = new Date(Date.UTC(currentMonth.getFullYear(), currentMonth.getMonth(), 1));
            const nextMonthStartUTC = new Date(Date.UTC(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1));

            const { data: dateAssignments, error: dateError } = await supabase
                .from('schedule_assignments')
                .select('*')
                .in('tag_id', clientTags)
                .eq('assignment_type', 'date')
                // Query for dates >= startOfMonthUTC and < nextMonthStartUTC (exclusive end)
                .gte('date', startOfMonthUTC.toISOString())
                .lt('date', nextMonthStartUTC.toISOString());

            if (dateError) console.error('Error retrieving date assignments: ', dateError);

            const prevDate = (newMap.get(monthKey) ?? []).filter(a => !a.tag_id);  // Keep only client-direct schedules
            newMap.set(monthKey,
                [
                    ...prevDate,
                    ...dateAssignments as Partial<ScheduleAssignment>[]]
            );
            scheduleDispatch(newMap);
        }
    }

    const handleSearch = async (query: string) => {
        const { data: scheduleData, error: scheduleError } = await supabase
            .from('schedules')
            .select('id, name, description')
            .ilike('name', `%${query}%`)
            .order('name');

        if (scheduleError) throw scheduleError;
        setSchedules(scheduleData || []);
        setSelectedSchedule(null);
    };

    return (
        <div className='flex flex-row gap-2'>
            <div className='flex w-[300px] flex-col'>
                <UniversalSearch
                    searchTitle='schedules'
                    tableHeaders={['Name', 'description']}
                    handleSearch={handleSearch}
                    pageLength={5}
                    resultsLength={schedules.length}
                    isManager={false}
                    isOutlet={false}
                >
                    {schedules.map((schedule) => (
                        <TableRow key={schedule.id} onClick={() => setSelectedSchedule(schedule)}>
                            <span className="text-sm">{schedule.name ?? ''}</span>

                            <span className="text-sm text-ellipsis">{schedule.description ?? ''}</span>

                        </TableRow>
                    ))}
                </UniversalSearch>
            </div>
            <div className='flex flex-col w-[600px] gap-2'>
                <div className='flex flex-row justify-between'>

                    <CalendarMonth date={currentMonth} onMonthChange={setCurrentMonth} />

                    {selectedSchedule ?
                        (<Card className=' justify-items-center p-4 justify-center border border-success text-success'>
                            <h1 className='font-bold'>Currently Adding {selectedSchedule.name}</h1>
                        </Card>
                        ) : (
                            <Card className=' justify-items-center p-4 justify-center text-text'>
                                <h1>No Selected Schedule</h1>
                            </Card>
                        )
                    }
                </div>
                <CalendarWeek>
                    {/* Map over 7 days of the week, passing DaySchedules for each weekday */}
                    {[0, 1, 2, 3, 4, 5, 6].map(day => (
                        <DaySchedules
                            key={day}
                            day={day}
                            date={null}
                            currentMonth={currentMonth}
                            scheduleForm={scheduleForm}
                            scheduleDispatch={scheduleDispatch}
                            selectedSchedule={selectedSchedule}
                            entityType={entityType}
                            entityId={id!}
                        />
                    ))}
                </CalendarWeek>
                <CalendarDay date={currentMonth}>
                    {/* Map over all days in the current month, passing DaySchedules for each date */}
                    {(() => {
                        const year = currentMonth.getFullYear();
                        const month = currentMonth.getMonth();
                        const daysInMonth = new Date(year, month + 1, 0).getDate();
                        const dateObjects = [];

                        for (let day = 1; day <= daysInMonth; day++) {
                            // Create UTC date at midnig    ht to match how dates are stored in DB
                            const utcDate = new Date(Date.UTC(year, month, day, 0, 0, 0));
                            dateObjects.push(utcDate);
                        }

                        return dateObjects.map(date => (
                            <DaySchedules
                                key={date.toISOString()}
                                day={null}
                                date={date}
                                currentMonth={currentMonth}
                                scheduleForm={scheduleForm}
                                scheduleDispatch={scheduleDispatch}
                                selectedSchedule={selectedSchedule}
                                entityType={entityType}
                                entityId={id!}
                            />
                        ));
                    })()}
                </CalendarDay>
            </div>
        </div >
    );
}

/**
 * Persists the in-memory schedule map to Supabase using a delete-then-insert strategy.
 * Weekday assignments (key `-1`) replace all existing weekday rows for the entity.
 * Date assignments (any positive key) replace all rows within that month's UTC range.
 * Tag-derived assignments in client maps are filtered out before saving.
 *
 * @param {Map<number, Partial<ScheduleAssignment>[]>} schedule - Assignment map; key -1 = weekdays, other keys = `monthIdentifier` values
 * @param {string} entityID - UUID of the client or tag being saved
 * @param {"client" | "tag"} entityType - Whether saving client or tag assignments
 * @param {SupabaseClient} supabase - Supabase client instance
 *
 * @example
 * ```tsx
 * await saveSchedule(scheduleForm, clientId, 'client', supabase);
 * ```
 */
export async function saveSchedule(
    schedule: Map<number, Partial<ScheduleAssignment>[]>,
    entityID: string,
    entityType: 'client' | 'tag',
    supabase: SupabaseClient
) {
    const entityField = entityType === 'client' ? 'client_id' : 'tag_id';

    schedule.forEach(async (value, key) => {

        //Filter out items without the entityField type
        const typedSchedules = value.filter((s) => {
            return entityType == 'client' && !!s.client_id
                || entityType == 'tag' && !!s.tag_id
        })

        if (key === -1) {    //Deal with changes in days

            const { error: daysDeleteError } = await supabase
                .from('schedule_assignments')
                .delete()
                .eq(entityField, entityID)
                .eq('assignment_type', 'weekday');

            if (daysDeleteError) console.error("Error deleting week day schedule assignments: ", daysDeleteError);

            // Only insert assignments that belong to this entity (filter out tag assignments if entityType is 'client')

            const { error: daysAddError } = await supabase    //Add new weekday items
                .from('schedule_assignments')
                .insert(typedSchedules.map((a) => ({
                    [entityField]: entityID,
                    schedule_id: a.schedule_id,
                    assignment_type: "weekday",
                    week_day: a.week_day,
                    date: null,
                    priority: a.priority
                })))
            if (daysAddError) console.error("Error adding week day schedule assignments: ", daysAddError);


        } else {    //Deal with dates   
            // Return UTC start of the month for the identifier (e.g. 2025.06 => year=2025, month=6)
            const startFromKey = (identifier: number): string => {
                const year = Math.floor(identifier);
                const month = Math.round((identifier - year) * 100);
                return new Date(Date.UTC(year, month, 1)).toISOString();
            };

            // Return UTC start of the next month (exclusive upper bound)
            const exclusiveEndFromKey = (identifier: number): string => {
                const year = Math.floor(identifier);
                const month = Math.round((identifier - year) * 100);
                return new Date(Date.UTC(year, month + 1, 1)).toISOString();
            };

            const { error: dateDeleteError } = await supabase    //Remove month content 
                .from('schedule_assignments')
                .delete()
                .eq(entityField, entityID)
                .eq('assignment_type', 'date')
                // Use inclusive start and exclusive end (start <= date < nextMonthStart)
                .gte('date', startFromKey(key))
                .lt('date', exclusiveEndFromKey(key));
            if (dateDeleteError) throw dateDeleteError;

            const { error: dateAddError } = await supabase    //Add new date items
                .from('schedule_assignments')
                .insert(typedSchedules.map((a) => ({
                    [entityField]: entityID,
                    schedule_id: a.schedule_id,
                    assignment_type: "date",
                    week_day: null,
                    // Normalize date to UTC ISO string; if DB expects date-only, consider slicing to YYYY-MM-DD
                    // Convert provided date to UTC midnight (00:00:00.000Z) to avoid timezone shifts
                    date: a.date ?? null,
                    priority: a.priority
                })))
            if (dateAddError) throw dateAddError;
        }
    })
}