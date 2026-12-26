// Finds the public Supabase address and public key the live page itself carries; prints them as build settings, never to the log.
const base=process.argv[2],html=await (await fetch(base)).text();
const seen=new Set(),todo=[...html.matchAll(/\/assets\/[\w.-]+\.js/g)].map(m=>m[0]);let url,key;
while(todo.length&&!(url&&key)){const f=todo.shift();if(seen.has(f))continue;seen.add(f);const t=await (await fetch(base+f)).text();
 url??=t.match(/https:\/\/[a-z0-9]{20}\.supabase\.co/)?.[0];key??=(t.match(/sb_publishable_[\w-]{20,}/)??t.match(/eyJ[\w-]+\.eyJ[\w-]+\.[\w-]+/))?.[0];
 for(const m of t.matchAll(/["'.\/]([\w-]+-[\w-]{8}\.js)["']/g))todo.push('/assets/'+m[1])}
if(!url||!key){console.error('no public settings found',Boolean(url),Boolean(key),seen.size);process.exit(1)}
console.log('VITE_SUPABASE_URL='+url+'\nVITE_SUPABASE_ANON_KEY='+key+'\nVITE_APP_ENV=production');
