import fs from 'node:fs';
import {archive} from './history.mjs';
import {deflateSync,crc32} from 'node:zlib';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
for(const script of ['build_rankings.mjs','qa_rankings.mjs','qa_history.mjs','qa_hub.mjs','qa_clubs.mjs'])execFileSync(process.execPath,[script],{stdio:'inherit'});
archive(JSON.parse(fs.readFileSync('triathlon_2026_data.json')),true);
fs.mkdirSync('dist',{recursive:true});
const write=(name,data)=>fs.writeFileSync('dist/'+name,data);
const html=fs.readFileSync('triathlon_rankings_2026.html','utf8')
  .replace('</head>',`<link rel="manifest" href="./app.webmanifest"><link rel="apple-touch-icon" href="./180.png"><link rel="icon" href="./192.png"></head>`)
  .replace('</body>',`<script>if('serviceWorker' in navigator && location.protocol!=='file:')navigator.serviceWorker.register('./sw.js');</script></body>`);
write('index.html',html);
const icons=[192,512].map(size=>({src:'./'+size+'.png',sizes:size+'x'+size,type:'image/png'}));
write('app.webmanifest',JSON.stringify({name:'TriRank',short_name:'TriRank',lang:'es',start_url:'./',scope:'./',display:'standalone',background_color:'#071b2e',theme_color:'#071b2e',icons}));
const u32=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b};
function chunk(tag,data){
  const payload=Buffer.concat([Buffer.from(tag),data]);
  return Buffer.concat([u32(data.length),payload,u32(crc32(payload))]);
}
for(const n of [180,192,512]){
  const buf=Buffer.alloc(n*(1+n*3));
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const v=y/n,u=x/n+(v-.5)*.33;
    const i=Math.floor((u-.22)/.2);
    const bar=i>=0&&i<3&&u-.22-i*.2<.15&&v>.54-.16*i&&v<.78;
    buf.writeUIntBE(bar?(i?0x34d5ee:0xffffff):0x071b2e,y*(1+n*3)+1+x*3,3);
  }
  write(n+'.png',Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',Buffer.concat([u32(n),u32(n),Buffer.from([8,2,0,0,0])])),
    chunk('IDAT',deflateSync(buf)),chunk('IEND',Buffer.alloc(0))]));
}
const version=createHash('sha256').update(html).digest('hex').slice(0,14);
write('sw.js',`const prefix='trirank:'+self.registration.scope+':', cacheName=prefix+'${version}';
self.oninstall=e=>e.waitUntil((async()=>{
  const cache=await caches.open(cacheName);
  await cache.addAll(['./','./180.png','./192.png','./512.png','./app.webmanifest']);
  await self.skipWaiting();
})());
self.onactivate=e=>e.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==cacheName)await caches.delete(key);
  await self.clients.claim();
})());
self.onfetch=e=>{
  if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
  e.respondWith((async()=>{
    try{const r=await fetch(e.request,{cache:'no-cache'});if(r.ok||r.status<500)return r;}catch{}
    const cache=await caches.open(cacheName);
    return await cache.match(e.request.mode==='navigate'?'./':e.request)||Response.error();
  })());
};`);
