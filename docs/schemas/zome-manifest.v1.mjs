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
  if (typeof value.title!=='string' || value.title!==value.title.trim() || value.title.length<1 || value.title.length>100 || /[\u0000-\u001f\u007f]/.test(value.title)) return fail('title');
  if (typeof value.description!=='string' || value.description.length>400 || /[\u0000-\u001f\u007f]/.test(value.description)) return fail('description');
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
  if (!Array.isArray(selected) || selected.length>16 || new Set(selected).size!==selected.length || selected.some(p=>typeof p!=='string'||!a.manifest.permissions.includes(p))) return {ok:false,code:'grant_invalid'};
  return {ok:true,grant:{id:a.manifest.id,version:a.manifest.version,bundleSha256:a.manifest.bundleSha256,permissions:[...selected].sort()}};
}
