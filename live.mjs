import fs from 'node:fs';
import {calendar} from './season27.mjs';
import {splits,ironStandings,ironResults,markIronCounted,slug,tables,rows,columns,clean,numeric,key} from './import_series_results.mjs';
const [, ,mode,id,date]=process.argv;
if(mode!=='live'||!calendar[id]||!/^2027-\d\d-\d\d$/.test(date))throw Error('Temporada no válida');
const file='source_data/live_2027.json';
const current=JSON.parse(fs.readFileSync(file));
const archive=JSON.parse(fs.readFileSync('triathlon_2026_data.json')).series;
const prior=current[id]||(id==='olympic'?archive.olympic:{men:[],women:[]});
const genders=['men','women'];
const known=Object.values(archive).flatMap(s=>genders.flatMap(g=>s[g]));
const noc=new Map(known.filter(a=>a.country2).map(a=>[a.country2,a.country]));
const due=calendar[id].filter(r=>r.date.slice(0,10)<=date);
const next={updated:prior.updated||prior.meta?.updated||'',men:[],women:[]};
async function download(url){
 let r;
 try{r=await fetch(url,{signal:AbortSignal.timeout(20000)})}
 catch(error){if(error.name!=='TimeoutError')throw error;r=await fetch(url,{signal:AbortSignal.timeout(30000)})}
 if(!r.ok)throw Error(url+' '+r.status);
 return r.text();
}
async function t100(){
 const root='https://stats.protriathletes.org';
 const events=await download(root+'/t100/results');
 const urls=[...new Set([...events.matchAll(/href="(\/race\/[a-z0-9-]+\/2027\/results)"/gi)].map(m=>m[1]))];
 if(!urls.length)throw Error('PTO aún no publica resultados T100 2027 reconocibles');
 const aliases={SIN:'singapore',JEM:'jeddah',JEW:'jeddah',RIV:'frenchriviera',SFO:'sanfrancisco',QAT:'qatar',WAR:'warsaw',SOM:'samorin',MTL:'montreal'};
 const matches=(r,str)=>key(str).includes(aliases[r.abbr]||key(r.city));
 for(const g of genders){
  const grid=tables(await download(root+'/t100/points/'+g)).find(t=>t.startsWith('<table class="t100-points-grid--desktop"'));
  if(!grid)throw Error('Revisar esquema PTO');
  const [header,...body]=rows(grid);
  const defs=columns(header).slice(1,-1).map(c=>calendar.t100.find(r=>(r.gender==='both'||r.gender===g)&&matches(r,clean(c[3]))));
  const results=new Map();
  for(const r of defs.filter(r=>due.includes(r))){
    const links=urls.filter(u=>matches(r,u));
    if(links.length!==1)continue;
    const url=root+links[0];
    const html=await download(url);
    const raceTables=tables(html).filter(t=>t.startsWith('<table class="table race-results"'));
    for(const table of raceTables)for(const row of rows(table)){
      const c=columns(row).map(m=>clean(m[3]));
      const profile=row.match(/href="(\/athlete\/[^"]+)"/)?.[1];
      if(!profile)continue;
      results.set(r.id+key(c[1]),{profile:root+profile,country2:row.match(/flag-icon-([a-z]{2})\b/)?.[1].toUpperCase(),raceId:r.id,event:r.name,eventUrl:url,position:c[0],time:c[7],...splits(c)});
    }
  }
  for(const row of body){
    const c=columns(row);
    const names=[...c[0][3].matchAll(/<span>([^<]+)<\/span>/g)].map(m=>clean(m[1]));
    const position=numeric(names.shift()||'');
    if(!position)throw Error('Puesto PTO no reconocido');
    const name=names.join(' '),total=numeric(clean(c.at(-1)[3]));
    const list=[];
    for(const [i,cell] of c.slice(1,-1).entries()){
     const raw=clean(cell[3]),points=numeric(raw),r=defs[i];
     const result=r&&results.get(r.id+key(name));
     if(!result&&!raw)continue;
     if(!result||raw&&points===null)throw Error('Revisar clasificación PTO: '+name);
     list.push({...result,points:points??0,counted:/\bqualifying\b/.test(cell[2])});
     if(r.date.slice(0,10)>next.updated)next.updated=r.date.slice(0,10);
    }
    const a=list[0];
    if(!a||total===null)throw Error('No hay total o desglose PTO confirmado');
    next[g].push({position,name,total,profile:a.profile,country2:a.country2,country:noc.get(a.country2)||a.country2,results:list});
  }
 }
}
const wt=async path=>JSON.parse(await download('https://triathlon.org/api/rankings/'+path));
function oldStamp(g){return prior[g].reduce((d,a)=>a.results.reduce((x,r)=>r.date>x?r.date:x,d),'')}
async function world(){
 for(const g of genders){
  const n=(id==='olympic'?11:15)+(g==='men'?0:1);
  const meta=await wt(n);
  if(meta.rankingId!==n||meta.rows.length!==meta.total)throw Error('Ranking incompleto');
  const stamp=meta.published.slice(0,10);
  if(stamp<'2027'){
    if(prior[g].length&&id==='wtcs')throw Error('Año incorrecto');
    next[g]=prior[g];continue;
  }
  if(stamp>date||stamp<(prior.updated||'')&&oldStamp(g)>stamp)throw Error('Fecha futura');
  if(stamp>next.updated)next.updated=stamp;
  const before=new Map(prior[g].map(a=>[Number(a.profile.match(/profile\/(\d+)/)?.[1]),a]));
  for(const a of meta.rows){
   const old=before.get(a.athleteId);
   let results=old?.results;
   if(!old||old.total!==a.points||old.totalEvents!==a.totalEvents||stamp!==(prior.updated||prior.meta?.updated)){
    const detail=await wt(n+'/breakdown/'+a.athleteId);
    if(detail.published!==meta.published||detail.athleteId!==a.athleteId)throw Error('Desglose desfasado');
    results=detail.events.map(e=>{
      let raceId;
      if(e.date.startsWith('2026')&&id==='olympic'){
        raceId=archive.olympic.races.find(r=>r.name===e.title||'2026 '+r.name===e.title)?.id;
      }else if(e.date.startsWith('2027')){
        const match=due.filter(r=>r.country===e.countryNoc&&Math.abs(Date.parse(r.date.slice(0,10))-Date.parse(e.date))<=2*86400000);
        raceId=match.length===1?match[0].id:'event-'+e.eventId;
      }
      if(!raceId)throw Error('Revisar evento '+e.title);
      return {raceId,eventId:e.eventId,event:e.title,date:e.date,city:e.venue,country:e.countryNoc,position:String(e.position??e.totalTime),time:e.totalTime,
        points:e.points,counted:e.counted,eventUrl:e.resultsUrl};
    });
    for(const r of old?.results||[])if(!r.points&&!results.some(x=>x.raceId===r.raceId))results.push(r);
   }
   next[g].push({position:a.rank,name:a.name,profile:'https://triathlon.org/athletes/profile/'+a.athleteId+'/'+a.slug,
    country:a.noc,country2:known.find(x=>x.country===a.noc)?.country2,yob:a.yob,total:a.points,totalEvents:a.totalEvents,results});
  }
 }
}
async function iron(){
 const raceTables=[];
 for(const r of due){
   const html=await download(r.source+'/results');
   if(!html.includes('2027')||!html.includes('<table class="cols-7">'))continue;
   const result=ironResults(html,{event:r.name,eventUrl:r.source,raceId:r.id,date:r.date,gender:r.gender,
      type:['full','final'].includes(r.type)?'IRONMAN':'IRONMAN 70.3'});
   raceTables.push({r,result});
 }
 if(!raceTables.length)throw Error('Sin resultados IRONMAN verificables');
 const seen={men:new Set(),women:new Set()};
 for(let i=0;i<60;i++){
  const html=await download('https://www.ironman.com/proseries/standings/2027'+(i?'?page='+i:''));
  if(!html.includes('/standings/2027'))throw Error('Revisar año IRONMAN');
  for(const g of genders)for(const a of ironStandings(html,g)){
   const k=slug(a.profile);
   if(seen[g].has(k))throw Error('Paginación repetida');
   seen[g].add(k);
   const results=markIronCounted(raceTables.map(x=>x.result[g].get(k)).filter(Boolean),prior[g].find(x=>x.profile===a.profile));
   if(!results.length)throw Error('Falta desglose de '+a.name);
   for(const r of results){
    r.position=r.position.replace(/(st|nd|rd|th)$/i,'');
    if(r.date>next.updated)next.updated=r.date;
   }
   next[g].push({...a,country:noc.get(a.country2)||a.country2,results});
  }
  if(!html.includes('href="?page='+(i+1)+'"'))break;
  if(i===59)throw Error('Paginación excesiva');
 }
}
if(!due.length&&id!=='olympic')process.exit(0);
if(id==='wtcs'||id==='olympic')await world();
else if(id==='ironman')await iron();
else await t100();
if(next.updated.startsWith('2027')){
 for(const g of genders)if(next[g].length<prior[g].length)throw Error('Pérdida de filas '+g);
 current[id]=next;
 fs.writeFileSync(file,JSON.stringify(current,null,2)+'\n');
}
