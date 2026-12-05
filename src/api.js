let transport=null;
export function setTransport(value){transport=value;}
export async function httpApi(path,data){const res=await fetch('/api/'+path,{method:data===undefined?'GET':'POST',headers:data===undefined?{}:{'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data),credentials:'same-origin',cache:'no-store'});const result=await res.json();if(!res.ok)throw Object.assign(new Error(result.message||'เกิดข้อผิดพลาด'),{status:res.status});return result;}
export function api(path,data){if(!transport||['login','register','logout','location-off'].includes(path))return httpApi(path,data);return transport.request(path,data);}
