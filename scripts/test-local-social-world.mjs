import assert from 'node:assert/strict';
export async function checkLocalSocialWorld(browser,viewport,label){
 const context=await browser.newContext({viewport});
 try{
  const a=await context.newPage(),b=await context.newPage(),errors=[];
  for(const p of [a,b])p.on('pageerror',e=>errors.push(e.message));
  const base='http://127.0.0.1:4173/worlds/future-earth';
  for(const p of [a,b]){await p.goto(base);await p.getByRole('button',{name:'Enter 3D world'}).click();await p.getByRole('button',{name:'Join local social preview'}).click()}
  const panel=p=>p.getByRole('complementary',{name:'World social controls'});
  const send=async(p,text)=>{await p.getByRole('textbox',{name:'World message'}).fill(text);await p.getByRole('button',{name:'Send message'}).click()};
  await panel(a).getByText('1 available',{exact:true}).waitFor({timeout:20000});
  await panel(b).getByText('1 available',{exact:true}).waitFor({timeout:20000});
  await send(a,'Hello from the living world');await b.getByRole('log').getByText('Hello from the living world',{exact:true}).waitFor();
  for(let i=0;i<6;i++)await b.getByRole('button',{name:'Move east'}).click();
  await b.getByText(/position 6, 0/).waitFor();await panel(a).getByText('0 available',{exact:true}).waitFor();
  for(const p of [a,b])await panel(p).getByRole('button',{name:'World room',exact:true}).click();
  await send(a,'Meet at the water commons');await b.getByRole('log').getByText('Meet at the water commons',{exact:true}).waitFor();
  await panel(b).getByRole('button',{name:'People',exact:true}).click();await panel(b).getByRole('button',{name:'Block',exact:true}).click();await panel(b).getByText('No other travelers here yet.').waitFor();
  await panel(b).getByRole('button',{name:'Chat',exact:true}).click();assert.equal(await b.getByRole('log').getByText('Meet at the water commons',{exact:true}).count(),0);
  assert.ok(await a.evaluate(()=>document.documentElement.scrollWidth)<=viewport.width+1,'social world horizontal overflow');
  await a.screenshot({path:'artifacts/phase1/'+label+'-social-world.png',fullPage:true});
  await panel(b).getByRole('button',{name:'Leave social room'}).click();await panel(a).getByText('0 available',{exact:true}).waitFor({timeout:15000});
  await b.goto(base+'?region=africa');await b.getByRole('button',{name:'Enter 3D world'}).click();await b.getByRole('button',{name:'Join local social preview'}).click();await b.waitForTimeout(1500);assert.equal(await panel(a).getByText('0 available',{exact:true}).count(),1);
  assert.deepEqual(errors,[]);
  console.log(label,'local multiplayer movement, nearby/room text, block, leave, region isolation PASS');
 }finally{await context.close()}
}
