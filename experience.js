/* V1.22: screen awake while visible; local silent legacy fallback. */
(function(){
'use strict';
var d=document,w=window,lock=null,pending=false,video=null,videoPending=false,active=true,generation=0,lastRequest=0,lastVideo=0;
function visible(){return active&&!d.hidden&&d.visibilityState!=='hidden';}
function ignore(p){if(p&&p.catch)p.catch(function(){});}
function stopVideo(){if(video){try{video.pause();}catch(e){}}}
function release(){generation++;active=false;stopVideo();if(lock){var old=lock;lock=null;try{ignore(old.release());}catch(e){}}}
function getVideo(){if(video)return video;video=d.createElement('video');video.className='awake-video';video.setAttribute('aria-hidden','true');video.setAttribute('tabindex','-1');video.setAttribute('muted','');video.setAttribute('playsinline','');video.setAttribute('webkit-playsinline','');video.setAttribute('disablepictureinpicture','');video.setAttribute('disableremoteplayback','');video.muted=true;video.defaultMuted=true;video.loop=true;video.preload='none';var files=[['awake.mp4','video/mp4'],['awake.webm','video/webm']];files.forEach(function(a){var s=d.createElement('source');s.src=a[0];s.type=a[1];video.appendChild(s);});d.body.appendChild(video);return video;}
function fallback(gesture){if(!visible()||lock||videoPending)return;var t=Date.now();if(!gesture&&t-lastVideo<15000)return;lastVideo=t;var v=getVideo();if(!v.paused&&!v.ended)return;try{var p=v.play();if(p&&p.then){videoPending=true;p.then(function(){videoPending=false;if(!visible()||lock)stopVideo();},function(){videoPending=false;});}}catch(e){videoPending=false;}}
function acquire(gesture){if(!visible()||lock)return;var api=navigator.wakeLock,t=Date.now();if(!api||!api.request){fallback(gesture);return;}if(pending){if(gesture)fallback(true);return;}if(!gesture&&t-lastRequest<15000){fallback(false);return;}lastRequest=t;pending=true;var gen=generation;try{api.request('screen').then(function(l){pending=false;if(!visible()||gen!==generation){ignore(l.release());if(visible()){lastRequest=0;acquire(false);}return;}lock=l;stopVideo();l.addEventListener('release',function(){if(lock!==l)return;lock=null;if(visible())fallback(false);});},function(){pending=false;if(visible())fallback(false);});}catch(e){pending=false;fallback(gesture);}if(gesture&&!lock)fallback(true);}
function resume(){active=true;lastRequest=0;lastVideo=0;acquire(false);}
function onVisibility(){if(d.hidden||d.visibilityState==='hidden')release();else resume();}
d.addEventListener('visibilitychange',onVisibility);w.addEventListener('pagehide',release);w.addEventListener('pageshow',resume);w.addEventListener('focus',function(){if(!d.hidden){active=true;acquire(false);}});
function interaction(){if(visible())acquire(true);}
// Do not consume input or synthesize clicks. A real user gesture unlocks legacy media.
d.addEventListener('click',interaction,true);d.addEventListener('touchend',interaction,true);d.addEventListener('keydown',interaction,true);
w.setInterval(function(){if(visible())acquire(false);},20000);
w.PipiAwake={enable:function(){if(visible())acquire(false);}};
acquire(false);
})();
