import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('FaceShooter V18.1 branding, release, manifest and versioned assets',()=>{
 const html=read('index.html'),src=read('src/main.jsx'),css=read('src/faceshooter-brand.css');
 const manifest=JSON.parse(read('public/site.webmanifest'));
 assert.match(html,/<title>FaceShooter \| V18\.1<\/title>/);
 assert.match(src,/FACE<span>SHOOTER<\/span>/);
 assert.doesNotMatch(src,/CAM\/\/BATTLE|YOUR WORLD\./);
 assert.match(src,/cover-v181\.webp/);assert.match(src,/fs-build.*V18\.1\.0/);
 assert.match(css,/prefers-reduced-motion:reduce/);
 assert.equal(manifest.name,'FaceShooter');assert.equal(manifest.short_name,'FaceShooter');
 for(const i of manifest.icons)assert.ok(existsSync(new URL('../public'+i.src,import.meta.url)));
 for(const p of ['cover-v181.webp','mark-v181.svg','apple-touch-v181.png'])assert.ok(existsSync(new URL('../public/brand/'+p,import.meta.url)));
 assert.equal(JSON.parse(read('public/release.json')).frontendVersion,'18.1.0');
 assert.match(read('.env.example'),/^MONGODB_DB=cambattle$/m);
});
