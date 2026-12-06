import {validateZomeManifest,prepareZomeGrant} from '../docs/schemas/zome-manifest.v1.mjs';
function runZomeManifestTests(validate,prepare) {
  const policy={allowedPermissions:['profile.read','draft.read']}, m={schemaVersion:1,id:'test-zome',version:'1.0.0',adapterVersion:1,title:'Test only',description:'Disposable fixture',bundleSha256:'a'.repeat(64),permissions:['profile.read','draft.read']};
  let n=0; const check=(v,msg)=>{if(!v)throw Error(msg);n++;};
  check(validate(m,policy).ok,'valid');check(validate({...m,permissions:[]},{}).ok,'no requested permissions');
  for(const patch of [{schemaVersion:2},{adapterVersion:2},{id:'../test'},{id:'x'.repeat(65)},{version:'01.0.0'},{version:'1.0.0-rc'},{title:' '},{title:'x'.repeat(101)},{description:'x'.repeat(401)},{description:'bad\u0000'},{bundleSha256:'A'.repeat(64)},{bundleSha256:'a'.repeat(63)},{permissions:['profile.read','profile.read']},{permissions:['admin.write']},{permissions:['*']},{permissions:Array(17).fill('draft.read')},{permissions:'profile.read'},{permissions:[null]},{code:'eval(1)'},{url:'https://example.com'}])check(!validate({...m,...patch},policy).ok,JSON.stringify(patch).slice(0,80));
  check(!validate(m,{}).ok,'default deny');check(!validate(null,policy).ok,'null');check(!validate([],policy).ok,'array');
  const prepared=prepare(m,{...m,permissions:['draft.read','profile.read']},['draft.read'],policy);
  check(prepared.ok&&JSON.stringify(prepared.grant.permissions)==='["draft.read"]','explicit subset only');
  check(prepare(m,m,[],policy).ok,'no automatic grant');
  check(!prepare(m,{...m,bundleSha256:'b'.repeat(64)},[],policy).ok,'digest mismatch');
  check(!prepare(m,{...m,version:'1.0.1'},[],policy).ok,'version mismatch');
  check(!prepare(m,m,['admin.write'],policy).ok,'no escalation');
  check(!prepare(m,m,['draft.read','draft.read'],policy).ok,'duplicate consent');
  check(!prepare(m,m,null,policy).ok,'missing consent');
  check(!prepare(m,null,[],policy).ok,'missing reviewed registry');
  return n;
}
console.log(`PASS ${runZomeManifestTests(validateZomeManifest,prepareZomeGrant)} B-13 candidate manifest/grant assertions`);
