import fs from 'node:fs';

const root = new URL('.', import.meta.url);
const read = name => fs.readFileSync(new URL(name, root), 'utf8');
const data = JSON.parse(read('triathlon_2026_data.json'));
const html = read('triathlon_rankings_2026.html');
const alias = read('wtcs_2026_top40.html');
const errors = [];
const ok = (condition, message) => {
  if (!condition) errors.push(message);
};

for (const [seriesId, series] of Object.entries(data.series)) {
  for (const gender of ['men', 'women']) {
    const athletes = series[gender];
    const label = `${seriesId}/${gender}`;
    const availableRaces = new Set(series.races
      .filter(race => !race.gender || race.gender === 'both' || race.gender === gender)
      .map(race => race.id));

    ok(athletes.length === series.meta[`${gender}Count`], `${label}: cantidad declarada incorrecta`);
    const min={wtcs:[191,155],olympic:[315,243],ironman:[328,157],t100:[49,52]};
    ok(athletes.length >= min[seriesId][Number(gender==='women')], `${label}: lista incompleta`);
    ok(athletes.every(a=>Number.isInteger(a.position)&&a.position>0&&a.country!=='—'&&a.results.every(r=>Number.isFinite(r.points)&&(!r.points||r.position!=='—'))),label+': posición, país o puntuación inválida');
    ok(athletes.every(a => a.name && a.country && Number.isFinite(a.total)), `${label}: nombre, país o total ausente`);
    ok(athletes.every((a, index) => index === 0 || a.officialPositionAnomaly || a.position >= athletes[index - 1].position), `${label}: posiciones desordenadas`);
    ok(athletes.every(a => a.results.every(r => r.raceId && availableRaces.has(r.raceId))), `${label}: resultado sin carrera válida`);
    ok(athletes.every(a => new Set(a.results.map(r=>r.raceId)).size === a.results.length), `${label}: carrera duplicada para un atleta`);

    if (athletes.length >= 40) {
      const top = athletes.slice(0, 40);
      ok(top.length === 40, `${label}: Top 40 incompleto`);
      ok(top.every((a, index) => a.position === index + 1), `${label}: posiciones 1–40 con huecos o duplicados`);
    }

    for (const athlete of athletes) {
      const computed = athlete.results
        .filter(result => result.counted)
        .reduce((sum, result) => sum + (Number(result.points) || 0), 0);
      const difference = athlete.officialDiscrepancy || 0;
      if (difference) {
        const documented={'Jack Sosinski':[7873,7874],'Sam Osborne':[6638,6639],'Kristen Marchant':[1091,1092],'Leonardo Allegri':[104,0]};
        ok(seriesId === 'ironman' && documented[athlete.name]?.[0]===athlete.total && documented[athlete.name]?.[1]===computed,
          `${label}: diferencia sin documentar para ${athlete.name}`);
      }
      ok(Math.abs(computed + difference - athlete.total) <= 0.011, `${label}: suma computable distinta para ${athlete.name}`);
    }
  }
}

for(const [id,s] of Object.entries(data.next)){
 const expected={wtcs:10,olympic:35,ironman:17,t100:29};
 const schedule=s.races.filter(r=>r.date.startsWith('2027'));
 ok(schedule.length>=expected[id],id+': faltan pruebas 2027');
 ok(new Set(schedule.map(r=>r.id)).size===schedule.length,id+': carrera repetida');
 for(const g of ['women','men']){
  const pool=s.races.filter(r=>!r.gender||r.gender===g||r.gender==='both');
  const label=id+' 2027 '+g;
  ok(s[g].length===s.meta[g+'Count'],label+' recuento');
  if(id==='olympic')ok(s[g].length>=data.series.olympic[g].length,label+' perdió histórico');
  if(s[g].length)ok(s[g][0].position===1,label+' sin líder');
  const seen=new Set();
  for(const [i,a] of s[g].entries()){
   ok(a.name&&a.country&&a.profile&&!seen.has(a.profile)&&Number.isFinite(a.total)&&Number.isInteger(a.position)&&a.position>0&&(!i||a.position>=s[g][i-1].position),label+' fila inválida '+a.name);
   seen.add(a.profile);
   ok(a.results.length&&new Set(a.results.map(r=>r.raceId)).size===a.results.length,label+' desglose '+a.name);
   let sum=0;
   for(const r of a.results){
    const event=pool.find(x=>x.id===r.raceId);
    ok(event?.status==='completed'&&Number.isFinite(r.points)&&typeof r.counted==='boolean'&&r.position&&(!r.eventUrl||/^https:\/\//.test(r.eventUrl)),label+' resultado '+a.name);
    if(r.counted)sum+=r.points;
   }
   ok(Math.abs(a.total-sum)<0.011,label+' suma '+a.name);
  }
 }
}
const scripts = [...html.matchAll(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/g)];
ok(scripts.length === 2, 'HTML: número inesperado de scripts');
if (scripts.length === 2) {
  try { JSON.parse(scripts[0][1]); } catch (error) { errors.push(`HTML: JSON embebido inválido (${error.message})`); }
  try { new Function(scripts[1][1]); } catch (error) { errors.push(`HTML: JavaScript inválido (${error.message})`); }
}
ok(!/<script[^>]+src=/i.test(html), 'HTML: usa un script externo');
ok(!/<link[^>]+rel=["']?stylesheet/i.test(html), 'HTML: usa una hoja de estilo externa');
ok(!/\bfetch\s*\(/.test(html), 'HTML: usa fetch y no sería autocontenido');
ok(html === alias, 'HTML: el alias WTCS no coincide con la aplicación principal');

const expectedResults = {
  wtcs:['pon'],
  olympic:['pon','abu','tau'],
  ironman:['kona'],
  t100:['dub','qat'],
};
for (const [id, raceIds] of Object.entries(expectedResults)) {
  const series=data.series[id];
  for (const raceId of raceIds) {
    for (const gender of ['men','women']) {
      const race=series.races.find(r=>r.id===raceId&&(!r.gender||r.gender==='both'||r.gender===gender));
      ok(race?.status==='completed' && series[gender].some(a=>a.results.some(r=>r.raceId===raceId&&r.points>0)),
        `${id}/${gender}: faltan resultados de ${raceId}`);
    }
  }
}

if (errors.length) {
  console.error(`AUDITORÍA FALLIDA (${errors.length})`);
  for (const error of errors) console.error(`- ${error}`);
  process.exitCode = 1;
} else {
  const counts = Object.fromEntries(Object.entries(data.series).map(([id, series]) => [id, {
    men: series.men.length,
    women: series.women.length
  }]));
  console.log('AUDITORÍA OK');
  console.log(JSON.stringify({ checks: 40, counts, selfContained: true }, null, 2));
}
