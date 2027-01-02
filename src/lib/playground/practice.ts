import type {PersonalGoalV1,PersonalPracticeCheckinV1} from '../../../docs/schemas/personal-practice.v1';
export type Goal=Omit<PersonalGoalV1,'user_id'>;
export type Checkin=Omit<PersonalPracticeCheckinV1,'user_id'>;
export type DevicePractice={goals:Goal[];checkins:Record<string,Checkin>};
export const blankPractice=():DevicePractice=>({goals:[],checkins:{}});
export const practiceKey=(scope:string)=>'playground:personal-practice:v1:'+scope;
export function localPracticeDate(date=new Date()){
 return [String(date.getFullYear()).padStart(4,'0'),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
}
export function validPracticeDate(value:unknown):value is string{
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value)||value<'2000-01-01')return false;
 const [y,m,d]=value.split('-').map(Number);
 const date=new Date(Date.UTC(y,m-1,d));
 return date.getUTCFullYear()===y&&date.getUTCMonth()===m-1&&date.getUTCDate()===d;
}
export function cleanGoal(value:unknown):Goal|null{
 if(!value||typeof value!=='object')return null;
 const g=value as Partial<Goal>;
 if(typeof g.goal_id!=='string'||!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(g.goal_id)||typeof g.title!=='string'||!g.title.trim()||g.title.length>120||!['active','completed','archived'].includes(g.status??''))return null;
 return {goal_id:g.goal_id,title:g.title.trim(),status:g.status!};
}
export function cleanCheckin(value:unknown):Checkin|null{
 if(!value||typeof value!=='object')return null;
 const c=value as Partial<Checkin>;
 if(!validPracticeDate(c.practice_date)||typeof c.completed!=='boolean'||typeof c.minutes!=='number'||!Number.isInteger(c.minutes)||c.minutes<0||c.minutes>1440||typeof c.reflection!=='string'||c.reflection.length>1000)return null;
 return {practice_date:c.practice_date,completed:c.completed,minutes:c.minutes,reflection:c.reflection};
}
export function parseDevicePractice(raw:string|null):DevicePractice{
 try{
  const data=JSON.parse(raw??'null');const out=blankPractice();
  if(!data||!Array.isArray(data.goals)||!data.checkins||typeof data.checkins!=='object')return out;
  for(const value of data.goals){const g=cleanGoal(value);if(g&&!out.goals.some(x=>x.goal_id===g.goal_id))out.goals.push(g)}
  for(const [key,value] of Object.entries(data.checkins)){const c=cleanCheckin(value);if(c&&key===c.practice_date)out.checkins[key]=c}
  return out;
 }catch{return blankPractice()}
}
export function accountPracticeAvailable(url:string|undefined,mode:string,ownerEnabled:boolean){
 if(!url)return false;
 try{const u=new URL(url);return ownerEnabled||(mode==='development'&&['127.0.0.1','localhost','[::1]'].includes(u.hostname))}catch{return false}
}

// Keep the canonical utility names used by existing tests and integrations.
export const localDate=localPracticeDate;
export const emptyCheckin={completed:false,minutes:0,reflection:''};
export const cleanMinutes=(value:number)=>Number.isFinite(value)?Math.min(1440,Math.max(0,Math.round(value))):0;
// The last seven local days, today last, each with whether its practice was completed (device records).
export function practiceDays(practice:DevicePractice,today=new Date()){
 return Array.from({length:7},(_,i)=>{const d=new Date(today.getFullYear(),today.getMonth(),today.getDate()-(6-i));const date=localPracticeDate(d);return {date,day:d.toLocaleDateString(undefined,{weekday:'narrow'}),done:Boolean(practice.checkins[date]?.completed)}});
}
