// V19 review-only contextual guide. Context is a trusted app projection, never model or arbitrary file input.
// No network, private project access, mission mutation, source verification or world bridge authority.
export function answerWorldGuide(question,context){
 const unavailable=()=>({kind:'unavailable',message:'No current approved world context is available.'});
 const clean=(v,max)=>typeof v==='string'&&v.trim().length>0&&v.length<=max&&!/[\u0000-\u001f]/.test(v);
 const authorities=['recorded','concept','proposal','unresolved'];
 const validItem=i=>i&&clean(i.id,128)&&clean(i.label,160)&&clean(i.detail,600)&&clean(i.source,160)&&clean(i.revision,128)&&authorities.includes(i.authority);
 const projectQuestion=/^(?:my projects|what projects can i access)\??$/i;
 if(typeof question!=='string'||question.length>120||/[\u0000-\u001f]/.test(question))return unavailable();
 const q=question.trim();
 if(projectQuestion.test(q))return {kind:'blocked',message:'Private project access requires the existing session-bound project service and separate user authorization.'};
 if(!context||!validItem(context.world)||!clean(context.contextRevision,128))return unavailable();
 let group,items;
 if(/^(?:what am i looking at|where am i|describe this place)\??$/i.test(q)){group='location';items=[context.world,context.scenario,context.location,context.building].filter(i=>i!=null)}
 else if(/^(?:where can i go|what can i do here|available interactions)\??$/i.test(q)){group='interactions';items=context.interactions}
 else if(/^(?:what can i create|design options)\??$/i.test(q)){group='creation';items=context.creation}
 else if(/^(?:what can i learn|learning resources)\??$/i.test(q)){group='education';items=context.education}
 else if(/^(?:what missions are available|available missions)\??$/i.test(q)){group='missions';items=context.missions}
 else return {kind:'unsupported',message:'Ask about this place, available interactions, creation, learning, or missions.'};
 if(!Array.isArray(items)||items.length>20||items.some(i=>!validItem(i)))return unavailable();
 // Only the trusted application may supply approved catalog entries. Draft/preview records must not be offered as published missions.
 if((group==='education'||group==='missions')&&items.some(i=>i.approval!=='approved'||(group==='missions'&&(i.status!=='published'||i.authority!=='recorded'))))return unavailable();
 return Object.freeze({kind:'answer',group,contextRevision:context.contextRevision,items:Object.freeze(items.map(i=>Object.freeze({id:i.id,label:i.label,detail:i.detail,source:i.source,revision:i.revision,authority:i.authority}))),notice:items.length?'Virtual context only. Concept and proposal records are not evidence of land rights, approvals, physical access or operating facilities.':'No approved entries are available in this context.'});
}
