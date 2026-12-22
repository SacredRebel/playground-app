import {describe,it,expect} from 'vitest';
import {generateKeyPairSync,sign,verify,createPublicKey} from 'node:crypto';
import {GENESIS,checkTransaction,commitmentOf,decode58,encode58,findReceipt,issueMemo,loadIssuer,memoIsFromIssuer,newSalt} from '../supabase/functions/_shared/contribution-receipt.mjs';
import {memoTransaction} from '../src/lib/playground/solana-wallet';
const MEMO='MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr';
const wallet=()=>{const k=generateKeyPairSync('ed25519');return {...k,address:encode58(k.publicKey.export({type:'spki',format:'der'}).subarray(-32))}};
const holder=wallet(),issuerKey=generateKeyPairSync('ed25519').privateKey.export({type:'pkcs8',format:'der'}).toString('base64');
const fields={network:'devnet',address:holder.address,missionId:'energy-04',version:1,xp:10,evidenceDigest:'a'.repeat(64),verifiedAt:'2026-12-22T18:30:00.123456+00:00',salt:'b'.repeat(64)};
const sig='5'.repeat(88);
const tx=(memo:string,o:Record<string,unknown>={})=>({slot:9,blockTime:1798000000,meta:{err:null},transaction:{signatures:[sig],message:{accountKeys:[{pubkey:holder.address,signer:true},{pubkey:MEMO,signer:false}],instructions:[{programId:MEMO,parsed:memo}]}},...o});
const chain=(genesis:string,t:unknown,recent:unknown[]=[])=>async(_u:string,i:{body:string})=>{const m=JSON.parse(i.body).method;return {ok:true,json:async()=>({result:m==='getGenesisHash'?genesis:m==='getTransaction'?t:recent})}} ;

describe('contribution receipt format',()=>{
 it('seals every field and stays the same across timestamp formats',async()=>{
  const base=await commitmentOf(fields);expect(base).toMatch(/^[a-f0-9]{64}$/);
  expect(await commitmentOf({...fields,verifiedAt:'2026-12-22T18:30:00.123Z'})).toBe(base);
  for(const change of [{xp:11},{version:2},{missionId:'energy-05'},{evidenceDigest:'c'.repeat(64)},{salt:'c'.repeat(64)},{address:wallet().address},{network:'localnet'}])expect(await commitmentOf({...fields,...change})).not.toBe(base);
  await expect(commitmentOf({...fields,network:'mainnet'})).rejects.toThrow();
  expect(newSalt()).toMatch(/^[a-f0-9]{64}$/);expect(newSalt()).not.toBe(newSalt());
 });
 it('proves the issuer, for this holder and network only',async()=>{
  const issuer=await loadIssuer(issuerKey),c=await commitmentOf(fields),memo=await issueMemo(issuer,'devnet',holder.address,c);
  expect(memo).not.toContain('energy');
  expect(await memoIsFromIssuer(memo,issuer.address,'devnet',holder.address)).toBe(true);
  expect(await memoIsFromIssuer(memo,wallet().address,'devnet',holder.address)).toBe(false);
  expect(await memoIsFromIssuer(memo,issuer.address,'devnet',wallet().address)).toBe(false);
  expect(await memoIsFromIssuer(memo,issuer.address,'localnet',holder.address)).toBe(false);
  expect(await memoIsFromIssuer(memo.replace(c,'d'.repeat(64)),issuer.address,'devnet',holder.address)).toBe(false);
 });
});
describe('on-chain check (simulated RPC)',()=>{
 it('accepts only a successful transaction from the holder with this memo once',()=>{
  expect(checkTransaction(tx('m'),sig,holder.address,'m')).toMatchObject({slot:9,signature:sig});
  expect(()=>checkTransaction(tx('m',{meta:{err:{InstructionError:[]}}}),sig,holder.address,'m')).toThrow('failed');
  expect(()=>checkTransaction(tx('other'),sig,holder.address,'m')).toThrow('memo');
  expect(()=>checkTransaction(tx('m'),sig,wallet().address,'m')).toThrow('different wallet');
  expect(()=>checkTransaction(tx('m'),'6'.repeat(88),holder.address,'m')).toThrow('match');
 });
 it('trusts the genesis hash rather than the address of the server',async()=>{
  const q={url:'https://x.test',network:'devnet',address:holder.address,memo:'m',signature:sig};
  expect(await findReceipt(q,chain(GENESIS.devnet,tx('m')) as never)).toMatchObject({slot:9});
  await expect(findReceipt(q,chain(GENESIS.mainnet,tx('m')) as never)).rejects.toThrow('Wrong Solana network');
  await expect(findReceipt({...q,network:'localnet'},chain(GENESIS.devnet,tx('m')) as never)).rejects.toThrow('Wrong Solana network');
 });
 it('waits while not final and recovers a lost signature from the wallet history',async()=>{
  const q={url:'https://x.test',network:'devnet',address:holder.address,memo:'m',signature:sig};
  expect(await findReceipt(q,chain(GENESIS.devnet,null) as never)).toBeNull();
  const lost={...q,signature:undefined};
  expect(await findReceipt(lost,chain(GENESIS.devnet,tx('m'),[{signature:sig,err:null,memo:'[1] m'}]) as never)).toMatchObject({signature:sig});
  expect(await findReceipt(lost,chain(GENESIS.devnet,tx('m'),[{signature:sig,err:{},memo:'[1] m'}]) as never)).toBeNull();
 });
});
describe('the transaction a wallet is asked to sign',()=>{
 it('is one memo, signed and paid by the holder, with nothing that can move funds',()=>{
  const memo='x'.repeat(173),blockhash=wallet().address,bytes=memoTransaction(holder.address,blockhash,memo),m=bytes.slice(65);
  expect([...m.slice(0,4)]).toEqual([1,0,1,2]);
  expect(encode58(m.slice(4,36))).toBe(holder.address);expect(encode58(m.slice(36,68))).toBe(MEMO);expect(encode58(m.slice(68,100))).toBe(blockhash);
  expect([...m.slice(100,106)]).toEqual([1,1,1,0,173,1]);
  expect(new TextDecoder().decode(m.slice(106))).toBe(memo);
  const s=sign(null,m,holder.privateKey);expect(verify(null,m,createPublicKey(holder.privateKey),s)).toBe(true);
  expect(decode58(encode58(s))).toEqual(new Uint8Array(s));
 });
});
