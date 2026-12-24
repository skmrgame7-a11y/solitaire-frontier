const VERSION='0.6.3',PREFIX='solitaire-frontier-',CACHE=PREFIX+VERSION
const ASSETS=['index.html','sfx.js','klondike.js','spider.js','freecell.js','deals.js','generator.js','search.js','manifest.webmanifest','icon-192.png','icon-512.png','version.json']
const url=name=>new URL(name,self.registration.scope).href
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const c=await caches.open(CACHE)
 await c.addAll(ASSETS.map(name=>new Request(url(name),{cache:'reload'})))
 const html=await (await c.match(url('index.html'))).text()
 const meta=await (await c.match(url('version.json'))).json()
 if(!html.includes("const VERSION='"+VERSION+"'")||meta.version!==VERSION)throw Error('release mismatch')
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith(PREFIX)&&name!==CACHE)await caches.delete(name)
 await self.clients.claim()
})()))
self.addEventListener('message',e=>{if(e.data==='version')e.ports[0]?.postMessage(VERSION)})
self.addEventListener('fetch',e=>{
 const r=e.request
 if(r.method!=='GET'||!r.url.startsWith(self.registration.scope))return
 const path=new URL(r.url);path.search='';path.hash=''
 const name=path.href.slice(self.registration.scope.length)||'index.html'
 if(!ASSETS.includes(name))return
 e.respondWith((async()=>await (await caches.open(CACHE)).match(url(name))||fetch(r))())
})
