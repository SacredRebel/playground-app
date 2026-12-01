import fs from 'node:fs';
const seed=JSON.parse(fs.readFileSync('docs/missions/mission-seed.v3.json','utf8'));
if(seed.missions.length!==200||new Set(seed.missions.map(m=>m.id+':'+m.version)).size!==200||seed.missions.some(m=>m.status!=='draft'||m.rewardOfferId!==null))throw Error('Seed invariant failed');
const rows=seed.missions.map(m=>({id:m.id,version:m.version,status:'draft',title:m.title,category:m.category,difficulty:m.difficulty,expected_minutes:m.expectedMinutes,xp:m.xp,steps:m.steps||[],success_criteria:m.successCriteria,evidence_requirements:m.evidenceRequirements||[],safety_notes:m.safetyNotes||m.safety,required_permissions:m.requiredPermissions,accessibility_notes:m.accessibilityNotes||'Review pending',region_scope:m.regionScope,capacity:null,ends_at:null}));
console.log(JSON.stringify(rows,null,2));
