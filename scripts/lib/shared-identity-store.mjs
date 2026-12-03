// Trusted server-only client, configured by the operator for the dedicated Playground project.
// No client construction, keys, or exposure to browser code in this module.
export function makeIdentityStore(service){
 if(!service||typeof service.rpc!=='function')throw Error('Trusted service client required');
 const args=(binding)=>({p_game:binding.game.subject,p_lemuria:binding.lemuria.subject,p_game_session:binding.game.sessionDigest,p_lemuria_session:binding.lemuria.sessionDigest});
 async function rpc(name,params){const r=await service.rpc(name,params);if(r.error)throw Error('Identity storage operation failed');return r.data}
 return {async createChallenge(c){await rpc('identity_link_prepare',{p_nonce:c.nonceDigest,...args(c.binding)})},
 async consumeAndLink(c){return (await rpc('identity_link_consume',{p_nonce:c.nonceDigest,...args(c.binding),p_consent:c.consentVersion}))===true},
 async unlink(c){return (await rpc('identity_link_unlink',{p_game:c.binding.game.subject,p_lemuria:c.binding.lemuria.subject}))===true}};
}
