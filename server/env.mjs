// Tiny .env loader (no dependency). Real environment variables always win over the file.
import {readFileSync,existsSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const here=dirname(fileURLToPath(import.meta.url));
for(const file of [resolve(process.cwd(),'.env'),resolve(here,'..','.env'),resolve(here,'.env')]){
 if(!existsSync(file))continue;
 for(const raw of readFileSync(file,'utf8').split(/\r?\n/)){
  const line=raw.trim();if(!line||line.startsWith('#'))continue;
  const m=line.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);if(!m)continue;
  let v=m[2].trim();if((v.startsWith('"')&&v.endsWith('"'))||(v.startsWith("'")&&v.endsWith("'")))v=v.slice(1,-1);else v=v.replace(/\s+#.*$/,'');
  if(process.env[m[1]]===undefined)process.env[m[1]]=v;
 }
}
