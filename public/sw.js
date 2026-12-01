// No account, evidence or API caching. Only a generic offline navigation response.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{if(event.request.mode!=='navigate'||new URL(event.request.url).origin!==self.location.origin)return;event.respondWith(fetch(event.request).catch(()=>new Response('<!doctype html><meta name="viewport" content="width=device-width"><title>Playground offline</title><h1>Playground is offline</h1><p>Reconnect to access your account and missions. No private information is stored in this offline page.</p>',{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})))});
