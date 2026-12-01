// Retired prototype endpoint. The active client uses DiceBear directly; paid AI providers are not enabled.
// Deliberately no provider calls, secrets, request parsing or quota consumption upstream.
Deno.serve(() => new Response(JSON.stringify({error:'Legacy avatar endpoint disabled'}),{status:503,headers:{'content-type':'application/json','cache-control':'no-store'}}));
