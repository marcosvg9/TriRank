import fs from 'node:fs';
import {createHash} from 'node:crypto';
const file=new URL('./source_data/history.json',import.meta.url);
export function extend(history,data){
 for(const [year,series] of [['2026',data.series],['2027',data.next]])for(const [id,s] of Object.entries(series)){
  for(const g of ['men','women']){
   if(!s[g].length)continue;
   const key=year+id+g, entries=history[key]??=[];
   const rows={};
   const results=[];
   for(const a of s[g]){
     const uid=a.profile?.match(/profile\/(\d+)/)?.[1]||a.profile?.split('/').filter(Boolean).at(-1);
     if(!uid||Object.hasOwn(rows,uid)||!Number.isFinite(a.total)||!Number.isInteger(a.position))throw Error('Identidad o puesto no válido: '+a.name);
     rows[uid]=[a.position,a.total];
     results.push([uid,a.results.map(r=>[r.raceId,r.points,r.counted,r.position]).sort()]);
   }
   const byId=([a],[b])=>a<b?-1:a>b?1:0;
   const signature=createHash('sha256').update(JSON.stringify([Object.entries(rows).sort(byId),results.sort(byId)])).digest('hex');
   const last=entries.at(-1);
   if(last?.signature===signature)continue;
   const date=s.meta.updated;
   if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||last&&last.date>date)throw Error('Fecha histórica inválida: '+key);
   const events=[...new Set(s[g].flatMap(a=>a.results.map(r=>r.raceId)))].sort();
   entries.push({date,signature,events,rows});
  }
 }
 return history;
}
export function archive(data,save=false){
 const history=fs.existsSync(file)?JSON.parse(fs.readFileSync(file)):{};
 extend(history,data);
 if(save){
  fs.writeFileSync(new URL(file.href+'.tmp'),JSON.stringify(history)+'\n');
  fs.renameSync(new URL(file.href+'.tmp'),file);
 }
 return history;
}
