// Las tarifas son tramos publicados, nunca una comprobación de inventario.
const guideNumber=n=>n.toLocaleString('es-ES',{maximumFractionDigits:2});
const guideDate=d=>fd(d).toLowerCase()+' '+d.slice(0,4);
export function guideFee(course,checked,day,today){
 if(today<checked||today>=day)return null;
 return course.fees?.find(([end])=>!end||today<=end)??null;
}
function guideOptions(items){
 if(!items.some(a=>a.guide))return '';
 return '<div id="guideFilters" role="group" aria-label="Datos de las pruebas">'+
 [['','Todas'],['fees','Con tarifa'],['km','Con distancias'],['bikeUp','Desnivel de bici'],['capacity','Con aforo'],['soldOut','Agotadas']].map(([key,title])=>
 '<button type="button" data-guide-filter="'+key+'" aria-pressed="'+(!key)+'">'+title+'</button>').join('')+'</div>';
}
function guideMatches(a,key){
 if(!key)return true;
 const info=a.guide;
 return !!(info&&(info[key]||info.courses?.some(c=>c[key])));
}
function guideSummary(a,today){
 const info=a.guide, courses=info.courses||[];
 const prices=courses.map(c=>guideFee(c,info.checked,raceday(a),today)?.[1]).filter(x=>x!=null);
 const climb=courses.find(c=>c.bikeUp)?.bikeUp;
 const brief=[climb?'Bici · '+guideNumber(climb)+' m de desnivel':'',
  info.soldOut?'Inscripción general agotada · '+guideDate(info.checked):prices.length?(prices.length>1?'Desde ':'')+guideNumber(Math.min(...prices))+' €':''
 ].filter(Boolean);
 return brief.length?'<small class="guideHint">'+brief.join(' · ')+'</small>':'';
}
function guideCourse(c,a,today){
 const active=guideFee(c,a.guide.checked,raceday(a),today);
 const segments=c.km?'<dl class="guideKm">'+['Natación','Bici','Carrera a pie'].map((label,i)=>
  '<div><dt>'+label+'</dt><dd>'+guideNumber(c.km[i])+' km</dd></div>').join('')+'</dl>':'';
 const fees=c.fees?'<ul class="guideFees">'+c.fees.map(row=>{
  const [until,price]=row;
  return '<li'+(row===active?' class="guideCurrent"':'')+'><span>'+(until?'Hasta el '+guideDate(until):'Hasta el cierre')+
   (row===active?' · Tramo por fecha':'')+'</span><b>'+guideNumber(price)+' €</b></li>';
 }).join('')+'</ul>':'';
 return '<section class="guideCourse"><h3>'+esc(c.name)+'</h3>'+segments+
  (c.bikeUp?'<p>Desnivel de bici: <b>'+guideNumber(c.bikeUp)+' m</b></p>':'')+fees+'</section>';
}
function openGuide(a){
 const info=a.guide,today=madrid(),courses=info.courses||[];
 const links=[info.register&&raceday(a)>today&&source(info.register,'Inscripciones'),source(info.source,'Organizador'),
  info.prices&&source(info.prices,'Tarifas'),a.s?link(a.url,'Prueba profesional →','source'):a.url!==info.source&&source(a.url,'Calendario')];
 openPanel(a.city,'<div class="raceGuide"><strong>'+esc(a.title)+'</strong>'+muted(guideDate(a.date)+' · '+a.area)+
  (info.soldOut?'<p><span class="tag ironman">Inscripción general agotada</span></p>':'')+
  courses.map(c=>guideCourse(c,a,today)).join('')+
  (info.capacity?'<p><b>Aforo total: '+guideNumber(info.capacity)+'</b> · No indica las plazas libres.</p>':'')+
  (info.note?'<p>'+esc(info.note)+'</p>':'')+
  '<div class="guideLinks">'+links.filter(Boolean).join('')+'</div>'+
  muted('Revisión: '+guideDate(info.checked)+'. '+(courses.some(c=>c.fees)?'Tarifas individuales por fecha, sujetas a cambios y posibles extras. ':'')+
  'La disponibilidad no se comprueba en tiempo real.')+'</div>');
}
