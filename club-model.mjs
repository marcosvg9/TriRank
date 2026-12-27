export const leagueRules={2026:'https://triatlon.org/wp-content/uploads/2025/12/Circular.8.25-Competiciones-Bases-Reguladoras-competiciones-federadas-oficiales-de-ambito-estatal-2026.pdf',2027:'https://triatlon.org/wp-content/uploads/2026/12/Circular.7.26-Competiciones-Bases-Reguladoras-competiciones-federadas-oficiales-de-ambito-estatal-2027.pdf'};
export const leagueNews={duatlon:'https://triatlon.org/noticias/diablillos-de-rivas-femenino-y-penota-dental-masculino-confirman-sus-titulos-en-la-liga-nacional-de-duatlon-en-albacete/',triatlon:'https://triatlon.org/noticias/las-jornadas-de-roquetas-de-mar-deciden-cambio-de-lideres-en-la-liga-iberdrola-y-la-liga-suzuki-de-triatlon-2026/'};
export const leagueDays={
 '2026triatlon':[['CRE','Águilas', '09/05'],['Relevos','Águilas','10/05'],['Clubes','Roquetas de Mar','30/05'],['Parejas','Roquetas de Mar','31/05'],['Sprint','Elche','12/09'],['Mixto','Elche','12/09'],['2×2','Elche','13/09']],
 '2027triatlon':[['Clubes','Roquetas de Mar','17/04'],['Parejas','Roquetas de Mar','18/04'],['CRE','Águilas','15/05'],['Relevos','Águilas','16/05'],['Sprint','Por confirmar',''],['Mixto','Por confirmar',''],['2×2','Por confirmar','']],
 '2026duatlon':[['Sprint','La Nucía','07/03'],['Mixto','La Nucía','07/03'],['2×2','La Nucía','08/03'],['CRE','Ciudad Real','21/03'],['Relevos','Ciudad Real','22/03'],['Clubes','Albacete','11/04'],['Parejas','Albacete','12/04']],
 '2027duatlon':[['Sprint','La Nucía','30/01'],['Mixto','La Nucía','30/01'],['2×2','La Nucía','31/01'],['CRE','Ciudad Real','27/02'],['Relevos','Ciudad Real','28/02'],['Clubes','Albacete','13/03'],['Parejas','Albacete','14/03']]
};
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
