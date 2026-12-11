// The ten founding residences of the Black Mountain vision, as conceptual design identities.
// Names and characters follow the founder-selected visual direction (lemuria-life issue 33, V27-A).
// Everything here is a concept: no surveyed lot, acquisition, entitlement or construction is implied,
// and no data is copied from the spatial pack (it stays in its own repository).
// Each identity opens in the existing World Builder as an editable, private, concept-only layout.
import {cleanDraft,type Draft,type Kind,type Piece} from './world-builder';

export type Residence={id:string;number:string;name:string;character:string;traits:readonly string[];systems:readonly string[];layout:Draft};
const p=(kind:Kind,id:string,x:number,z:number,scale=1,rotation=0):Piece=>({kind,id,x,z,scale,rotation});
const r=(number:string,id:string,name:string,character:string,traits:string[],systems:string[],pieces:Piece[]):Residence=>
 ({id,number,name,character,traits,systems,layout:cleanDraft({version:1,status:'concept_only',name:name+' residence concept',pieces})});

export const residences:readonly Residence[]=[
 r('01','oak-court','Oak Court','A curved adobe courtyard home wrapped around an ancient oak.',['Curved adobe walls','Courtyard around a heritage tree','Deep shaded reveals'],['Oak root zone kept unbuilt','Courtyard cooling','Rain to planted swales'],
  [p('home','house-north',0,-6,1.8),p('home','wing-west',-7,0,1.2,90),p('garden','oak-court',0,1,1.6),p('water','swale-east',7,2,1),p('temple','fire-terrace',0,9,1)]),
 r('02','long-bench','Long Bench','A long rammed-earth residence following a hillside bench with a panoramic terrace.',['Rammed-earth walls','Linear plan along the contour','Panoramic terrace'],['Thermal mass','Contour planting','Terrace water catchment'],
  [p('home','bench-west',-7,-3,1.4),p('home','bench-centre',0,-3,1.4),p('home','bench-east',7,-3,1.4),p('garden','terrace-garden',0,5,1.8),p('water','catchment',10,6,.9)]),
 r('03','twin-pavilions','Twin Pavilions','Two rounded adobe pavilions joined by a landscaped courtyard and natural pool.',['Two rounded pavilions','Shared courtyard','Natural swimming pool'],['Plant-filtered pool','Shaded breezeway','Native courtyard planting'],
  [p('home','pavilion-west',-7,-4,1.5),p('home','pavilion-east',7,-4,1.5),p('water','natural-pool',0,2,1.6),p('garden','courtyard-south',0,9,1.3)]),
 r('04','hillside-terraces','Hillside Terraces','A terraced earth villa stepping down the slope under green roofs.',['Stepped terraces','Green roofs','Curved pool'],['Living roofs','Terrace soil retention','Slope-following drainage'],
  [p('home','terrace-upper',0,-9,1.6),p('garden','green-roof-1',0,-4,1.7),p('home','terrace-lower',0,1,1.3),p('water','curved-pool',0,7,1.3),p('garden','orchard-edge',-9,4,1.1)]),
 r('05','butterfly-ridge','Butterfly Ridge','A sculptural mountain home under a curved butterfly roof.',['Butterfly roof','Sculptural earth walls','Ridge views'],['Roof rain harvesting where permitted','Passive ventilation','Ridgeline kept low'],
  [p('home','butterfly-main',0,-3,1.9),p('water','roof-cistern',8,-3,.8),p('garden','native-meadow',0,7,1.7),p('temple','view-deck',-9,5,.9)]),
 r('06','stone-tower','Stone Tower','A circular natural-stone tower with a low adobe residence around it.',['Circular stone tower','Low adobe wings','Contemplative top room'],['Stone thermal mass','Stack ventilation','Dark-sky lighting'],
  [p('temple','stone-tower',0,-5,1.4),p('home','adobe-wing-west',-7,1,1.2),p('home','adobe-wing-east',7,1,1.2),p('garden','herb-garden',0,7,1.2)]),
 r('07','l-house-pergola','L-House Pergola','A curving adobe L-plan house with a timber pergola and outdoor fireplace.',['L-shaped plan','Timber pergola','Outdoor fireplace'],['Pergola shade','Courtyard microclimate','Mediterranean planting'],
  [p('home','house-long',-3,-6,1.6),p('home','house-short',-9,1,1.3,90),p('temple','pergola-fire',4,2,1.2),p('garden','mediterranean',5,9,1.3),p('water','basin',-3,9,.8)]),
 r('08','cloister','Cloister','An adobe cloister house around a circular courtyard of arches and a reflecting pool.',['Circular cloister','Arched walk','Reflecting pool'],['Courtyard evaporative cooling','Shaded arcades','Protected inner garden'],
  [p('home','cloister-north',0,-8,1.5),p('home','cloister-west',-8,0,1.3,90),p('home','cloister-east',8,0,1.3,90),p('water','reflecting-pool',0,0,1.5),p('temple','arch-gate',0,8,1.1)]),
 r('09','earth-sheltered','Earth-Sheltered','An earth-sheltered hillside residence with curved glass and a planted roof.',['Earth-bermed walls','Curved glass front','Planted roof'],['Earth-sheltered thermal stability','Living roof habitat','Daylight from the south face'],
  [p('garden','berm-roof',0,-6,2),p('home','sheltered-home',0,-1,1.6),p('water','rain-garden',-8,6,1),p('garden','food-terrace',6,7,1.3)]),
 r('10','timber-loft','Timber Loft','A sculptural vaulted timber loft among woodland, on adobe and stone.',['Curved timber vault','Adobe and stone base','Woodland setting'],['Responsibly sourced timber','Woodland kept around the home','Studio daylight'],
  [p('learning','timber-loft',0,-4,1.7),p('home','stone-base',-7,3,1.1),p('garden','woodland-west',-10,-8,1.4),p('garden','woodland-east',10,-6,1.4),p('water','stream-pool',6,8,.9)]),
];

export const residenceTemplateId=(id:string)=>'residence-'+id;
// Shaped like the World Builder starter templates, so the builder opens them with its own controls.
export const residenceTemplates=residences.map(x=>({id:residenceTemplateId(x.id),name:x.name+' residence (concept)',description:x.character,layout:x.layout}));
export const residenceById=(id:string)=>residences.find(x=>x.id===id)??null;
export const residenceForTemplate=(templateId:string|null)=>residences.find(x=>residenceTemplateId(x.id)===templateId)??null;
export const builderPath=(x:Residence)=>'/world-builder?template='+residenceTemplateId(x.id);

export const CONCEPT_NOTICE='Conceptual design identity. Black Mountain Ranch is a proposal: the land is not acquired, and no lot, permit or construction is implied.';

// Drop control characters except tab and newlines, so a note stays plain readable text.
const stripControl=(t:string)=>Array.from(t).filter(c=>{const n=c.charCodeAt(0);return n===9||n===10||n===13||(n>31&&n!==127)}).join('');

// A private design idea saved as the person's own B-10 project (owner-only), never published.
export function designIdeaProject(x:Residence,note:string){
 const clean=stripControl(note).trim().slice(0,1200);
 const title=('Design idea · '+x.name+' residence').slice(0,120);
 const description=[
  'Private design idea from the Black Mountain residence concepts (concept only).',
  'Residence: '+x.number+' '+x.name+' — '+x.character,
  'Traits: '+x.traits.join('; '),
  clean?'My note: '+clean:'',
  'Open in World Builder: '+builderPath(x),
  CONCEPT_NOTICE,
 ].filter(Boolean).join('\n');
 return {title,description:description.slice(0,4000)};
}
