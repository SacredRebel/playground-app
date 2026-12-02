export const specialties=[{id:'grower',title:'Grower',categories:['soil','water']},{id:'builder',title:'Builder',categories:['land','energy']},{id:'guardian',title:'Guardian',categories:['biodiversity','water']},{id:'engineer',title:'Engineer',categories:['technology','energy']},{id:'guide',title:'Guide',categories:['community','education']},{id:'creator',title:'Creator',categories:['media','education']},{id:'connector',title:'Connector',categories:['network','community']},{id:'scholar',title:'Scholar',categories:['education','biodiversity']}] as const;
export type Specialty=typeof specialties[number]['id'];
export function cleanSpecialties(value:unknown):Specialty[]{return Array.isArray(value)?specialties.filter(s=>value.includes(s.id)).map(s=>s.id):[]}
export function preferenceKey(uid:string){return 'lemuria-contribution-preferences-v1:'+uid}
export function categoriesFor(ids:Specialty[]){return [...new Set(specialties.filter(s=>ids.includes(s.id)).flatMap(s=>[...s.categories]))]}
