export type GuideAuthority='recorded'|'concept'|'proposal'|'unresolved';
export type GuideItem={id:string;label:string;detail:string;source:string;revision:string;authority:GuideAuthority};
export type GuideContext={contextRevision:string;world:GuideItem;scenario?:GuideItem;location?:GuideItem;building?:GuideItem;interactions?:GuideItem[];creation?:GuideItem[];education?:Array<GuideItem&{approval:'approved'}>;missions?:Array<GuideItem&{approval:'approved';status:'published';authority:'recorded'}>};
export type GuideAnswer={kind:'answer';group:'location'|'interactions'|'creation'|'education'|'missions';contextRevision:string;items:ReadonlyArray<Readonly<GuideItem>>;notice:string}|{kind:'blocked'|'unavailable'|'unsupported';message:string};
export function answerWorldGuide(question:unknown,context:GuideContext|null):GuideAnswer;
