// The phase gate's browser script, but every page is tried, so one run shows every failure.
import {readFileSync,writeFileSync} from 'node:fs';
let s=readFileSync('scripts/phase1-browser.mjs','utf8');const a="      // Host-shell test only;",b="      console.log(name, label, 'rendered');\n    }";
if(!s.includes(a)||!s.includes(b))throw Error('script changed');
s=s.replace(a,"page.setDefaultTimeout(12000);try{\n"+a).replace(b,"      console.log(name, label, 'rendered');\n    }catch(e){console.log('GATEFAIL',name,label,String(e?.message??e).replace(/\\n/g,' ').slice(0,420),String(e?.stack).match(/gate-run.mjs:\\d+:\\d+/)?.[0]);errors.length=0}}");
writeFileSync('scripts/gate-run.mjs',s);await import('./gate-run.mjs');
