import {Readable} from 'node:stream';
const paths=new Set(['team-command','team-state','team-stats','cosmetic','quick-join','quick-cancel','state','presence','friend-request','friend-respond','friend-remove','location','location-off','training','invite','respond','action','exit','room-create','room-join','room-cancel','room-invite','room-invite-respond','room-invite-cancel']);
export function attachRealtime(server,{WebSocketServer,session,connect,disconnect,handler,refresh,originAllowed}){
 const histories=new Map();
 const wss=new WebSocketServer({noServer:true,maxPayload:8192,perMessageDeflate:false,handleProtocols:protocols=>protocols.has('cb-v1')?'cb-v1':false});
 const send=(ws,msg)=>{if(ws.readyState!==1)return;if(ws.bufferedAmount>262144){ws.close(1013,'slow connection');return;}ws.send(JSON.stringify(msg));};
 server.on('upgrade',(req,socket,head)=>{socket.setNoDelay?.(true);socket.setKeepAlive?.(true,15000);let path;try{path=new URL(req.url,'http://localhost').pathname;}catch{socket.destroy();return;}const s=session(req);if(path!='/ws'||!originAllowed(req)||!s){socket.write('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');socket.destroy();return;}wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws,req,s));});
 wss.on('connection',(ws,req,s)=>{ws.isAlive=true;ws._socket?.setNoDelay?.(true);ws._socket?.setKeepAlive?.(true,15000);ws.on('error',()=>{});ws.on('pong',()=>{ws.isAlive=true;});
 const peer={sessionKey:s.key,emit:(event,data)=>send(ws,{event,data}),end:(code=1000,reason='session closed')=>ws.close(code,reason)};
 if(!connect(s,peer)){ws.close(1013,'too many connections');return;}
 let pending=0,lastPing=0;let history=histories.get(s.key);if(!history){history={at:Date.now(),seen:new Map()};histories.set(s.key,history);}const seen=history.seen;
 ws.on('message',async(raw,binary)=>{if(binary){ws.close(1003);return;}const current=session(req);if(!current||current.key!==s.key){ws.close(1008,'session expired');return;}let v;try{v=JSON.parse(raw.toString());}catch{return;}if(!v||typeof v!=='object')return;
 if(v.type==='ping'){if(typeof v.id!=='string'||v.id.length>80||Date.now()-lastPing<500)return;lastPing=Date.now();history.at=Date.now();refresh(s);send(ws,{event:'pong',id:v.id,serverTime:Date.now()});return;}
 if(v.type!=='request'||typeof v.id!=='string'||v.id.length>80||!paths.has(v.path)||pending>=12)return;
 if(seen.has(v.id)){const prev=seen.get(v.id);if(prev)send(ws,prev);return;}
 history.at=Date.now();seen.set(v.id,null);if(seen.size>256)seen.delete(seen.keys().next().value);pending++;
 const data=v.data,method=data===undefined?'GET':'POST';const fake=Readable.from(method==='POST'?[Buffer.from(JSON.stringify(data))]:[]);Object.assign(fake,{url:'/api/'+v.path,method,headers:{...req.headers,'content-type':'application/json'},socket:req.socket});
 let status=200;const respond={headersSent:false,writableEnded:false,setHeader(){},writeHead(code){status=code;this.headersSent=true;},end(body){if(this.writableEnded)return;this.writableEnded=true;pending--;let result;try{result=JSON.parse(body);}catch{result={message:'Invalid response'};}const out={event:'response',id:v.id,status,data:result};seen.set(v.id,out);send(ws,out);}};
 try{await handler(fake,respond);}catch{respond.writeHead(500);respond.end(JSON.stringify({message:'Request failed'}));}
 });
 ws.on('close',()=>disconnect(s,peer));
 });
 const timer=setInterval(()=>{for(const [key,h] of histories)if(Date.now()-h.at>120000)histories.delete(key);for(const ws of wss.clients){if(!ws.isAlive){ws.terminate();continue;}ws.isAlive=false;ws.ping();}},15000);timer.unref();
 return ()=>{clearInterval(timer);for(const ws of wss.clients)ws.terminate();wss.close();};
}
