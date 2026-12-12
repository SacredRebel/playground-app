// Local, deterministic planning aid. User reviews each task before any B-10 write.
export type TaskSuggestion={title:string;description:string};
export function draftProjectTasks(raw:string):TaskSuggestion[]{
 const goal=Array.from(raw.split('\0').join('').trim()).slice(0,2000).join('');
 if(!goal)return [];
 const lines=goal.split(/\r?\n/).map(s=>s.replace(/^\s*(?:[-*•]|\d+[.)])\s+/u,'').trim()).filter(Boolean);
 const unique=[...new Set(lines)].slice(0,8);
 if(unique.length>1)return unique.map(line=>({title:Array.from(line).slice(0,160).join(''),description:line}));
 return [
  {title:'Define scope and success criteria',description:'Goal: '+goal+'\nChoose the outcome and constraints before starting.'},
  {title:'Choose and complete the first practical step',description:'Goal: '+goal+'\nIdentify the resources and permissions needed.'},
  {title:'Review results and plan the next step',description:'Goal: '+goal+'\nRecord what changed and what remains.'}
 ];
}
