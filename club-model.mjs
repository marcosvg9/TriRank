export const leagueRules={2026:'https://triatlon.org/wp-content/uploads/2025/12/Circular.8.25-Competiciones-Bases-Reguladoras-competiciones-federadas-oficiales-de-ambito-estatal-2026.pdf',2027:'https://triatlon.org/wp-content/uploads/2026/12/Circular.7.26-Competiciones-Bases-Reguladoras-competiciones-federadas-oficiales-de-ambito-estatal-2027.pdf'};
export const leagueNews={duatlon:'https://triatlon.org/noticias/diablillos-de-rivas-femenino-y-penota-dental-masculino-confirman-sus-titulos-en-la-liga-nacional-de-duatlon-en-albacete/',triatlon:'https://triatlon.org/noticias/las-jornadas-de-roquetas-de-mar-deciden-cambio-de-lideres-en-la-liga-iberdrola-y-la-liga-suzuki-de-triatlon-2026/'};
export const leagueDays={
 '2026triatlon':[['CRE','Águilas', '09/05'],['Relevos','Águilas','10/05'],['Clubes','Roquetas de Mar','30/05'],['Parejas','Roquetas de Mar','31/05'],['Sprint','Elche','12/09'],['Mixto','Elche','12/09'],['2×2','Elche','13/09']],
 '2027triatlon':[['Clubes','Roquetas de Mar','17/04'],['Parejas','Roquetas de Mar','18/04'],['CRE','Águilas','15/05'],['Relevos','Águilas','16/05'],['Sprint','Por confirmar',''],['Mixto','Por confirmar',''],['2×2','Por confirmar','']],
 '2026duatlon':[['Sprint','La Nucía','07/03'],['Mixto','La Nucía','07/03'],['2×2','La Nucía','08/03'],['CRE','Ciudad Real','21/03'],['Relevos','Ciudad Real','22/03'],['Clubes','Albacete','11/04'],['Parejas','Albacete','12/04']],
 '2027duatlon':[['Sprint','La Nucía','30/01'],['Mixto','La Nucía','30/01'],['2×2','La Nucía','31/01'],['CRE','Ciudad Real','27/02'],['Relevos','Ciudad Real','28/02'],['Clubes','Albacete','13/03'],['Parejas','Albacete','14/03']]
};
// Solo se unifica el código alternativo de Cornellà en la lista provisional.
export function clubId(row){
 return row.code==='CAT047'&&row.club==='CLUB TRIATLO CORNELLA'?'CAT027':row.code;
}
export function clubTeams(data,y,code){
 const teams=[];
 for(const sport of ['triatlon','duatlon'])for(const gender of ['men','women'])for(const div of ['1','2','3']){
  const key=[sport,gender,div].join(':'),table=data.leagues[y][key];
  const rows=table?.rows||(y==='2027'?data.clubRosters[key]:null);
  const row=rows?.find(r=>clubId(r)===code);
  if(!row)continue;
  const days=leagueDays[y+sport].filter(([label])=>div!=='3'||['Clubes','Parejas'].includes(label));
  const history=Array.from({length:table?.rounds||0},(_,i)=>{
   const standing=clubStandings(table,i+1).find(r=>r.code===row.code);
   const [label,city,date]=days[i];
   return {label,city,date,points:row.points[i],rank:row.ranks?.[i],pos:standing.pos,total:standing.total,drop:standing.drop};
  });
  const zone=history.length?clubZone(y,key,{...row,pos:history.at(-1).pos},history.length,rows.length):'';
  teams.push({key,sport,gender,div,row,days,history,zone,official:table?.official});
 }
 return teams;
}
export function clubStandings(table,n){
 const rows=table.rows.map(row=>{
  const [pos,total,drop]=table.official?row.cuts[n-1]:[null,row.points.slice(0,n).reduce((sum,p)=>p===null?sum:(sum??0)+p,null),0];
  return {...row,pos,total,drop};
 });
 if(table.official)return rows.sort((a,b)=>a.pos-b.pos);
 const rank=(r,i)=>i<n&&Number.isInteger(r.ranks[i])?r.ranks[i]:Infinity;
 rows.sort((a,b)=>(b.total??-1)-(a.total??-1)||rank(a,0)-rank(b,0)||rank(a,1)-rank(b,1));
 rows.forEach((a,i)=>{if(a.total!==null)a.pos=i+1});
 return rows;
}
export function clubZone(year,key,row,n,size){
 const division=Number(key.at(-1)),pos=row.pos;
 if(!pos)return '';
 // The FETRI report and 2027 rosters confirm Squali won the 290-point tie.
 if(year==='2026'&&key==='duatlon:women:2'&&n===7){
  if(row.code==='GAL015')return '';
  if(row.code==='MAD032')return 'up';
 }
 if(division===1&&pos===1)return 'first';
 if(division!==1&&pos<=4)return 'up';
 if(division!==3&&pos>size-4)return 'down';
 return '';
}
