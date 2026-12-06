// Offline operator preflight. No network, database access, SQL execution or migration application.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
export function compareMigrationHistory(reviewed,hosted){
 const project='prxxjicrzhfosqggqtup';
 const reject=m=>{throw new Error(m)};
 const validVersion=v=>{if(typeof v!=='string'||!/^\d{14}$/.test(v))return false;const date=new Date(`${v.slice(0,4)}-${v.slice(4,6)}-${v.slice(6,8)}T${v.slice(8,10)}:${v.slice(10,12)}:${v.slice(12,14)}Z`);return Number.isFinite(date.getTime())&&date.toISOString().replace(/[-:T]/g,'').slice(0,14)===v};
 if(reviewed?.project_ref!==project||hosted?.project_ref!==project)reject('Dedicated Playground project reference mismatch');
 if(typeof reviewed.source_commit!=='string'||!(/^[a-f0-9]{40}$/).test(reviewed.source_commit))reject('Exact reviewed Git commit required');
 if(hosted.complete!==true)reject('Operator must attest complete hosted version/name inventory');
 const normalize=(rows,label,git)=>{
  if(!Array.isArray(rows)||!rows.length)reject(label+' inventory missing or empty');
  const seen=new Set();
  const result=rows.map(r=>{
   if(!validVersion(r?.version)||typeof r.name!=='string'||!(/^[a-zA-Z0-9_-]+$/).test(r.name))reject(label+' invalid version/name');
   if(seen.has(r.version))reject(label+' duplicate version '+r.version);seen.add(r.version);
   if(git&&(r.path!==`supabase/migrations/${r.version}_${r.name}.sql`||!(/^[a-f0-9]{64}$/).test(r.sha256??'')||!Number.isSafeInteger(r.bytes)||r.bytes<=0))reject('Invalid reviewed migration provenance');
   return r;
  });
  return result.sort((a,b)=>a.version.localeCompare(b.version));
 };
 const git=normalize(reviewed.migrations,'Reviewed',true),db=normalize(hosted.migrations,'Hosted',false),byVersion=new Map(git.map(x=>[x.version,x]));
 for(const row of db){const candidate=byVersion.get(row.version);if(!candidate)reject('Unknown hosted version '+row.version);if(candidate.name!==row.name)reject('Hosted name mismatch '+row.version);}
 for(let i=0;i<db.length;i++)if(db[i].version!==git[i].version)reject('Historical gap: hosted history is not an exact prefix of reviewed Git history');
 const pending=git.slice(db.length).map(({version,name,path,sha256,bytes})=>({version,name,path,sha256,bytes}));
 return {project_ref:project,source_commit:reviewed.source_commit,matched_count:db.length,reviewed_count:git.length,status:pending.length?'review-required':'version-name-match',pending,authorization:'NONE',limitations:'Offline comparison only. Operator-supplied completeness and project identity are not independently verified. Installed SQL bytes, schema, grants, backups and deployment require separate verification.'};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
  if(process.argv.length!==4)throw Error('Usage: node scripts/compare-hosted-migration-inventory.mjs REVIEWED.json HOSTED.json');
  const result=compareMigrationHistory(JSON.parse(readFileSync(process.argv[2],'utf8')),JSON.parse(readFileSync(process.argv[3],'utf8')));
  console.log(JSON.stringify(result,null,2));
  if(result.status==='review-required')process.exitCode=2;
 }catch(e){console.error('BLOCKED: '+e.message);process.exitCode=3;}
}
