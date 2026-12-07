import test from 'node:test';
import assert from 'node:assert/strict';
import {createTeamRooms} from '../server/team-room.mjs';
import {AR} from '../server/ar-duel.mjs';

// Two players, GPS ~20 m apart, 1v1 AR DUEL.
function duel({dist=20,size=1,round=20000}={}){
 let t=1_000_000;const pos={};
 const e=createTeamRooms({getUser:id=>({name:id,uid:id,level:1}),position:id=>pos[id]?{...pos[id],at:t}:null,online:()=>true,now:()=>t,countdownMs:100,breakMs:100,arRoundMs:round});
 const ids=Array.from({length:size*2},(_,i)=>'p'+i);
 ids.forEach((id,i)=>{pos[id]={lat:14+(i===1?dist/111320:0),lon:103,accuracy:5};});
 const c=(id,op,b)=>e.command(id,op,b);
 const room=c('p0','create',{size,best:3,password:'',rule:'ar'});
 for(const id of ids.slice(1))c(id,'join',{code:room.code,password:''});
 for(const id of ids)c(id,'ready',{ready:true});
 c('p0','start');t+=100;e.tick(t);
 const adv=ms=>{t+=ms;e.tick(t);};
 let seq=0;
 const s=()=>e.snapshot('p0');
 const ping=id=>{const r=e.snapshot(id);return c(id,'ar-ping',{round:r.round,matchKey:r.matchKey,cam:true});};
 const fire=(id,extra={})=>{const r=e.snapshot(id);return c(id,'ar-fire',{round:r.round,matchKey:r.matchKey,seq:++seq,target:'p1',zone:'body',conf:.8,...extra});};
 return {e,c,adv,s,ping,fire,pos,now:()=>t,room:()=>room};
}

test('AR DUEL: rule accepted, room goes active with 100 HP each and a match key',()=>{
 const d=duel();const s=d.s();
 assert.equal(s.rule,'ar');assert.equal(s.status,'active');assert.ok(s.matchKey);
 assert.ok(s.players.every(p=>p.ar.hp===100&&p.ar.ammo===AR.mag));
 assert.equal(s.near[0].m,20);   // distance to opponent, rounded to 5 m
});

test('AR DUEL: valid shot lowers only the opponent HP, head hits more than body',()=>{
 const d=duel();d.ping('p1');
 let r=d.fire('p0');assert.equal(r.hit,true);assert.equal(r.damage,10);
 const p1=()=>d.e.snapshot('p1').players.find(p=>p.id==='p1').ar;
 assert.equal(p1().armor,AR.armor-10);assert.equal(p1().hp,100);   // armor soaks first
 assert.equal(d.e.snapshot('p0').players.find(p=>p.id==='p0').ar.armor,AR.armor);
 d.adv(AR.fireGapMs+1);d.ping('p1');
 r=d.fire('p0',{zone:'head'});assert.equal(r.damage,20);assert.equal(r.targetArmor,AR.armor-30);assert.equal(r.targetHp,100);
});

test('AR DUEL: shots are rejected when they cannot be real',()=>{
 const d=duel();
 // opponent never reported a live camera
 assert.equal(d.fire('p0').reason,'opponent-camera-off');
 d.adv(AR.fireGapMs+1);d.ping('p1');
 assert.equal(d.fire('p0',{target:'p0'}).reason,'bad-target');            // cannot shoot yourself/teammates
 d.adv(AR.fireGapMs+1);d.ping('p1');
 assert.equal(d.fire('p0',{conf:.1}).reason,'no-lock');                     // detector not confident
 d.adv(AR.fireGapMs+1);d.ping('p1');
 assert.equal(d.fire('p0',{zone:'leg'}).reason,'no-lock');
 d.adv(AR.fireGapMs+1);d.ping('p1');
 assert.equal(d.fire('p0',{target:null}).reason,'no-lock');                 // fired at nothing
 d.adv(AR.fireGapMs+1);d.ping('p1');
 const ok=d.fire('p0');assert.equal(ok.hit,true);
 assert.equal(d.fire('p0').reason,'throttled');                              // fire-rate limit
 assert.equal(d.e.snapshot('p1').players.find(p=>p.id==='p1').ar.armor,AR.armor-10);
});

test('AR DUEL: out of GPS range is rejected; stale GPS no longer blocks a real camera lock (V32)',()=>{
 const far=duel({dist:500});far.ping('p1');
 assert.equal(far.fire('p0').reason,'range');
 const d=duel();d.ping('p1');d.pos.p1=null;
 assert.equal(d.fire('p0').hit,true);
});

test('AR DUEL: stale round/match key and replayed sequence numbers throw',()=>{
 const d=duel();d.ping('p1');const r=d.s();
 assert.throws(()=>d.c('p0','ar-fire',{round:r.round,matchKey:'WRONG',seq:50,target:'p1',zone:'body',conf:1}));
 assert.throws(()=>d.c('p0','ar-fire',{round:r.round+1,matchKey:r.matchKey,seq:51,target:'p1',zone:'body',conf:1}));
 d.c('p0','ar-fire',{round:r.round,matchKey:r.matchKey,seq:60,target:'p1',zone:'body',conf:1});
 assert.throws(()=>d.c('p0','ar-fire',{round:r.round,matchKey:r.matchKey,seq:60,target:'p1',zone:'body',conf:1}));
});

test('AR DUEL: magazine empties, auto reload refills, manual reload works',()=>{
 const d=duel();d.ping('p1');
 for(let i=0;i<AR.mag;i++){d.adv(AR.fireGapMs+1);d.ping('p1');d.fire('p0',{target:null});}
 assert.equal(d.s().players[0].ar.ammo,0);
 assert.equal(d.fire('p0').reason,'reloading');
 d.adv(AR.reloadMs+1100);                                 // tick() runs every second in AR
 for(let i=0;i<3;i++)d.adv(1000);
 assert.equal(d.s().players[0].ar.ammo,AR.mag);
});

test('AR DUEL: elimination ends the round for the shooter team and awards a round win',()=>{
 const d=duel();
 for(let i=0;i<(AR.hp+AR.armor)/10;i++){d.adv(AR.fireGapMs+1);d.ping('p1');d.fire('p0');}
 const s=d.s();
 assert.equal(s.players.find(p=>p.id==='p1').ar.hp,0);assert.equal(s.players.find(p=>p.id==='p1').ar.armor,0);
 assert.equal(s.status,'break');assert.deepEqual(s.wins,[1,0]);
 assert.throws(()=>d.fire('p1'));                           // eliminated player / round over
});

test('AR DUEL: time up decides by remaining team HP',()=>{
 const d=duel();d.ping('p1');d.fire('p0');                  // p1 lost 10 armor
 d.adv(20001);
 const s=d.s();assert.equal(s.status,'break');assert.deepEqual(s.wins,[1,0]);
});

test('AR DUEL: no image or video fields exist in any public state',()=>{
 const d=duel();d.ping('p1');d.fire('p0');
 const json=JSON.stringify(d.e.snapshot('p0'));
 assert.doesNotMatch(json,/frame|image|video|blob|base64/i);
});

const me=(d,id)=>d.e.snapshot(id).players.find(p=>p.id===id).ar;
let useSeq=10000;
const use=(d,id,extra={})=>{const r=d.e.snapshot(id);return d.c(id,'ar-use',{round:r.round,matchKey:r.matchKey,seq:++useSeq,...extra});};

test('AR DUEL: damage goes to armor first, then HP',()=>{
 const d=duel();
 for(let i=0;i<AR.armor/10+1;i++){d.adv(AR.fireGapMs+1);d.ping('p1');d.fire('p0');}
 assert.equal(me(d,'p1').armor,0);assert.equal(me(d,'p1').hp,AR.hp-10);
});

test('AR DUEL: reserve ammo is finite; reload draws from it and stops at zero',()=>{
 const d=duel({round:1_000_000});assert.equal(me(d,'p0').reserve,AR.reserve);
 d.fire('p0',{target:null});d.adv(AR.fireGapMs+1);
 d.c('p0','ar-fire',{round:d.s().round,matchKey:d.s().matchKey,seq:5000,reload:true});
 d.adv(AR.reloadMs+1100);for(let i=0;i<3;i++)d.adv(1000);
 assert.equal(me(d,'p0').ammo,AR.mag);assert.equal(me(d,'p0').reserve,AR.reserve-1);
 // burn everything
 let seq=6000;const s=()=>d.s();
 for(let n=0;n<500;n++){d.adv(AR.fireGapMs+1);try{d.c('p0','ar-fire',{round:s().round,matchKey:s().matchKey,seq:++seq,target:null});}catch{}
  if(me(d,'p0').reloadUntil)for(let k=0;k<3;k++)d.adv(1000);}
 assert.equal(me(d,'p0').ammo,0);assert.equal(me(d,'p0').reserve,0);
 d.adv(AR.fireGapMs+1);
 assert.equal(d.c('p0','ar-fire',{round:s().round,matchKey:s().matchKey,seq:++seq,target:null}).reason,'no-ammo');
});

test('AR DUEL: medkit heals up to 100, is limited, and has a cooldown',()=>{
 const d=duel();
 assert.equal(use(d,'p0',{item:'medkit'}).reason,'full');          // nothing to heal
 for(let i=0;i<AR.armor/10+3;i++){d.adv(AR.fireGapMs+1);d.ping('p0');d.c('p1','ar-fire',{round:d.s().round,matchKey:d.s().matchKey,seq:i+1,target:'p0',zone:'body',conf:.9});}
 assert.equal(me(d,'p0').hp,AR.hp-30);
 let r=use(d,'p0',{item:'medkit'});assert.equal(r.used,true);assert.equal(r.hp,AR.hp);assert.equal(me(d,'p0').medkits,AR.medkits-1);
 assert.equal(use(d,'p0',{item:'medkit'}).reason,'full');           // already full → not wasted
 d.adv(AR.fireGapMs+1);d.ping('p0');d.c('p1','ar-fire',{round:d.s().round,matchKey:d.s().matchKey,seq:100,target:'p0',zone:'head',conf:.9});
 assert.equal(use(d,'p0',{item:'medkit'}).reason,'busy');
 d.adv(AR.healGapMs+1);r=use(d,'p0',{item:'medkit'});assert.equal(r.used,true);assert.equal(me(d,'p0').medkits,0);
 d.adv(AR.fireGapMs+1);d.ping('p0');d.c('p1','ar-fire',{round:d.s().round,matchKey:d.s().matchKey,seq:101,target:'p0',zone:'head',conf:.9});
 d.adv(AR.healGapMs+1);assert.equal(use(d,'p0',{item:'medkit'}).reason,'none');
});

test('AR DUEL: grenade needs a lock, costs the grenade either way, and ignores head/body zone',()=>{
 const d=duel();d.ping('p1');
 let r=use(d,'p0',{item:'grenade',target:null});assert.equal(r.used,true);assert.equal(r.hit,false);assert.equal(r.reason,'no-lock');
 assert.equal(use(d,'p0',{item:'grenade',target:'p1',conf:.9}).reason,'none');
 const d2=duel();d2.ping('p1');
 r=use(d2,'p0',{item:'grenade',target:'p1',conf:.9});
 assert.equal(r.hit,true);assert.equal(r.damage,AR.grenade);assert.equal(me(d2,'p1').armor,AR.armor-AR.grenade);assert.equal(me(d2,'p1').hp,AR.hp);
 const d3=duel();   // opponent camera off → still rejected
 assert.equal(use(d3,'p0',{item:'grenade',target:'p1',conf:.9}).reason,'opponent-camera-off');
 const d4=duel({dist:500});d4.ping('p1');assert.equal(use(d4,'p0',{item:'grenade',target:'p1',conf:.9}).reason,'range');
});

test('AR DUEL: weapon swap works in-round, rejects unknown items/weapons and replayed seq',()=>{
 const d=duel();const w0=d.s().players[0].weapon,w1=w0==='ak'?'m4':'ak';
 assert.equal(use(d,'p0',{item:'weapon',weapon:w1}).used,true);assert.equal(d.s().players[0].weapon,w1);
 assert.equal(use(d,'p0',{item:'weapon',weapon:w1}).reason,'same');
 assert.throws(()=>use(d,'p0',{item:'weapon',weapon:'rpg'}));
 assert.throws(()=>use(d,'p0',{item:'nuke'}));
 const r=d.s();d.c('p0','ar-use',{round:r.round,matchKey:r.matchKey,seq:90000,item:'weapon',weapon:w0});
 assert.throws(()=>d.c('p0','ar-use',{round:r.round,matchKey:r.matchKey,seq:90000,item:'weapon',weapon:w1}));
});
