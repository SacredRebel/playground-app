/** B-06 candidate contract: owner-only, explicit account sync; never a contribution award. */
export const personalPracticeVersion = 1 as const;
export type PersonalGoalV1 = {
 user_id: string;
 goal_id: string;
 title: string;
 status: 'active' | 'completed' | 'archived';
};
export type PersonalPracticeCheckinV1 = {
 user_id: string;
 practice_date: string;
 completed: boolean;
 minutes: number;
 reflection: string;
};
/** Calendar date is selected in the user's local calendar, not inferred from UTC. */
export const personalPracticeTables = {
 goals: 'personal_goals',
 checkins: 'personal_practice_checkins',
 goalConflict: 'user_id,goal_id',
 checkinConflict: 'user_id,practice_date',
} as const;
