// Read-only: run only with an explicitly approved, independently signed DEVNET plan.
import {readFile} from 'node:fs/promises';import {readFinalizedReceipt} from './lib/devnet-receipt.mjs';
const [path,signature]=process.argv.slice(2);if(!path||!signature)throw Error('Usage: node scripts/check-devnet-receipt.mjs <approved-devnet-plan.json> <signature>');
const plan=JSON.parse(await readFile(path,'utf8'));const r=await readFinalizedReceipt(plan,signature);console.log(JSON.stringify(r));if(r.state!=='verified-finalized')process.exitCode=2;
