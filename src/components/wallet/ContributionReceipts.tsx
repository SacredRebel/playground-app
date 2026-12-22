import {useCallback,useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {Link} from 'react-router-dom';
import {Section} from './Section';
import {Button} from '../ui/button';
import {useIdentity} from '../../contexts/IdentityContext';
import {backend} from '../../lib/playground/client';
import {confirmReceipt,listReceipts,prepareReceipt,proofOf,type ReceiptItem,type ReceiptList} from '../../lib/playground/receipts';
import {connectWallet,sendMemo,subscribeWallets,wallets,type SolanaWallet} from '../../lib/playground/solana-wallet';

const short=(s:string)=>s.slice(0,4)+'…'+s.slice(-4);
const text='inline-flex min-h-11 items-center underline';

export function ContributionReceipts(){
 const {session}=useIdentity();
 return backend&&session?<ForAccount key={session.user.id}/>:null;
}

function ForAccount(){
 const [list,setList]=useState<ReceiptList|null>(null),[failed,setFailed]=useState(false),[agreed,setAgreed]=useState(false),[busy,setBusy]=useState(''),[note,setNote]=useState('');
 const found=useSyncExternalStore(subscribeWallets,wallets),alive=useRef(true);
 const load=useCallback(async()=>{try{const l=await listReceipts();if(alive.current){setList(l);setFailed(false)}}catch{if(alive.current)setFailed(true)}},[]);
 useEffect(()=>{alive.current=true;void load();return()=>{alive.current=false}},[load]);

 // The server reads the chain itself; this only asks it to look again until the record is final (about 15 seconds).
 async function settle(item:ReceiptItem,signature?:string,tries=30){
  for(let i=0;i<tries&&alive.current;i++){
   try{if(!(await confirmReceipt(item.instanceId,signature)).pending){await load();return true}}
   catch(e){if(!/RPC unavailable/.test((e as Error).message))throw e}
   await new Promise(r=>setTimeout(r,2500));
  }
  return false;
 }
 async function run(item:ReceiptItem,work:()=>Promise<string>){
  setBusy(item.instanceId);setNote('');
  try{const m=await work();if(alive.current)setNote(m)}catch(e){if(alive.current)setNote(e instanceof Error?e.message:'Cancelled. Nothing was recorded.')}
  finally{if(alive.current)setBusy('')}
 }
 const record=(item:ReceiptItem,w:SolanaWallet,address:string)=>run(item,async()=>{
  const account=await connectWallet(w);
  if(account.address!==address)throw Error('Switch '+w.name+' to your linked wallet '+short(address)+' and try again.');
  const {receipt}=await prepareReceipt(item.instanceId);
  setNote('Approve the record in '+w.name+'.');
  const signature=await sendMemo(w,account,receipt.memo);
  setNote('Sent. Waiting for Solana to make it final…');
  return await settle(item,signature)?'Recorded on Solana and checked by Playground.':'Sent, but not final yet. Use “Check the chain again” in a minute.';
 });
 const recheck=(item:ReceiptItem)=>run(item,async()=>await settle(item,undefined,2)?'Found on Solana and checked by Playground.':'Nothing final on the chain for this contribution yet.');
 function save(item:ReceiptItem){
  const url=URL.createObjectURL(new Blob([JSON.stringify(proofOf(item),null,1)],{type:'application/json'})),a=document.createElement('a');
  a.href=url;a.download='playground-receipt-'+item.missionId+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }

 const title={id:'receipts',emoji:'🔏',title:'On-chain receipts',hint:'Proof on Solana’s test network (devnet) that a steward verified your work. A receipt is not a token and has no money value.'};
 if(failed)return <Section {...title}><p role="status">Receipts could not be loaded. Your verified XP is not affected.</p><Button variant="outline" className="min-h-11" onClick={()=>void load()}>Try again</Button></Section>;
 if(!list)return <Section {...title}><p role="status">Loading your receipts…</p></Section>;
 if(list.enabled===false)return <Section {...title}><p>Receipts are not switched on here yet.</p></Section>;
 const open=list.items.some(i=>i.receipt?.state!=='finalized'),usable=found.filter(w=>w.features['solana:signTransaction']);
 return <Section {...title}>
  {!list.items.length&&<p>No verified contributions yet. <Link className={text} to="/missions">Find a mission</Link></p>}
  {open&&!list.address&&<p>Link your Solana wallet first. <Link className={text} to="/wallet#wallets">Link a wallet</Link></p>}
  {open&&list.address&&<>
   <label className="flex min-h-11 items-start gap-3 text-sm"><input type="checkbox" className="mt-1 h-5 w-5 shrink-0" checked={agreed} onChange={e=>setAgreed(e.target.checked)}/><span>I understand this is public and permanent. It shows my wallet address, the time and a sealed code. It does not show my name, the mission or my evidence, and it stays even if I delete my account.</span></label>
   {!usable.length&&<p className="text-sm">No Solana wallet found in this browser. Open this page in your wallet’s browser, or install a wallet such as Phantom or Solflare.</p>}
  </>}
  <ul className="space-y-3">{list.items.map(item=>{const r=item.receipt,done=r?.state==='finalized';return <li key={item.instanceId} className="space-y-2 rounded-2xl border p-4">
   <div className="flex flex-wrap justify-between gap-2"><span className="font-medium">{item.title}</span><span className="text-sm">{item.xp} XP · verified {new Date(item.verifiedAt).toLocaleDateString()}</span></div>
   {done?<>
    <p className="text-sm">✓ On chain · block {r.slot?.toLocaleString()} · wallet {short(r.address)}{r.network==='localnet'&&' · local test chain'}</p>
    <p className="break-all text-xs text-muted-foreground">{r.signature}</p>
    <div className="flex flex-wrap gap-x-5 text-sm">{r.network==='devnet'&&<a className={text} href={'https://explorer.solana.com/tx/'+r.signature+'?cluster=devnet'} target="_blank" rel="noreferrer">See it on Solana Explorer</a>}<button type="button" className={text} onClick={()=>save(item)}>Save proof file</button></div>
   </>:list.address&&<div className="flex flex-wrap gap-2">
    {usable.map(w=><Button key={w.name} className="h-auto min-h-11 whitespace-normal" disabled={!agreed||!!busy} onClick={()=>void record(item,w,list.address!)}>{busy===item.instanceId?'Working…':'Record with '+w.name}</Button>)}
    {r&&<Button variant="outline" className="min-h-11" disabled={!!busy} onClick={()=>void recheck(item)}>Check the chain again</Button>}
   </div>}
  </li>})}</ul>
  <p role="status" className="text-sm">{note}</p>
  {open&&list.address&&<p className="text-xs text-muted-foreground">Recording costs a tiny network fee in devnet SOL, which is free and has no value. <a className="underline" href="https://faucet.solana.com" target="_blank" rel="noreferrer">Get devnet SOL</a></p>}
 </Section>;
}
