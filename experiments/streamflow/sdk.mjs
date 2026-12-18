// Read-only / unsigned development experiment. No private keys or send methods.
import { SolanaStreamClient } from '@streamflow/stream';
import { SolanaDistributorClient } from '@streamflow/distributor/solana';
import { ICluster } from '@streamflow/common';
import { PublicKey } from '@solana/web3.js';
import BN from 'bn.js';
import { schedule, units } from './policy.mjs';
const rpc='https://api.devnet.solana.com';
if(process.env.STREAMFLOW_EXPERIMENT!=='devnet') throw Error('Explicit devnet opt-in required');
const mint=new PublicKey(process.env.PLAYGROUND_EXISTING_TEST_MINT || '').toBase58();
if(!ICluster.Devnet) throw Error('SDK devnet enum unavailable');
const stream=new SolanaStreamClient(rpc,ICluster.Devnet,'finalized');
const distributor=new SolanaDistributorClient({clusterUrl:rpc,cluster:ICluster.Devnet});
const [mode,address,recipient,amount,kind]=process.argv.slice(2);
const publicAddress=value=>new PublicKey(value).toBase58();
if(mode==='inspect'){
  const owner=publicAddress(address);
  const streams=await stream.searchStreams({mint,sender:owner});
  const distributions=await distributor.searchDistributors({mint,admin:owner});
  console.log(JSON.stringify({network:'devnet',mint,streams:streams.map(x=>String(x.publicKey)),distributors:distributions.map(x=>String(x.publicKey))},null,2));
}else if(mode==='prepare-stream'){
  const senderPublicKey=new PublicKey(address);
  const plan=schedule({amount,kind,periods:kind==='lock'?1:10,start:Math.floor(Date.now()/1000)+600,period:60});
  const data={recipient:publicAddress(recipient),tokenId:mint,start:plan.start,cliff:plan.cliff,period:plan.period,amount:new BN(plan.amount),cliffAmount:new BN(plan.cliffAmount),amountPerPeriod:new BN(plan.amountPerPeriod),name:'Playground devnet experiment',canTopup:false,canUpdateRate:false,cancelableBySender:false,cancelableByRecipient:false,transferableBySender:false,transferableByRecipient:false,automaticWithdrawal:false,withdrawalFrequency:0};
  const result=await stream.buildCreateTransaction(data,{senderPublicKey,isNative:false});
  console.log(JSON.stringify({network:'devnet',status:'unsigned-not-submitted',mint,metadataId:result.metadataId,instructionCount:result.tx.message.compiledInstructions.length},null,2));
}else if(mode==='prepare-distributor'){
  // A local Merkle root/proof implementation or authorized API is a separate acceptance gate.
  throw Error('Blocked: obtain and independently verify Streamflow Merkle root/proof format and devnet support');
}else throw Error('Use inspect <owner>, prepare-stream <sender> <recipient> <base-units> <vesting|lock>, or prepare-distributor');
