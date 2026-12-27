const get=(k,f)=>{try{return JSON.parse(localStorage.getItem('trirank:'+k))??f}catch{return f}};
const put=(k,v)=>{try{localStorage.setItem('trirank:'+k,JSON.stringify(v))}catch{}};
const year=E('year'),season=()=>year.value==='2027'?DATA.next:DATA.series;
year.value=get('year','2027')==='2026'?'2026':'2027';
const identity=(a,g=state.gender)=>g+':'+norm(a.name)+':'+a.country;
const favorites=new Set(get('stars',[]));
let onlyStars=false;
const shortDate=d=>d?d.slice(0,10).split('-').reverse().join('/'):'—';
const previous=get('snapshot',{}),snapshot={},notices=get('alerts',[]);
for(const [y,series] of [['2026',DATA.series],['2027',DATA.next]])for(const [id,s] of Object.entries(series))for(const g of ['men','women']){
 const key=y+id+g, before=previous[key];
 const ranks=Object.fromEntries(s[g].map(a=>[identity(a,g),a.position]));
 const signature=JSON.stringify(s[g].map(a=>[a.name,a.position,a.total,a.results.map(r=>[r.raceId,r.points,r.counted,r.position])]));
 let hash=0;for(let i=0;i<signature.length;i++)hash=Math.imul(hash^signature.charCodeAt(i),16777619);
 const changed=before&&before.hash!==hash;
 snapshot[key]={ranks,hash,base:changed?before.ranks:before?.base};
 if(changed){
  const moves=s[g].filter(a=>favorites.has(identity(a,g))&&before.ranks[identity(a,g)]!==a.position);
  notices.unshift(y+' · '+s.meta.short+' · '+(g==='men'?'Hombres':'Mujeres')+' · '+shortDate(s.meta.updated)+moves.map(a=>' · '+a.name+' #'+a.position).join(''));
 }
}
for(const [key,league] of Object.entries(DATA.leagues['2027'])){
 const [sport,g,div]=key.split(':'),k='liga2027:'+key;
 const signature=JSON.stringify(league.rows.map(a=>[a.code,a.points,a.cuts,a.ranks]));
 snapshot[k]=signature;
 if(Object.keys(previous).length&&previous[k]!==signature){
  notices.unshift('Liga de '+(sport==='triatlon'?'triatlón':'duatlón')+' 2027 · '+div+'ª '+(g==='men'?'masculina':'femenina')+' · J'+league.rounds+' · '+shortDate(league.updated));
 }
}
for(const [key,cut] of Object.entries(DATA.starts)){
 const [race,g]=key.split(':'),k='start:'+key;
 const r=Object.values(DATA.next).flatMap(s=>s.races).find(a=>a.id===race);
 const value=cut.document||cut.rows.map(a=>a.id+':'+a.bib).sort().join(',');
 snapshot[k]=value;
 if(r&&value&&Object.keys(previous).length&&previous[k]!==value&&r.date.slice(0,10)>=new Date().toISOString().slice(0,10)){
  const msg='Inscritos · '+r.name+' · '+(cut.document?'Documento PRO':(g==='men'?'Hombres':'Mujeres')+' · '+cut.rows.length)+' · '+shortDate(cut.date);
  if(!notices.includes(msg))notices.unshift(msg);
 }
}
put('snapshot',snapshot);notices.splice(30);put('alerts',notices);
function delta(a){
 const n=move(year.value,S(),state.gender,a);
 return n==null?'':'<small class="movement" title="Desde el último corte guardado">'+(n>0?'▲ '+n:n<0?'▼ '+(-n):'＝')+'</small>';
}
function star(a){return '<button class="star" aria-label="Favorito: '+attr(a.name)+'" aria-pressed="'+favorites.has(identity(a))+'" data-star="'+athletes().indexOf(a)+'">'+(favorites.has(identity(a))?'★':'☆')+'</button>'}
E('modal').addEventListener('click',e=>{
 const box=e.currentTarget.getBoundingClientRect();
 if(e.target===e.currentTarget&&(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom))e.currentTarget.close();
});
function openPanel(title,body){
 E('detail').innerHTML='<h2 id="modalHeading">'+esc(title)+'</h2>'+body;
 if(!E('modal').open)E('modal').showModal();
 E('modal').scrollTop=0;
}
function agenda(items){
 return items.map(({r,s})=>'<div class="fixture"><b>'+esc(fd(r.date))+'</b><span>'+flag(NOC2[r.country])+' '+esc(r.name)+'<small>'+esc(s.meta.short)+' · '+(r.gender==='women'?'Mujeres':r.gender==='men'?'Hombres':'Ambas categorías')+(r.winnerPoints?' · '+pts(r.winnerPoints):'')+'</small></span><a href="'+raceLink(year.value,s,r,state.gender)+'">Ficha →</a></div>').join('');
}
function showAgenda(){
 const empty=!athletes().length;
 document.querySelector('.controls').hidden=empty;
 document.querySelector('.context').hidden=empty;
 E('agenda').hidden=!empty;els.shell.hidden=empty;
 document.querySelector('.legend').hidden=empty;
 E('agenda').innerHTML=empty?'<h2>Calendario '+year.value+'</h2><p>Sin clasificación oficial publicada en TriRank para esta categoría.</p>'+agenda(races().map(r=>({r,s:S()}))):'';
}
function decorate(){
 const next=year.value==='2027';
 els.series[0].textContent=next?'T50 · Race to Qatar':'WTCS';
 els.series[3].textContent=next?'T100 · Qatar':'T100 Race To Qatar';
 if(!athletes().length){
  E('heroDate').textContent='—';E('date').textContent='Pretemporada · '+year.value;
  E('footText').textContent='Fechas del organizador · sujetas a cambios';
  els.qa.textContent='Sin resultados';
 }
 if(next&&athletes().length)els.qa.textContent='● Datos validados';
 if(next&&state.series==='olympic')E('date').textContent+=' · Acumulado LA28';
 E('alerts').textContent='Avisos'+(notices.length?' ('+notices.length+')':'');
}
E('sim').onclick=()=>{
 const id=state.series,pro=id==='ironman',q=id==='t100'&&year.value==='2027';
 const list=races().filter(r=>r.date.startsWith(year.value)&&(!q||r.type!=='final'));
 const selector=(label,n,options)=>'<label>'+label+'<select id="'+n+'">'+options+'</select></label>';
 const input=(label,n,val=0)=>'<label>'+label+'<input id="'+n+'" type="number" min="0" step="'+(n==='gain'||n==='loss'?'0.01':'1')+'" value="'+val+'"></label>';
 const athletesMenu=selector('Triatleta','person','<option value="">Ejemplo sin resultados</option>'+athletes().map((a,i)=>'<option value="'+i+'">'+esc(a.name)+'</option>').join(''));
 const racesMenu=selector('Carrera','eventChoice',list.map((r,i)=>'<option value="'+i+'">'+esc(r.name)+'</option>').join(''));
 openPanel('Simulador · '+S().meta.short+' '+year.value,'<p>Escenario hipotético. No modifica la clasificación.</p><div id="scenario">'+athletesMenu+
 (q?[0,1,2].map(i=>selector('Prueba '+(i+1),'tier'+i,'<option value="champ">Championship</option><option value="cup">Cup</option><option value="challenge">Challenger</option>')+input('Puesto (0 = sin prueba)','pos'+i,i?0:4)).join(''):pro?racesMenu+input('Segundos tras el ganador','seconds'):input('Puntos netos ganados','gain',100)+input('Puntos que dejan de computar','loss'))+
 '</div><p id="answer"></p><small>'+(q?'Se combinan los resultados del atleta con hasta tres pruebas adicionales. Los títulos directos se comprueban aparte.':pro?'Se sustituye la carrera elegida y se aplican los límites de cinco resultados y tres completos.':'Introduce los puntos tras aplicar los factores y descartes. No se presupone una escala por puesto.')+' Los rivales mantienen sus totales; no se resuelven empates.</small>');
 function calc(){
 const a=athletes()[E('person').value],out=E('answer');
 if([...E('scenario').querySelectorAll('input')].some(x=>!Number.isFinite(x.valueAsNumber)||!x.validity.valid)){out.textContent='Introduce valores válidos no negativos.';return}
 let total=0;
 if(q){
 const scores={champ:[0,0,0,0,81,75,69,63,57,51,46,41,36,31,26,21,16,12,8,5,2],cup:[0,50,44,38,32,26,20,15,10,6,3],challenge:[0,25,19,13,8,3]};
 const earned=(a?.results||[]).map(r=>r.points);
 let direct=(a?.results||[]).some(r=>list.find(x=>x.id===r.raceId)?.type==='champ'&&+r.position>0&&+r.position<=3);
 for(let i=0;i<3;i++){const t=E('tier'+i).value,n=+E('pos'+i).value;if(t==='champ'&&n>0&&n<=3)direct=true;earned.push(scores[t][n]||0)}
 total=earned.sort((a,b)=>b-a).slice(0,3).reduce((n,x)=>n+x,0);
 out.textContent=direct?'Plaza directa por podio':pts(total)+(total>=100?' · Plaza por puntos':' · Faltan '+pts(100-total));return;
 }
 if(pro){
 const r=list[E('eventChoice').value],score=Math.max(0,r.winnerPoints-Number(E('seconds').value));
 const values=(a?.results||[]).filter(v=>v.raceId!==r.id).concat({raceId:r.id,points:score}).sort((x,y)=>y.points-x.points);
 let full=0;total=values.filter(v=>!['full','IRONMAN','final'].includes(list.find(x=>x.id===v.raceId)?.type)||++full<=3).slice(0,5).reduce((n,x)=>n+x.points,0);
 }else total=(a?.total||0)+Number(E('gain').value)-Number(E('loss').value);
 const rank=1+athletes().filter(x=>x!==a&&x.total>total).length;
 out.textContent=total<0?'El total no puede ser negativo':pts(total)+(athletes().length?' · Puesto estimado: '+rank:'');
 }
 E('scenario').oninput=calc;calc();
};
E('stars').onclick=()=>{
 onlyStars=!onlyStars;E('stars').classList.toggle('active',onlyStars);renderRows();
 if(onlyStars&&!filtered().length)openPanel('Favoritos','<p>Marca ☆ junto al nombre de un triatleta en cualquier tabla. Tus favoritos se guardan en este dispositivo.</p>'+[...favorites].map(k=>{
 for(const s of [...Object.values(DATA.next),...Object.values(DATA.series)])for(const g of ['men','women']){
 const a=s[g].find(x=>identity(x,g)===k);if(a)return '<p>'+esc(a.name)+' · '+esc(a.country)+'</p>';
 }return '';
 }).join(''));
};
E('alerts').onclick=()=>{
 openPanel('Avisos','<p>Al volver a abrir TriRank con conexión, se comparan las clasificaciones, ligas de clubes y listas de salida con tu última visita. ▲ y ▼ indican puestos ganados y perdidos desde el corte anterior guardado en TriRank. No se envían avisos en segundo plano.</p>'+(notices.length?notices.map(n=>'<p>'+esc(n)+'</p>').join(''):'<p>No hay cambios nuevos.</p>')+'<button id="clearAlerts">Marcar como leídos</button> <button id="reload">Recargar web</button>');
 E('clearAlerts').onclick=()=>{notices.length=0;put('alerts',[]);E('alerts').textContent='Avisos';E('modal').close()};
 E('reload').onclick=()=>location.reload();
};
els.body.onclick=e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.hasAttribute('data-star')){
  const id=identity(athletes()[b.dataset.star]);
  if(favorites.has(id))favorites.delete(id);else favorites.add(id);
  put('stars',[...favorites]);renderRows();return;
 }
 const a=athletes()[b.dataset.index];if(!a)return;
 location.hash=personLink(year.value,S(),state.gender,a);
};
