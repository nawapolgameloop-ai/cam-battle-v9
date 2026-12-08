import {randomUUID,randomInt} from 'node:crypto';
export const ARCADE_MODES=['time','survival','challenge','training','series'];
import {SCORE_VALUES} from './gamedata.mjs';
export {SCORE_VALUES};
export const isArcade=mode=>ARCADE_MODES.includes(mode);
export function makeTarget(now,mode){const kind=randomInt(5);return {id:randomUUID(),kind,points:SCORE_VALUES[kind],x:randomInt(15,86),y:randomInt(20,81),drift:randomInt(-8,9),born:now,expires:now+(mode==='survival'?3500:6000)};}
export function initArcade(m){for(const p of m.players)Object.assign(p,{score:0,combo:0,bestCombo:0,target:null,lives:3,lastHit:0,eliminatedAt:null});}
export function arcadeTick(m,now,finish){let changed=false;for(const p of m.players){if(m.solo&&p===m.players[1])continue;if(p.eliminatedAt!==null)continue;if(!p.target||now>=p.target.expires){if(p.target){p.combo=0;if(m.mode==='survival'&&--p.lives<=0){p.eliminatedAt=now;p.target=null;changed=true;continue;}}p.target=makeTarget(now,m.mode);changed=true;}}
 if(m.mode==='survival'&&m.players.every(p=>p.eliminatedAt!==null)){const [a,b]=m.players;return finish(m,a.eliminatedAt===b.eliminatedAt?(a.score===b.score?null:a.score>b.score?a.id:b.id):a.eliminatedAt>b.eliminatedAt?a.id:b.id,'time',now);}
 if(now>=m.endAt){const [a,b]=m.players;const av=m.mode==='survival'?(a.eliminatedAt??now):a.score,bv=m.mode==='survival'?(b.eliminatedAt??now):b.score;return finish(m,av===bv?(a.score===b.score?null:a.score>b.score?a.id:b.id):av>bv?a.id:b.id,'time',now);}
 if(changed)m.seq++;return changed;}
export function arcadeAction(m,p,action,now,finish){const fail=message=>({ok:false,message});if(p.eliminatedAt!==null)return fail('หมดโอกาสแล้ว');if(action.type==='target-miss'){p.combo=0;m.seq++;return {ok:true};}if(action.type!=='target-hit')return fail('คำสั่งไม่รองรับในโหมดเป้าหมาย');const t=p.target;if(!t||t.id!==action.targetId||now>=t.expires)return fail('เป้าหมายหมดอายุ');if(p.hits&&now-p.lastHit<150)return fail('คำสั่งเร็วเกินไป');p.lastHit=now;p.combo++;p.bestCombo=Math.max(p.combo,p.bestCombo);p.hits++;p.score+=t.points;p.target=makeTarget(now,m.mode);m.lastEvent={id:++m.seq,kind:'target-hit',by:p.id,points:t.points,combo:p.combo,at:now};if(m.mode==='challenge'&&p.hits>=12)finish(m,p.id,'elimination',now);return {ok:true,points:t.points,score:p.score,combo:p.combo};}
