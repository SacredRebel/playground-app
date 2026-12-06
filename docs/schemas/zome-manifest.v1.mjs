// B-13 independent candidate. Owner approval required for wire names, adapter compatibility and permission registry.
// Accepts parsed JSON only. A trusted server must supply the reviewed registry manifest and permission policy.
// A successful result is a proposed grant, NOT an installation, authorization token, package verification or code execution.
// No account/local persistence, dynamic import, remote URL, runtime loader, or hosted mutation.
export function validateZomeManifest(value, policy) {
  const fail = code => ({ok:false,code});
  const keys = ['schemaVersion','id','version','adapterVersion','title','description','bundleSha256','permissions'];
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.getPrototypeOf(value)!==Object.prototype || Object.keys(value).length!==keys.length || keys.some(k=>!Object.hasOwn(value,k))) return fail('shape');
  if (value.schemaVersion!==1 || value.adapterVersion!==1) return fail('incompatible');
  if (typeof value.id!=='string' || !/^[a-z][a-z0-9-]{0,63}$/.test(value.id)) return fail('id');
  if (typeof value.version!=='string' || value.version.length>32 || !/^(0|[1-9][0-9]{0,5})\.(0|[1-9][0-9]{0,5})\.(0|[1-9][0-9]{0,5})$/.test(value.version)) return fail('version');
  if (typeof value.title!=='string' || !value.title.isWellFormed() || value.title!==value.title.trim() || Array.from(value.title).length<1 || Array.from(value.title).length>100 || /[\u0000-\u001f\u007f]/.test(value.title)) return fail('title');
  if (typeof value.description!=='string' || !value.description.isWellFormed() || Array.from(value.description).length>400 || /[\u0000-\u001f\u007f]/.test(value.description)) return fail('description');
  if (typeof value.bundleSha256!=='string' || !/^[0-9a-f]{64}$/.test(value.bundleSha256)) return fail('digest');
  if (!Array.isArray(value.permissions) || value.permissions.length>16) return fail('permissions');
  const seen=new Set();
  for (const p of value.permissions) {
    if (typeof p!=='string' || !/^[a-z][a-z0-9.-]{0,63}$/.test(p) || seen.has(p)) return fail('permissions');
    if (!policy || !Array.isArray(policy.allowedPermissions) || !policy.allowedPermissions.includes(p)) return fail('permission_unapproved');
    seen.add(p);
  }
  return {ok:true,manifest:{schemaVersion:1,id:value.id,version:value.version,adapterVersion:1,title:value.title,description:value.description,bundleSha256:value.bundleSha256,permissions:[...seen].sort()}};
}

export function prepareZomeGrant(requested, reviewed, selected, policy) {
  const a=validateZomeManifest(requested,policy), b=validateZomeManifest(reviewed,policy);
  if (!a.ok || !b.ok || JSON.stringify(a.manifest)!==JSON.stringify(b.manifest)) return {ok:false,code:'registry_mismatch'};
  if (!Array.isArray(selected) || selected.length>16 || new Set(selected).size!==selected.length || [...selected].some(p=>typeof p!=='string'||!a.manifest.permissions.includes(p))) return {ok:false,code:'grant_invalid'};
  return {ok:true,grant:{id:a.manifest.id,version:a.manifest.version,bundleSha256:a.manifest.bundleSha256,permissions:[...selected].sort()}};
}

// Candidate lifecycle only. The reviewed entry, policy and saved record must come
// from the trusted adapter, never the request payload. No code is loaded or run.
// Registry withdrawal/revision changes invalidate previously issued consent.
function approvedRegistryEntry(entry, policy) {
  if (!entry || entry.status!=='approved' || !Number.isSafeInteger(entry.revision) || entry.revision<1) return null;
  const result=validateZomeManifest(entry.manifest,policy);
  return result.ok ? {revision:entry.revision,manifest:result.manifest} : null;
}
export function prepareZomeConsent(requested, entry, selected, policy) {
  const reviewed=approvedRegistryEntry(entry,policy);
  if (!reviewed) return {ok:false,code:'registry_unavailable'};
  const prepared=prepareZomeGrant(requested,reviewed.manifest,selected,policy);
  if (!prepared.ok) return prepared;
  return {ok:true,consent:{status:'active',registryRevision:reviewed.revision,...prepared.grant}};
}
export function checkZomeConsent(record, entry, permission, policy) {
  const reviewed=approvedRegistryEntry(entry,policy);
  if (!reviewed || !record || record.status!=='active' || record.registryRevision!==reviewed.revision) return false;
  const m=reviewed.manifest;
  if (record.id!==m.id || record.version!==m.version || record.bundleSha256!==m.bundleSha256) return false;
  const prepared=prepareZomeGrant(m,m,record.permissions,policy);
  return prepared.ok && typeof permission==='string' && prepared.grant.permissions.includes(permission);
}
// A revocation intent must be persisted atomically by the owner-authorized adapter.
// This helper never claims an actual installation or durable revocation.
export function prepareZomeRevocation(record, expectedRevision) {
  // Registry epochs and consent revisions are independent; stale revocation
  // must not erase renewed consent against an unchanged registry entry.
  if (!record || !['active','revoked'].includes(record.status) || !Number.isSafeInteger(record.revision) || record.revision<0 || !Number.isSafeInteger(expectedRevision) || expectedRevision<0) return {ok:false,code:'stale_consent'};
  if (record.status==='revoked' && (record.revision===expectedRevision || record.revision-1===expectedRevision) && Array.isArray(record.permissions) && record.permissions.length===0) return {ok:true,consent:{...record,permissions:[]}};
  if (record.revision!==expectedRevision || record.status!=='active' || record.revision>=2147483647) return {ok:false,code:'stale_consent'};
  return {ok:true,consent:{...record,status:'revoked',permissions:[],revision:record.revision+1}};
}
