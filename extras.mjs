import fs from 'node:fs';
import {calendar} from './season27.mjs';
const file='source_data/coverage.json';
const data=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):{broadcasts:{}};
async function get(url){
 const r=await fetch(url,{signal:AbortSignal.timeout(18000)});
 if(!r.ok)throw Error(url+' '+r.status);
 return r;
}
let errors=0;
try{
 const j=await (await get('https://triathlon.org/api/rankings/64')).json();
 const updated=j.published.slice(0,10);
 if(j.rankingId!==64||j.rows.length!==j.total||j.total<(data.relay?.rows.length||45)||updated<(data.relay?.updated||''))throw Error('Relevos: comprobar fecha y paginación');
 const rows=j.rows.map(({rank,noc,points,totalEvents},i)=>{
   if(rank<1||!Number.isInteger(rank)||!Number.isFinite(points)||!/^[A-Z]{3}$/.test(noc)||i&&rank<j.rows[i-1].rank)throw Error('Relevo no válido');
   return {rank,noc,points,totalEvents};
 });
 if(new Set(rows.map(r=>r.noc)).size!==rows.length)throw Error('Relevos duplicados');
 data.relay={updated,rows};
 console.log('Relevos LA28:',rows.length,updated);
}catch(e){console.error(e.message);errors++}
const today=new Date().toISOString().slice(0,10);
const upcoming=calendar.ironman.filter(r=>r.date>=today);
for(const r of upcoming.slice(0,process.argv.includes('--all')?upcoming.length:3)){
 try{
  const html=await (await get(r.source)).text();
  const stamp=html.match(/<strong>TUNE IN<\/strong>\s+from\s+<strong><time[^>]*datetime="([^"]+)"/i)?.[1];
  if(stamp?.startsWith(r.date)&&Number.isFinite(Date.parse(stamp)))data.broadcasts[r.id]=stamp;
  else console.log('Sin horario confirmado:',r.id);
 }catch(e){console.error(r.id,e.message);errors++}
}
console.log('Horarios:',Object.keys(data.broadcasts).length);
if(data.relay)fs.writeFileSync(file,JSON.stringify(data,null,2)+'\n');
if(errors)process.exitCode=1;
