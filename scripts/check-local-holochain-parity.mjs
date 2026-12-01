// Run inside owner's isolated conductor test environment. The fixture module must provide
// authenticated real HolochainAdapter instances and independently assigned test reviewer.
// This runner alone does not certify the provenance of a supplied fixture module.
import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';import {runQuestParity} from './lib/quest-parity.mjs';
if(process.env.PLAYGROUND_DISPOSABLE_CONDUCTOR!=='1'||!process.argv[2])throw Error('Explicit disposable conductor and owner-provided fixture module required');
const {createFixture}=await import(pathToFileURL(resolve(process.argv[2])).href);
const fixture=await createFixture();
try{const result=await runQuestParity(fixture);console.log(JSON.stringify({result,scope:'owner-supplied conductor fixture; verify provenance independently'}))}finally{await fixture.close?.()}
