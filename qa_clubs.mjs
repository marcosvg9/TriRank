import fs from 'node:fs';
import assert from 'node:assert/strict';
import {checkUpdate,readLeague} from './clubs.mjs';
import {clubId,clubTeams,clubStandings,clubZone,leagueDays} from './club-model.mjs';
const {leagues,clubRosters}=JSON.parse(fs.readFileSync('triathlon_2026_data.json'));
const archive=leagues[2026];
for(const year of ['2026','2027']){
 const entries=year==='2026'?{}:{...clubRosters};
 for(const [key,t] of Object.entries(leagues[year]))entries[key]=t.rows;
 const ids=new Set(Object.values(entries).flat().map(clubId));
 let count=0;
 for(const id of ids){
  const teams=clubTeams({leagues,clubRosters},year,id);
  count+=teams.length;
  assert.equal(teams.length,new Set(teams.map(t=>t.sport+t.gender)).size,id+' · equipo duplicado');
  for(const team of teams){
   assert.equal(clubId(team.row),id);
   const table=leagues[year][team.key];
   assert.equal(team.history.length,table?.rounds||0);
   if(table){
    const result=clubStandings(table,table.rounds).find(r=>r.code===team.row.code);
    assert.equal(team.zone,clubZone(year,team.key,result,table.rounds,table.rows.length));
   }
   team.history.forEach((cut,i)=>{
    assert.equal(cut.points,team.row.points[i]);
    if(table.official)assert.deepEqual([cut.pos,cut.total,cut.drop],team.row.cuts[i]);
    else assert.equal(cut.rank,team.row.ranks[i]);
   });
  }
 }
 assert.equal(count,Object.values(entries).flat().length);
 console.log(year,ids.size,'fichas ·',count,'equipos');
}
assert.equal(Object.keys(archive).length,12);
assert.equal(Object.keys(clubRosters).length,8);
const champions={triatlon:{men:['EUS045',361],women:['GAL006',337]},duatlon:{men:['EUS045',360],women:['MAD013',368]}};
let regular=0,third=0;
for(const [year,data] of Object.entries(leagues)){
 for(const [key,t] of Object.entries(data)){
  checkUpdate(key,t);
  const [sport,g,div]=key.split(':');
  assert.equal(leagueDays[year+sport].length,7);
  for(let n=1;n<=t.rounds;n++){
   const rows=clubStandings(t,n);
   assert(rows.every((r,i)=>!i||r.total<=rows[i-1].total));
  }
  if(year!=='2026')continue;
  const n=div==='3'?2:7;
  assert.equal(t.rounds,n);
  const rows=clubStandings(t,n);
  if(div==='3')third+=rows.length;
  else{
   regular+=rows.length;
   for(const a of rows)assert.equal(a.total,[...a.points].sort((a,b)=>b-a).slice(0,6).reduce((a,b)=>a+b));
   const roster=clubRosters[key];
   assert.equal(roster.length,15);
   assert.equal(new Set(roster.map(a=>a.code)).size,15);
   assert.equal(new Set(roster.map(a=>a.bib)).size,15);
  }
  if(div==='1')assert.deepEqual([rows[0].code,rows[0].total],champions[sport][g]);
  const zone=z=>rows.filter(r=>clubZone(year,key,r,n,rows.length)===z);
  assert.equal(zone('up').length,div==='1'?0:4);
  assert.equal(zone('down').length,div==='3'?0:4);
  for(const a of [...zone('up'),...zone('down')]){
   if(div==='2'&&zone('down').includes(a))continue;
   const dest=div==='2'?1:2;
   const roster=clubRosters[[sport,g,dest].join(':')];
   // Cornellà: CAT027 en resultados, CAT047 en la lista provisional masculina.
   assert(roster.some(r=>r.code===a.code||r.club===a.club),a.club+' · revisar ascenso o descenso');
  }
 }
}
assert.equal(regular,120);
assert.equal(third,90);
const k='duatlon:women:2',t=archive[k];
assert.throws(()=>checkUpdate(k,{...t,rows:t.rows.slice(1)},t));
assert.throws(()=>checkUpdate(k,{...t,updated:'2026-03-01'},t));
const bad=structuredClone(t);bad.rows[0].points[0]+=1;
assert.throws(()=>checkUpdate(k,bad,t));
const stages=t.rows.map(a=>({Club:a.club,CodigoClub:a.code,Dorsal:a.bib,RoundScore:a.points[0],Total:a.points[0],PuntosNetos:a.cuts[0][1],MenorValor:a.cuts[0][2],Pos:a.cuts[0][0]}));
const league={Name:'Liga Nacional de Duatlón Femenina 2027',Season:2027,Id:1,Rounds:[{LeagueId:1,RoundNumber:1,UploadedAt:'2027-01-30',ExcelJson:JSON.stringify({'2F 2027':stages.map(a=>({...a,Pruebas:{J1:a.RoundScore}}))}),AccumulatedJson:JSON.stringify({'2F 2027':stages})}]};
checkUpdate(k,readLeague(league,2027)[k]);
assert.deepEqual(readLeague(league,2026),{});
console.log('Ligas FETRI · 12 tablas, 840 puntos por jornada, 90 participaciones en Tercera y 120 dorsales provisionales validados');
