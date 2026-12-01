import {useState} from 'react';
import {PageHeader} from '../components/PageHeader';
import {Button} from '../components/ui/button';
import {Input} from '../components/ui/input';
import {getDevnetLamports,formatLamports,isSolanaAddress} from '../lib/playground/devnet';
type Phantom={isPhantom?:boolean;connect:()=>Promise<{publicKey:{toString():string}}>};
export default function DevnetWallet(){
const [address,setAddress]=useState(''),[balance,setBalance]=useState<string|null>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[checkedAddress,setCheckedAddress]=useState('');
async function lookup(a:string){setBusy(true);setBalance(null);setError('');try{const value=await getDevnetLamports(a);setBalance(formatLamports(value));setCheckedAddress(a)}catch(e){setError(e.message||'RPC unavailable')}finally{setBusy(false)}}
async function connect(){try{const provider=(window as Window&{phantom?:{solana?:Phantom}}).phantom?.solana;if(!provider?.isPhantom)throw Error('Phantom wallet not detected. You may enter a public address instead.');const p=await provider.connect();const a=p.publicKey.toString();if(!isSolanaAddress(a))throw Error('Invalid public address');setAddress(a);await lookup(a)}catch(e){setError(e.message||'Connection cancelled')}}
return <main><PageHeader/><section className="max-w-xl mx-auto px-5 pt-24 pb-24 space-y-4"><h1 className="text-3xl font-bold">Wallet</h1><p className="border rounded p-3">Solana devnet · test SOL only. No real money, swaps, transfers or token rewards. Connecting does not prove wallet ownership to Playground.</p><Button onClick={connect} disabled={busy}>Connect Phantom</Button><form className="space-y-2" onSubmit={e=>{e.preventDefault();void lookup(address.trim())}}><label htmlFor="solana-address">Public Solana address</label><Input id="solana-address" value={address} onChange={e=>{setAddress(e.target.value);setBalance(null)}}/><Button disabled={busy||!isSolanaAddress(address.trim())}>Read devnet balance</Button></form>{balance!==null&&<div className="border rounded p-4 break-all"><p className="text-xl font-semibold">{balance} devnet SOL</p><p className="text-xs">{checkedAddress}</p></div>}<p role="status">{error}</p><p>LEMU test mint is not configured. No token balance is invented. Rewards remain disabled until legal and founder approval.</p><Button disabled>Transfer / swap disabled</Button></section></main>
}
