export const tour='https://triathlon.org/news/triathlon-world-tour-announces-single-day-t50-world-championship-record-t50-prize-fund--new-triathlon-world-tour-finals';
const pto='https://t100triathlon.com/media-releases/triathlon-world-tour-unveils-t100-world-championship/';
const iron='https://www.ironman.com/proseries/';
const la='https://triathlon.org/news/the-olympic-qualification-pathways-to-the-la28-start-line';
const calendar={wtcs:[],olympic:[],ironman:[],t100:[]};
function add(series,type,lines){
  for(const line of lines.trim().split('\n')){
    const [day,country,abbr,gender,slug,...words]=line.split(' ');
    const city=words.join(' '),date='2027-'+day;
    const id=series+'-'+abbr.toLowerCase();
    const label={wtcs:'T50 Championship',worldcup:'T50 Cup',champ:'T100 Championship',cup:'T100 Cup',challenge:'T100 Challenger',final:'Mundial',closing:'Final T50',full:'IRONMAN',half:'IRONMAN 70.3',final70:'Mundial IRONMAN 70.3'}[type];
    const race={id,abbr,date,country,gender:gender==='M'?'men':gender==='F'?'women':'both',city,type,status:'upcoming',
      name:label+(type==='final'?' '+({wtcs:'T50',ironman:'IRONMAN',t100:'T100'})[series]:'')+' · '+city,
      source:series==='ironman'?iron+'races/'+slug:abbr==='MAR'?'https://t100triathlon.com/media-releases/registrations-open-for-2027-marbella-t100-triathlon/':tour};
    if(series==='ironman')race.winnerPoints={half:2500,full:5000,final70:3000,final:6000}[type];
    calendar[series].push(race);
  }
}
add('wtcs','wtcs',`
03-27/28 UAE ABU B - Abu Dabi
04-24 UZB SAM B - Samarkand
05-15/16 JPN YOK B - Yokohama
06-05/06 ITA ROM B - Roma
06-19/20 FRA QUI B - Quiberon
08-21/22 GBR LON B - Londres
09-25/26 CHN WEI B - Weihai
11-13/14 NZL TAU B - Tauranga`);
add('wtcs','final','09-11/12 GER HAM B - Hamburgo');
add('wtcs','closing','11-26/27 QAT DOH B - Doha');
calendar.olympic=calendar.wtcs.map(r=>({...r,winnerPoints:r.type==='final'?1250:1000}));
add('olympic','worldcup',`
03-06/07 ESP LAN B - Lanzarote
03-20/21 CHN SAN B - Sanya
04-03/04 UAE DUB F - Dubái
04-10/11 ESP TAR B - Tarragona
04-10/11 BRN MAN B - Manama
05-01/02 ESP MEL B - Melilla
05-08/09 CHN BEI B - Pekín
06-12/13 MEX HUA B - Huatulco
07-03/04 HUN TIS B - Tiszaújváros
07-17/19 USA LAX B - Los Ángeles
07-24/25 GER MUN B - Múnich
08-14/15 POL GDY B - Gdynia
08-14/15 BRA RIO B - Río de Janeiro
08-21/22 CHI IQU B - Iquique
08-28/29 CZE KAR B - Karlovy Vary
09-26 USA CAL B - California
10-09/10 JPN CHI B - Chiba
10-09/10 ITA POR B - Porto Cervo
10-16/17 CHN CHE B - Chengdu
10-23/24 KOR TON B - Tongyeong
10-30/31 CHI SPP B - San Pedro
11-06/07 NZL AUC B - Auckland
11-06/07 JPN MIY B - Miyazaki
11-12/14 KSA JED B - Yeda
11-20/21 HKG HKG B - Hong Kong`);
add('ironman','half',`
02-06 OMA MUS B im703-oman Mascate
03-21 AUS GEE B im703-geelong Geelong
04-03 USA OCE B im703-oceanside Oceanside
04-18 ESP VAL B im703-valencia Valencia
05-23 USA PEN B im703-pennsylvania Pennsylvania
06-06 FRA TOU B im703-tours Tours
06-20 CAN MTT B im703-mont-tremblant Mont-Tremblant
07-11 SWE JON B im703-jonkoping Jönköping
08-08 GER LEI B im703-leipzig Leipzig`);
add('ironman','full',`
03-06 NZL NZL B im-new-zealand Taupō
04-24 USA TEX B im-texas Texas
05-15 ESP LAN B im-lanzarote Lanzarote
06-27 GER FRA B im-frankfurt Frankfurt
07-25 USA LPL B im-lake-placid Lake Placid`);
add('ironman','final70',`
08-28 USA CHW F im703-world-championship-women Chattanooga
08-29 USA CHM M im703-world-championship-men Chattanooga`);
add('ironman','final','10-09 USA KON B im-world-championship-kona Kona');
add('t100','champ',`
03-20/21 AUS GCO M - Gold Coast
04-10/11 SGP SIN F - Singapur
04-23/24 KSA JEM M - Yeda
05-15 FRA RIV F - Riviera francesa
06-05/06 USA SFO M - San Francisco
08-14/15 CAN VAN F - Vancouver
09-18/19 ESP MAR M - Marbella
11-12/14 KSA JEW F - Yeda`);
add('t100','final','12-03/04 QAT QAT B - Doha');
add('t100','cup',`
05-21/22 USA STG B - St George
05-22/23 SVK SOM B - Šamorín
06-05/06 POL WAR B - Varsovia`);
add('t100','challenge',`
02-20 NZL WAN B - Wānaka
04-17/18 ESP GCA B - Gran Canaria
04-17/18 BRA FLO B - Florianópolis
05-08/09 ESP SAL B - Salou
05-15/16 ITA CES B - Cesenatico
05-29/30 KOR GUN B - Gunsan-Saemangeum
06-19/20 POL GDA B - Gdańsk
06-26/27 AUT WAL B - Kaiserwinkl-Walchsee
07-24/25 FIN TUR B - Turku
08-21/22 UZB SAM B - Samarkand
08-28/29 BRA FOR B - Fortaleza
08-28/29 POL POZ B - Poznań
09-11/12 CAN MTL B - Montreal
10-02/03 FRA VIE B - Vieux Boucau
10-16/17 ESP PEG B - Peguera-Mallorca
10-23/24 ITA FVO B - Forte Village
11-06/07 CHN XIA B - Xiamen`);
for(const arr of Object.values(calendar))arr.sort((a,b)=>a.date.localeCompare(b.date));
export {calendar};
const info={
 wtcs:['T50','T50 · Race to Qatar',tour,'Hamburgo decide el Mundial en una carrera. Doha cierra el Tour. El anuncio no detalla los descartes del Tour: se usarán las marcas oficiales, no la fórmula WTCS 2026.'],
 olympic:['LA28','Clasificación olímpica · LA28',la,'Acumulada desde el 18/05/2026 hasta el 18/05/2028. Cambio de periodo el 19/05/2027. Al cierre: 12 mejores, máximo 8 de distancia inferior a la olímpica. Hamburgo: 1.250; demás T50 Championship: 1.000 antes de factores. Calendario del Tour; otras citas se incorporan al puntuar.'],
 ironman:['IM PRO','IRONMAN Pro Series',iron+'about-ironman-pro-series','Cinco mejores resultados, máximo tres de distancia completa. Cada segundo de retraso resta un punto, hasta cero. 70.3: 2.500 · IRONMAN: 5.000 · Mundiales: 3.000 y 6.000.'],
 t100:['T100','T100 · Clasificación para Qatar',pto,'Mundial a una carrera en Doha. Acceso por podio Championship, 100 puntos en los tres mejores resultados o título directo (campeón olímpico vigente o ganador de Roth, Mundial 70.3 o IRONMAN de 2027).']
};
export function season27(archive,live){
 const series={};
 for(const [id,[short,title,sourceUrl,rule]] of Object.entries(info)){
   const current=live[id]||{};
   const base=id==='olympic'?archive.olympic:{men:[],women:[],races:[]};
   const s=series[id]={men:current.men||base.men,women:current.women||base.women,
     races:[...base.races,...calendar[id]].map(r=>({...r})),
     meta:{id,short,title,sourceUrl,rule,source:archive[id].meta.source,updated:current.updated||base.meta?.updated||'',totalLabel:archive[id].meta.totalLabel}};
   for(const g of ['men','women']){
     s.meta[g+'Count']=s[g].length;
     for(const a of s[g])for(const result of a.results){
       let r=s.races.find(x=>x.id===result.raceId);
       if(!r && result.date?.startsWith('2027') && result.eventId){
         r={id:result.raceId,date:result.date,name:result.event,city:result.city,country:result.country,abbr:result.city.slice(0,3).toUpperCase(),type:'other',source:result.eventUrl};
         s.races.push(r);
       }
       if(!r)throw Error('Carrera desconocida '+result.event);
       r.status='completed';
     }
   }
   s.races.sort((a,b)=>a.date.localeCompare(b.date));
 }
 return series;
}
