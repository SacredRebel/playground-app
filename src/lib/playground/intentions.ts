// The five intentions, each with one meaningful next action. Links only; no state is inferred.
export type Intention={id:'home'|'explore'|'contribute'|'create'|'evolve';label:string;emoji:string;to:string;next:string};
export const intentions:readonly Intention[]=[
 {id:'home',label:'Home',emoji:'🏠',to:'/home',next:'Step into your own space'},
 {id:'explore',label:'Explore',emoji:'🌎',to:'/explore/black-mountain',next:'Visit the Black Mountain residences'},
 {id:'contribute',label:'Contribute',emoji:'🌱',to:'/pathways',next:'Choose a learning pathway'},
 {id:'create',label:'Create',emoji:'🏗️',to:'/world-builder',next:'Shape a concept in World Builder'},
 {id:'evolve',label:'Evolve',emoji:'✨',to:'/progress',next:'See your verified journey'},
];
