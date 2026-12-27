const hub=E('hub'), nav=E('primary'), groups={'2026':DATA.series,'2027':DATA.next};
const genders=['men','women'], genderName=g=>g==='men'?'Hombres':'Mujeres';
const uid=a=>a.profile.match(/profile\/(\d+)/)?.[1]||a.profile.split('/').filter(Boolean).at(-1);
const record=(y,s,g)=>DATA.history[y+s.meta.id+g]||[];
function move(y,s,g,a){
 const old=record(y,s,g).at(-2)?.rows[uid(a)];
 return old?old[0]-a.position:null;
}
const raceday=r=>r.date.slice(0,10), finishDay=r=>r.date.includes('/')?r.date.slice(0,8)+r.date.slice(-2):raceday(r);
const madrid=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Madrid'});
const competing=(r,g)=>!r.gender||r.gender==='both'||r.gender===g;
const category=(r,g)=>competing(r,g)?g:r.gender;
const link=(url,content,cl='')=>'<a class="'+cl+'" href="'+attr(url)+'">'+content+'</a>';
const raceLink=(y,s,r,g='men')=>'#'+y+'/carrera/'+s.meta.id+'/'+category(r,g)+'/'+encodeURIComponent(r.id);
const personLink=(y,s,g,a)=>'#'+y+'/atleta/'+s.meta.id+'/'+g+'/'+encodeURIComponent(uid(a));
const tableLink=(y,s,g='men')=>'#'+y+'/ranking/'+s.meta.id+'/'+g;
const person=(y,s,g,a)=>link(personLink(y,s,g,a),flag(a.country2||NOC2[a.country])+' '+esc(a.name),'person');
const section=(title,body,more='')=>'<section class="tile"><div class="tileHead"><h2>'+esc(title)+'</h2>'+more+'</div>'+body+'</section>';
const muted=t=>'<p class="muted">'+esc(t)+'</p>';
const badge=s=>'<span class="tag '+s.meta.id+'">'+esc(s.meta.short)+'</span>';
const tabs=(items)=>'<div class="switch">'+items.map(([href,t,active])=>link(href,esc(t),active?'on':'')).join('')+'</div>';
const source=(u,t='Fuente oficial')=>/^https:\/\//.test(u)?'<a class="source" target="_blank" rel="noopener" href="'+attr(u)+'">'+esc(t)+' ↗</a>':'';
const label=r=>r.gender==='men'||r.gender==='women'?genderName(r.gender):'Hombres y mujeres';
const raceName=r=>r.name.replace(/^202[67] /,'').replace('World Triathlon Cup','Copa del Mundo');
const region=code=>{try{return new Intl.DisplayNames(['es'],{type:'region'}).of(NOC2[code])||code}catch{return code}};
function schedule(y,id=''){
 const seen=new Set(),items=[];
 for(const s of Object.values(groups[y])){
  if(id&&s.meta.id!==id)continue;
  for(const r of s.races){
   if(!r.date.startsWith(y))continue;
   const key=r.country+':'+r.id+':'+r.date.slice(0,7)+':'+(r.gender||'both');
   if(seen.has(key))continue;seen.add(key);items.push({s,r,y});
  }
 }
 return items.sort((a,b)=>a.r.date.localeCompare(b.r.date));
}
function fixture({s,r,y}){
 const day=fd(r.date).split(' ');
 return link(raceLink(y,s,r),'<span class="day">'+esc(day[0])+'<small>'+esc(day[1])+'</small></span><span class="city">'+flag(NOC2[r.country])+' '+esc(r.city||r.name)+'<small>'+esc(label(r))+' · '+esc(y)+'</small></span>'+badge(s)+'<span>›</span>','eventRow');
}
function listCard(y,s,g,a,extra=''){
 return '<div class="athRow"><b>'+a.position+'</b>'+person(y,s,g,a)+'<strong>'+esc(extra||pts(a.total))+'</strong></div>';
}
const menu=[['inicio','Inicio','M3 11 12 3l9 8v10h-6v-7H9v7H3Z'],['ranking','Clasificación','M4 20v-9h4v9M10 20V4h4v16M16 20v-6h4v6'],['calendario','Calendario','M3 6h18v15H3ZM7 3v5m10-5v5M3 11h18'],['espana','España','M5 21V4C10 1 14 7 20 4V15C14 18 10 12 5 15'],['comparar','Comparar','M3 8h17l-5-5m6 13H4l5 5'],['la28','LA28','M5 3h14v6a7 7 0 0 1-14 0ZM12 16v5m-5 0h10M5 6H2q0 7 5 7m12-7h3q0 7-5 7']];
const icon=path=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>';
document.querySelector('.hero-inner').append(nav);
const actions=document.createElement('div');actions.className='headerActions';
actions.innerHTML='<button id="theme" aria-label="Cambiar tema"></button>';
actions.prepend(year,E('alerts'));document.querySelector('.hero-inner').append(actions);
function theme(dark){
 document.documentElement.classList.toggle('dark',dark);E('theme').textContent=dark?'☀':'☾';E('theme').title=dark?'Modo claro':'Modo oscuro';
}
theme(get('dark',false));
E('theme').onclick=()=>{const v=!document.documentElement.classList.contains('dark');theme(v);put('dark',v)};
year.onchange=()=>{
 put('year',year.value);
 const page=E('clubProfile')?'espana/club/'+E('clubProfile').dataset.code:
  E('clubSport')?'espana/'+E('clubSport').value+'/'+E('clubGender').value+'/'+E('clubDivision').value:
  E('kind')?.value==='D'?'espana/distancia':
  currentPage==='ranking'?'ranking/'+state.series+'/'+state.gender:
  ['inicio','calendario','la28','comparar','espana'].includes(currentPage)?currentPage:'inicio';
 location.hash='#'+year.value+'/'+page;
};
E('calendar').onclick=()=>location.hash='#'+year.value+'/calendario';
els.head.onclick=e=>{const b=e.target.closest('[data-race]');if(b)location.hash=raceLink(year.value,S(),races().find(r=>r.id===b.dataset.race),state.gender)};
els.series.forEach(b=>b.onclick=()=>location.hash=tableLink(year.value,season()[b.dataset.series],state.gender));
els.gender.forEach(b=>b.onclick=()=>location.hash=tableLink(year.value,S(),b.dataset.gender));
let currentPage;
function route(){
 if(E('modal').open)E('modal').close();
 const [y,p,id,g,param]=location.hash.slice(1).split('/');
 if(y==='2026'||y==='2027')year.value=y;
 const yr=year.value;
 state.series=Object.hasOwn(season(),id)?id:'wtcs';state.gender=g==='women'?'women':'men';
 let token='';try{token=decodeURIComponent(param||'')}catch{}
 currentPage=p||'inicio';
 const ranking=p==='ranking';
 E('rankings').hidden=!ranking;hub.hidden=ranking;hub.innerHTML='';
 document.body.classList.toggle('inRanking',ranking);
 nav.innerHTML=menu.map(([key,name,path])=>link('#'+yr+'/'+key,icon(path)+(key==='ranking'?'<span class="longNav">Clasificación</span><span class="shortNav">Ranking</span>':name),currentPage===key?'on':'')).join('');
 E('alerts').textContent='Avisos'+(notices.length?' ('+notices.length+')':'');
 document.title='TriRank · '+(menu.find(x=>x[0]===p)?.[1]||'Triatlón')+' '+yr;
 if(ranking){refresh(true);els.shell.scrollLeft=els.shell.scrollTop=0}
 else if(p==='calendario')calendarPage(yr);
 else if(p==='espana'&&id==='club')clubProfile(yr,g,token);
 else if(p==='espana'&&['triatlon','duatlon'].includes(id))clubPage(yr,id,state.gender,['1','2','3'].includes(token)?token:'1');
 else if(p==='espana')spainPage(yr,id==='distancia');
 else if(p==='carrera'&&races().some(r=>r.id===token))racePage(yr,S(),state.gender,races().find(r=>r.id===token));
 else if(p==='atleta'&&athletes().some(a=>uid(a)===token))profile(yr,S(),state.gender,athletes().find(a=>uid(a)===token));
 else if(p==='comparar')compare(yr,id,g,token);
 else if(p==='la28')olympics(yr,state.gender,token);
 else home(yr);
 window.scrollTo(0,0);
}
window.addEventListener('hashchange',route);
function home(y){
 const items=schedule(y),up=items.filter(x=>x.r.status==='upcoming'&&finishDay(x.r)>=madrid());
 const done=items.filter(x=>x.r.status==='completed').reverse();
 const last=done.length?done:schedule('2026').filter(x=>x.r.status==='completed').reverse();
 const first=up[0]||last[0],{s,r}=first;
 const days=Math.ceil((Date.parse(raceday(r))-Date.parse(madrid()))/86400000);
 const caption=up.length?(days>0?'Faltan '+days+' días':'Este fin de semana'):'Último resultado';
 const spotlight='<div class="spot"><div class="terrain"></div><div class="front"><div class="over">'+(up.length?'Próxima cita':'Cierre de temporada')+' · '+esc(s.meta.short)+'</div><h2>'+esc(r.city)+'</h2><p>'+esc(raceName(r))+'</p><p>'+flag(NOC2[r.country])+' '+esc(region(r.country))+' &nbsp; / &nbsp; '+esc(fd(r.date))+' '+first.y+'</p>'+link(raceLink(first.y,s,r),'Ver carrera &nbsp; →','go')+'<b>'+caption+'</b></div></div>';
 const more=link('#'+y+'/calendario','Ver todo →');
 const recent=(up.length?up.slice(1):done.slice(1)).slice(0,4);
 let top='',spain='',saved='',movements=[];
 for(const [id,v] of Object.entries(season())){
  const coming=up.find(x=>x.s===v);
  const a=v.men.length||v.women.length;
  top+='<article class="tile leader">'+link(tableLink(y,v),badge(v)+'<strong>↗</strong>','tileHead');
  for(const g of genders){
    const l=v[g][0],esp=v[g].find(x=>x.country==='ESP');
    if(l)top+='<div class="leaderRow"><small>'+genderName(g)+'</small>'+person(y,v,g,l)+'<b>'+pts(l.total)+'</b></div>';
    if(esp)spain+='<div class="contextLine">'+badge(v)+' '+genderName(g)+'</div>'+listCard(y,v,g,esp);
    for(const x of v[g]){
     const n=move(y,v,g,x);
     if(n)movements.push({n,x,g,v});
     if(favorites.has(identity(x,g)))saved+=badge(v)+listCard(y,v,g,x);
    }
  }
  top+=(!a?muted(coming?'Apertura · '+fd(coming.r.date)+' · '+coming.r.city:'A la espera del ranking')+link(tableLink(y,v),'Calendario y reglas →','source'):'')+'</article>';
 }
 const changes=movements.sort((a,b)=>Math.abs(b.n)-Math.abs(a.n)).slice(0,6).map(({n,x,g,v})=>badge(v)+listCard(y,v,g,x,n>0?'▲ '+n:'▼ '+(-n))).join('');
 hub.innerHTML='<div class="pageHead"><h2>Triatlón profesional</h2>'+link('#'+y+'/ranking','Clasificaciones →','source')+'</div><div class="duo">'+spotlight+section(up.length?'En el calendario':'Más resultados',recent.map(fixture).join('')||muted('No hay más citas anunciadas.'),more)+'</div><h2 class="sub">Circuitos · '+y+'</h2><div class="leaders">'+top+'</div><div class="blocks">'+
 section('Últimos resultados'+(!done.length?' · 2026':''),last.slice(0,5).map(fixture).join(''))+
 section('España · mejor puesto',spain||muted('Sin representantes por ahora.'),link('#'+y+'/la28','Ver LA28 →'))+
 '<div>'+section('Mis favoritos',saved||muted('Marca la estrella junto a un triatleta en la clasificación para seguirlo aquí.'))+section('Cambios de posición',changes||muted('Se mostrarán cuando haya dos cortes oficiales distintos de una clasificación.'))+'</div></div>';
}
const choose=(id,title,opts,value)=>'<label>'+esc(title)+'<select id="'+id+'">'+opts.map(([k,t])=>'<option value="'+attr(k)+'" '+(k===value?'selected':'')+'>'+esc(t)+'</option>').join('')+'</select></label>';
function spainPage(y,longDistance=false){
 const tags={N:'Nacionales FETRI',L:'Ligas de clubes',D:'Media y larga',P:'Circuitos populares',I:'Internacionales'};
 const {sources,events,regions}=DATA.spain;
 const items=events.filter(([date])=>date.startsWith(y)).map(([date,tags,city,title,key,distance=''])=>({date,tags,city,title,key,url:sources[key],distance}));
 for(const {s,r} of schedule(y).filter(x=>x.r.country==='ESP')){
  const distance=s.meta.id==='ironman'?(r.type==='half'?'MD':'LD'):s.meta.id==='t100'?'100':'';
  items.push({key:r.id,date:r.date,tags:distance?'ID':'I',city:r.city,title:raceName(r),url:raceLink(y,s,r),s,distance});
 }
 for(const a of items){
  a.area=Object.keys(regions).find(k=>regions[k].includes(a.city))||'';
  if(a.distance)a.guide=DATA.spain.guides[raceday(a)+':'+a.key];
 }
 const areas=Object.keys(regions).filter(k=>items.some(a=>a.area===k)).map(k=>[k,k]);
 const distances={MD:'Media',LD:'Larga','MD+LD':'Media y larga','100':'100 km'};
 items.sort((a,b)=>a.date.localeCompare(b.date));
 hub.innerHTML='<div class="pageHead"><h2>España · '+y+'</h2>'+source('https://triatlon.org/competiciones/calendario/','Calendario FETRI')+'</div>'+
 clubNav(y,false)+
 section('Agenda de competiciones','<div class="filters agendaFilters">'+choose('kind','Competición',[['','Todas'],...Object.entries(tags)],longDistance?'D':'')+
 choose('distanceES','Distancia',[['','Todas'],['MD','Media'],['LD','Larga'],['100','T100 · 100 km']])+
 choose('areaES','Comunidad autónoma',[['','Todas'],...areas])+
 choose('monthES','Mes',[['','Todos'],...[...new Set(items.map(a=>a.date.slice(5,7)))].map(m=>[m,new Date(y+'-'+m+'-01T12:00Z').toLocaleString('es',{month:'long'})])])+
 '<label>Sede o prueba<input type="search" id="searchES" placeholder="Ej. Águilas"></label>'+choose('periodES','Fechas',[['','Todo el año'],['next','Próximas'],['past','Anteriores']])+'</div>'+guideOptions(items)+'<p class="muted" id="totalES" aria-live="polite"></p><div id="events"></div>',
 source(sources[y],'Programa nacional'))+
 muted('Selección de pruebas con fecha publicada. El filtro «Media y larga» incluye las T100, que también puedes aislar por distancia. Los títulos nacionales y las carreras profesionales de una sede se muestran por separado. Consulta los cambios en la fuente de cada cita.');
 E('kind').onchange=()=>history.replaceState(null,'','#'+y+'/espana'+(E('kind').value==='D'?'/distancia':''));
 let guideFilter='';
 const draw=()=>{
  const today=madrid();
  const results=items.filter(a=>guideMatches(a,guideFilter)&&a.tags.includes(E('kind').value)&&a.date.slice(5,7).includes(E('monthES').value)&&
    (!E('distanceES').value||a.distance.split('+').includes(E('distanceES').value))&&(!E('areaES').value||a.area===E('areaES').value)&&
    norm(a.city+' '+a.title+' '+a.area).includes(norm(E('searchES').value))&&(!E('periodES').value||(finishDay(a)>=today)===(E('periodES').value==='next')));
  E('totalES').textContent=results.length+' de '+items.length+' citas · '+y;
  E('events').innerHTML=results.map((a,i)=>{
   const [day,month]=fd(a.date).split(' ');
   const name=a.s?a.s.meta.short:a.tags.includes('L')?'Liga':a.tags.includes('N')?'FETRI':a.tags.includes('I')?'Internacional':a.tags.includes('P')?'Popular':'Autonómica';
   const badge=distances[a.distance]||name;
   const detail=[a.title,a.area,a.s&&a.distance?name:''].filter(Boolean).join(' · ');
   const row='<span class="day">'+day+'<small>'+month+'</small></span><span class="city">'+esc(a.city)+'<small>'+esc(detail)+'</small>'+(a.guide?guideSummary(a,today):'')+'</span><span class="tag '+({MD:'wtcs',LD:'ironman','MD+LD':'t100'}[a.distance]||a.s?.meta.id||({Liga:'wtcs',FETRI:'olympic',Popular:'t100'}[name]||''))+'">'+esc(badge)+'</span>';
   if(a.guide)return '<button type="button" class="eventRow guideRow" data-entry="'+i+'" aria-haspopup="dialog">'+row+'<span class="showGuide">Ficha ›</span></button>';
   return '<a class="eventRow" href="'+attr(a.url)+'"'+(a.s?'':' target="_blank" rel="noopener" title="'+attr(new URL(a.url).hostname)+'"')+'>'+row+(a.s?'›':'↗')+'</a>';
  }).join('')||muted('No hay citas con esos filtros.');
  E('events').onclick=e=>{
   const button=e.target.closest('[data-entry]');
   if(button)openGuide(results[button.dataset.entry]);
  };
 };
 if(E('guideFilters'))E('guideFilters').onclick=e=>{
  const button=e.target.closest('[data-guide-filter]');
  if(!button)return;
  guideFilter=button.dataset.guideFilter;
  for(const b of E('guideFilters').children)b.setAttribute('aria-pressed',String(b===button));
  draw();
 };
 hub.querySelector('.filters').oninput=draw;draw();
}
function calendarPage(y){
 hub.innerHTML=section('Calendario · '+y,'<div class="filters">'+choose('circuit','Circuito',[['','Todos'],...Object.entries(season()).map(([k,s])=>[k,s.meta.short])])+choose('cat','Categoría',[['','Ambas'],['men','Hombres'],['women','Mujeres']])+choose('when','Estado',[['','Todas'],['upcoming','Pendientes'],['completed','Con resultados']])+'<label>Sede<input id="city" type="search" placeholder="Buscar"></label></div><div id="events"></div>');
 const draw=()=>{
 let month='';const rows=schedule(y,E('circuit').value).filter(({r})=>(!E('cat').value||competing(r,E('cat').value))&&(!E('when').value||r.status===E('when').value)&&norm(r.city+r.name+r.country+region(r.country)).includes(norm(E('city').value)));
 E('events').innerHTML=rows.map(x=>{
 const m=new Date(raceday(x.r)+'T12:00Z').toLocaleString('es',{month:'long',timeZone:'UTC'});
 const header=m===month?'':'<h3>'+m+'</h3>';month=m;
 return header+fixture(x);
 }).join('')||muted('No hay pruebas para estos filtros.');
 };
 hub.querySelector('.filters').oninput=draw;draw();
}
const seconds=v=>/^(?:\d{1,2}:)?\d{1,2}:\d\d$/.test(v)?v.split(':').reduce((n,x)=>60*n+Number(x),0):null;
const duration=n=>[Math.floor(n/3600),Math.floor(n/60)%60,n%60].map(x=>('0'+x).slice(-2)).join(':');
function grid(headers,rows){
 return '<div class="gridScroll"><table class="dataGrid"><thead><tr>'+headers.map(t=>'<th>'+esc(t)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(cells=>'<tr>'+cells.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
function headline(y,s,g,name,extra=''){
 document.title=name+' · TriRank '+y;
 return '<div class="pageHead">'+link(tableLink(y,s,g),'← '+esc(s.meta.short)+' · '+genderName(g),'source')+'<button data-copy>Copiar enlace</button></div><h2 class="title">'+esc(name)+'</h2>'+extra;
}
hub.addEventListener('click',async e=>{
 const b=e.target.closest('[data-copy]');if(!b)return;
 try{await navigator.clipboard.writeText(location.href);b.textContent='Enlace copiado'}catch{b.textContent='Copia la URL del navegador'}
});
function downloadEvent(r,s){
 const date=d=>d.slice(0,10).replaceAll('-','');
 const end=new Date(Date.parse(finishDay(r))+86400000).toISOString();
 const clean=t=>t.replace(/[\\,;]/g,c=>'\\'+c).replace(/[\r\n]+/g,' ');
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//TriRank//Calendario//ES','BEGIN:VEVENT',
 'UID:'+r.id+'-'+raceday(r)+'-'+(r.gender||'both')+'@marcosvg9.github.io',
 'DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').slice(0,15)+'Z',
 'DTSTART;VALUE=DATE:'+date(raceday(r)),'DTEND;VALUE=DATE:'+date(end),
 'SUMMARY:'+clean(raceName(r)),'LOCATION:'+clean(r.city+', '+region(r.country)),
 'DESCRIPTION:'+clean(label(r)+' · Fechas del evento. Confirma la salida con el organizador.'),
 'URL:'+(r.source||s.meta.sourceUrl),'END:VEVENT','END:VCALENDAR',''];
 const encoder=new TextEncoder();
 const calendar=lines.map(line=>{
  let length=0,out='';
  for(const char of line){
   const bytes=encoder.encode(char).length;
   if(length+bytes>75){out+='\r\n ';length=1}
   out+=char;length+=bytes;
  }
  return out;
 }).join('\r\n');
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([calendar],{type:'text/calendar;charset=utf-8'}));
 a.download='TriRank-'+r.id+'-'+raceday(r)+'.ics';
 a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
function startPanel(y,r,g,isIM){
 const cut=DATA.starts[r.id+':'+g];
 if(cut?.document)return muted('Documento del organizador · '+shortDate(cut.date))+source(cut.document,'Abrir lista PRO');
 if(!cut)return muted(r.id==='t100-mar'?'El anuncio del Tour indica hombres y el programa de la sede, mujeres. Pendiente de aclaración.':'Sin lista verificada en TriRank para esta categoría.')+source(isIM?'https://www.ironman.com/community/pro-athletes':r.source,isIM?'IRONMAN · PRO Start Lists':'Organizador');
 const rows=cut.rows,esp=rows.filter(a=>a.noc==='ESP');
 const prev=Date.parse(madrid())-Date.parse(cut.date)>2*86400000;
 return muted((prev?'Última consulta guardada, puede haber cambios · ':'Consulta · ')+shortDate(cut.date)+' · '+genderName(g))+
 source(cut.url,'World Triathlon · lista de salida')+
 (rows.length?'<p>'+rows.length+' inscritos · '+esp.length+' de España</p><button id="filterStart">Solo España</button><div id="startGrid"></div>':muted('La lista oficial consultada no contenía inscritos. No se incluye la lista de espera.'));
}
function racePage(y,s,g,r){
 const v=s[g].map(a=>({a,x:resultFor(a,r)})).filter(o=>o.x).sort((a,b)=>(Number(a.x.position)||9999)-(Number(b.x.position)||9999));
 const winner=v.find(o=>Number(o.x.position)===1);
 const first=seconds(winner?.x.time);
 const isIM=s.meta.id==='ironman',isT=s.meta.id==='t100';
 const broadcast=DATA.coverage.broadcasts[r.id];
 const showTime=broadcast?new Date(broadcast).toLocaleString('es-ES',{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Madrid'}):'';
 const distances=isIM?(/70\.3/.test(r.name)?'1,9 km · 90 km · 21,1 km':'3,8 km · 180 km · 42,2 km'):isT?'2 km · 80 km · 18 km':'';
 const resultURL=v.find(o=>o.x.eventUrl)?.x.eventUrl;
 const url=isIM&&resultURL?resultURL.replace(/\/?(results)?$/,'/results'):resultURL||r.source||s.meta.sourceUrl;
 const twin=s.races.filter(x=>x.id===r.id);
 const links=genders.filter(h=>twin.some(t=>competing(t,h))).map(h=>[raceLink(y,s,twin.find(t=>competing(t,h)),h),genderName(h),h===g]);
 const times=['swim','t1','bike','t2','run'].filter(f=>v.some(o=>o.x[f]));
 const names={swim:'Natación',t1:'T1',bike:'Ciclismo',t2:'T2',run:'Carrera'};
 const rows=v.map(({a,x})=>{
  const t=seconds(x.time),gap=first!==null&&t!==null&&t>first&&Number(x.position)>0?'+'+duration(t-first):'—';
  return [esc(x.position),person(y,s,g,a),...times.map(f=>esc(x[f]||'—')),esc(x.time||'—'),gap,pts(x.points),x.counted?'Sí':'No'];
 });
 const paired=y==='2027'?DATA.series[s.meta.id].races.find(t=>t.country===r.country&&norm(t.city)===norm(r.city)&&competing(t,g)):null;
 const historic=paired?link(raceLink('2026',DATA.series[s.meta.id],paired,g),'Ver sede en 2026 →','source'):'';
 const events=record(y,s,g),index=events.findIndex(e=>e.events.includes(r.id));
 const changes=index>0?v.flatMap(({a})=>{
  const cur=events[index].rows[uid(a)],old=events[index-1].rows[uid(a)];
  return cur&&old?[[person(y,s,g,a),old[0],cur[0],old[0]-cur[0]]]:[];
 }):[];
 hub.innerHTML=headline(y,s,g,raceName(r),tabs(links))+
 '<div class="blocks">'+section('Prueba','<p>'+flag(NOC2[r.country])+' '+esc(region(r.country))+' · '+esc(fd(r.date))+' '+r.date.slice(0,4)+'</p>'+(distances?muted('Distancia estándar: '+distances):'')+source(url)+historic)+
 section('Puntuación',(r.winnerPoints?'<b>Máximo: '+pts(r.winnerPoints)+'</b>':'')+muted(s.meta.rule))+
 section(v.length?'España':'Retransmisión',v.length?muted('Representantes en este desglose: '+v.filter(o=>o.a.country==='ESP').length+'.')+'<button id="espRace">Solo España</button>':muted(showTime?'Emisión: '+showTime+' · Madrid. No equivale a la salida.':'Horario sin confirmar en TriRank.')+(isIM?source('https://www.ironman.com/proseries/how-to-watch','Dónde verla'):''))
 +'</div>'+section(v.length?'Resultados · '+genderName(g):'Lista de salida',v.length?muted('Atletas presentes en la clasificación de '+s.meta.short+'. La lista completa de la prueba puede incluir otros participantes.')+'<div id="resultsGrid"></div>':startPanel(y,r,g,isIM))+
 (changes.length?section('Variación entre cortes',muted('Puede incluir otros resultados publicados al mismo tiempo.')+grid(['Nombre','Antes','Después','Cambio'],changes)):'');
 if(!v.length){
  if(E('filterStart')){
   const entries=DATA.starts[r.id+':'+g].rows;
   const byId=new Map(groups[y].olympic[g].map(a=>[uid(a),a]));
   let esp=false;
   const draw=()=>{
    const rows=entries.filter(a=>!esp||a.noc==='ESP');
    E('startGrid').innerHTML=rows.length?grid(['Dorsal','Triatleta','País'],rows.map(a=>[esc(a.bib||'—'),byId.has(a.id)?link(personLink(y,groups[y].olympic,g,byId.get(a.id)),esc(a.name)):esc(a.name),flag(NOC2[a.noc])+' '+esc(a.noc)])):muted('Ningún inscrito de España.');
    E('filterStart').textContent=esp?'Ver todos':'Solo España';
   };
   E('filterStart').onclick=()=>{esp=!esp;draw()};draw();
  }
  const action=document.createElement('button');action.textContent='Guardar en calendario';
  action.onclick=()=>downloadEvent(r,s);
  hub.querySelector('.switch').append(action);
 }
 if(v.length){
  let esp=false;
  const draw=()=>{E('resultsGrid').innerHTML=grid(['Pos.','Triatleta',...times.map(f=>names[f]),'Tiempo','Diferencia','Puntos','Computa'],rows.filter((row,i)=>!esp||v[i].a.country==='ESP'))};
  E('espRace').onclick=()=>{esp=!esp;E('espRace').textContent=esp?'Ver todos':'Solo España';draw()};draw();
 }
}
function chart(y,s,g,a){
 const points=record(y,s,g).flatMap(h=>h.rows[uid(a)]?[[h.date,...h.rows[uid(a)]]]:[]);
 if(!points.length)return '';
 const high=Math.max(...points.map(p=>p[1])),low=Math.min(...points.map(p=>p[1]));
 const path=points.map((p,i)=>[10+480*i/Math.max(1,points.length-1),10+90*(p[1]-low)/Math.max(1,high-low)]);
 const plot=points.length>1?'<svg class="trend" viewBox="0 0 500 112" aria-label="Evolución de posiciones"><polyline fill="none" stroke="currentColor" stroke-width="3" points="'+path.join(' ')+'"/>'+path.map(([x,z],i)=>'<circle cx="'+x+'" cy="'+z+'" r="4" fill="currentColor"><title>'+shortDate(points[i][0])+' · #'+points[i][1]+'</title></circle>').join('')+'</svg>':muted('Primer corte disponible. La curva aparecerá con la siguiente actualización.');
 return plot+grid(['Corte','Posición','Total'],points.reverse().map(p=>[shortDate(p[0]),p[1],pts(p[2])]));
}
function profile(y,s,g,a){
 const k=identity(a,g);
 let content='';
 for(const yr of [y,y==='2026'?'2027':'2026'])for(const other of Object.values(groups[yr])){
  const x=other[g].find(x=>identity(x,g)===k);if(!x)continue;
  const data=other.races.filter(r=>competing(r,g)&&resultFor(x,r)).map(r=>{
   const v=resultFor(x,r);return [link(raceLink(yr,other,r,g),esc(r.city||r.name)),esc(v.position),esc(v.time||'—'),pts(v.points),v.counted?'Sí':'No'];
  });
  content+=section(yr+' · '+other.meta.short+' · #'+x.position+' · '+pts(x.total),grid(['Sede','Puesto','Tiempo','Puntos','Computa'],data),link(tableLink(yr,other,g),'Clasificación →'));
 }
 hub.innerHTML=headline(y,s,g,a.name)+'<div class="pageHead"><button id="favPerson"></button>'+link('#'+y+'/comparar/'+s.meta.id+'/'+g+'/'+encodeURIComponent(uid(a)),'Comparar →','go')+'</div>'+
 section('Evolución · '+s.meta.short+' '+y,chart(y,s,g,a))+muted('Coincidencias por nombre y país · '+a.country)+content;
 const draw=()=>E('favPerson').textContent=favorites.has(k)?'★ En favoritos':'☆ Añadir a favoritos';
 E('favPerson').onclick=()=>{if(favorites.has(k))favorites.delete(k);else favorites.add(k);put('stars',[...favorites]);draw()};draw();
}
function compare(y,id,g,token){
 const series=groups[y],available=Object.entries(series).filter(([k,s])=>s.men.length||s.women.length);
 const s=available.find(([k])=>k===id)?.[1]||available[0][1];
 g=g==='women'?'women':'men';
 if(!s[g].length)g=g==='men'?'women':'men';
 const all=s[g],opts=all.map(a=>[uid(a),a.position+'. '+a.name+' · '+a.country]);
 const [one,two]=token.split('~');
 const first=all.find(x=>uid(x)===one)||all[0];
 const second=all.find(x=>uid(x)===two&&x!==first)||all.find(x=>x!==first);
 if(!second){hub.innerHTML=muted('Faltan dos triatletas clasificados.');return}
 hub.innerHTML=section('Comparador · '+y,'<div class="filters">'+choose('cs','Circuito',available.map(([k,s])=>[k,s.meta.short]),s.meta.id)+choose('cg','Categoría',genders.map(h=>[h,genderName(h)]),g)+choose('left','Triatleta A',opts,uid(first))+choose('right','Triatleta B',opts,uid(second))+'</div><button data-copy>Copiar enlace</button>')+'<div id="duel"></div>';
 const base=()=> '#'+y+'/comparar/'+E('cs').value+'/'+E('cg').value;
 E('cs').onchange=E('cg').onchange=()=>location.hash=base();
 const draw=()=>{
 const athletes=[E('left'),E('right')].map(e=>all.find(a=>uid(a)===e.value));
 const [a,b]=athletes;
 if(a===b){E('duel').innerHTML=muted('Elige dos triatletas distintos.');return}
 history.replaceState(null,'',base()+'/'+encodeURIComponent(uid(a)+'~'+uid(b)));
 const meetings=s.races.filter(r=>competing(r,g)&&athletes.every(x=>Number(resultFor(x,r)?.position)>0));
 const lines=[];
 const stat=(t,f)=>lines.push([t,...athletes.map((x,i)=>f(x,i))]);
 const finishes=x=>x.results.filter(r=>Number(r.position)>0);
 stat('Triatleta',x=>person(y,s,g,x));stat('Clasificación',x=>'#'+x.position);stat('Total',x=>pts(x.total));
 for(const [t,n] of [['Victorias',1],['Podios',3],['Top 10',10]])stat(t,x=>finishes(x).filter(r=>+r.position<=n).length);
 stat('Puesto medio',x=>finishes(x).length?nf.format(finishes(x).reduce((n,r)=>n+Number(r.position),0)/finishes(x).length):'—');
 stat('DNF / salidas registradas',x=>{const starts=x.results.filter(r=>r.position!=='DNS'),n=starts.filter(r=>r.position==='DNF').length;return starts.length?n+' / '+starts.length+' ('+nf.format(100*n/starts.length)+' %)':'—'});
 stat('Por delante en pruebas comunes', (x,i)=>meetings.filter(r=>+resultFor(x,r).position<+resultFor(athletes[1-i],r).position).length);
 for(const [k,t] of [['swim','Natación'],['bike','Bici'],['run','Carrera']]){
  const common=meetings.map(r=>athletes.map(x=>seconds(resultFor(x,r)[k]))).filter(pair=>pair.every(v=>v>0));
  if(common.length)stat(t+' · mejor parcial',(x,i)=>common.filter(p=>p[i]<p[1-i]).length+' / '+common.length);
 }
 E('duel').innerHTML=section('Balance · '+s.meta.short,grid(['Estadística',a.name,b.name],lines)+muted('Solo resultados registrados en este circuito. Los duelos exigen puesto numérico para ambos. LA28 incluye los dos periodos.'))+
 section('Enfrentamientos directos',meetings.length?grid(['Prueba',a.name,b.name],meetings.map(r=>[link(raceLink(y,s,r,g),esc(r.city)+' '+r.date.slice(0,4)),...athletes.map(x=>{const v=resultFor(x,r);return esc(v.position)+'.º · '+esc(v.time||'—')})])):muted('Sin llegadas comunes.'))+
 '<div class="leaders two">'+athletes.map(x=>section(x.name,chart(y,s,g,x))).join('')+'</div>';
 };
 E('left').onchange=E('right').onchange=draw;draw();
}
const scenario={men:{},women:{},champion:''};
function olympics(y,g,token){
 const s=groups[y].olympic,ath=s[g],coverage=DATA.coverage,{relay,world}=coverage;
 const opts=scenario[g],other=g==='men'?'women':'men';
 const calc=h=>allocate(s,coverage,h,{...scenario[h],champion:scenario.champion});
 const base=calc(g);
 const codes=[...new Set([...ath.map(a=>a.country),...world[g].rows.map(a=>a.noc)])].sort(),country=codes.includes(token)?token:'ESP';
 const href=(h,c)=>'#'+y+'/la28/olympic/'+h+'/'+c;
 const ref=ath.find(a=>a.position===30),national=ath.filter(a=>a.country===country);
 const option=c=>[c,c+' · '+region(c)];
 const unused=['unused','Sin elegible → individual'];
 const invitation=i=>choose('invite'+i,'Invitación '+(i+1),[['','Por resolver'],unused,...[...base.index.values()].map(a=>[a.id,a.noc+' · '+a.name])],opts.invites?.[i]);
 const controls=Object.keys(zones).map((z,i)=>choose('games'+i,'Juegos · '+z,[['',z==='Asia'?'Resultado de Aichi':'Por disputar'],unused,...codes.filter(c=>zone(c)===z&&world[g].rows.some(a=>a.noc===c)).map(option)],opts.games?.[z])).join('');
 hub.innerHTML='<div class="pageHead"><h2>Camino a Los Ángeles 2028</h2>'+source('https://stillmed.olympics.com/media/Documents/Olympic-Games/LA28/TRI-LA28-Qualification-System.pdf','Reglamento COI')+'</div>'+tabs(genders.map(h=>[href(h,country),genderName(h),h===g]))+
 section('Simulador de plazas · '+genderName(g),muted('Proyección al cierre de los datos disponibles, no asignación oficial. Los cupos son del comité nacional, excepto las invitaciones personales. Las vías pendientes pueden alterar el resto del reparto.')+
 '<div class="filters">'+choose('nation','País',codes.map(option),country)+
 choose('champion','Cupo del Mundial de relevos 2027',[['','Por disputar'],...codes.filter(c=>!['FRA','USA'].includes(c)&&base.teamEligible(c)).map(option)],scenario.champion)+'</div>'+
 '<details><summary>Simular invitaciones y Juegos continentales</summary>'+muted('Escenarios hipotéticos para esta categoría. Elige el primer país aún sin plaza. Si ya tiene cupo, la selección queda pendiente. Las opciones no acreditan el derecho a una invitación.')+
 '<div class="filters">'+invitation(0)+invitation(1)+controls+'</div><button id="restart">Restablecer ambos escenarios</button></details><div id="allocation"></div>')+
 section('Ranking individual · '+shortDate(s.meta.updated),muted('El puesto 30 solo es una referencia para el tercer cupo. Mundial: Top 160 a '+shortDate(world[g].updated)+', último corte disponible para ambas temporadas. Un guion indica que no consta en el corte elegible.')+
 grid(['Triatleta','LA28','Mundial','Puntos LA28','Diferencia con el 30.º'],national.map(a=>[person(y,s,g,a),a.position,base.index.get(uid(a))?.rank||'—',pts(a.total),ref?(a.total>ref.total?'+':'')+pts(a.total-ref.total):'—'])),source('https://triathlon.org/api/rankings/'+(g==='men'?13:14),'Ranking mundial'))+
 '<div id="quotaDetail"></div>'+
 section('Cómo se asignan las 55 plazas por categoría',source(coverage.games[g].url,'Aichi-Nagoya · resultados')+
 muted('2 para EE. UU. y 2 por cada Mundial de relevos (Francia en 2026 y otro comité en 2027). Si hay repetición o un país no reúne a dos hombres y dos mujeres elegibles, se pasa al siguiente del Mundial.')+
 muted('16 por ranking de relevos: primero un equipo del Top 15 por continente sin representación y después por orden global hasta ocho equipos. Las vacantes pasan al ranking individual.')+
 muted('21 por ranking olímpico, excluyendo a los dos primeros de cada equipo ya clasificado. Máximo dos por país o tres con tres atletas en el Top 30. Con dos hombres y dos mujeres por cualquier vía se puede competir en relevo.')+
 muted('2 invitaciones de la Comisión Tripartita (solicitudes del 1/10/2027 al 15/01/2028). New Flag: cinco por Juegos continentales y cinco por ranking mundial, siempre para países aún sin plaza. Orden: África, América, Asia, Europa y Oceanía. Para Asia se cruzan las llegadas de Aichi-Nagoya con el Top 160 mundial.')+
 muted('Si se cancelan los Juegos, se designa un campeonato continental. Las vacantes New Flag pasan al siguiente del mismo continente y vía; en su defecto, al ranking olímpico, como las demás renuncias. No se anticipan renuncias.')+
 muted('Requisitos al 18/05/2028: Top 160 mundial, nacimiento hasta el 31/12/2010 y misma federación desde el 18/05/2026. Se cruzan identificador, año y país actuales; no se verifican continuidad, sanciones ni decisiones del COI. El relevo y el Top 160 usan el último corte, incluso al consultar 2026.'))+
 section('Relevos mixtos · '+shortDate(relay.updated),grid(['Pos.','Equipo','Puntos','Pruebas','2 + 2 en el Top 160'],relay.rows.map(r=>[r.rank,flag(NOC2[r.noc])+' '+esc(r.noc),pts(r.points),r.totalEvents,base.teamEligible(r.noc)?'Sí':'No'])),source('https://triathlon.org/world-rankings/olympic/mixed-relay'));
 E('nation').onchange=()=>location.hash=href(g,E('nation').value);
 const simulate=()=>{
  scenario.champion=E('champion').value;
  opts.invites=[0,1].map(i=>E('invite'+i).value);
  opts.games=Object.fromEntries(Object.keys(zones).map((z,i)=>[z,E('games'+i).value]));
  const {counts,routes,pending,cap}=calc(g),opposite=calc(other).counts;
  const list=[...new Set([country,...Object.keys(counts).sort((a,b)=>counts[b]-counts[a]||a.localeCompare(b))])];
  const why=c=>routes.filter(r=>r.noc===c).map(r=>r.route+(r.n===2?' ×2':'')).join(' · ');
  E('allocation').innerHTML='<h3>'+esc(country)+' · '+(counts[country]||0)+' de '+cap(country)+' plazas posibles</h3>'+muted(why(country)||'Sin plaza en el escenario')+
  '<p><b>'+(55-pending)+' de 55</b> proyectadas · '+pending+' pendientes</p>'+
  grid(['País','Plazas','Relevo 2+2','Procedencia'],list.map(c=>[flag(NOC2[c])+' '+esc(c),counts[c]||0,counts[c]>=2&&opposite[c]>=2?'Sí':'—',esc(why(c)||'—')]));
  E('quotaDetail').innerHTML=section('Desglose de las 55 plazas',muted('Los nombres muestran la referencia del cálculo, no la selección nacional. Las dos vías continentales New Flag se muestran como Juegos y Mundial.')+
  grid(['Vía','País','Plazas','Referencia'],routes.map(r=>[esc(r.route),esc(r.noc||'Pendiente'),r.n,esc(r.detail||'—')])));
 };
 E('restart').onclick=()=>{Object.assign(scenario,{champion:'',men:{},women:{}});route()};
 E('champion').onchange=simulate;hub.querySelectorAll('details select').forEach(el=>el.onchange=simulate);simulate();
}
