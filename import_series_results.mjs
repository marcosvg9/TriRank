import { readFileSync, writeFileSync } from 'node:fs';

const [series, dir, checked] = process.argv.slice(2);
if (series!=='live' && (!dir || !/^\d{4}-\d{2}-\d{2}$/.test(checked || ''))) {
  throw new Error('Uso: node import_series_results.mjs ironman|t100 DIRECTORIO AAAA-MM-DD');
}
const input = name => readFileSync(`${dir}/tri-nov-${name}`, 'utf8');
const file = new URL(`./source_data/${series}_2026_official.json`, import.meta.url);
const save = data => writeFileSync(file, JSON.stringify(data, null, 2) + '\n');
const genders = ['men','women'];
const tables = html => html.match(/<table\b[^>]*>[\s\S]*?<\/table>/g) || [];
const rows = html => [...(html || '').matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g)].map(m=>m[1]);
const columns = html => [...html.matchAll(/<(td|th)\b([^>]*)>([\s\S]*?)<\/\1>/g)];
const clean = (html='') => html.replace(/<br\s*\/?>/gi,' ').replace(/<\/span>/gi,' ')
  .replace(/<[^>]*>/g,'').replace(/&#(\d+);/g,(_,n)=>String.fromCodePoint(Number(n)))
  .replace(/&#x([\da-f]+);/gi,(_,n)=>String.fromCodePoint(parseInt(n,16)))
  .replace(/&amp;/g,'&').replace(/&nbsp;/g,' ').replace(/&apos;/g,"'").replace(/\s+/g,' ').trim();
const numeric = raw => /^\d[\d,]*$/.test(raw) ? Number(raw.replace(/,/g,'')) : null;
const key = (name='') => name.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const slug = url => url?.split('/').filter(Boolean).at(-1);
const getClass = (row, name) => clean(columns(row).find(c=>new RegExp(`\\bviews-field-${name}\\b`).test(c[2]))?.[3]);
const iron = 'https://www.ironman.com';
const pto = 'https://stats.protriathletes.org';

function ironPerson(row) {
  const link = row.match(/<a href="([^"]*\/proseries\/triathletes\/[^"]+)"[^>]*>([^<]+)<\/a>/);
  if (!link) return null;
  return {
    name: clean(link[2]), profile: new URL(link[1], iron).href,
    country2: row.match(/flagsvg\/4x3\/([a-z]{2})\.svg/)?.[1].toUpperCase() || '',
    countryName: clean(row.match(/<span class="label">([^<]+)/)?.[1]),
  };
}

function ironStandings(html, gender) {
  const start = html.indexOf(`standings-search--${gender==='men'?'male':'female'}`);
  if (start<0) return [];
  const nextGender = html.indexOf('standings-search--',start+1);
  const end = html.indexOf('</table>',start)+8;
  if (nextGender!==-1 && nextGender<end) return [];
  const section = html.slice(start,end);
  if (!section.includes('views-field-rank')) return [];
  return rows(section).flatMap(row=>{
    const athlete=ironPerson(row);
    if (!athlete) return [];
    const position=numeric(getClass(row,'rank')), total=numeric(getClass(row,'points'));
    if (position===null || total===null) throw new Error(`Clasificación IRONMAN inválida: ${athlete.name} (${getClass(row,'rank')}, ${getClass(row,'points')})`);
    return [{...athlete,position,total,nid:row.match(/data-athlete-nid="(\d+)"/)?.[1]}];
  });
}

function ironResults(html, race) {
  const resultTables=tables(html).filter(t=>t.startsWith('<table class="cols-7"'));
  const [women,men]=resultTables.length===1 && race.gender!=='both' && race.gender ?
    (race.gender==='men'?['<table></table>',resultTables[0]]:[resultTables[0],'<table></table>']):resultTables;
  if (!women || !men) throw new Error(`Faltan las tablas masculina o femenina de ${race.event}`);
  return Object.fromEntries([['women',women],['men',men]].map(([gender,t])=>[gender,new Map(rows(t).flatMap(row=>{
    const a=ironPerson(row);
    if (!a) return [];
    const pos=getClass(row,'wtc-finishrankgroup');
    const points=numeric(getClass(row,'wtc-points'));
    return [[slug(a.profile),{...race, position:pos, points:points??0, officialPointsPublished:points!==null,
      swim:getClass(row,'wtc-swimtime'), bike:getClass(row,'wtc-biketime'),
      run:getClass(row,'wtc-runtime'), time:getClass(row,'wtc-finishtime')}]];
  }))]));
}

function markIronCounted(results, previous) {
  const oldIncluded = new Set((previous?.results||[]).filter(r=>r.counted).map(r=>r.eventUrl));
  const order = (a,b) => b.points-a.points || Number(oldIncluded.has(b.eventUrl))-Number(oldIncluded.has(a.eventUrl));
  const positive=results.filter(r=>r.points>0).sort(order);
  const allowedFull = new Set(positive.filter(r=>r.type==='IRONMAN').slice(0,3));
  const counted = new Set(positive.filter(r=>r.type!=='IRONMAN'||allowedFull.has(r)).slice(0,5));
  return results.map(r=>({...r,counted:counted.has(r)}));
}

function importIron() {
  const previous=JSON.parse(readFileSync(file,'utf8'));
  const kona=ironResults(input('iron-kona'),{event:'IRONMAN World Championship',date:'October 10, 2026',
    type:'IRONMAN',eventUrl:`${iron}/proseries/races/im-world-championship-kona`});
  const zell=ironResults(input('iron-zell'),{event:'IRONMAN 70.3 Zell am See-Kaprun',date:'August 30, 2026',
    type:'IRONMAN 70.3',eventUrl:`${iron}/proseries/races/im703-zell-am-see`});
  const output={meta:{dataChecked:checked,standingsUpdated:'2026-10-10'}};
  for (const gender of genders) {
    const old=new Map(previous[gender].map(a=>[slug(a.profile),a]));
    const standings=[];
    const seen=new Set();
    for (let page=0; ; page++) {
      const batch=ironStandings(input(page?`im-page-${page}`:'im.html'),gender);
      if (!batch.length) break;
      for (const a of batch) {
        const id=slug(a.profile);
        if (seen.has(id)) throw new Error(`Repetido en la paginación de IRONMAN: ${id}`);
        seen.add(id);
        standings.push(a);
      }
    }
    if (standings.length<40 || standings.at(-1).position<standings.length-3) {
      throw new Error(`Lista incompleta de IRONMAN: ${gender}`);
    }
    output[gender]=standings.map((a,i)=>{
      const id=slug(a.profile);
      const prior=old.get(id);
      const k=kona[gender].get(id), z=zell[gender].get(id);
      const history=(prior?.results||[]).filter(r=>!r.eventUrl.includes('im-world-championship-kona'));
      if (z) {
        const index=history.findIndex(r=>r.eventUrl.includes('im703-zell-am-see'));
        if (index!==-1) history[index]=z;
        else history.unshift(z);
      }
      const results=markIronCounted(k?[k,...history]:history,prior);
      const computed=results.reduce((sum,r)=>sum+(r.counted?r.points:0),0);
      return {...a,results,totalEvents:results.filter(r=>r.counted).length,calculatedSum:computed,
        ruleCalculatedCounted:true,
        ...(computed!==a.total?{officialDiscrepancy:a.total-computed}:{}),
        ...(i>0&&a.position<standings[i-1].position?{officialPositionAnomaly:true}:{})};
    });
    console.log(gender,output[gender].length,'Kona',output[gender].filter(a=>a.results.some(r=>r.eventUrl.endsWith('-kona'))).length,
      'discrepancias',output[gender].filter(a=>a.officialDiscrepancy).map(a=>[a.name,a.position,a.total,a.calculatedSum]));
  }
  save(output);
}

const t100Races = {
  gc:'gold-coast-t100', spa:'spain-t100', van:'vancouver-t100', dub:'dubai-t100',
  sin:'singapore-t100', sfo:'san-francisco-t100', riv:'french-riviera-t100',
};
const t100Order = {men:['sin','sfo','riv','dub','qat'],women:['gc','spa','van','dub','qat']};

export function splits(c){
  const fields=['swim','t1','bike','t2','run'];
  return Object.fromEntries(fields.map((k,i)=>[k,c[i+2]?.match(/^(?:\d{1,2}:)?\d{1,2}:\d{2}/)?.[0]||'']));
}
function t100Results(html, raceId) {
  const byName = new Map();
  const eventUrl = `${pto}/race/${t100Races[raceId]}/2026/results`;
  for (const table of tables(html).filter(t=>t.startsWith('<table class="table race-results"'))) {
    for (const row of rows(table)) {
      const c=columns(row).map(m=>clean(m[3]));
      const profile=row.match(/href="(\/athlete\/[^"]+)"/)?.[1];
      if (!profile) continue;
      byName.set(key(c[1]),{name:c[1],profile:pto+profile,
        country2:row.match(/flag-icon-([a-z]{2})\b/)?.[1].toUpperCase() || '',
        raceId, eventUrl, position:c[0],time:c[7],points:numeric(c[8]),...splits(c)});
    }
  }
  if (!byName.size) throw new Error(`Faltan los resultados T100 de ${raceId}`);
  return byName;
}

function importT100() {
  const previous=JSON.parse(readFileSync(file,'utf8'));
  const results=Object.fromEntries(Object.keys(t100Races).map(id=>[id,t100Results(input(`t100-${id}`),id)]));
  const output={meta:{dataChecked:checked,standingsUpdated:previous.meta.standingsUpdated}};
  for (const gender of genders) {
    const old=new Map(previous[gender].athletes.map(a=>[key(a.name),a]));
    const html=input(gender==='men'?'t100-men.html':'t100-women');
    const t=tables(html).find(t=>t.startsWith('<table class="t100-points-grid--desktop"'));
    const raceIds=t100Order[gender];
    if (!t) throw new Error(`Tabla T100 ausente: ${gender}`);
    const pointRows=rows(t).flatMap(row=>{
      const cells=columns(row);
      const names=[...cells[0]?.[3].matchAll(/<span>([^<]+)<\/span>/g)||[]].map(m=>clean(m[1]));
      const position=numeric(names.shift()||'');
      if (position===null) return [];
      if (cells.length!==raceIds.length+2) throw new Error(`Número de columnas T100 inválido: ${names}`);
      const name=names.join(' ');
      const scores=cells.slice(1,-1);
      const points=scores.map(c=>numeric(clean(c[3])));
      const classes=scores.map(c=>c[2].match(/class="([^"]+)"/)?.[1]||'');
      const total=numeric(clean(cells.at(-1)[3]));
      const official=raceIds.map(id=>results[id]?.get(key(name)));
      const identity=official.find(Boolean)||old.get(key(name));
      const raceResults=Object.fromEntries(official.flatMap((r,i)=>{
        if (!r) return [];
        if (r.points!==null && r.points!==points[i]) {
          console.log('PTO diferencia entre tablas',gender,name,r.raceId,r.points,points[i]);
        }
        return [[r.raceId,r]];
      }));
      return [{position,name,country2:identity?.country2||'',profile:identity?.profile||'',points,classes,total,raceResults}];
    });
    if (pointRows.length < previous[gender].pointRows.length) throw new Error(`Lista T100 incompleta: ${gender}`);
    console.log(gender,pointRows.length,'sin perfil',pointRows.filter(a=>!a.profile).map(a=>a.name));
    if(pointRows.some(a=>a.points.at(-1)!=null)){
      const date=gender==='men'?'2026-12-12':'2026-12-11';
      if(date>output.meta.standingsUpdated) output.meta.standingsUpdated=date;
      if(!pointRows.some(a=>a.raceResults.qat?.position==='1')) throw Error('Falta el ganador de Qatar');
    }
    output[gender]={athletes:pointRows,pointRows};
  }
  save(output);
}

export {ironStandings,ironResults,markIronCounted,slug,tables,rows,columns,clean,numeric,key};
if(series==='live'){}else if (series==='ironman') importIron();
else if (series==='t100') {
  if(readFileSync(dir+'/tri-nov-events','utf8').includes('/race/qatar-t100/2026/results')) t100Races.qat='qatar-t100';
  importT100();
}
else throw new Error(`Serie desconocida: ${series}`);
