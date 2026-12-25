import fs from 'node:fs';
const [series,date]=process.argv.slice(2);
const olympic=series==='olympic';
const file=olympic?'source_data/olympic_2026_official.json':'wtcs_2026_data.json';
const data=JSON.parse(fs.readFileSync(file));
async function get(path){
  const res=await fetch('https://triathlon.org/api/rankings/'+path,{signal:AbortSignal.timeout(25000)});
  if(!res.ok) throw Error(path+' '+res.status);
  return res.json();
}
let latest=data.meta.standingsUpdated;
for(const gender of ['men','women']){
  const id=(olympic?11:15)+(gender==='women'?1:0);
  const meta=await get(id);
  if(meta.rankingId!==id || meta.rows.length!==meta.total || meta.total<data[gender].length ||
    (!olympic&&!meta.published.startsWith('2026'))) throw Error('Revisar temporada o paginación: '+id);
  const stamp=meta.published.slice(0,10);
  if(stamp>latest) latest=stamp;
  const old=new Map(data[gender].map(a=>[Number(a.profile.match(/profile\/(\d+)/)?.[1]),a]));
  const list=[];
  for(const a of meta.rows){
    const prev=old.get(a.athleteId);
    if(!Number.isFinite(a.points)) throw Error('Total ausente: '+a.name);
    let results=prev?.results;
    if(!prev || a.points!==prev.total || a.totalEvents!==prev.totalEvents || stamp>data.meta.standingsUpdated && a.totalEvents>=12){
      const detail=await get(id+'/breakdown/'+a.athleteId);
      if(detail.athleteId!==a.athleteId || detail.published!==meta.published) throw Error('Desglose desfasado: '+a.name);
      results=detail.events.map(e=>({
        counted:e.counted,eventId:e.eventId,country:e.countryNoc,city:e.venue,
        categories:[e.category],date:e.date,event:e.title,eventUrl:e.resultsUrl,
        ...(olympic?{period:e.period==='first'?'First':'Second'}:{}),
        points:e.points,position:String(e.position??e.totalTime),time:e.totalTime
      }));
      for(const r of prev?.results||[]) if(!r.points&&!results.some(x=>x.event===r.event))results.push(r);
    }
    const href='/athletes/profile/'+a.athleteId+'/'+a.slug;
    list.push({...prev,position:a.rank,name:a.name,profile:'https://triathlon.org'+href,href,
      country:a.noc,country2:prev?.country===a.noc?prev.country2:undefined,yob:a.yob,
      total:a.points,totalEvents:a.totalEvents,results,
      ...(olympic?{currentEvents:a.eventsCurrent,currentPoints:a.pointsCurrent,previousEvents:a.eventsPrevious,previousPoints:a.pointsPrevious}:{firstName:a.firstName,lastName:a.lastName})});
  }
  data[gender]=list;
  console.log(series,gender,stamp,list.length);
}
data.meta.standingsUpdated=latest;
data.meta.dataChecked=date;
fs.writeFileSync(file,JSON.stringify(data,null,2)+'\n');
