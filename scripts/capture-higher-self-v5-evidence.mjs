// Browser evidence for the Higher Self v5 GLBs: renders every clip of both committed GLBs with the app's
// three.js version in Chromium at 390 px and 1440 px, measures live frame intervals and records short videos.
// node scripts/capture-higher-self-v5-evidence.mjs [outDir]   (THREE_DIR overrides node_modules/three)
// SwiftShader software rendering: frame timings are not phone or headset performance.
import assert from 'node:assert/strict';
import http from 'node:http';
import {readFile,mkdir,writeFile,rename,readdir} from 'node:fs/promises';
import {extname,join,normalize} from 'node:path';
import {chromium} from 'playwright';
const root=new URL('..',import.meta.url).pathname,out=process.argv[2]??join(root,'artifacts/phase1/higher-self-v5'),threeDir=process.env.THREE_DIR??join(root,'node_modules/three');
const manifest=JSON.parse(await readFile(join(root,'src/data/higher-self-avatars.v1.json'),'utf8'));
const viewer=`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;background:#e9e4d8;overflow:hidden}canvas{display:block}#l{position:fixed;left:10px;top:8px;font:12px system-ui;color:#3a3226}</style>
<script type="importmap">{"imports":{"three":"/three/build/three.module.js"}}</script></head><body><div id="l"></div><script type="module">
import * as THREE from 'three';import {GLTFLoader} from '/three/examples/jsm/loaders/GLTFLoader.js';import {RoomEnvironment} from '/three/examples/jsm/environments/RoomEnvironment.js';
const q=new URLSearchParams(location.search),files=q.get('f').split(','),clip=q.get('clip'),t=+(q.get('t')||0),live=q.get('live')==='1',view=q.get('view')||'front',focus=q.get('focus')||'body';
const r=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setPixelRatio(1);r.setSize(innerWidth,innerHeight);r.outputColorSpace=THREE.SRGBColorSpace;r.toneMapping=THREE.ACESFilmicToneMapping;document.body.appendChild(r.domElement);
const s=new THREE.Scene();s.background=new THREE.Color(0xe9e4d8);s.environment=new THREE.PMREMGenerator(r).fromScene(new RoomEnvironment(),0.04).texture;
const sun=new THREE.DirectionalLight(0xfff1dc,1.5);sun.position.set(2,4,3);s.add(sun);s.add(new THREE.HemisphereLight(0xffffff,0x8a7a60,0.45));
const g=new THREE.Mesh(new THREE.CircleGeometry(3,64),new THREE.MeshStandardMaterial({color:0xcfc6b2,roughness:1}));g.rotation.x=-Math.PI/2;s.add(g);
const portrait=innerWidth<innerHeight,cam=new THREE.PerspectiveCamera(portrait?42:30,innerWidth/innerHeight,0.05,50),mixers=[];window.__errors=[];
const yaw={front:0,side:Math.PI/2,threequarter:Math.PI/4,back:Math.PI}[view]??0;
Promise.all(files.map(f=>new GLTFLoader().loadAsync('/glb/'+f))).then(gs=>{
 gs.forEach((gl,i)=>{const o=gl.scene;o.position.x=(i-(gs.length-1)/2)*(portrait?0.75:1.0);o.rotation.y=-yaw;s.add(o);o.traverse(x=>{if(x.isMesh)x.frustumCulled=false});const m=new THREE.AnimationMixer(o);const c=gl.animations.find(a=>a.name===clip);if(!c)window.__errors.push('missing clip '+clip);else{const a=m.clipAction(c);if(!c.userData?.loop&&!live)a.clampWhenFinished=true;a.play();m.setTime(Math.min(t,c.duration-1e-4))}mixers.push(m)});
 const low=['Sit','Meditation'].includes(clip),h=low?0.55:0.9,d=(portrait?3.4:4.2)+(portrait?1.2:0.9)*(gs.length-1);
 if(focus==='face'){cam.position.set(0,1.56,0.75*gs.length);cam.lookAt(0,1.53,0)}else{cam.position.set(0,h+0.15,d);cam.lookAt(0,h,0)}
 document.getElementById('l').textContent=clip+(live?' live':' t='+t.toFixed(2))+' · '+view;
 if(!live){r.render(s,cam);window.__ready=true;return}
 const frames=[];let last=performance.now();const clock=new THREE.Clock();
 function tick(now){frames.push(now-last);last=now;const dt=Math.min(clock.getDelta(),0.05);mixers.forEach(m=>m.update(dt));r.render(s,cam);if(frames.length<(+q.get('frames')||90))requestAnimationFrame(tick);else{const x=frames.slice(10).sort((a,b)=>a-b);window.__perf={samples:x.length,p50Ms:x[Math.floor(x.length*.5)],p95Ms:x[Math.floor(x.length*.95)]};window.__ready=true}}
 requestAnimationFrame(tick)}).catch(e=>{window.__errors.push(String(e));window.__ready=true});
</script></body></html>`;
const types={'.js':'text/javascript','.html':'text/html','.glb':'model/gltf-binary'};
const server=http.createServer(async(req,res)=>{try{const u=new URL(req.url,'http://x');let file;
 if(u.pathname==='/viewer.html'){res.writeHead(200,{'content-type':'text/html'});return res.end(viewer)}
 if(u.pathname.startsWith('/three/'))file=join(threeDir,normalize(u.pathname.slice(7)).replace(/^(\.\.[/\\])+/,''));
 else if(u.pathname.startsWith('/glb/')&&manifest.assets.some(a=>a.name===u.pathname.slice(5)))file=join(root,'public/assets/avatars/higher-self',u.pathname.slice(5));
 if(!file){res.writeHead(404);return res.end()}res.writeHead(200,{'content-type':types[extname(file)]??'application/octet-stream'});res.end(await readFile(file))}catch{res.writeHead(404);res.end()}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.PLAYGROUND_CHROMIUM||undefined,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
await mkdir(out,{recursive:true});const results={renderer:'Chromium SwiftShader (software); not physical phone/headset performance',three:JSON.parse(await readFile(join(threeDir,'package.json'),'utf8').catch(()=>'{"version":"unknown"}')).version,assets:manifest.assets.map(a=>({id:a.id,sha256:a.sha256})),shots:[],live:[],videos:[]};
const both=manifest.assets.map(a=>a.name).join(',');
const poses={Idle:[0,2.4],Walk:[0,0.28,0.55,0.83],Sit:[0.7,2],Dance:[0.3,1.5],Wave:[1.0],Smile:[1.0],Blink:[0.14],Run:[0,0.17,0.34,0.51],Meditation:[0,3],Speak:[0.3,1.2],Gesture:[0.8,2.4],Listen:[1.6],HeartGreeting:[0.6,1.4]};
const views={Walk:'side',Run:'side',Sit:'side',Meditation:'threequarter',Listen:'threequarter',HeartGreeting:'threequarter',Speak:'threequarter',Gesture:'threequarter'};
try{
 for(const [device,viewport] of Object.entries({mobile:{width:390,height:844},desktop:{width:1440,height:900}})){
  const page=await browser.newPage({viewport}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  for(const [clip,times] of Object.entries(poses))for(const t of times){
   await page.goto(`${base}/viewer.html?f=${both}&clip=${clip}&t=${t}&view=${views[clip]??'front'}`);await page.waitForFunction(()=>window.__ready,null,{timeout:120000});
   errors.push(...await page.evaluate(()=>window.__errors));const path=`${device}-${clip}-${t}.png`;await page.screenshot({path:join(out,path)});results.shots.push({device,clip,t,path});
  }
  await page.goto(`${base}/viewer.html?f=${both}&clip=Idle&focus=face`);await page.waitForFunction(()=>window.__ready,null,{timeout:120000});await page.screenshot({path:join(out,device+'-face.png')});results.shots.push({device,clip:'Idle',path:device+'-face.png'});
  for(const clip of ['Walk','Meditation']){await page.goto(`${base}/viewer.html?f=${both}&clip=${clip}&live=1&view=${views[clip]}`);await page.waitForFunction(()=>window.__ready,null,{timeout:180000});results.live.push({device,clip,...await page.evaluate(()=>window.__perf)})}
  assert.deepEqual(errors,[],device+' browser errors');await page.close();
 }
 if(process.env.RECORD_VIDEO!=='0')for(const a of manifest.assets){
  const ctx=await browser.newContext({viewport:{width:720,height:540},recordVideo:{dir:out,size:{width:720,height:540}}}),page=await ctx.newPage();
  for(const clip of ['Walk','Run','Meditation','Gesture','HeartGreeting'])await page.goto(`${base}/viewer.html?f=${a.name}&clip=${clip}&live=1&frames=60&view=${views[clip]??'front'}`).then(()=>page.waitForFunction(()=>window.__ready,null,{timeout:180000}));
  const v=page.video();await ctx.close();const name=a.id+'-motion.webm';await rename(await v.path(),join(out,name));results.videos.push(name);
 }
}finally{await browser.close();server.close()}
await writeFile(join(out,'results.json'),JSON.stringify(results,null,1));
console.log(JSON.stringify({shots:results.shots.length,live:results.live,videos:results.videos,files:(await readdir(out)).length}));
