import fs from 'node:fs';
import {calendar} from './season27.mjs';
const root='https://triathlon.org/events/';
const file='source_data/starts.json';
const starts=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):{};
const today=new Date().toISOString().slice(0,10);
const cities={ABU:'abu-dhabi',SAM:'samarkand',YOK:'yokohama',ROM:'rome',QUI:'quiberon',LON:'london',WEI:'weihai',TAU:'tauranga',HAM:'hamburg',DOH:'doha',LAN:'lanzarote',SAN:'sanya',DUB:'dubai',TAR:'tarragona',MAN:'manama',MEL:'melilla',BEI:'beijing',HUA:'huatulco',TIS:'tiszaujvaros',LAX:'los-angeles',MUN:'munich',GDY:'gdynia',RIO:'rio-de-janeiro',IQU:'iquique',KAR:'karlovy-vary',CAL:'california',CHI:'chiba',POR:'porto-cervo',CHE:'chengdu',TON:'tongyeong',SPP:'san-pedro',AUC:'auckland',MIY:'miyazaki',JED:'jeddah',HKG:'hong-kong',GCO:'gold-coast',SIN:'singapore',JEM:'jeddah',JEW:'jeddah',RIV:'french-riviera',SFO:'san-francisco',VAN:'vancouver',MAR:'marbella',QAT:'qatar',STG:'st-george',SOM:'samorin',WAR:'warsaw'};
function slug(r){
 if(r.type==='challenge')return;
 const city=cities[r.abbr];
 if(!city)return;
 return '2027-'+(r.id.startsWith('t100')?'t100':'t50')+'-'+city+'-'+(r.type.endsWith('cup')?'cup':'world-championship');
}
async function api(path){
 const r=await fetch(root+'api/'+path,{signal:AbortSignal.timeout(15000)});
 if(!r.ok)throw Error(String(r.status));
 return r.json();
}
async function load(r,slug){
 const {event:e}=await api('event/'+slug);
 if(e.slug!==slug||!e.id||e.finish_date<r.date.slice(0,10)||e.start_date>(r.date.includes('/')?r.date.slice(0,8)+r.date.slice(-2):r.date))throw Error('Fecha o sede distinta');
 const {data:programs,status}=await api('programs/'+e.id);
 if(programs===null&&status==='success')return;
 if(!Array.isArray(programs))throw Error('Formato de programas');
 for(const g of ['men','women']){
  if(r.gender!=='both'&&r.gender!==g)continue;
  const progs=programs.filter(p=>p.event_id===e.id&&p.prog_name.toLowerCase()==='elite '+g&&!p.team);
  if(progs.length!==1)continue;
  const id=progs[0].prog_id,key=r.id+':'+g;
  const {data}=await api('startlist/'+e.id+'/'+id);
  if(data.team||!Array.isArray(data.entries))throw Error('Lista no reconocida');
  const rows=data.entries.map(a=>{
   if(a.program_id!==id||!a.athlete_id||!a.athlete_full_name||!/^[A-Z]{3}$/.test(a.athlete_noc))throw Error('Entrada no válida');
   return {id:String(a.athlete_id),name:a.athlete_full_name,noc:a.athlete_noc,bib:a.start_num||null};
  });
  if(new Set(rows.map(a=>a.id)).size!==rows.length)throw Error('Duplicados');
  starts[key]={date:today,url:root+slug+'/start-lists',program:id,rows};
  console.log(key,rows.length);
 }
}
// Only link PRO documents that match a single venue, year and distance.
// No inference of names, bibs or sex from filenames.
async function iron(){
 const page='https://www.ironman.com/community/pro-athletes';
 const res=await fetch(page,{signal:AbortSignal.timeout(18000)});
 if(!res.ok)throw Error('IRONMAN '+res.status);
 const panel=(await res.text()).match(/>\s*PRO Start Lists\s*<\/button>([\s\S]*?)<h[23]\b/i)?.[1];
 if(!panel)throw Error('Revisar bloque de listas IRONMAN');
 const docs=[...panel.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/ig)].map(m=>{
  const u=new URL(m[1].replaceAll('&amp;','&'),page);
  return {url:u.href,text:(m[2].replace(/<[^>]+>/g,' ')+' '+u.pathname).toLowerCase().replace(/[^a-z0-9]/g,''),safe:u.protocol==='https:'&&/(^|\.)ironman\.com$/.test(u.hostname)};
 });
 for(const r of calendar.ironman){
  if(r.date<today)continue;
  const venue=r.source.split('/').pop().replace(/^im(703)?-/,'').replaceAll('-','');
  const hits=docs.filter(d=>d.safe&&d.text.includes('2027')&&d.text.includes(venue)&&d.text.includes('703')===['half','final70'].includes(r.type));
  if(hits.length!==1)continue;
  for(const g of ['men','women']){
   if(r.gender!=='both'&&r.gender!==g)continue;
   starts[r.id+':'+g]={document:hits[0].url,date:today};
  }
 }
}
if(process.argv.includes('--test')){
 await load({id:'test',date:'2026-07-11/12',gender:'both'},'2026-wtcs-hamburg');
 if(!starts['test:men'].rows.length||!starts['test:women'].rows.length)throw Error('Falta lista de control');
}else{
 try{await iron()}catch(e){console.warn(e.message);process.exitCode=1}
 for(const r of [...calendar.olympic,...calendar.t100]){
  const days=(Date.parse(r.date.slice(0,10))-Date.parse(today))/86400000;
  if(days< -2||!slug(r)||days>100&&!process.argv.includes('--all'))continue;
  try{await load(r,slug(r))}
  catch(e){
   console.warn(r.id,e.message);
   if(e.message!=='404'||Object.keys(starts).some(k=>k.startsWith(r.id+':')))process.exitCode=1;
  }
 }
 fs.writeFileSync(file,JSON.stringify(starts,null,2)+'\n');
}
