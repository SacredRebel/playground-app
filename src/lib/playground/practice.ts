// Shapes and limits of the B-06 private goals and daily check-ins.
export type Goal={goal_id:string;title:string;status:'active'|'completed'|'archived'};
export type Checkin={completed:boolean;minutes:number;reflection:string};
export const emptyCheckin:Checkin={completed:false,minutes:0,reflection:''};
// "Today" is the person's own day, not the UTC one.
export const localDate=(d=new Date())=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
export const cleanMinutes=(value:number)=>Number.isFinite(value)?Math.min(1440,Math.max(0,Math.round(value))):0;
