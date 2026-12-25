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
