import fs from 'node:fs';
import assert from 'node:assert/strict';
import {allocate,zone} from './allocation.mjs';
const d=JSON.parse(fs.readFileSync('triathlon_2026_data.json'));
const {coverage,spain,starts}=d;
for(const s of [d.series.olympic,d.next.olympic])for(const g of ['men','women']){
 const pool=coverage.world[g].rows;
 assert(pool.length>=160&&pool.every(a=>zone(a.noc)&&a.rank<=160));
 for(const opts of [{},{champion:'ESP',invites:['unused','unused'],games:{'África':'unused','Europa':'unused'}},{champion:'USA',invites:[pool[0].id,pool[0].id]}]){
  const {routes,counts,cap,pending,teamEligible}=allocate(s,coverage,g,opts);
  assert.equal(routes.reduce((n,x)=>n+x.n,0),55);
  assert.equal(Object.values(counts).reduce((a,b)=>a+b,pending),55);
  assert(Object.keys(counts).every(c=>counts[c]<=cap(c)));
  assert.equal(routes.filter(r=>r.route==='Individual').length,21);
  const teams=routes.filter(r=>r.n===2&&r.noc);
  assert.equal(teams.length,new Set(teams.map(r=>r.noc)).size);
  assert(teams.every(r=>teamEligible(r.noc)));
  for(const r of routes.filter(r=>r.route.includes(' · ')&&/^(Juegos|Mundial)/.test(r.route)&&r.noc&&!r.route.includes('→'))){
   assert.equal(zone(r.noc),r.route.split(' · ')[1]);
   assert.equal(counts[r.noc],1);
  }
  for(const r of routes.filter(r=>r.route==='Individual'&&teams.some(t=>t.noc===r.noc))){
   assert(!s[g].filter(a=>a.country===r.noc).slice(0,2).some(a=>r.detail.startsWith('#'+a.position+' ')));
  }
 }
}
const cities=Object.values(spain.regions).flat();
assert.equal(cities.length,new Set(cities).size);
const events=new Set();
for(const [date,tags,city,title,key,distance] of spain.events){
 assert(cities.includes(city),'Revisar comunidad: '+city);
 assert.equal(tags.includes('D'),['MD','LD','MD+LD'].includes(distance));
 const id=[date,city,title].join(':');
 assert(!events.has(id),'Evento duplicado: '+id);
 events.add(id);
 assert(Number.isFinite(Date.parse(date.slice(0,10)))&&/^[NLDPI]+$/.test(tags)&&city&&title&&spain.sources[key].startsWith('https://'));
}
for(const [key,cut] of Object.entries(starts)){
 const [id,g]=key.split(':');
 assert(Object.values(d.next).some(s=>s.races.some(r=>r.id===id&&[g,'both'].includes(r.gender))));
 if(cut.document)assert.equal(new URL(cut.document).protocol,'https:');
 else{
  assert(cut.url.startsWith('https://triathlon.org/events/'));
  assert.equal(new Set(cut.rows.map(a=>a.id)).size,cut.rows.length);
 }
}
console.log('LA28 · 55 plazas por categoría, límites y continentes; España y listas verificadas');
