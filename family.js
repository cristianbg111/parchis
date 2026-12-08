/* V1.18: public family matchmaking. Every operation runs inside a room transaction. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./engine.js'));else root.PipiFamily=factory(root.PipiEngine);})(this,function(E){'use strict';
var GRACE=120000,TTL=120000,CODES='23456789'.split('').map(function(c){return 'FAMLYMEET22'+c;});
function isCode(c){return CODES.indexOf(c)>=0;}
function copy(r){return JSON.parse(JSON.stringify(r));}
function fresh(r,id,t){var p=r.players[id];return !!p&&!p.bot&&typeof p.familySeen==='number'&&t-p.familySeen<TTL;}
function active(r,t){return E.ordered(r).filter(function(id){return fresh(r,id,t);});}
function make(id,name,t){var r=E.create(id,name,t);r.family=true;r.familyActiveAt=t;r.players[id].familySeen=t;return r;}
function prune(r,t,keep){if(r.status!=='lobby')return r;var out=copy(r),changed=false;E.ordered(out).forEach(function(id){if(id!==keep&&!out.players[id].bot&&!fresh(out,id,t)){delete out.players[id];changed=true;}});if(!out.players[out.host])out.host=E.ordered(out)[0]||'';if(changed){out.rev++;out.updatedAt=t;}return out;}
function join(old,id,name,t){if(!old)return make(id,name,t);if(old.family!==true)return; if(t-old.familyActiveAt>=TTL)return make(id,name,t);if(old.status!=='lobby')return;var r=prune(old,t,id);if(!E.ordered(r).length)return; if(!r.players[id]){if(E.ordered(r).length>=4)return;r=E.apply(r,id,{type:'join',name:name},t,1);}else{r=copy(r);if(r.players[id].name!==name){r.players[id].name=name;r.rev++;}}r.players[id].familySeen=t;r.familyActiveAt=t;return r;}
function heartbeat(old,id,t){if(!old||old.family!==true||!old.players[id]||old.players[id].bot||old.players[id].departed)return;var r=prune(old,t,id);r=copy(r);r.players[id].familySeen=t;r.familyActiveAt=t;return r;}
function leave(old,id,t){if(!old||!old.players[id]||old.family!==true)return;if(old.status!=='lobby')return;var r=prune(old,t,id);if(E.ordered(r).length===1)return null;r=E.apply(r,id,{type:'leave'},t,1);r.familyActiveAt=t;return r;}
function action(old,id,a,t,d,present,missingSince){
 present=present||{};missingSince=missingSince||{};
 if(a.type==='depart'){var successor=E.ordered(old).filter(function(x){return x!==id&&!old.players[x].bot&&!old.players[x].departed&&present[x];})[0];a=Object.assign({},a,{successor:successor||''});}
 if(a.type==='replaceAbsent'){
  var p=old.players[a.target];
  if(!p||p.bot||a.target===id)throw Error('El jugador ya no está disponible.');
  if(!p.departed&&(present[a.target]||typeof missingSince[a.target]!=='number'||t-missingSince[a.target]<GRACE))throw Error('El jugador todavía puede reconectarse.');
  a=Object.assign({},a,{confirmAbsent:true});
 }
 if(old.family!==true)return E.apply(old,id,a,t,d);if(!old.players[id])throw Error('Ya no perteneces a esta sala.');if(a.type==='start'){var ids=E.ordered(old);if(ids.length<2||ids.some(function(x){return !old.players[x].bot&&(!fresh(old,x,t)||!present[x]);}))throw Error('Esperando a que todos los jugadores estén conectados.');}var r=E.apply(old,id,a,t,d);if(r!==old){r.familyActiveAt=t;r.players[id].familySeen=t;}return r;}
return {GRACE:GRACE,TTL:TTL,CODES:CODES,isCode:isCode,active:active,join:join,heartbeat:heartbeat,leave:leave,action:action};});
