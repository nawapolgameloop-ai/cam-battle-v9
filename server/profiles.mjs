// Profile image uploads are small, raster-only, and never included in live game messages.
export const MAX_AVATAR_BYTES=24*1024;
export function avatarBytes(value){
 if(typeof value!=='string'||value.length>Math.ceil(MAX_AVATAR_BYTES/3)*4||!(/^[A-Za-z0-9+/]+={0,2}$/.test(value)))throw Error('รูปภาพไม่ถูกต้องหรือมีขนาดใหญ่เกินกำหนด');
 const b=Buffer.from(value,'base64');if(b.toString('base64')!==value||b.length>MAX_AVATAR_BYTES||b.length<4||b[0]!==255||b[1]!==216||b.at(-2)!==255||b.at(-1)!==217)throw Error('รองรับรูป JPEG เท่านั้น');
 // Reject excessively large encoded dimensions, malformed segment lengths and non-JPEG data.
 let offset=2,dimensions=false;
 while(offset<b.length-2){if(b[offset++]!==255)throw Error('JPEG ไม่ถูกต้อง');while(b[offset]===255)offset++;const marker=b[offset++];if(marker===0xda)break;if(marker===0xd9)break;if(offset+2>b.length)throw Error('JPEG ไม่ถูกต้อง');const len=b.readUInt16BE(offset);if(len<2||offset+len>b.length)throw Error('JPEG ไม่ถูกต้อง');if([0xc0,0xc1,0xc2].includes(marker)){if(len<8)throw Error('JPEG ไม่ถูกต้อง');const h=b.readUInt16BE(offset+3),w=b.readUInt16BE(offset+5);if(w<1||h<1||w>256||h>256)throw Error('รูปต้องมีขนาดไม่เกิน 256 × 256');dimensions=true;}offset+=len;}
 if(!dimensions)throw Error('JPEG ไม่มีข้อมูลขนาดภาพ');return b;
}
export function publicProfile(u,progression){return {id:u.id,uid:u.uid,name:u.name,...progression(u.totalXp),wins:u.wins||0,losses:u.losses||0,draws:u.draws||0,highScore:u.highScore||0,avatarVersion:u.avatarVersion||0};}
export function recordHistory(u,m){if(!Array.isArray(u.history))u.history=[];if(u.history.some(r=>r.id===m.id))return;const p=m.players.find(p=>p.id===u.id),other=m.players.find(p=>p.id!==u.id);if(!p||!other)return;u.history.unshift({id:m.id,mode:m.mode,opponent:other.name,result:m.winner===u.id?'win':m.winner?'loss':'draw',reason:m.reason,endedAt:m.endedAt,score:m.mode==='ar'?p.hp:(p.score||0),opponentScore:m.mode==='ar'?other.hp:(other.score||0),hits:p.hits||0,shots:p.shots||0,...(m.series?{roundWins:m.series.wins[p.id],opponentRoundWins:m.series.wins[other.id],rounds:m.series.rounds.length}: {})});u.history=u.history.slice(0,20);}
