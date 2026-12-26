// Ordered LA28 scenarios. Quotas belong to NOCs except for invitations.
export const zones={
 'África':'ALG ANG BEN BOT BUR BDI CMR CPV CAF CHA COM CGO COD CIV DJI EGY ERI ETH GAB GAM GHA GUI GBS GEQ KEN LES LBR LBA MAD MAW MLI MAR MRI MTN MOZ NAM NIG NGR UGA RWA STP SEN SEY SLE SOM RSA SSD SUD SWZ TAN TOG TUN ZAM ZIM',
 'América':'ANT ARG ARU BAH BAR BIZ BER BOL BRA CAN CAY CHI COL CRC CUB DMA DOM ECU ESA GRN GUA GUY HAI HON ISV IVB JAM MEX NCA PAN PAR PER PUR SKN LCA SUR TTO URU USA VEN VIN',
 'Asia':'AFG BAN BRN BHU BRU CAM CHN HKG IND INA IRI IRQ JPN JOR KAZ KGZ KOR KUW LAO LBN MAS MDV MGL MYA NEP OMA PAK PLE PHI PRK QAT KSA SGP SRI SYR THA TJK TLS TKM TPE UAE UZB VIE YEM',
 'Europa':'ALB AND ARM AUT AZE BEL BIH BLR BUL CRO CYP CZE DEN ESP EST FIN FRA GBR GEO GER GRE HUN IRL ISL ISR ITA KOS LAT LIE LTU LUX MDA MKD MLT MON MNE NED NOR POL POR ROU RUS SMR SRB SLO SUI SVK SWE TUR UKR',
 'Oceanía':'ASA AUS COK FIJ FSM GUM KIR MHL NRU NZL PLW PNG SAM SOL TGA TUV VAN'
};
export const zone=c=>Object.keys(zones).find(z=>zones[z].split(' ').includes(c));
export function allocate(s,coverage,g,opts={}){
 const pool=h=>coverage.world[h].rows.filter(x=>x.yob>0&&x.yob<=2010&&x.rank<=160);
 const world=pool(g),index=new Map(world.map(a=>[a.id,a]));
 const valid=a=>index.get(a.profile.match(/profile\/(\d+)/)?.[1])?.noc===a.country;
 const all=s[g],eligible=all.filter(valid);
 const cap=c=>all.filter(a=>a.country===c&&a.position<=30).length>=3?3:2;
 const teams=new Set(),routes=[],counts={};
 const teamEligible=c=>['men','women'].every(h=>pool(h).filter(a=>a.noc===c).length>=2);
 const add=(route,noc,n=1,detail='')=>{
  routes.push({route,noc,n,detail});
  if(noc)counts[noc]=(counts[noc]||0)+n;
 };
 const team=(route,c)=>{
  if(c&&teamEligible(c)&&!teams.has(c)){teams.add(c);add(route,c,2)}
  else add(route,null,2);
 };
 team('Anfitrión','USA');
 team('Mundial 2026','FRA');
 team('Mundial 2027',opts.champion);
 const relay=coverage.relay.rows.filter(a=>teamEligible(a.noc));
 let remaining=8;
 for(const z of Object.keys(zones)){
  if([...teams].some(c=>zone(c)===z))continue;
  const r=relay.find(a=>a.rank<=15&&zone(a.noc)===z);
  if(r){team('Relevo · '+z,r.noc);remaining--}
 }
 for(const r of relay){
  if(!remaining)break;
  if(!teams.has(r.noc)){team('Relevo · #'+r.rank,r.noc);remaining--}
 }
 const used=new Set();
 const queue=eligible.filter(a=>!teams.has(a.country)||all.filter(b=>b.country===a.country).indexOf(a)>=2);
 const individual=route=>{
 const a=queue.find(a=>!used.has(a)&&!invitations.has(a.profile.match(/profile\/(\d+)/)?.[1])&&(counts[a.country]||0)<cap(a.country));
  if(a)used.add(a);
  add(route,a?.country,1,a?'#'+a.position+' · '+a.name:'');
 };
 const invitations=new Set();
 for(let i=0;i<21+remaining*2;i++)individual(i<21?'Individual':'Relevo → individual');
 for(let i=0;i<2;i++){
  const id=opts.invites?.[i],a=index.get(id);
  if(id==='unused')individual('Invitación → individual');
  else if(a&&!invitations.has(id)&&!counts[a.noc]){
   invitations.add(id);add('Universalidad',a.noc,1,a.name);
  }else add('Universalidad',null);
 }
 const games=coverage.games[g].rows.filter(a=>index.get(a.id)?.noc===a.noc);
 // Las reasignaciones individuales prevalecen sobre ambas vías New Flag.
 // Volver a recorrerlas al encontrar una vacante; como máximo diez pasos.
 const transfers=new Set();
 let start=routes.length;
 while(true){
  let vacant;
  for(const z of Object.keys(zones)){
   const route='Juegos · '+z,choice=opts.games?.[z];
   if(transfers.has(route))continue;
   if(choice==='unused')vacant??=route;
   else if(z==='Asia'&&!choice){
    const a=games.find(a=>!counts[a.noc]&&zone(a.noc)===z);
    if(a)add(route,a.noc,1,'Aichi · #'+a.rank+' · '+a.name);
    else vacant??=route;
   }else add(route,world.find(a=>a.noc===choice&&zone(a.noc)===z&&!counts[a.noc])?.noc);
  }
  for(const z of Object.keys(zones)){
   const route='Mundial · '+z;
   if(transfers.has(route))continue;
   const a=world.find(a=>zone(a.noc)===z&&!counts[a.noc]);
   if(a)add(route,a.noc,1,'#'+a.rank+' · '+a.name);
   else vacant??=route;
  }
  if(!vacant)break;
  transfers.add(vacant);
  for(const r of routes.splice(start))if(r.noc)delete counts[r.noc];
  individual(vacant+' → individual');
  start=routes.length;
 }
 return {counts,routes,teamEligible,index,cap,pending:routes.filter(x=>!x.noc).reduce((n,x)=>n+x.n,0)};
}
