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
   return '<tr class="'+zone+'"><td title="'+(labels[zone]||'')+'">'+esc(table?a.pos||'—':a.bib)+'</td><td>'+esc(a.club)+'<small>'+esc(a.code)+(zone?' · '+labels[zone]:'')+'</small></td><td>'+(a.total??'—')+'</td>'+cells+(table?.official&&!third?'<td>'+discard+'</td>':'')+'</tr>';
  }).join('');
  E('clubBoard').innerHTML=legend+(all.length?'<div class="gridScroll leagueScroll" tabindex="0"><table class="clubTable" aria-label="'+tournament+'"><thead>'+head+'</thead><tbody>'+body+'</tbody></table></div>':'')+(all.length&&!rows.length?muted('No hay clubes con ese nombre o código.'):'')+note;
 };
 if(E('clubQuery'))E('clubQuery').oninput=draw;
 if(E('clubRound'))E('clubRound').onchange=draw;
 draw();
}
