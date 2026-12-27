
// El historial se lee de las mismas clasificaciones que alimentan la tabla.
function clubTrend(history){
 const positions=history.map(r=>r.pos).filter(Number.isInteger);
 if(positions.length<2)return '';
 const high=Math.min(...positions),range=Math.max(...positions)-high;
 const x=i=>30+460*i/(history.length-1);
 const y=rank=>range?27+54*(rank-high)/range:52;
 const points=history.map((r,i)=>r.pos?[x(i),y(r.pos)]:null);
 const lines=points.map((p,i)=>p&&points[i-1]?'<line x1="'+points[i-1][0]+'" y1="'+points[i-1][1]+'" x2="'+p[0]+'" y2="'+p[1]+'" />':'').join('');
 const dots=points.map((p,i)=>p?'<g><title>J'+(i+1)+' · '+history[i].pos+'.º · '+history[i].total+' pts</title><circle cx="'+p[0]+'" cy="'+p[1]+'" r="4"/><text x="'+p[0]+'" y="'+(p[1]-10)+'">'+history[i].pos+'.º</text></g>':'').join('');
 return '<svg class="clubTrend" viewBox="0 0 520 112" aria-hidden="true">'+lines+dots+history.map((r,i)=>'<text class="axis" x="'+x(i)+'" y="106">J'+(i+1)+'</text>').join('')+'</svg>';
}
function clubTeamCard(y,team,previous){
 const {sport,gender,div,row,zone,days}=team;
 const title=(sport==='triatlon'?'Triatlón':'Duatlón')+' · '+(gender==='men'?'Masculino':'Femenino');
 const division=link('#'+y+'/espana/'+sport+'/'+gender+'/'+div,div+'ª División →','source');
 const last=team.history.at(-1),end=team.history.length===days.length;
 const labels={first:end?'Campeón':'Líder',up:y==='2026'?'Ascenso':'Zona de ascenso',down:y==='2026'?'Descenso':'Zona de descenso'};
 const summary=last?'<strong>'+(last.pos?last.pos+'.º':'Sin puesto')+'</strong><b>'+(last.total??'—')+' pts</b>'+(zone?'<span class="leagueMark '+zone+'">'+labels[zone]+'</span>':''):
  '<b>Dorsal provisional '+esc(row.bib)+'</b><span>J1 · '+esc(days[0][1])+' · '+days[0][2]+'</span>';
 let body='<div class="teamResult">'+summary+'</div>';
 const past=!last&&previous;
 const shown=past||team;
 if(shown.history.length){
  const {history,official}=shown;
  const stamp=past?'Histórico 2026 · '+shown.div+'ª División':'Temporada '+y;
  body+='<div class="teamCaption">'+stamp+' · '+(official?'FETRI':'Cálculo TriRank')+'</div>'+clubTrend(history);
  const items=history.map((r,i)=>['J'+(i+1)+' · '+r.label+'<small>'+esc(r.city)+' · '+r.date+'</small>',r.points??esc(r.rank||'—'),
   ...(official?[i?r.drop:'—']:[]),r.total??'—',r.pos?r.pos+'.º':'—']);
  body+='<div class="clubHistory">'+grid(['Jornada','Pts',...(official?['Desc.']:[]),'Neto','Pos.'],items)+'</div>';
 }else body+=muted('Sin jornadas puntuadas en esta categoría.');
 return section(title,body,division);
}
function clubProfile(y,code,from){
 const other=y==='2027'?'2026':'2027';
 const teams=clubTeams(DATA,y,code),others=clubTeams(DATA,other,code);
 const any=teams[0]||others[0];
 if(!any){hub.innerHTML=clubNav(y,true)+muted('No se encontró el club en las ligas registradas.');return}
 const name=any.row.club;
 const origin=teams.find(t=>t.key.replaceAll(':','-')===from)||teams[0];
 const back=origin?[origin.sport,origin.gender,origin.div].join('/'):'triatlon/men/1';
 const path='/espana/club/'+encodeURIComponent(code);
 const title='<div class="pageHead">'+link('#'+y+'/espana/'+back,'← Volver a la liga','source')+'<button data-copy>Copiar enlace</button></div>'+
  '<h2 class="title">'+esc(name)+'</h2>'+muted(code+' · '+teams.length+' de 4 equipos en las ligas registradas de '+y)+
  tabs(['2026','2027'].map(yr=>['#'+yr+path,yr,yr===y]));
 document.title=name+' · TriRank '+y;
 const cards=teams.sort((a,b)=>Number(b===origin)-Number(a===origin)||Number(b.sport===origin.sport)-Number(a.sport===origin.sport))
  .map(t=>clubTeamCard(y,t,others.find(a=>a.sport===t.sport&&a.gender===t.gender))).join('');
 const missing=others.filter(t=>!teams.some(a=>a.sport===t.sport&&a.gender===t.gender));
 const note=missing.length?muted('Solo en '+other+' en los datos disponibles: '+missing.map(t=>(t.sport==='duatlon'?'duatlón':'triatlón')+(t.gender==='men'?' masculino':' femenino')).join(', ')+'.'):'';
 hub.innerHTML='<div id="clubProfile" data-code="'+attr(code)+'">'+title+note+
 (cards?'<div class="clubTeams">'+cards+'</div>'+muted('La línea muestra el puesto en la general tras cada jornada. Pts: puntos de la prueba. Desc.: valor descartado en ese corte. En Tercera, TriRank calcula la general a partir de los puestos oficiales.'):'')+
 source('https://live.triatlon.org/leagues','FETRI Live')+'</div>';
}

function clubNav(y,active){
 return tabs([['#'+y+'/espana','Agenda',!active],['#'+y+'/espana/triatlon/men/1','Ligas de clubes',active]]);
}
function clubPage(y,sport,g,div){
 const key=[sport,g,div].join(':'),table=DATA.leagues[y][key],third=div==='3';
 const days=leagueDays[y+sport].filter(([label])=>!third||['Clubes','Parejas'].includes(label));
 const titles={triatlon:'Triatlón',duatlon:'Duatlón'};
 const desc={CRE:'Contrarreloj por equipos',Relevos:'Relevos',Clubes:'Por clubes',Parejas:'Relevos por parejas',Sprint:'SuperSprint por clubes',Mixto:'Relevos mixtos','2×2':'Relevos 2×2'};
 const full=days.length,latest=table?.rounds||0;
 const roster=y==='2027'?DATA.clubRosters[key]:null;
 const rulePage=(y==='2027'?(sport==='triatlon'?158:166):(sport==='triatlon'?151:158))+(third?(y==='2027'?5:4):0);
 const rules=source(leagueRules[y]+'#page='+rulePage,'Bases '+y);
 const href='#'+y+'/espana/'+sport+'/'+g+'/'+div;
 const tournament=titles[sport]+' · '+(g==='men'?'Masculina':'Femenina')+' · '+div+'ª División';
 const exception=key==='duatlon:women:2'&&y==='2026';
 const seriesLink=source('https://live.triatlon.org/leagues','FETRI Live');
 const prev=y==='2027'?link(href.replace('2027','2026'),'Ver 2026 →','source'):link(href.replace('2026','2027'),'Ver 2027 →','source');
 const snapshots=Array.from({length:latest},(_,i)=>[String(i+1),'Tras J'+(i+1)+' · '+days[i][0]]);
 const header='<div class="pageHead"><h2>España · '+y+'</h2>'+seriesLink+'</div>'+clubNav(y,true);
 const filters='<div class="filters clubFilters">'+choose('clubSport','Liga',Object.entries(titles),sport)+
 choose('clubGender','Categoría',[['men','Masculina'],['women','Femenina']],g)+
 choose('clubDivision','División',['1','2','3'].map(d=>[d,d+'ª División']),div)+
 (table?choose('clubRound','Clasificación',snapshots,String(latest)):'<div class="preseason">Pretemporada</div>')+'</div>';
 const find=table||roster?'<label class="clubFind">Club<input id="clubQuery" type="search" placeholder="Nombre o código" autocomplete="off"></label>':'';
 const promotion=div==='1'?'Descienden los cuatro últimos a Segunda.':div==='2'?'Suben los cuatro primeros a Primera y pierden la categoría los cuatro últimos.':'Suben los cuatro primeros a Segunda.';
 const tie=third?'Suman las dos jornadas. En caso de empate prevalece el puesto por clubes, después el de parejas.':'Cuentan las seis mejores puntuaciones de siete. En el empate final prima la prueba por clubes y después la última jornada. Los cortes intermedios mantienen el neto publicado por la FETRI.';
 const info='<details class="leagueInfo"><summary>Jornadas y reglamento</summary>'+muted(tie+' '+promotion+' Las renuncias y las decisiones federativas pueden cambiar la composición definitiva. Las ausencias justificadas NP o NS no son descartables.')+
 grid(['Jornada','Prueba','Sede','Fecha','Máximo'],days.map(([label,city,date],i)=>['J'+(i+1),desc[label],city,date||'Pendiente',label==='Clubes'?90:['Relevos','Mixto'].includes(label)?45:60]))+
 muted('Tablas de 90, 60 y 45 puntos: del 1.º al 15.º se restan 6, 4 y 3 puntos por puesto, respectivamente.')+rules+'</details>';
 document.title=tournament+' · TriRank '+y;
 hub.innerHTML=header+section('Ligas nacionales de clubes',filters+'<div class="clubBar"><div><strong>'+tournament+'</strong><div id="clubStatus" class="muted"></div></div>'+find+'</div><div id="clubBoard"></div>'+info,prev);
 const change=()=>location.hash='#'+y+'/espana/'+E('clubSport').value+'/'+E('clubGender').value+'/'+E('clubDivision').value;
 for(const id of ['clubSport','clubGender','clubDivision'])E(id).onchange=change;
 const draw=()=>{
  const n=Number(E('clubRound')?.value||0),final=n===full,archive=final&&y==='2026';
  const all=table?clubStandings(table,n):roster||[];
  const q=norm(E('clubQuery')?.value);
  const rows=all.filter(a=>norm(a.club+' '+a.code).includes(q));
  const subtitle=table?(final?'Cierre':'Jornada '+n+' de '+full)+(table.official?' · Neto oficial FETRI':' · Cálculo TriRank'):'Dorsales provisionales · Inicio '+days[0][2];
  E('clubStatus').textContent=all.length?rows.length+' de '+all.length+' clubes · '+subtitle:'Sin clasificación publicada en TriRank';
  let note='';
  if(!table)note=muted(third?'Faltan los resultados oficiales de las jornadas de '+days[0][1]+'. Los cuatro primeros obtendrán plaza en Segunda.':'La FETRI ha publicado dorsales provisionales. Las posiciones y los puntos aparecerán tras la primera jornada.')+rules;
  else if(!table.official){
   const links=table.keys.slice(0,n).map((keys,i)=>{
    const event=keys[0].split(':')[0];
    const city=sport==='triatlon'?'roquetas':'albacete';
    const slug='campeonato de españa de '+titles[sport].toLowerCase()+' por '+(i?'relevos-parejas':'clubes')+' - '+city+' '+y;
    return source('https://live.triatlon.org/ch/'+y+'/'+event+'/'+encodeURIComponent(slug)+'/tab/results/event/'+keys.at(-1),'J'+(i+1)+' · '+days[i][0]);
   }).join('');
   note=muted('La FETRI publica las llegadas por separado. TriRank aplica las tablas de 90 y 60 puntos a los puestos oficiales. Orden calculado, no clasificación conjunta oficial. «—» indica que no consta puesto; no se presupone DNS. Solo se suman los resultados disponibles.')+links;
  }else note=muted('Corte oficial de liga · '+shortDate(table.updated)+'. Se respeta el orden de FETRI Live. Un cero publicado no equivale por sí solo a una ausencia.');
  if(archive&&(exception||third))note+=source(leagueNews[sport],'Ascensos confirmados');
  if(archive&&exception)note+='<p class="leagueNotice">Empate a 290 puntos: FETRI Live muestra 4.º a Inforhouse y 5.º a Squali. La FETRI confirmó el ascenso de Squali, que sumó 78 puntos por clubes frente a los 60 de Inforhouse.</p>';
  const labels={first:final?'Campeón':'Líder',up:archive?'Ascenso':'Zona de ascenso',down:archive?'Descenso':'Zona de descenso'};
  const legend=table?'<div class="leagueLegend">'+Object.keys(labels).filter(t=>t==='first'?div==='1':t==='up'?div!=='1':!third).map(t=>'<span class="leagueMark '+t+'">'+labels[t]+'</span>').join('')+(table.official&&n>1&&!third?'<span><s>Pts</s> Descarte · * mínimo repetido, se resta una vez</span>':'')+'</div>':'';
  const cols=days.map(([label,city,date],i)=>'<th title="'+desc[label]+' · '+city+' · '+(date||'Por confirmar')+'">J'+(i+1)+' · '+label+'<small>'+ (date||'Pendiente')+'</small></th>').join('');
  const head='<tr><th>'+(table?'Pos.':'Dor.')+'</th><th>Club</th><th>Total</th>'+cols+(table?.official&&!third?'<th>Descarte</th>':'')+'</tr>';
  const body=rows.map(a=>{
   const zone=clubZone(y,key,a,n,all.length);
   const minima=n>1&&table?.official&&!third?a.points.slice(0,n).filter(x=>x===a.drop).length:0;
   const cells=days.map((day,i)=>{
    if(i>=n)return '<td class="leagueEmpty">—</td>';
    const value=a.points[i],rank=a.ranks?.[i];
    const drop=minima&&a.drop===value;
    const points=drop?(minima>1?value+'*':'<s>'+value+'</s>'):value;
    return '<td>'+(rank&&Number.isInteger(rank)?'<small>'+rank+'.º</small>':'')+(value===null?esc(rank||'—'):points)+'</td>';
   }).join('');
   const discard=n>1?(a.drop?'−'+a.drop:'0'):'—';
   const profileUrl='#'+y+'/espana/club/'+encodeURIComponent(clubId(a))+'/'+[sport,g,div].join('-');
   return '<tr class="'+zone+'"><td title="'+(labels[zone]||'')+'">'+esc(table?a.pos||'—':a.bib)+'</td><td>'+link(profileUrl,esc(a.club),'clubLink')+'<small>'+esc(a.code)+(zone?' · '+labels[zone]:'')+'</small></td><td>'+(a.total??'—')+'</td>'+cells+(table?.official&&!third?'<td>'+discard+'</td>':'')+'</tr>';
  }).join('');
  E('clubBoard').innerHTML=legend+(all.length?'<div class="gridScroll leagueScroll" tabindex="0"><table class="clubTable" aria-label="'+tournament+'"><thead>'+head+'</thead><tbody>'+body+'</tbody></table></div>':'')+(all.length&&!rows.length?muted('No hay clubes con ese nombre o código.'):'')+note;
 };
 if(E('clubQuery'))E('clubQuery').oninput=draw;
 if(E('clubRound'))E('clubRound').onchange=draw;
 draw();
}
