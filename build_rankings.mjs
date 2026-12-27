import fs from 'node:fs';
import {archive} from './history.mjs';
import {season27} from './season27.mjs';

const ROOT = new URL('.', import.meta.url);
const read = (name) => JSON.parse(fs.readFileSync(new URL(name, ROOT), 'utf8'));
const wtcsRaw = read('wtcs_2026_data.json');
const olympicRaw = read('source_data/olympic_2026_official.json');
const ironmanRaw = read('source_data/ironman_2026_official.json');
const t100Raw = read('source_data/t100_2026_official.json');

const ISO2_TO_NOC = {
  AD:'AND',AE:'UAE',AR:'ARG',AT:'AUT',AU:'AUS',BE:'BEL',BG:'BUL',BR:'BRA',CA:'CAN',CH:'SUI',CL:'CHI',CN:'CHN',CO:'COL',CR:'CRC',CY:'CYP',CZ:'CZE',DE:'GER',DK:'DEN',EC:'ECU',EE:'EST',ES:'ESP',FI:'FIN',FR:'FRA',GB:'GBR',GG:'GGY',GR:'GRE',HK:'HKG',HN:'HON',HR:'CRO',HU:'HUN',IE:'IRL',IL:'ISR',IS:'ISL',IT:'ITA',JE:'JEY',JP:'JPN',KR:'KOR',KZ:'KAZ',LT:'LTU',LU:'LUX',LV:'LAT',MA:'MAR',MX:'MEX',NL:'NED',NO:'NOR',NZ:'NZL',PL:'POL',PS:'PLE',PT:'POR',PY:'PAR',RO:'ROU',RS:'SRB',SE:'SWE',SI:'SLO',SK:'SVK',TR:'TUR',TW:'TPE',UA:'UKR',US:'USA',UY:'URU',ZA:'RSA'
};
const NOC_TO_ISO2 = Object.fromEntries(Object.entries(ISO2_TO_NOC).map(([a,b])=>[b,a]));
Object.assign(NOC_TO_ISO2,{AIN:'',ALB:'AL',BAR:'BB',BER:'BM',BLR:'BY',CUB:'CU',HON:'HN',INA:'ID',KSA:'SA',PER:'PE',PUR:'PR',TRI:'TT',UZB:'UZ',VEN:'VE'});
const noc = two => ISO2_TO_NOC[two] || two || '—';
const norm = s => String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/ß/g,'ss').replace(/[^a-z0-9]/g,'');
const absTri = u => !u ? '' : u.startsWith('http') ? u : `https://triathlon.org${u}`;

const wtcsRaceOrder = ['sam','yok','alg','qui','ham','lon','wei','kar','pon','dev','tar','ant'];
const wtcsRaces = wtcsRaw.races.slice().sort((a,b)=>wtcsRaceOrder.indexOf(a.id)-wtcsRaceOrder.indexOf(b.id));
const findWtcsRace = event => wtcsRaces.find(r=>norm(event).includes(norm(r.city)));
const prepWtcsAthletes = arr => arr.map(a=>({...a,country2:a.country2??NOC_TO_ISO2[a.country]??'',profile:absTri(a.profile),results:a.results.map(r=>({...r,eventUrl:absTri(r.eventUrl),raceId:findWtcsRace(r.event)?.id||''}))}));

const olympicMeta = {
  '2026 Americas Triathlon Championships Antofagasta': ['ant','ANT','Antofagasta','CHI','2026-07-04','continental',400],
  '2026 Aichi-Nagoya Asian Games': ['aic','AIC','Aichi-Nagoya','JPN','2026-09-20','continental',400],
  '2026 Africa Triathlon Championships Hurghada': ['hur','HUR','Hurghada','EGY','2026-10-09','continental',400],
  '2026 Europe Triathlon Championships Tarragona': ['tar','TAR','Tarragona','ESP','2026-06-13','continental',400],
  '2026 World Triathlon Championship Finals Pontevedra': ['pon','PON','Pontevedra','ESP','2026-09-26/27','final',1250],
  '2026 World Triathlon Championship Series Abu Dhabi': ['abu','ABU','Abu Dhabi','UAE','2026-11-13','wtcs',1000],
  '2026 World Triathlon Championship Series Alghero': ['alg','ALG','Alghero','ITA','2026-05-30','wtcs',1000],
  '2026 World Triathlon Championship Series Hamburg': ['ham','HAM','Hamburg','GER','2026-07-11','wtcs',1000],
  '2026 World Triathlon Championship Series Karlovy Vary': ['kar','KAR','Karlovy Vary','CZE','2026-09-13','wtcs',1000],
  '2026 World Triathlon Championship Series London': ['lon','LON','London','GBR','2026-07-25','wtcs',1000],
  '2026 World Triathlon Championship Series Quiberon': ['qui','QUI','Quiberon','FRA','2026-06-20','wtcs',1000],
  '2026 World Triathlon Championship Series Weihai': ['wei','WEI','Weihai','CHN','2026-08-29','wtcs',1000],
  '2026 World Triathlon Cup Asuncion': ['asu','ASU','Asunción','PAR','2026-08-09','worldcup',500],
  '2026 World Triathlon Cup Beijing': ['bei','BEI','Beijing','CHN','2026-10-17','worldcup',500],
  '2026 World Triathlon Cup Edmonton': ['edm','EDM','Edmonton','CAN','2026-07-18','worldcup',500],
  '2026 World Triathlon Cup Huatulco': ['hua','HUA','Huatulco','MEX','2026-06-14','worldcup',500],
  '2026 World Triathlon Cup Rio de Janeiro': ['rio','RIO','Rio de Janeiro','BRA','2026-08-02','worldcup',500],
  '2026 World Triathlon Cup Tiszaujvaros': ['tis','TIS','Tiszaújváros','HUN','2026-06-27/28','worldcup',500],
  '2026 World Triathlon Cup Rome': ['rom','ROM','Roma','ITA','2026-10-03','worldcup',500],
  '2026 World Triathlon Cup Tongyeong': ['ton','TON','Tongyeong','KOR','2026-10-24/25','worldcup',500],
  '2026 World Triathlon Cup San Pedro de la Paz': ['spp','SPP','San Pedro de la Paz','CHI','2026-11-01','worldcup',500],
  '2026 World Triathlon Cup Hong Kong': ['hkg','HKG','Hong Kong','HKG','2026-11-07','worldcup',500],
  '2026 World Triathlon Cup Iquique': ['iqu','IQU','Iquique','CHI','2026-11-08','worldcup',500],
  '2026 World Triathlon Cup Miyazaki': ['miy','MIY','Miyazaki','JPN','2026-11-14','worldcup',500],
  '2026 World Triathlon Cup Tauranga': ['tau','TAU','Tauranga','NZL','2026-11-22','worldcup',500],
};
const olympicCompleted = Object.entries(olympicMeta).map(([name,[id,abbr,city,country,date,type,winnerPoints]])=>({id,abbr,name,city,country,date,type,winnerPoints,status:'completed'})).sort((a,b)=>a.date.localeCompare(b.date));
const olympicFuture = [{
  id:'dub',abbr:'DUB',name:"World Triathlon Women's Cup Dubai",city:'Dubái',country:'UAE',
  date:'2026-12-06',type:'worldcup',winnerPoints:500,status:'upcoming',gender:'women'
}];
const olympicRaces = olympicCompleted.concat(olympicFuture);
const newEvents = new Map();
for(const gender of ['men','women']) for(const a of olympicRaw[gender]) for(const r of a.results){
  if(olympicMeta[r.event] || newEvents.has(r.event)) continue;
  const known=olympicFuture.find(x=>'2026 '+x.name===r.event);
  if(known){known.status='completed';newEvents.set(r.event,known.id);continue}
  if(!r.eventId || !r.city || !r.date) continue;
  const id='event-'+r.eventId;
  newEvents.set(r.event,id);
  olympicRaces.push({id,abbr:r.city.slice(0,3).toUpperCase(),name:r.event,city:r.city,country:r.country,
    date:r.date,type:'olympic',status:'completed'});
}
olympicRaces.sort((a,b)=>a.date.localeCompare(b.date));
const olympicId = event => olympicMeta[event]?.[0] || newEvents.get(event) || '';
const prepOlympic = arr => arr.map(a=>({...a,country2:a.country2??NOC_TO_ISO2[a.country]??'',results:a.results.map(r=>({...r,raceId:olympicId(r.event)}))}));

const t100RaceDefs = {
  women:[
    ['gc','GCO','Gold Coast T100','Gold Coast','AUS','2026-03-21','completed'],
    ['spa','ESP','Spain T100','Pamplona','ESP','2026-05-23','completed'],
    ['van','VAN','Vancouver T100','Vancouver','CAN','2026-08-15','completed'],
    ['dub','DUB','Dubai T100','Dubái','UAE','2026-11-14','completed'],
    ['qat','QAT','Qatar T100 World Championship Final','Lusail','QAT','2026-12-11','upcoming']
  ],
  men:[
    ['sin','SIN','Singapore T100','Singapore','SGP','2026-04-25','completed'],
    ['sfo','SFO','Sokin T100 San Francisco','San Francisco','USA','2026-06-06','completed'],
    ['riv','RIV','EKOÏ French Riviera T100','St Raphaël & Fréjus','FRA','2026-09-19','completed'],
    ['dub','DUB','Dubai T100','Dubái','UAE','2026-11-14','completed'],
    ['qat','QAT','Qatar T100 World Championship Final','Lusail','QAT','2026-12-12','upcoming']
  ]
};
const t100Races = [...t100RaceDefs.men.map(x=>[...x,'men']),...t100RaceDefs.women.map(x=>[...x,'women'])].map(([id,abbr,name,city,country,date,status,gender])=>({id,abbr,name,city,country,date,status,gender,type:id==='qat'?'final':'t100',winnerPoints:id==='qat'?55:35}));
for(const race of t100Races) if(t100Raw[race.gender].pointRows.some(a=>a.raceResults?.[race.id])) race.status='completed';
const t100Extra = {
  gregorybarnaby:['Gregory Barnaby','IT','https://stats.protriathletes.org/athlete/gregory-barnaby'],
  guillemmontiel:['Guillem Montiel','ES','https://stats.protriathletes.org/athlete/montiel-moreno-guillem'],
  jellegeens:['Jelle Geens','BE','https://stats.protriathletes.org/athlete/jelle-geens'],
  kieranstorch:['Kieran Storch','AU','https://stats.protriathletes.org/athlete/kieran-storch'],
  martenvanriel:['Marten Van Riel','BE','https://stats.protriathletes.org/athlete/marten-van-riel'],
  ashleighgentle:['Ashleigh Gentle','AU','https://stats.protriathletes.org/athlete/ashleigh-gentle'],
  jessicalearmonth:['Jessica Learmonth','GB','https://stats.protriathletes.org/athlete/jessica-learmonth'],
  lisaperterer:['Lisa Perterer','AT','https://stats.protriathletes.org/athlete/lisa-perterer'],
  lucycharlesbarclay:['Lucy Charles-Barclay','GB','https://stats.protriathletes.org/athlete/lucy-charles-barclay'],
  shivaleisner:['Shiva Leisner','DK','https://stats.protriathletes.org/athlete/shiva-leisner'],
  nicholasholmes:['Nicholas Holmes','US','https://stats.protriathletes.org/athlete/nicholas-holmes'],
  charlottemcshane:['Charlotte McShane','AU','https://stats.protriathletes.org/athlete/charlotte-mcshane'],
};
const prepT100 = (raw,gender) => raw.pointRows.map(row=>{
  const listed=raw.athletes.find(x=>norm(x.name)===norm(row.name));
  const extra=t100Extra[norm(row.name)]||[];
  const a={...row,name:listed?.name||extra[0]||row.name,country2:listed?.country2||extra[1]||'',profile:listed?.profile||extra[2]||''};
  const defs=t100RaceDefs[gender];
  const results=a.points.flatMap((p,i)=>{
    const [raceId,,event]=defs[i];
    const official=a.raceResults?.[raceId];
    if (p==null && !official) return [];
    return [{
      raceId,event,eventUrl:official?.eventUrl||'https://stats.protriathletes.org/t100/results',
      position:official?.position || (p===0?'SIN PUNTOS':'—'),
      swim:official?.swim,t1:official?.t1,bike:official?.bike,t2:official?.t2,run:official?.run,
      time:official?.time||'',points:p??0,counted:a.classes[i]?.split(/\s+/).includes('qualifying')||false
    }];
  });
  return {position:a.position,name:a.name,country:noc(a.country2),country2:a.country2,total:a.total??0,officialTotalPublished:a.total!=null,totalEvents:results.filter(r=>r.counted).length,profile:a.profile,results};
});

const ironRaceDefs = [
  ['nzl','NZL','IRONMAN New Zealand','Taupō','NZL','2026-03-07','IRONMAN','completed','both',5000],
  ['gee','GEE','IRONMAN 70.3 Geelong','Geelong','AUS','2026-03-22','IRONMAN 70.3','completed','both',2500],
  ['oce','OCE','IRONMAN 70.3 Oceanside','Oceanside','USA','2026-03-28','IRONMAN 70.3','completed','both',2500],
  ['tex','TEX','IRONMAN Texas','The Woodlands','USA','2026-04-18','IRONMAN','completed','both',5000],
  ['aix','AIX','IRONMAN 70.3 Aix-en-Provence','Aix-en-Provence','FRA','2026-05-17','IRONMAN 70.3','completed','both',2500],
  ['imh','HAM','IRONMAN Hamburg','Hamburg','GER','2026-06-07','IRONMAN','completed','women',5000],
  ['pen','PEN','IRONMAN 70.3 Pennsylvania','Happy Valley','USA','2026-06-14','IRONMAN 70.3','completed','both',2500],
  ['els','ELS','IRONMAN 70.3 Elsinore','Elsinore','DEN','2026-06-21','IRONMAN 70.3','completed','both',2500],
  ['fra','FRA','IRONMAN Frankfurt','Frankfurt','GER','2026-06-28','IRONMAN','completed','men',5000],
  ['swa','SWA','IRONMAN 70.3 Swansea','Swansea','GBR','2026-07-12','IRONMAN 70.3','completed','both',2500],
  ['lpl','LPL','IRONMAN Lake Placid','Lake Placid','USA','2026-07-19','IRONMAN','completed','both',5000],
  ['boi','BOI','IRONMAN 70.3 Boise','Boise','USA','2026-07-25','IRONMAN 70.3','completed','both',2500],
  ['kal','KAL','IRONMAN Kalmar','Kalmar','SWE','2026-08-15','IRONMAN','completed','both',5000],
  ['zel','ZEL','IRONMAN 70.3 Zell am See-Kaprun','Zell am See','AUT','2026-08-30','IRONMAN 70.3','completed','both',2500],
  ['wcw','NICE','IRONMAN 70.3 World Championship · Women','Nice','FRA','2026-09-12','final70','completed','women',3000],
  ['wcm','NICE','IRONMAN 70.3 World Championship · Men','Nice','FRA','2026-09-13','final70','completed','men',3000],
  ['kona','KONA','IRONMAN World Championship','Kona','USA','2026-10-10','final','completed','both',6000]
];
const ironRaces=ironRaceDefs.map(([id,abbr,name,city,country,date,type,status,gender,winnerPoints])=>({id,abbr,name,city,country,date,type,status,gender,winnerPoints}));
const ironId = (event,gender) => {
  const e=norm(event);
  if(e.includes('703worldchampionship'))return gender==='women'?'wcw':'wcm';
  if(e.includes('ironmanworldchampionship'))return'kona';
  if(e.includes('newzealand'))return'nzl';if(e.includes('geelong'))return'gee';if(e.includes('oceanside'))return'oce';if(e.includes('texas'))return'tex';if(e.includes('aixenprovence'))return'aix';if(e.includes('hamburg'))return'imh';if(e.includes('pennsylvania'))return'pen';if(e.includes('elsinore'))return'els';if(e.includes('frankfurt'))return'fra';if(e.includes('swansea'))return'swa';if(e.includes('lakeplacid'))return'lpl';if(e.includes('boise'))return'boi';if(e.includes('kalmar'))return'kal';if(e.includes('zellamsee'))return'zel';return'';
};
const prepIron = (arr,gender) => arr.map(a=>({...a,country:noc(a.country2),results:a.results.map(r=>{
  const place=String(r.position).match(/^(\d+)(st|nd|rd|th)$/i);
  return {...r,position:place?place[1]:r.position,raceId:ironId(r.event,gender),zeroReason:r.zeroReason||(/^(DNF|DNS|DQ|DSQ)$/i.test(r.position)?r.position.toLowerCase():undefined)};
})}));

const DATA = {
  generated:[wtcsRaw,olympicRaw,ironmanRaw,t100Raw].map(s=>s.meta.dataChecked).sort().at(-1),
  series:{
    wtcs:{meta:{id:'wtcs',short:'WTCS',title:'World Triathlon Championship Series',updated:wtcsRaw.meta.standingsUpdated,checked:wtcsRaw.meta.dataChecked,source:'World Triathlon',sourceUrl:'https://triathlon.org/world-rankings/world-triathlon-championship-series/men',rule:'Clasificación final tras Pontevedra. Computan hasta cuatro resultados previos elegibles y la Final. Abu Dabi puntúa en el ranking olímpico.',totalLabel:'Puntos WTCS',menCount:wtcsRaw.men.length,womenCount:wtcsRaw.women.length},races:wtcsRaces,men:prepWtcsAthletes(wtcsRaw.men),women:prepWtcsAthletes(wtcsRaw.women)},
    olympic:{meta:{id:'olympic',short:'LA28',title:'World Triathlon Olympic Qualification Ranking',updated:olympicRaw.meta.standingsUpdated,checked:olympicRaw.meta.dataChecked,source:'World Triathlon',sourceUrl:'https://triathlon.org/world-rankings/olympic-qualification/men',rule:'Ventana LA28: 18 mayo 2026–18 mayo 2028. La clasificación final suma los 12 mejores resultados, con un máximo de ocho en distancias inferiores a la olímpica.',totalLabel:'Puntos olímpicos',menCount:olympicRaw.men.length,womenCount:olympicRaw.women.length},races:olympicRaces,men:prepOlympic(olympicRaw.men),women:prepOlympic(olympicRaw.women)},
    ironman:{meta:{id:'ironman',short:'IM PRO',title:'Experience Oman IRONMAN Pro Series',updated:ironmanRaw.meta.standingsUpdated,checked:ironmanRaw.meta.dataChecked,source:'IRONMAN',sourceUrl:'https://www.ironman.com/proseries/standings/2026',rule:'Suman los cinco mejores resultados, con un máximo de tres IRONMAN completos. Cada segundo respecto al ganador resta un punto.',totalLabel:'Puntos Pro Series',menCount:ironmanRaw.men.length,womenCount:ironmanRaw.women.length,exceptions:[...ironmanRaw.men,...ironmanRaw.women].filter(a=>a.officialDiscrepancy).map(a=>({name:a.name,official:a.total,breakdown:a.calculatedSum}))},races:ironRaces,men:prepIron(ironmanRaw.men,'men'),women:prepIron(ironmanRaw.women,'women')},
    t100:{meta:{id:'t100',short:'T100',title:'T100 Race To Qatar',updated:t100Raw.meta.standingsUpdated,checked:t100Raw.meta.dataChecked,source:'PTO / T100',sourceUrl:'https://stats.protriathletes.org/t100/points/men',rule:'El título suma los tres mejores resultados de las cuatro pruebas ordinarias más la Final de Qatar. Las pruebas dan 35–1 puntos; Qatar usa 55–4 (y 2 para 20+).',totalLabel:'Puntos T100',menCount:t100Raw.men.pointRows.length,womenCount:t100Raw.women.pointRows.length},races:t100Races,men:prepT100(t100Raw.men,'men'),women:prepT100(t100Raw.women,'women')}
  }
};

DATA.next=season27(DATA.series,read('source_data/live_2027.json'));
DATA.history=archive(DATA);
DATA.coverage=read('source_data/coverage.json');
DATA.starts=read('source_data/starts.json');
DATA.spain=read('source_data/spain.json');
DATA.spain.guides=read('source_data/race_guides.json');
DATA.leagues={2026:read('source_data/leagues_2026.json'),2027:read('source_data/leagues_2027.json')};
DATA.clubRosters=read('source_data/club_rosters_2027.json');
const html = `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>TriRank · T50 · WTCS · LA28 · IRONMAN · T100</title>
<meta name="description" content="Calendario, resultados y clasificaciones de triatlón. Sigue T50, WTCS, IRONMAN Pro Series, T100 y el camino a Los Ángeles 2028.">
<meta property="og:title" content="TriRank · Triatlón profesional">
<meta property="og:description" content="Consulta cada carrera, compara triatletas y sigue la clasificación olímpica LA28.">
<meta name="theme-color" content="#071b2e">
<style>
:root{--ink:#101828;--muted:#667085;--line:#dfe4eb;--paper:#fff;--wash:#f4f6f8;--navy:#071b2e;--navy2:#0d2b47;--cyan:#34d5ee;--green:#087f5b;--red:#c60b1e;--yellow:#ffc400;--pos:58px;--ath:250px;--country:82px;--total:112px;--la:58px;--lc:308px;--lt:390px}
*{box-sizing:border-box}html,body{margin:0;min-height:100%;background:var(--wash);color:var(--ink);font-family:Inter,ui-sans-serif,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}button,input,select{font:inherit}button{cursor:pointer}.app{min-height:100vh}
.hero{background:linear-gradient(118deg,var(--navy),#0a2945 68%,#10415f);color:#fff;padding:16px 22px 14px}.hero-inner{max-width:1880px;margin:auto;display:flex;align-items:flex-end;justify-content:space-between;gap:24px}.eyebrow{display:flex;align-items:center;gap:9px;color:#a9dce7;font-size:11px;font-weight:850;letter-spacing:.12em;text-transform:uppercase}.brand{display:inline-grid;place-items:center;min-width:48px;height:21px;padding:0 7px;background:var(--cyan);color:var(--navy);border-radius:3px;font-size:9px}h1{margin:7px 0 4px;font-size:clamp(24px,2.1vw,37px);line-height:1;letter-spacing:-.04em}.subtitle{margin:0;color:#c5d5e3;font-size:12px}.hero-meta{display:flex;gap:20px;white-space:nowrap}.meta-block{border-left:1px solid #ffffff2e;padding-left:14px}.meta-value{display:block;font-size:21px;font-weight:900}.meta-label{display:block;color:#9bb5c9;font-size:9px;text-transform:uppercase;letter-spacing:.08em;margin-top:3px}
.content{max-width:1880px;margin:auto;padding:12px 18px 20px}.series-tabs{display:flex;gap:7px;overflow:auto;padding:0 0 10px;scrollbar-width:thin}.series-tab{border:1px solid #cbd5df;background:#fff;color:#405064;border-radius:9px;padding:9px 15px;font-size:11px;font-weight:900;letter-spacing:.04em;white-space:nowrap}.series-tab.active{background:var(--navy);border-color:var(--navy);color:#fff;box-shadow:0 3px 10px #071b2e33}.panel{background:#fff;border:1px solid var(--line);border-radius:12px;box-shadow:0 7px 24px #1018280f;overflow:hidden}.rulebar{display:flex;gap:10px;align-items:center;padding:8px 14px;background:#eef7fa;border-bottom:1px solid #cee1e8;font-size:11px;color:#315467}.rulebar strong{color:#123750;white-space:nowrap}.rulebar a{margin-left:auto;color:#14658c;font-weight:800;white-space:nowrap}
.topbar{display:flex;align-items:center;gap:13px;justify-content:space-between;padding:10px 14px;border-bottom:1px solid var(--line)}.gender-tabs{display:inline-flex;background:#e9edf2;border-radius:8px;padding:3px}.gender-tab{min-width:120px;border:0;background:transparent;color:#536171;font-weight:850;font-size:11px;letter-spacing:.055em;padding:8px 14px;border-radius:6px;text-transform:uppercase}.gender-tab.active{background:var(--navy);color:#fff}.controls{display:flex;align-items:center;gap:7px;flex:1;justify-content:flex-end}.input-wrap{position:relative;min-width:240px;max-width:350px;flex:1}.search{width:100%;height:34px;border:1px solid #c9d1dc;border-radius:7px;padding:0 10px;outline:none}.select,.filter-btn,.reset-btn{height:34px;border:1px solid #c9d1dc;border-radius:7px;background:#fff;color:#344054;padding:0 10px;font-size:11px}.select{min-width:135px}.filter-btn.active{border-color:#d4a600;background:#fff8d9;color:#7a5600}.context{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:7px 14px;background:#f9fafb;border-bottom:1px solid var(--line);font-size:11px}.result-count{font-weight:850}.data-date{color:var(--muted);margin-left:10px}.quick{display:flex;gap:5px;overflow:auto}.quick-label{font-size:9px;color:#8a6200;font-weight:900;text-transform:uppercase;padding:4px}.chip{border:1px solid #f0d25d;background:#fffdf2;color:#664900;border-radius:999px;padding:3px 7px;font-size:10px;white-space:nowrap}
.legend{display:flex;align-items:center;gap:13px;padding:6px 14px;border-bottom:1px solid var(--line);overflow:auto;font-size:9px;color:#586575;white-space:nowrap}.legend strong{color:#344054}.li{display:flex;align-items:center;gap:5px}.sw{width:15px;height:11px;border:1px solid var(--line);border-radius:3px}.sw.c{background:#edf9f5;border-color:#b7e0d2}.sw.d{background:#f0f1f3}.sw.g{background:#fff2b8}.sw.s{background:#edf1f5}.sw.b{background:#f4dfd2}.sw.x{background:#fff0f0}.sw.f{background:repeating-linear-gradient(135deg,#f2f5f8,#f2f5f8 4px,#e8edf2 4px,#e8edf2 8px)}
.table-shell{height:calc(100vh - 335px);min-height:500px;overflow:auto;position:relative;scrollbar-color:#9aa7b4 #eef1f4;scrollbar-width:thin}.table-shell::-webkit-scrollbar{width:11px;height:11px}.table-shell::-webkit-scrollbar-thumb{background:#9aa7b4;border:3px solid #eef1f4;border-radius:8px}table{border-collapse:separate;border-spacing:0;width:100%;table-layout:fixed;font-size:11px}th,td{border-right:1px solid var(--line);border-bottom:1px solid var(--line);padding:0;text-align:center;height:43px}thead th{position:sticky;top:0;z-index:4;height:56px;background:var(--navy);color:#fff;border-color:#26435a}th.pos,td.pos{width:var(--pos);left:0}th.athlete,td.athlete{width:var(--ath);left:var(--la);text-align:left}th.country,td.country{width:var(--country);left:var(--lc)}th.total,td.total{width:var(--total);left:var(--lt)}th.race,td.race{width:102px}thead th.stick{z-index:7}tbody td.stick{position:sticky;z-index:2;background:#fff}tbody tr:nth-child(even) td{background:#fafbfc}tbody tr:nth-child(even) td.stick{background:#fafbfc}tbody tr:hover td,tbody tr:hover td.stick{background:#eff8fb}th.total,td.total{box-shadow:7px 0 10px -9px #101828bf;border-right:2px solid #aeb9c6}td.pos{font-weight:900;font-size:13px}td.athlete{padding:0 10px}.athlete-line{display:flex;align-items:center;gap:7px}.athlete-name{font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.watch{width:6px;height:6px;background:#d3182b;border-radius:50%;box-shadow:0 0 0 2px #ffe26d}.yob{font-size:8px;color:#98a2b3;margin-left:auto}.country-wrap{display:flex;align-items:center;justify-content:center;gap:5px;font-weight:800}.flag{font-size:17px}td.total{font-size:14px;font-weight:950}td.total small{display:block;font-size:7px;color:#7c8794;text-transform:uppercase;letter-spacing:.07em;margin-top:1px}
.race-head{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;position:relative}.race-abbr{font-weight:900;letter-spacing:.06em}.race-meta{font-size:8px;color:#b9cad8}.race-head.final{background:linear-gradient(150deg,#0b3858,#176388)}.race-head.final:before{content:'FINAL';position:absolute;top:3px;right:3px;color:#87e7f3;font-size:6px}.race-head.continental:before{content:'CONT';position:absolute;top:3px;right:3px;color:#dccbff;font-size:6px}.race-head.worldcup:before{content:'CUP';position:absolute;top:3px;right:3px;color:#a8d9ff;font-size:6px}.race-head.upcoming{background:#1c3448}.cell{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:2px}.rp{font-weight:900;font-size:11px;line-height:1}.rpts{font-weight:700;font-size:9px;color:#415366;line-height:1}td.counted{background:#f1faf7!important;box-shadow:inset 0 2px 0 #70c5a7}td.counted .rpts{color:var(--green)}td.discarded{background:#f3f4f6!important;color:#8b949e}td.discarded .rpts{color:#9aa1a9}td.p1{background:#fff4bf!important;box-shadow:inset 0 2px 0 #deb92f}td.p2{background:#edf1f5!important;box-shadow:inset 0 2px 0 #a9b3bf}td.p3{background:#f7e3d6!important;box-shadow:inset 0 2px 0 #bd7b50}td.status{background:#fff0f0!important;color:#a31922}td.no-start{color:#c0c7d0;background:#fbfcfd!important;font-size:16px}td.future{color:#718096;background:repeating-linear-gradient(135deg,#f6f8fa,#f6f8fa 5px,#edf1f4 5px,#edf1f4 10px)!important}tbody tr.spanish td.stick{background:#fffdf3}tbody tr.spanish td.pos{box-shadow:inset 4px 0 var(--red),inset 7px 0 var(--yellow)}.warn{color:#b54708;font-size:8px;margin-left:3px}.empty{display:none;padding:40px;text-align:center;color:var(--muted)}.empty.visible{display:block}.foot{display:flex;justify-content:space-between;gap:16px;padding:9px 14px;background:#fbfcfd;border-top:1px solid var(--line);font-size:9px;color:#667085}.qa{font-weight:850;color:#087f5b;white-space:nowrap}.qa.bad{color:#b42318}
@media(max-width:1100px){.hero-meta{display:none}.topbar{align-items:stretch;flex-direction:column}.controls{justify-content:flex-start;flex-wrap:wrap}.input-wrap{max-width:none}.table-shell{height:calc(100vh - 410px)}}@media(max-width:700px){:root{--ath:185px;--la:58px;--lc:243px;--lt:243px}.content{padding:8px}.controls{display:grid;grid-template-columns:1fr 1fr}.input-wrap{grid-column:1/-1;min-width:0}.gender-tabs{width:100%}.gender-tab{flex:1;min-width:0}th.country,td.country{display:none}th.total,td.total{left:243px}.context{align-items:flex-start;flex-direction:column}.table-shell{height:calc(100vh - 500px)}}
${fs.readFileSync(new URL('trirank.css',ROOT),'utf8')}
${fs.readFileSync(new URL('hub.css',ROOT),'utf8').replace('ARTWORK',fs.readFileSync(new URL('landscape.svg',ROOT)).toString('base64'))}
</style></head><body><div class="app">
<header class="hero"><div class="hero-inner"><div><div class="eyebrow"><span class="brand" id="brand">WTCS</span><span id="seriesName">World Triathlon Championship Series</span></div><h1><i class="mark"></i>Tri<span>Rank</span> <select id="year" aria-label="Temporada"><option>2027</option><option>2026</option></select></h1><p class="subtitle">Clasificaciones de triatlón · Proyecto independiente con datos oficiales</p></div><div class="hero-meta"><div class="meta-block"><span class="meta-value" id="heroMen">—</span><span class="meta-label">Hombres</span></div><div class="meta-block"><span class="meta-value" id="heroWomen">—</span><span class="meta-label">Mujeres</span></div><div class="meta-block"><span class="meta-value" id="heroDate">—</span><span class="meta-label">Actualización oficial</span></div></div></div></header>
<nav id="primary" aria-label="Navegación principal"></nav>
<main id="hub"></main><main id="rankings" class="content" hidden><nav class="series-tabs" role="tablist" aria-label="Clasificación"><button class="series-tab active" data-series="wtcs">WTCS</button><button class="series-tab" data-series="olympic">Ranking Olímpico · LA28</button><button class="series-tab" data-series="ironman">IRONMAN Pro Series</button><button class="series-tab" data-series="t100">T100 Race To Qatar</button></nav>
<div id="tools"><button id="stars">☆ Favoritos</button><button id="calendar">Calendario</button><button id="sim">Simulador</button><button id="alerts">Avisos</button></div>
<section class="panel"><div class="rulebar"><strong>Criterio</strong><span id="ruleText"></span><a id="sourceLink" target="_blank" rel="noreferrer">Fuente oficial ↗</a></div><div class="topbar"><div class="gender-tabs" role="tablist" aria-label="Categoría"><button class="gender-tab active" data-gender="men">Hombres</button><button class="gender-tab" data-gender="women">Mujeres</button></div><div class="controls"><label class="input-wrap"><input id="search" class="search" type="search" placeholder="Buscar triatleta…" autocomplete="off"></label><select id="country" class="select"><option value="">Todos los países</option></select><select id="scope" class="select"><option value="all">Clasificación completa</option><option value="top40">Top 40</option></select><button id="spanish" class="filter-btn">🇪🇸 Solo España</button><button id="reset" class="reset-btn">Limpiar</button></div></div>
<div class="context"><div><span id="count" class="result-count"></span><span id="date" class="data-date"></span></div><div id="quick" class="quick"></div></div><div class="legend"><strong>Leyenda</strong><span class="li"><i class="sw c"></i>Computa</span><span class="li"><i class="sw d"></i>Descartado</span><span class="li"><i class="sw g"></i>1.º</span><span class="li"><i class="sw s"></i>2.º</span><span class="li"><i class="sw b"></i>3.º</span><span class="li"><i class="sw x"></i>DNS / DNF / DSQ / sin puntos</span><span class="li"><i class="sw f"></i>Pendiente</span></div>
<div id="agenda"></div><div class="table-shell" id="shell" tabindex="0"><table id="table"><thead><tr id="head"></tr></thead><tbody id="body"></tbody></table><div id="empty" class="empty">No hay triatletas que coincidan con los filtros.</div></div><div class="foot"><span id="footText"></span><span id="qa" class="qa">Validando…</span></div></section></main><footer>TriRank · Proyecto independiente · Datos de World Triathlon, IRONMAN y PTO · <a href="https://github.com/marcosvg9/TriRank">Fuentes y método</a></footer></div>
<dialog id="modal" aria-labelledby="modalHeading"><form method="dialog"><button aria-label="Cerrar" autofocus>×</button></form><div id="detail"></div></dialog>
<script id="rankings-data" type="application/json">${JSON.stringify(DATA).replace(/</g,'\\u003c')}</script><script>
(()=>{'use strict';const DATA=JSON.parse(document.getElementById('rankings-data').textContent);const state={series:'wtcs',gender:'men',query:'',country:'',scope:'all',spanish:false};const E=id=>document.getElementById(id);const els={series:[...document.querySelectorAll('.series-tab')],gender:[...document.querySelectorAll('.gender-tab')],search:E('search'),country:E('country'),scope:E('scope'),spanish:E('spanish'),reset:E('reset'),head:E('head'),body:E('body'),shell:E('shell'),empty:E('empty'),count:E('count'),date:E('date'),quick:E('quick'),qa:E('qa')};
const watch=['Alberto Gonzalez Garcia','David Cantero Del Campo','Izan Edo Aguilar','Antonio Serrat Seoane','Roberto Sanchez Mantecon'].map(norm);function norm(v){return String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/ß/g,'ss').replace(/[^a-z0-9]/g,'')}function esc(v){return String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[c]))}function attr(v){return esc(v).replace(/\\n/g,'&#10;')}function flag(two){if(!/^[A-Z]{2}$/.test(two||''))return'◌';return String.fromCodePoint(...[...two].map(c=>127397+c.charCodeAt(0)))}const nf=new Intl.NumberFormat('es-ES',{minimumFractionDigits:0,maximumFractionDigits:2});function pts(v){return nf.format(Number(v||0))+' pts'}function fd(d){if(!d)return'';const p=d.split('-'),m=['ENE','FEB','MAR','ABR','MAY','JUN','JUL','AGO','SEP','OCT','NOV','DIC'];return p[2].split('/').map(Number).join('–')+' '+m[Number(p[1])-1]}function S(){return season()[state.series]}function athletes(){return S()[state.gender]}function races(){return S().races.filter(r=>!r.gender||r.gender==='both'||r.gender===state.gender)}
function resultFor(a,r){return a.results.find(x=>x.raceId===r.id)}function renderHead(){const fixed=['<th class="pos stick">Pos.</th>','<th class="athlete stick">Triatleta</th>','<th class="country stick">País</th>','<th class="total stick">Total</th>'];const rh=races().map(r=>{const cl=['race-head',r.type,r.status==='upcoming'?'upcoming':''].join(' ');return '<th class="race" title="'+attr(r.name+' · '+esc(fd(r.date))+' · '+(r.status==='upcoming'?'Pendiente':'Completada'))+'"><button data-race="'+attr(r.id)+'" class="'+attr(cl)+'"><span class="race-abbr">'+esc(r.abbr)+'</span><span class="race-meta">'+flag(NOC2[r.country]||'')+' '+esc(fd(r.date))+'</span></button></th>'});els.head.innerHTML=fixed.concat(rh).join('');E('table').style.setProperty('--races',races().length)}
const NOC2={OMA:'OM',BRN:'BH',AIN:'',ALB:'AL',AND:'AD',ARG:'AR',AUS:'AU',AUT:'AT',BAR:'BB',BEL:'BE',BER:'BM',BLR:'BY',BRA:'BR',BUL:'BG',CAN:'CA',CHI:'CL',CHN:'CN',COL:'CO',CRC:'CR',CRO:'HR',CUB:'CU',CYP:'CY',CZE:'CZ',DEN:'DK',ECU:'EC',EGY:'EG',ESP:'ES',EST:'EE',FIN:'FI',FRA:'FR',GBR:'GB',GER:'DE',GGY:'GG',GRE:'GR',HKG:'HK',HON:'HN',HUN:'HU',INA:'ID',IRL:'IE',ISL:'IS',ISR:'IL',ITA:'IT',JEY:'JE',JPN:'JP',KAZ:'KZ',KOR:'KR',KSA:'SA',LAT:'LV',LTU:'LT',LUX:'LU',MAR:'MA',MEX:'MX',NED:'NL',NOR:'NO',NZL:'NZ',PAR:'PY',PER:'PE',PLE:'PS',POL:'PL',POR:'PT',PUR:'PR',QAT:'QA',ROU:'RO',RSA:'ZA',SGP:'SG',SRB:'RS',SLO:'SI',SUI:'CH',SVK:'SK',SWE:'SE',TPE:'TW',TRI:'TT',TUR:'TR',UAE:'AE',UKR:'UA',URU:'UY',USA:'US',UZB:'UZ',VEN:'VE'};
function cell(a,r){if(r.status==='upcoming')return '<td class="race future" title="'+attr(r.name+' · prueba pendiente')+'"><div class="cell"><span class="rp">Pendiente</span></div></td>';const x=resultFor(a,r);if(!x)return '<td class="race no-start" title="'+attr(r.name+' · no figura un resultado puntuable')+'"><div class="cell">—</div></td>';const numeric=/^\\d+$/.test(String(x.position)),n=numeric?Number(x.position):null,status=!numeric;let cl='race '+(status?'status':x.counted?'counted':'discarded');if(numeric&&n<=3)cl+=' p'+n;const pl=numeric?n+'.º':x.position;let pp=pts(x.points);if(!x.counted&&x.points>0)pp='<s>'+pp+'</s>';let why=x.counted?'Computa':'No computa';if(x.calculatedFromOfficialTime)why+=' · calculado con tiempos y fórmula oficiales';const splits=x.swim?(' · Nat '+x.swim+' · Bici '+x.bike+' · Carrera '+x.run):'';return '<td class="'+attr(cl)+'" title="'+attr(r.name+' · '+pl+' · '+pts(x.points)+' · '+why+(x.time?' · '+x.time:'')+splits)+'"><div class="cell"><span class="rp">'+esc(pl)+'</span><span class="rpts">'+pp+'</span></div></td>'}
function filtered(){const q=norm(state.query);let arr=athletes();if(state.scope==='top40')arr=arr.slice(0,40);return arr.filter(a=>(!onlyStars||favorites.has(identity(a)))&&(!state.spanish||a.country==='ESP')&&(!state.country||a.country===state.country)&&(!q||norm(a.name).includes(q)||norm(a.country).includes(q)))}function renderRows(){const rows=filtered(),all=athletes();showAgenda();els.count.textContent=(state.gender==='men'?'Hombres':'Mujeres')+' · '+rows.length+' de '+all.length+' atletas';els.empty.classList.toggle('visible',!rows.length);els.body.style.display=rows.length?'':'none';els.body.innerHTML=rows.map(a=>{const sp=a.country==='ESP',wat=watch.includes(norm(a.name)),warn=a.officialDiscrepancy?'<span class="warn" title="El total oficial difiere del desglose">▲</span>':'',totalTitle=a.officialTotalPublished===false?'La fuente oficial deja el total vacío; se muestran 0 puntos':'Total oficial de '+S().meta.source;return '<tr class="'+(sp?'spanish':'')+'"><td class="pos stick">'+esc(a.position)+delta(a)+'</td><td class="athlete stick"><div class="athlete-line">'+(wat?'<i class="watch"></i>':'')+star(a)+'<button class="athlete-name" data-index="'+all.indexOf(a)+'" data-flag="'+flag(a.country2||NOC2[a.country])+'" title="'+attr(a.name)+'">'+esc(a.name)+'</button>'+(a.yob?'<span class="yob">'+esc(a.yob)+'</span>':'')+'</div></td><td class="country stick"><div class="country-wrap"><span class="flag">'+flag(a.country2||NOC2[a.country])+'</span><span>'+esc(a.country)+'</span></div></td><td class="total stick" title="'+attr(totalTitle)+'"><span>'+nf.format(a.total)+'</span>'+warn+'<small>'+a.results.filter(r=>r.counted).length+' computan</small></td>'+races().map(r=>cell(a,r)).join('')+'</tr>'}).join('')}
function countries(){const prev=state.country,cs=[...new Set(athletes().map(a=>a.country))].sort();els.country.innerHTML='<option value="">Todos los países</option>'+cs.map(c=>'<option value="'+attr(c)+'">'+flag(NOC2[c]||'')+' '+esc(c)+'</option>').join('');if(cs.includes(prev))els.country.value=prev;else state.country=''}function quick(){const sp=athletes().filter(a=>a.country==='ESP');els.quick.innerHTML=sp.length?'<span class="quick-label">España</span>'+sp.map(a=>'<button class="chip" data-name="'+attr(a.name)+'">'+esc(a.position)+'. '+esc(a.name)+'</button>').join(''):'';els.quick.querySelectorAll('.chip').forEach(b=>b.onclick=()=>{state.query=b.dataset.name;els.search.value=state.query;renderRows();els.shell.scrollTop=0})}
function reset(){onlyStars=false;E('stars').classList.remove('active');state.query='';state.country='';state.scope='all';state.spanish=false;els.search.value='';els.country.value='';els.scope.value='all';els.spanish.classList.remove('active');renderRows()}function refresh(allReset=false){if(allReset)reset();const s=S(),m=s.meta;E('brand').textContent=m.short;E('seriesName').textContent=m.title;E('heroMen').textContent=s.men.length;E('heroWomen').textContent=s.women.length;E('heroDate').textContent=m.updated.slice(5).split('-').reverse().join('·');E('ruleText').textContent=m.rule;E('sourceLink').href=state.gender==='women'?m.sourceUrl.replace(/\\/men$/,'/women'):m.sourceUrl;E('date').textContent='Datos oficiales a '+m.updated.split('-').reverse().join('/');E('footText').textContent=state.series==='ironman'?'▲ señala diferencias entre el total oficial y el desglose publicado.':state.series==='t100'?'Los saldos oficiales vacíos equivalentes a cero se muestran como 0; no se estiman puntos.':'El total mostrado es siempre el publicado por la fuente oficial.';els.series.forEach(b=>b.classList.toggle('active',b.dataset.series===state.series));els.gender.forEach(b=>b.classList.toggle('active',b.dataset.gender===state.gender));renderHead();countries();quick();renderRows();audit();decorate()}
els.series.forEach(b=>b.onclick=()=>{state.series=b.dataset.series;refresh(true);els.shell.scrollLeft=els.shell.scrollTop=0});els.gender.forEach(b=>b.onclick=()=>{state.gender=b.dataset.gender;reset();refresh();els.shell.scrollLeft=els.shell.scrollTop=0});els.search.oninput=()=>{state.query=els.search.value;renderRows()};els.country.onchange=()=>{state.country=els.country.value;renderRows()};els.scope.onchange=()=>{state.scope=els.scope.value;renderRows()};els.spanish.onclick=()=>{state.spanish=!state.spanish;els.spanish.classList.toggle('active',state.spanish);renderRows()};els.reset.onclick=reset;
function audit(){const checks=[];for(const [id,s] of Object.entries(DATA.series))for(const g of ['men','women']){const a=s[g];checks.push(a.length===s.meta[g+'Count'],a.length>0,a.every(x=>Number.isFinite(x.total)&&x.name&&x.country),a.every((x,i)=>i===0||x.officialPositionAnomaly||x.position>=a[i-1].position));const bad=a.filter(x=>!x.officialDiscrepancy&&Math.abs(x.results.filter(r=>r.counted).reduce((n,r)=>n+(Number(r.points)||0),0)-x.total)>.011);checks.push(bad.length===0)}const ok=checks.every(Boolean);els.qa.textContent=(ok?'● '+checks.length+' comprobaciones OK':'▲ Revisar auditoría');els.qa.classList.toggle('bad',!ok);window.TRI_RANKINGS.lastAudit={ok,checks};return ok}
${fs.readFileSync(new URL('features.js',ROOT),'utf8')}
${fs.readFileSync(new URL('allocation.mjs',ROOT),'utf8').replace(/^export /gm,'')}
${fs.readFileSync(new URL('club-model.mjs',ROOT),'utf8').replace(/^export /gm,'')}
${fs.readFileSync(new URL('club-view.js',ROOT),'utf8')}
${fs.readFileSync(new URL('race-guide.mjs',ROOT),'utf8').replace(/^export /gm,'')}
${fs.readFileSync(new URL('hub.js',ROOT),'utf8')}
window.TRI_RANKINGS={data:DATA,state,setSeries:id=>{state.series=id;refresh(true)},setGender:g=>{state.gender=g;refresh(true)}};route();})();
</script></body></html>`;

fs.writeFileSync(new URL('triathlon_2026_data.json', ROOT), JSON.stringify(DATA,null,2));
fs.writeFileSync(new URL('triathlon_rankings_2026.html', ROOT), html);
fs.writeFileSync(new URL('wtcs_2026_top40.html', ROOT), html);
console.log(JSON.stringify({series:Object.fromEntries(Object.entries(DATA.series).map(([k,v])=>[k,{men:v.men.length,women:v.women.length,races:v.races.length}])),htmlBytes:Buffer.byteLength(html)},null,2));
