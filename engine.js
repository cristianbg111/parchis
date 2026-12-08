/* Parchís PepiPimpi — motor compartido, sin dependencias. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.PipiEngine=factory();})(typeof self!=='undefined'?self:this,function(){
'use strict';
var EMOJIS=['👏','😊','😂','🎉','❤️','👍','🐱','😻','😹','🙀','💣','❄️','🦌','🎅'];
var COLORS=['yellow','green','red','blue'], START=[4,21,38,55], SAFE=[4,11,16,21,28,33,38,45,50,55,62,67], GOAL=71;
function clone(x){return JSON.parse(JSON.stringify(x));}
function fail(x){throw new Error(x);}
function keys(x){return Object.keys(x||{});}
function ordered(r){return keys(r.players).sort(function(a,b){return r.players[a].seat-r.players[b].seat;});}
function team(r,a,b){return a===b||(r.mode==='pairs'&&r.players[a].seat%2===r.players[b].seat%2);}
function count(r){return r.mode==='fast'?2:r.mode==='express'?1:4;}
function pieces(p){return p.pieces||[];}
function stat(p,k,n){p.stats[k]=(p.stats[k]||0)+(n||1);}
function cell(p,v){return v<0||v>=64?null:(START[p.seat]+v)%68;}
function occupied(r,c,exclude,idx){var o=[];ordered(r).forEach(function(id){var p=r.players[id];pieces(p).forEach(function(v,i){if(cell(p,v)===c&&!(id===exclude&&i===idx))o.push({id:id,i:i,at:(p.arrivals||[])[i]||0});});});return o;}
function barrier(o){return o.length>=2&&o[0].id===o[1].id;}
function can(r,id,i,n,exit){var p=r.players[id],v=p.pieces[i];if(v===GOAL)return false;if(v<0){if(!exit)return false;var o=occupied(r,START[p.seat],id,i);return !barrier(o)&&(o.length<2||o.some(function(z){return !team(r,id,z.id);}));}if(v+n>GOAL)return false;for(var j=1;j<=n;j++){var c=cell(p,v+j);if(c===null)continue;var at=occupied(r,c,id,i);if(barrier(at))return false;if(j===n&&at.length>=2)return false;}return true;}
function legal(r){if(r.status!=='play'||r.phase!=='move')return [];var p=r.players[r.turn],id=r.turn, out=[],exit=r.kind==='die'&&r.die===5; if(exit){pieces(p).forEach(function(v,i){if(v<0&&can(r,id,i,r.steps,true))out.push(i);});if(out.length)return out;}pieces(p).forEach(function(v,i){if(v>=0&&can(r,id,i,r.steps,false))out.push(i);});if(r.kind==='die'&&r.die===6){var breaks=out.filter(function(i){var c=cell(p,p.pieces[i]);return c!==null&&occupied(r,c).filter(function(z){return z.id===id;}).length>=2;});if(breaks.length)return breaks;}return out;}
function message(r,t,type){r.event={text:t,type:type||'info',seq:r.rev};}
function deadline(r,now){r.deadline=r.timer?now+r.timer*1000:0;}
function finish(r,now){r.status='done';r.phase='done';r.finishedAt=now;r.deadline=0;r.turn='';message(r,'¡Partida terminada!','win');}
function next(r,now){var ids=ordered(r),at=ids.indexOf(r.turn),rank=r.rank||[];for(var i=1;i<=ids.length;i++){var id=ids[(at+i)%ids.length];if(rank.indexOf(id)<0){r.turn=id;break;}}r.phase='roll';r.kind='die';r.steps=0;r.sixes=0;r.extra=false;r.last=-1;deadline(r,now);}
function settle(r,now){if(r.extra&&(r.rank||[]).indexOf(r.turn)<0){r.phase='roll';r.kind='die';r.steps=0;deadline(r,now);}else next(r,now);}
function offer(r,n,k,now){r.steps=n;r.kind=k;r.phase='move';deadline(r,now);if(!legal(r).length){message(r,r.players[r.turn].name+(k==='die'?' ha sacado un '+r.die+' y':'')+' no tiene movimiento posible'+(k==='die'?'':' para la bonificación')+'.','skip');settle(r,now);}}
function makePlayer(name,seat,bot){return {name:String(name).trim().slice(0,24),seat:seat,bot:!!bot,ready:true};}
function create(id,name,now,opts){if(!String(name).trim())fail('Escribe tu nombre.');opts=opts||{};var r={version:1,layout:'reverse14',sessionOnly:true,creator:id,host:id,status:'lobby',world:'christmas',mode:'classic',timer:0,auto:true,control:'manual',rev:0,round:0,createdAt:now,updatedAt:now,players:{}};r.players[id]=makePlayer(name,0,false);return r;}
function start(r,now){var ids=ordered(r);if(ids.length<2||ids.length>4)fail('Se necesitan entre 2 y 4 jugadores.');if(r.mode==='pairs'&&ids.length!==4)fail('Por parejas se necesitan cuatro jugadores.');ids.forEach(function(id){var p=r.players[id];p.pieces=Array(count(r)).fill(-1);p.arrivals=Array(count(r)).fill(0);p.stats={rolls:0,sixes:0,captures:0,lost:0,home:0};});r.status='play';r.round++;r.rank=[];r.log=[];delete r.lastMove;r.startedAt=now;r.finishedAt=0;r.turn=ids[0];r.phase='roll';r.kind='die';r.steps=0;r.die=0;r.sixes=0;r.last=-1;r.extra=false;deadline(r,now);message(r,'Empieza '+r.players[r.turn].name+'.','start');}
function apply(input,id,a,now,random){var r=clone(input),p=r.players[id];if(!a||typeof a.type!=='string')fail('Acción no válida.');if(a.type==='emoji'){if(!p||!(r.status==='play'||(r.family===true&&r.status==='lobby')))fail('No hay partida en curso.');if(EMOJIS.indexOf(a.emoji)<0)fail('Reacción no válida.');var recent=Array.isArray(r.reactions)?r.reactions.slice():[];if(recent.some(function(x){return x.id===id&&x.round===r.round&&now-x.at<900;}))return input;var seq=Math.max(r.rev,r.reaction&&Number(r.reaction.seq)||0)+1;var reaction={id:id,emoji:a.emoji,seq:seq,at:now,round:r.round};recent.push(reaction);r.reactions=recent.slice(-16);r.reaction=reaction;return r;}if(a.expected!==undefined&&a.expected!==r.rev)fail('La partida ha cambiado. Inténtalo otra vez.');r.rev++;r.updatedAt=now;var ids=ordered(r),target,seat,used;
if(a.type==='join'){if(p)return input;if(r.status!=='lobby'||ids.length>=4)fail('La sala está llena o ya ha empezado.');if(!String(a.name||'').trim())fail('Escribe tu nombre.');used=ids.map(function(x){return r.players[x].seat;});seat=[0,1,2,3].filter(function(x){return used.indexOf(x)<0;})[0];r.players[id]=makePlayer(a.name,seat,false);return r;}
if(!p)fail('No perteneces a esta partida.');
if(p.bot||p.departed)fail('Este jugador ya no participa.');
if(a.type==='depart'||a.type==='replaceAbsent'){
 if(r.status!=='play')fail('No hay partida en curso.');
 if(a.type==='depart'){
  p.departed=true; p.departedAt=now;
  var successor=r.players[a.successor];if(r.host===id&&a.successor!==id&&successor&&!successor.bot&&!successor.departed)r.host=a.successor;
  message(r,p.name+' ha abandonado la partida.','departure');
  return r;
 }
 var absent=r.players[a.target];
 if(!absent||a.target===id||absent.bot||(r.rank||[]).indexOf(a.target)>=0)fail('No se puede sustituir a ese jugador.');
 // The direct transport checks live presence and the grace interval on each retry.
 if(!absent.departed&&a.confirmAbsent!==true)fail('El jugador todavía puede reconectarse.');
 absent.bot=true;absent.replaced=true;delete absent.departed;delete absent.departedAt;
 if(r.host===a.target||r.players[r.host].departed||r.players[r.host].bot)r.host=id;
 message(r,absent.name+' será sustituido por la máquina.','replacement');
 return r;
}
if(a.type==='host'){if(r.host===id)return input;r.host=id;return r;} // presencia comprobada por el transporte
if(a.type==='leave'){if(r.status!=='lobby'&&r.status!=='done')fail('La partida sigue en curso.');if(ids.length===1||r.status==='done')return input;delete r.players[id];if(r.host===id)r.host=ordered(r)[0]||'';return r;}
if(a.type==='world'){if(r.status!=='lobby')fail('El tablero queda fijado al empezar.');if(!r.family&&r.host!==id)fail('Solo puede hacerlo el anfitrión.');if(['classic','christmas','pirate','forest','space'].indexOf(a.world)<0)fail('Tablero no válido.');r.world=a.world;return r;}
if(a.type==='color'){if(r.status!=='lobby')fail('La partida ya empezó.');seat=Number(a.seat);if([0,1,2,3].indexOf(seat)<0||ids.some(function(x){return x!==id&&r.players[x].seat===seat;}))fail('Ese color está ocupado.');p.seat=seat;return r;}
if(a.type==='config'||a.type==='start'||a.type==='rematch'||a.type==='botAdd'||a.type==='botRemove'){if(r.host!==id&&!(r.family===true&&(a.type==='start'||a.type==='rematch')))fail('Solo puede hacerlo el anfitrión.');if(a.type==='rematch'){if(r.status!=='done')fail('La partida sigue activa.');if(r.family){ids.forEach(function(x){if(r.players[x].replaced||r.players[x].departed)delete r.players[x];});if(!r.players[r.host])r.host=id;}else{ids.forEach(function(x){if(r.players[x].departed){r.players[x].bot=true;r.players[x].replaced=true;delete r.players[x].departed;delete r.players[x].departedAt;}});}r.status='lobby';r.phase='lobby';r.world='christmas';return r;}if(r.status!=='lobby')fail('La partida ya empezó.');if(a.type==='config'){if(['classic','fast','express','pairs'].indexOf(a.mode)<0||[0,15,30,60].indexOf(a.timer)<0)fail('Configuración no válida.');if(a.control!==undefined&&['manual','assisted','auto'].indexOf(a.control)<0)fail('Control no válido.');r.mode=a.mode;r.timer=a.timer;r.auto=!!a.auto;r.control=a.control||r.control||'manual';return r;}if(a.type==='start'){start(r,now);return r;}if(a.type==='botAdd'){if(ids.length>=4)fail('No hay plazas.');used=ids.map(function(x){return r.players[x].seat;});seat=[0,1,2,3].filter(function(x){return used.indexOf(x)<0;})[0];r.players['bot'+seat]=makePlayer('Máquina '+COLORS[seat].replace('yellow','amarilla').replace('blue','azul').replace('red','roja').replace('green','verde'),seat,true);return r;}if(a.type==='botRemove'){if(!r.players[a.target]||!r.players[a.target].bot)fail('No es una máquina.');delete r.players[a.target];return r;}}
if(r.status!=='play')fail('No hay partida en curso.');target=r.turn;p=r.players[target];var automatic=a.type==='timeout'||a.type==='bot';if(automatic){if(a.type==='bot'&&(!p.bot||r.host!==id))fail('No es el turno de la máquina.');if(a.type==='timeout'&&(!r.deadline||now<r.deadline))fail('El turno todavía no ha terminado.');if(a.type==='timeout'&&!r.auto){message(r,'Tiempo agotado.','skip');next(r,now);return r;}a={type:r.phase==='roll'?'roll':'move',index:choose(r)};}else if(id!==target)fail('Todavía no es tu turno.');
if(a.type==='roll'){if(r.phase!=='roll')fail('Primero mueve una ficha.');var d=Number(random);if(!Number.isInteger(d)||d<1||d>6)fail('Tirada no válida.');// V1.20: ayuda de salida inicial. Las llegadas conservan el historial incluso tras una captura.
var firstExitHelp=(p.stats.rolls||0)>=5&&pieces(p).every(function(v){return v<0;})&&!(p.arrivals||[]).some(function(v){return v>0;});if(firstExitHelp)d=5;
r.die=d;r.rollSeq=r.rev;stat(p,'rolls');if(d===6){stat(p,'sixes');r.sixes++;}else r.sixes=0;r.extra=d===6;message(r,p.name+' ha sacado un '+d+(firstExitHelp?' (ayuda de salida inicial).':'.'),'roll');if(r.sixes>=3){if(r.last>=0&&p.pieces[r.last]>=0&&p.pieces[r.last]<64){p.pieces[r.last]=-1;stat(p,'lost');}message(r,p.name+' ha sacado tres seises seguidos.','penalty');next(r,now);return r;}offer(r,d===6&&p.pieces.every(function(v){return v>=0;})?7:d,'die',now);return r;}
if(a.type==='move'){if(r.phase!=='move'||legal(r).indexOf(Number(a.index))<0)fail('Esa ficha no se puede mover.');var i=Number(a.index),v=p.pieces[i],dest=v<0?0:v+r.steps,c=cell(p,dest),bonus=0,o=c===null?[]:occupied(r,c,target,i),victim=null;if(c!==null){var enemies=o.filter(function(z){return !team(r,target,z.id);});if(enemies.length&&(SAFE.indexOf(c)<0||(v<0&&o.length>=2))){victim=enemies.sort(function(x,y){return y.at-x.at;})[0];r.players[victim.id].pieces[victim.i]=-1;stat(r.players[victim.id],'lost');stat(p,'captures');bonus=20;}}
p.pieces[i]=dest;p.arrivals[i]=r.rev;r.lastMove={id:target,index:i,from:v,to:dest,seq:r.rev,capture:!!victim,home:dest===GOAL};if(r.kind==='die')r.last=i;message(r,p.name+' ha movido una ficha.','move');if(victim)message(r,'¡'+p.name+' ha comido una ficha! +20','capture');if(dest===GOAL){stat(p,'home');bonus=10;message(r,'¡'+p.name+' ha llegado a meta! +10','home');}
if(p.pieces.every(function(x){return x===GOAL;})){r.rank=r.rank||[];if(r.rank.indexOf(target)<0)r.rank.push(target);if(r.mode==='pairs'){var mates=ids.filter(function(x){return team(r,target,x);});if(mates.every(function(x){return r.rank.indexOf(x)>=0;})){r.rank=mates.concat(ids.filter(function(x){return mates.indexOf(x)<0;}));finish(r,now);return r;}}else if(r.rank.length>=ids.length-1){r.rank=r.rank.concat(ids.filter(function(x){return r.rank.indexOf(x)<0;}));finish(r,now);return r;}message(r,'¡'+p.name+' ha terminado!','home');next(r,now);return r;}
if(bonus)offer(r,bonus,'bonus',now);else settle(r,now);return r;}
fail('Acción no reconocida.');}
function applyLogged(input,id,a,now,random){var r=apply(input,id,a,now,random);if(!r||r===input||a.type==='emoji')return r;var log=Array.isArray(r.log)?r.log.slice():[],entry=null,m=r.lastMove;if(m&&m.seq===r.rev){var p=r.players[m.id];entry={seq:r.rev,type:m.capture?'capture':m.home?'home':'move',text:p.name+(m.capture?' ha comido una ficha. +20':m.home?' ha llegado a meta. +10':m.from<0?' ha sacado la ficha '+(m.index+1)+'.':' ha movido la ficha '+(m.index+1)+' ('+(m.to-m.from)+' casillas).')};}else if(r.event&&r.event.seq===r.rev){entry={seq:r.rev,type:r.event.type,text:r.event.text};}if(entry){log.push(entry);r.log=log.slice(-12);}return r;}
function bridges(r){var out=[];for(var c=0;c<68;c++){var o=occupied(r,c);if(barrier(o))out.push({cell:c,id:o[0].id});}return out;}
function choose(r){var p=r.players[r.turn],ls=legal(r);if(!ls.length)return -1;return ls.sort(function(a,b){function score(i){var v=p.pieces[i],d=v<0?0:v+r.steps,c=cell(p,d),o=c===null?[]:occupied(r,c,r.turn,i);var danger=false;
 if(c!==null&&SAFE.indexOf(c)<0){
  danger=ordered(r).some(function(id){
   if(team(r,r.turn,id))return false;
   var rival=r.players[id];
   return pieces(rival).some(function(progress){
    var from=cell(rival,progress);
    if(from===null)return false;
    var gap=(c-from+68)%68;
    return gap>=1&&gap<=6&&progress+gap<64;
   });
  });
 }
 return (danger?-14:0)+(d===GOAL?100:0)+(o.some(function(z){return !team(r,r.turn,z.id);})&&SAFE.indexOf(c)<0?60:0)+(v<0?35:0)+(SAFE.indexOf(c)>=0?8:0)+d/10;}return score(b)-score(a);})[0];}
return {EMOJIS:EMOJIS,COLORS:COLORS,START:START,SAFE:SAFE,GOAL:GOAL,ordered:ordered,create:create,apply:applyLogged,bridges:bridges,legal:legal,choose:choose,cell:cell,count:count};});
