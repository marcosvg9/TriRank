import fs from 'node:fs/promises';

const API = 'https://triathlon.org/tri-api/v1';
const ROOT = new URL('./', import.meta.url);
const rankingIds = {wtcs:{men:15,women:16},olympic:{men:11,women:12}};
const checked = process.argv[2];
if (!/^\d{4}-\d{2}-\d{2}$/.test(checked || '')) {
  throw new Error('Indica la fecha de consulta: node update_world_after_karlovy.mjs AAAA-MM-DD');
}

const sleep = ms => new Promise(resolve=>setTimeout(resolve,ms));
async function getJson(url, attempts=5){
  let last;
  for(let n=1;n<=attempts;n++){
    try{
      const response=await fetch(url,{signal:AbortSignal.timeout(25000),headers:{accept:'application/json','user-agent':'WTCS-2026-ranking-updater/1.0'}});
      if(!response.ok)throw new Error(`${response.status} ${response.statusText}`);
      const json=await response.json();
      if(json.code!==200)throw new Error(`${json.code}: ${json.detail||json.status}`);
      return json.data;
    }catch(error){last=error;await sleep(300*n)}
  }
  throw new Error(`No se pudo descargar ${url}: ${last}`);
}
async function mapLimit(items,limit,fn){
  const output=new Array(items.length);let next=0;
  async function worker(){for(;;){const i=next++;if(i>=items.length)return;output[i]=await fn(items[i],i)}}
  await Promise.all(Array.from({length:Math.min(limit,items.length)},worker));
  return output;
}
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'');
const athleteId=a=>Number(String(a.profile||a.href||'').match(/profile\/(\d+)/)?.[1])||null;
const num=v=>Number(v)||0;
const round2=v=>Math.round((v+Number.EPSILON)*100)/100;

function officialResult(row,olympic){
  return {
    counted:row.include===true,
    eventId:row.event_id,
    country:row.event_country_noc,
    city:row.event_venue,
    endDate:row.event_finish_date,
    categories:row.event_categories.map(category=>category.cat_name),
    date:row.event_date,
    event:row.event_title,
    eventUrl:`https://triathlon.org/events/${row.event_slug}/results/${row.prog_id}`,
    ...(olympic?{period:Number(row.period)===1?'First':'Second'}:{}),
    points:num(row.points),
    position:String(row.position??row.total_time??'—'),
    time:String(row.total_time||'')
  };
}
function officialAthlete(summary,results,olympic){
  const base={
    country:summary.athlete_noc,
    country2:summary.athlete_noc==='AIN'?'':summary.athlete_country_isoa2,
    name:summary.athlete_full_name,
    position:num(summary.rank),
    profile:summary.athlete_listing.replace('www.triathlon.org','triathlon.org'),
    href:new URL(summary.athlete_listing).pathname,
    total:num(summary.total),
    yob:num(summary.athlete_yob)||null,
    totalEvents:olympic?num(summary.events_total_periods):num(summary.events),
    results
  };
  if(olympic)Object.assign(base,{
    currentEvents:num(summary.events_current_period),
    currentPoints:num(summary.total_current_period),
    previousEvents:num(summary.events_previous_period),
    previousPoints:num(summary.total_previous_period)
  });
  else Object.assign(base,{firstName:summary.athlete_first,lastName:summary.athlete_last});
  return base;
}

async function updateRanking(kind,gender,existing){
  const id=rankingIds[kind][gender], olympic=kind==='olympic';
  const meta=await getJson(`${API}/rankings/${id}?limit=1000`);
  const summaries=meta.rankings;
  if (summaries.length !== Number(meta.total)) throw new Error(`Paginación incompleta en ${id}`);
  const existingById=new Map(existing.map(a=>[athleteId(a),a]).filter(([id])=>id));
  const existingByName=new Map(existing.map(a=>[norm(a.name),a]));
  const oldAthlete = s => existingById.get(s.athlete_id) || existingByName.get(norm(s.athlete_full_name));
  const eventCount = s => olympic ? num(s.events_total_periods) : num(s.events);
  const needed=new Set(summaries.filter(s=>{
    const old=oldAthlete(s);
    return !old || old.total!==num(s.total) || old.totalEvents!==eventCount(s);
  }).map(s=>s.athlete_id));
  console.log(`${kind}/${gender}: ${summaries.length} atletas, ${needed.size} desgloses por actualizar`);
  const details=new Map();
  const load=async ids=>{
    const rows=await mapLimit([...ids],6,async athlete=>{
      const data=await getJson(`${API}/rankings/${id}/breakdown/${athlete}`);
      return [athlete,data.breakdown.map(x=>officialResult(x,olympic))];
    });
    rows.forEach(([athlete,results])=>details.set(athlete,results));
  };
  await load(needed);

  let athletes=summaries.map(s=>{
    const old=oldAthlete(s);
    const refreshed=details.get(s.athlete_id);
    const results=refreshed
      ? [...refreshed, ...(old?.results||[]).filter(r=>r.points===0&&!refreshed.some(x=>x.event===r.event))]
      : structuredClone(old?.results||[]);
    return officialAthlete(s,results,olympic);
  });
  const mismatchIds=new Set();
  athletes.forEach((a,index)=>{
    const sum=round2(a.results.filter(r=>r.counted).reduce((n,r)=>n+num(r.points),0));
    if(Math.abs(sum-a.total)>.011&&!details.has(summaries[index].athlete_id))mismatchIds.add(summaries[index].athlete_id);
  });
  if(mismatchIds.size){
    await load(mismatchIds);
    athletes=athletes.map((a,index)=>details.has(summaries[index].athlete_id)?officialAthlete(summaries[index],details.get(summaries[index].athlete_id),olympic):a);
  }
  const bad=athletes.filter(a=>Math.abs(round2(a.results.filter(r=>r.counted).reduce((n,r)=>n+num(r.points),0))-a.total)>.011);
  if(bad.length)throw new Error(`${kind}/${gender}: no cuadran ${bad.map(a=>a.name).join(', ')}`);
  console.log(`${kind}/${gender}: ${athletes.length} atletas; ${needed.size} desgloses iniciales; ${mismatchIds.size} adicionales`);
  return {athletes,published:meta.published};
}

const wtcsPath=new URL('wtcs_2026_data.json',ROOT);
const olympicPath=new URL('source_data/olympic_2026_official.json',ROOT);
const wtcs=JSON.parse(await fs.readFile(wtcsPath,'utf8'));
const olympic=JSON.parse(await fs.readFile(olympicPath,'utf8'));

const resultsOnly = process.argv.includes('--results-only');
const [wtMen, wtWomen, olMen, olWomen] = resultsOnly ? [null,null,null,null] : await Promise.all([
  updateRanking('wtcs','men',wtcs.men),
  updateRanking('wtcs','women',wtcs.women),
  updateRanking('olympic','men',olympic.men),
  updateRanking('olympic','women',olympic.women),
]);

if (!resultsOnly) {
  wtcs.men=wtMen.athletes;wtcs.women=wtWomen.athletes;
  wtcs.meta.standingsUpdated=[wtMen.published, wtWomen.published].sort().at(-1).slice(0,10);
  wtcs.meta.dataChecked=checked;
  wtcs.meta.menCount=wtcs.men.length;wtcs.meta.womenCount=wtcs.women.length;
  olympic.men=olMen.athletes;olympic.women=olWomen.athletes;
  olympic.meta={
    standingsUpdated:[olMen.published, olWomen.published].sort().at(-1).slice(0,10),
    dataChecked:checked,
  };
}
const final=wtcs.races.find(r=>r.id==='pon');
if (final && [...wtcs.men,...wtcs.women].some(a=>a.results.some(r=>r.event.includes('Finals Pontevedra')))) final.status='completed';

// The ranking breakdown omits starts that did not earn ranking points.
const programs = new Map();
for (const ranking of [wtcs,olympic]) {
  for (const gender of ['men','women']) {
    const byEvent = new Map();
    for (const athlete of ranking[gender]) {
      for (const result of athlete.results) {
        const programId=result.eventUrl.match(/\/results\/(\d+)$/)?.[1];
        if (result.eventId && programId && result.points>0) {
          byEvent.set(result.event,{result,programId});
        }
      }
    }
    for (const entry of byEvent.values()) {
      const {result,programId}=entry;
      const id=`${result.eventId}/programs/${programId}/results`;
      if (!programs.has(id)) programs.set(id,{...entry,targets:[]});
      programs.get(id).targets.push(ranking[gender]);
    }
  }
}

await mapLimit([...programs],6,async ([path,{result,targets}])=>{
  const program=await getJson(`${API}/events/${path}`);
  const starters=new Map(program.results.map(r=>[Number(r.athlete_id),r]));
  for (const athletes of targets) {
    for (const athlete of athletes) {
      const start=starters.get(athleteId(athlete));
      if (!start || athlete.results.some(r=>r.event===result.event)) continue;
      const position=String(start.position||start.total_time||'—');
      athlete.results.push({
        counted:false, date:program.prog_date||result.date, event:result.event,
        eventUrl:result.eventUrl, position, time:String(start.total_time||''),
        points:0, zeroReason:/^\d+$/.test(position)?'no_ranking_points':position.toLowerCase(),
      });
    }
  }
});
console.log(`${programs.size} programas oficiales contrastados para recuperar resultados sin puntos de ranking`);

await fs.writeFile(wtcsPath,JSON.stringify(wtcs,null,2)+'\n');
await fs.writeFile(olympicPath,JSON.stringify(olympic,null,2)+'\n');
console.log(JSON.stringify({wtcs:{men:wtcs.men.length,women:wtcs.women.length},olympic:{men:olympic.men.length,women:olympic.women.length}},null,2));
