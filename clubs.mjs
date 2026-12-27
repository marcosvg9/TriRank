import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';

// FETRI Live: same public sources as /leagues and the /ch results tabs.
const root='https://fetri-datos.conersys.eu/';
const files={2026:'source_data/leagues_2026.json',2027:'source_data/leagues_2027.json'};
const base='rfep:data/';
export const events={
 2026:{triatlon:[2471,2472],duatlon:[2462,2463]},
 2027:{triatlon:[2648,2647],duatlon:[2627,2628]}
};
const begins={2026:{triatlon:'05-30',duatlon:'04-11'},2027:{triatlon:'04-17',duatlon:'03-13'}};
const sports=['triatlon','duatlon'],genders=['men','women'];
const norm=x=>x.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
async function get(path){
 const r=await fetch(root+encodeURIComponent(path),{signal:AbortSignal.timeout(24000)});
 if(!r.ok)throw Error(path+' · HTTP '+r.status);
 const raw=Buffer.from(await r.arrayBuffer());
 return JSON.parse((raw[0]===31?gunzipSync(raw):raw).toString('utf8'));
}
const clubCode=x=>String(x||'').trim();
const name=x=>x.trim().replace(/\s+/g,' ');
const number=x=>Number.isFinite(x)&&x>=0;
const keyOf=(sport,g,div)=>[sport,g,div].join(':');

// Preserve the federation's order and net standings at each round, including ties.
export function readLeague(league,year){
 const title=norm(league.Name);
 const sport=title.includes('duatlon')?'duatlon':title.includes('triatlon')?'triatlon':null;
 const tables={};
 if(league.Season!==year||!sport||title.includes('talent'))return tables;
 const rounds=league.Rounds.filter(x=>x.HasData!==false&&x.AccumulatedJson&&x.ExcelJson).sort((a,b)=>a.RoundNumber-b.RoundNumber);
 for(const [i,r] of rounds.entries()){
  assert(r.RoundNumber===i+1&&i<7&&r.LeagueId===league.Id,'Jornada incompleta o duplicada');
  const current=JSON.parse(r.ExcelJson),acc=JSON.parse(r.AccumulatedJson);
  for(const [label,rows] of Object.entries(acc)){
   const m=label.trim().match(/^([123])([MF])\s*(\d{4})$/i);
   assert(m&&Number(m[3])===year,'Formato de división desconocido: '+label);
   const div=+m[1],g=m[2].toUpperCase()==='M'?'men':'women',key=keyOf(sport,g,div);
   const table=tables[key]??={official:true,rounds:0,rows:[]};
   assert.equal(table.rounds,i,'Corte fuera de secuencia');
   const roundRows=current[label];
   assert(rows.length>0&&rows.length===roundRows.length);
   for(const a of rows){
    const code=clubCode(a.CodigoClub);
    const raw=roundRows.find(x=>clubCode(x.CodigoClub)===code);
    assert(raw&&code&&Object.values(raw.Pruebas).length===1&&Object.values(raw.Pruebas)[0]===a.RoundScore,'Descuadre de jornada: '+code);
    assert.equal(name(raw.Club),name(a.Club),'Nombre discordante: '+code);
    if(!i)table.rows.push({code,club:name(a.Club),bib:a.Dorsal,points:[],cuts:[]});
    const row=table.rows.find(x=>x.code===code);
    assert(row&&row.points.length===i&&number(a.RoundScore),'Revisar club '+code);
    row.points.push(a.RoundScore);
    row.cuts.push([a.Pos,a.PuntosNetos,a.MenorValor]);
    assert.equal(row.points.reduce((n,x)=>n+x,0),a.Total,code+' · puntos brutos');
   }
   table.rounds++;
   table.updated=r.UploadedAt.slice(0,10);
  }
 }
 return tables;
}

// In third division, the clubs table is shared by the heats; not the order of individuals.
async function thirdEvent(id,j){
 const summary=await get(base+'schsum:'+id);
 assert.equal(String(summary.ChId),String(id));
 const results={};
 for(const g of genders){
  const events=summary.Sch.Data.filter(a=>a.Gender===(g==='men'?'M':'W')&&/3[ªaº.]?\s*divisi|tercera divisi/i.test(a.Description));
  if(!events.length||events.some(a=>summary.Events.find(e=>e.Key===a.Key)?.Status!==110))continue;
  const rows=new Map(),byBib=new Map(),ranks=new Map();
  const urlKeys=[];
  function identify(a){
   const code=clubCode(a.GroupCode),bib=String(a.Bib).replace(/[A-Z]+$/,'');
   assert(code&&bib&&a.GroupDescription,'Club sin identificar');
   assert(!byBib.has(bib)||byBib.get(bib)===code,'Dorsal ambiguo');
   byBib.set(bib,code);
   if(!rows.has(code))rows.set(code,{code,bib,club:name(a.GroupDescription),rank:null});
   return rows.get(code);
  }
  for(const a of events){
   const data=await get(base+'event:'+a.Key);
   assert(data.Status===110&&data.Key===a.Key&&data.Gender===a.Gender);
   urlKeys.push(a.Key);
   for(const r of data.Results){
    const row=identify(r);
    if(j){
     assert(row.rank===null);
     row.rank=Number(r.Rank)>0?Number(r.Rank):r.Result||null;
    }
   }
   if(!j)for(const r of data.PtsCLubs){
    const bib=String(r.Bib);
    assert(!ranks.has(bib)||ranks.get(bib)===+r.Rank,'Orden de series incompatible');
    ranks.set(bib,+r.Rank);
   }
  }
  for(const [bib,rank] of ranks){
   const row=rows.get(byBib.get(bib));
   assert(row&&Number.isInteger(rank)&&rank>0,'Revisar puesto de club');
   row.rank=rank;
  }
  const positions=[...rows.values()].map(r=>r.rank).filter(Number.isInteger).sort((a,b)=>a-b);
  assert(positions.length&&positions.every((p,i)=>p===i+1),'Puestos incompletos');
  results[g]={rows,urlKeys,date:events[0].StartDate.split('/').reverse().join('-')};
 }
 return results;
}
export function thirdTable(first,second){
 const all=new Map([...first.rows,...(second?.rows||[])]);
 const rows=[];
 for(const [code,team] of all){
  const ranks=[first.rows.get(code)?.rank??null];
  if(second)ranks.push(second.rows.get(code)?.rank??null);
  const points=ranks.map((rank,i)=>Number.isInteger(rank)?Math.max(0,16-rank)*(i?4:6):null);
  rows.push({...team,rank:undefined,ranks,points});
 }
 return {official:false,rounds:second?2:1,updated:(second||first).date,keys:[first.urlKeys,second?.urlKeys].filter(Boolean),rows};
}

export function checkTable(table,division){
 const {rounds,rows,official}=table;
 assert(/^20\d\d-\d\d-\d\d$/.test(table.updated));
 assert(Number.isInteger(rounds)&&rounds>=1&&rounds<=(division===3?2:7));
 assert(rows.length>=1&&rows.length<=(division===3?30:15));
 assert.equal(new Set(rows.map(r=>r.code)).size,rows.length);
 for(const row of rows){
  assert(row.club&&row.code&&row.points.length===rounds);
  if(!official){
   assert(row.ranks.every(r=>r===null||Number.isInteger(r)&&r>0||/^(DNS|DNF|DSQ|DQ|NP|NS|LAP|LAPPED)$/.test(r)),'Revisar resultado de '+row.code);
   assert(division===3&&row.ranks.length===rounds);
   assert(row.points.every((p,i)=>Number.isInteger(row.ranks[i])?p===Math.max(0,16-row.ranks[i])*(i===0?6:4):p===null));
   continue;
  }
  assert(row.points.every(number)&&row.cuts.length===rounds);
  let gross=0;
  row.cuts.forEach(([pos,total,drop],i)=>{
   gross+=row.points[i];
   assert(number(total)&&number(drop)&&Number.isInteger(pos)&&gross-drop===total,row.code+' · total oficial');
   if(drop)assert(row.points.slice(0,i+1).includes(drop));
  });
 }
 if(official)for(let i=0;i<rounds;i++){
  const order=rows.map(r=>r.cuts[i]).sort((a,b)=>a[0]-b[0]);
  assert(order.every(([pos,total],j)=>pos===j+1&&(!j||total<=order[j-1][1])),'Revisar el orden FETRI');
 }
}
export function checkUpdate(key,table,prev){
 const division=+key.at(-1);
 checkTable(table,division);
 if(division<3)assert.equal(table.rows.length,15,'Revisar composición: '+key);
 if(prev){
  assert(table.rounds>=prev.rounds&&table.rows.length>=prev.rows.length&&table.updated>=prev.updated,'Retroceso de datos: '+key);
  assert(prev.rows.every(r=>table.rows.some(a=>a.code===r.code)),'Falta un equipo: '+key);
 }
}
async function sync(year){
 const file=files[year];
 const old=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):{};
 const next={...old};
 let errors=0;
 function accept(key,table){
  checkUpdate(key,table,old[key]);
  next[key]=table;
  console.log(key,table.rows.length,'clubes · J'+table.rounds,table.updated);
 }
 function warn(e){console.error('::warning::Ligas '+year+' · '+e.message);errors++}
 try{
  const {Leagues}=await get('f26/ligas');
  assert(Leagues?.length,'Fichero de ligas vacío');
  const received=new Set();
  for(const l of Leagues){
   try{
    for(const [key,table] of Object.entries(readLeague(l,year))){
     assert(!received.has(key),'División duplicada: '+key);
     received.add(key);accept(key,table);
    }
   }catch(e){warn(e)}
  }
  for(const [k,v] of Object.entries(old))if(v.official&&!received.has(k))warn(Error('Falta '+k));
 }catch(e){warn(e)}
 const today=new Date().toISOString().slice(0,10);
 for(const sport of sports){
  if(today<year+'-'+begins[year][sport])continue;
  try{
   const [id1,id2]=events[year][sport],first=await thirdEvent(id1,0);
   let second={};
   if(today>year+'-'+begins[year][sport]){
    try{second=await thirdEvent(id2,1)}catch(e){warn(e)}
   }
   for(const g of genders){
    const key=keyOf(sport,g,3);
    if(next[key]?.official)continue;
    if(first[g])accept(key,thirdTable(first[g],second[g]));
    else if(old[key]||Date.parse(today)-Date.parse(year+'-'+begins[year][sport])>2*86400000)warn(Error('Faltan resultados '+key));
   }
  }catch(e){warn(e)}
 }
 if(year===2026&&Object.keys(next).length!==12)throw Error('Archivo incompleto');
 if(!fs.existsSync(file)||JSON.stringify(next)!==JSON.stringify(old))fs.writeFileSync(file,JSON.stringify(next,null,2)+'\n');
 if(errors)process.exitCode=1;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)await sync(process.argv.includes('--archive')?2026:2027);
