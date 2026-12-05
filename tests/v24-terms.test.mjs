import test from 'node:test';
import assert from 'node:assert/strict';
import {TERMS_GROUPS,TERMS_ITEMS,operatorDetails} from '../src/terms-content.mjs';
import {TERMS_VERSION,CONSENT_KEY,readConsent,saveConsent} from '../src/install-policy.mjs';
import {readFileSync} from 'node:fs';
test('18 sequential nonempty clauses in five groups',()=>{assert.equal(TERMS_GROUPS.length,5);assert.deepEqual(TERMS_ITEMS.map(x=>x[0]),Array.from({length:18},(_,i)=>i+1));for(const [,title,text] of TERMS_ITEMS){assert.ok(title.length>4);assert.ok(text.length>20);}});
test('V23 consent rejected; V25 consent accepted',()=>{let value=JSON.stringify({version:'2026-12-05-v23',accepted:true});const storage={getItem:k=>k===CONSENT_KEY?value:null,setItem:(k,v)=>{assert.equal(k,CONSENT_KEY);value=v;}};assert.equal(readConsent(storage),false);assert.equal(saveConsent(storage),true);assert.equal(readConsent(storage),true);assert.equal(JSON.parse(value).version,TERMS_VERSION);assert.match(TERMS_VERSION,/v25$/);});
test('contact is not fabricated; requires configured operator details',()=>{assert.equal(operatorDetails().ready,false);assert.equal(operatorDetails({name:'Operator',address:'Address',email:'javascript:bad'}).ready,false);assert.equal(operatorDetails({name:'Operator',address:'Address',email:'help@example.com'}).ready,true);});
test('install gate renders new terms and acceptance, and states payment is disabled',()=>{const source=readFileSync(new URL('../src/install-gate.jsx',import.meta.url),'utf8');assert.match(source,/<TermsPanel\/>/);assert.match(source,/18 ข้อ/);assert.match(TERMS_ITEMS[11][2],/ยังไม่เปิดให้บริการ/);assert.match(TERMS_ITEMS[14][2],/ยังไม่มีการลบบัญชีอัตโนมัติ/);});

test('terms remain available from settings after onboarding',()=>{const s=readFileSync(new URL('../src/settings.jsx',import.meta.url),'utf8');assert.match(s,/\['terms','ข้อกำหนด',Shield\]/);assert.match(s,/tab==='terms'&&<TermsPanel\/>/);});
