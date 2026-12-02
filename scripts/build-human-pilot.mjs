import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {buildHumanPilot} from '../src/lib/playground/human-pilot.mjs';
const [input,output]=process.argv.slice(2);if(!input||!output)throw Error('Usage: node scripts/build-human-pilot.mjs aarav.glb output.glb');const data=readFileSync(input);if(createHash('sha256').update(data).digest('hex')!=='ebe6b1596256f314d1356cfc2f42d28203b5bf1864d0bf139845cb9d13ee6500')throw Error('Source digest mismatch');const result=buildHumanPilot(data);writeFileSync(output,result.bytes);console.log(result.report);
