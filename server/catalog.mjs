export const CATALOG=Object.freeze([
 {id:'classic',kind:'skin',name:'Classic',cost:0,color:'#75867d'},
 {id:'jade',kind:'skin',name:'Jade',cost:25,color:'#67c5a0'},
 {id:'carbon',kind:'skin',name:'Carbon',cost:35,color:'#53677c'},
 {id:'amber',kind:'skin',name:'Amber',cost:45,color:'#d5a34c'},
 {id:'none',kind:'sticker',name:'ไม่มีสติกเกอร์',cost:0,glyph:''},
 {id:'star',kind:'sticker',name:'Star',cost:10,glyph:'★'},
 {id:'bolt',kind:'sticker',name:'Bolt',cost:15,glyph:'ϟ'},
 {id:'crest',kind:'sticker',name:'Crest',cost:20,glyph:'◆'},
 {id:'standard',kind:'trim',name:'Standard',cost:0},
 {id:'redot',kind:'trim',name:'Red Dot · ตกแต่ง',cost:15},
 ...[2,3,4,5,6,8].map(n=>({id:'x'+n,kind:'trim',name:'X'+n+' · ตกแต่ง',cost:10+n*5}))
]);
