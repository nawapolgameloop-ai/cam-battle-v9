import './toast.css';
// Plain DOM so the message stays visible when the login screen unmounts. textContent only (no HTML injection).
export function toast(type,title,text=''){
 document.querySelector('.cs-toast')?.remove();
 const el=document.createElement('div');el.className='cs-toast '+type;el.setAttribute('role',type==='error'?'alert':'status');
 const icon=document.createElement('i');icon.textContent=type==='error'?'!':'✓';
 const body=document.createElement('div'),b=document.createElement('b'),s=document.createElement('span');
 b.textContent=title;s.textContent=text;body.append(b,s);el.append(icon,body);document.body.append(el);
 el.onclick=()=>el.remove();setTimeout(()=>el.remove(),3500);
}
