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
data.world??={};
for(const [g,id] of [['men',13],['women',14]]){
 try{
  const j=await (await get('https://triathlon.org/api/rankings/'+id)).json();
  const updated=j.published.slice(0,10);
  if(j.rankingId!==id||j.rows.length!==j.total||updated<(data.world[g]?.updated||''))throw Error('Fecha o paginación');
  const rows=j.rows.filter(a=>a.rank<=160).map(({rank,athleteId,name,yob,noc},i)=>{
   if(!Number.isInteger(rank)||rank<1||rank>i+1||!athleteId||!name||!/^[A-Z]{3}$/.test(noc))throw Error('Registro mundial incorrecto');
   return {rank,id:String(athleteId),name,yob,noc};
  });
  if(rows.length<160||new Set(rows.map(a=>a.id)).size!==rows.length)throw Error('Corte mundial incompleto');
  data.world[g]={updated,rows};
  console.log('World Ranking',g,rows.length,updated);
 }catch(e){console.error(g,e.message);errors++}
}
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
// Resultados íntegros por orden de llegada. No depender de quién puntúa en el ranking.
data.games??={};
for(const [g,id] of [['men',677343],['women',677344]]){
 if(data.games[g]&&!process.argv.includes('--all'))continue;
 try{
  const {data:a}=await (await get('https://triathlon.org/events/api/results/195355/'+id)).json();
  if(a.prog_id!==id||a.event_id!==195355||a.prog_name.toLowerCase()!=='elite '+g)throw Error('Programa de Aichi incorrecto');
  const rows=a.results.filter(r=>Number(r.position)>0).map(r=>({rank:Number(r.position),id:String(r.athlete_id),noc:r.athlete_noc,name:r.athlete_full_name})).sort((a,b)=>a.rank-b.rank);
  if(rows.length<12||rows[0].rank!==1||rows.some(r=>!r.name||!r.noc))throw Error('Revisar llegadas de Aichi');
  data.games[g]={rows,url:'https://triathlon.org/events/20th-asian-games-and-aichi-nagoya-2026/results?program='+id};
  console.log('Aichi',g,rows.length);
 }catch(e){console.error(e.message);errors++}
}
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
