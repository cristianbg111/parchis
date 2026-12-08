/* Parchís PepiPimpi: ámbito limitado al repositorio, caché versionada. */
var CACHE='pipipepi-v1.29';
var BASE=self.registration.scope;
var CORE=['index.html','experience.js?v=1.29','style.css?v=1.29','engine.js?v=1.29','app.js?v=1.29','family.js?v=1.29','qr.js?v=1.29','firebase-config.js?v=1.29'];
var OPTIONAL=['manifest.webmanifest','icon.svg','icon-192.png','icon-512.png','awake.mp4','awake.webm'];
function url(p){return new URL(p,BASE).href;}
self.addEventListener('install',function(e){e.waitUntil(caches.open(CACHE).then(function(c){return c.addAll(CORE.map(function(p){return new Request(url(p),{cache:'reload'});})).then(function(){return Promise.all(OPTIONAL.map(function(p){return c.add(new Request(url(p),{cache:'reload'})).catch(function(err){console.warn('Parchís: recurso opcional',p,err);});}));});}).then(function(){return self.skipWaiting();}));});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k.indexOf('pipipepi-')===0&&k!==CACHE;}).map(function(k){return caches.delete(k);}));}).then(function(){return self.clients.claim();}));});
self.addEventListener('fetch',function(e){var req=e.request;if(req.method!=='GET'||req.url.indexOf(BASE)!==0)return;if(req.headers.has('range'))return;var u=new URL(req.url);var nav=req.mode==='navigate';var known=CORE.concat(OPTIONAL).some(function(p){return url(p)===u.href;});if(!nav&&!known)return;e.respondWith(caches.open(CACHE).then(function(c){return fetch(req,{cache:'no-cache'}).then(function(r){if(r.ok&&known){var copy=r.clone();c.put(req,copy).catch(function(){});}return r;}).catch(function(){return c.match(nav?url('index.html'):req).then(function(r){return r||Response.error();});});}));});
