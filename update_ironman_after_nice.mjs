import { readFile, writeFile } from 'node:fs/promises';

const STANDINGS_URL = 'https://www.ironman.com/proseries/standings/2026';
const NICE_URL = 'https://www.ironman.com/proseries/races/im703-world-championship-men/results';
const DATA_PATH = new URL('./source_data/ironman_2026_official.json', import.meta.url);

const oldData = JSON.parse(await readFile(DATA_PATH, 'utf8'));

// El atleta apareció por primera vez en la clasificación publicada tras Niza.
// El desglose procede del desplegable oficial de IRONMAN (posición 215 el 16-09-2026).
const SUPPLEMENTAL_RESULTS = new Map([
  ['frederik-wester', [{
    bike: '02:05:24',
    counted: true,
    date: 'June 21, 2026',
    event: 'IRONMAN 70.3 Elsinore',
    eventUrl: 'https://www.ironman.com/proseries/races/im703-elsinore',
    points: 1439,
    position: '32nd',
    run: '01:19:17',
    swim: '00:23:57',
    time: '03:53:44',
    type: 'IRONMAN 70.3',
  }]],
]);

function decode(value = '') {
  return value
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&apos;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function absolute(path) {
  return path.startsWith('http') ? path : `https://www.ironman.com${path}`;
}

function slugFromProfile(profile = '') {
  return profile.split('?')[0].replace(/\/$/, '').split('/').pop();
}

function number(value) {
  const normalized = decode(value).replace(/[^0-9.-]/g, '');
  return normalized ? Number(normalized) : 0;
}

async function getHtml(url) {
  const response = await fetch(url, {
    headers: {
      'accept-language': 'en-US,en;q=0.9',
      'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/140 Safari/537.36',
    },
  });
  if (!response.ok) throw new Error(`${response.status} al descargar ${url}`);
  return response.text();
}

function firstMatch(html, pattern, fallback = '') {
  return pattern.exec(html)?.[1] ?? fallback;
}

function standingsSection(html, gender) {
  const start = html.indexOf(`standings-search--${gender}`);
  if (start < 0) return '';
  const tableStart = html.indexOf('<table', start);
  const tableEnd = html.indexOf('</table>', tableStart);
  return tableStart >= 0 && tableEnd >= 0 ? html.slice(tableStart, tableEnd + 8) : '';
}

function parseStandings(html, gender = 'male') {
  const section = standingsSection(html, gender);
  const tbody = firstMatch(section, /<tbody>([\s\S]*?)<\/tbody>/i);
  return [...tbody.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map(([, row]) => {
    const position = number(firstMatch(row, /views-field-rank[^>]*>([\s\S]*?)<\/td>/i));
    const profile = firstMatch(row, /<a href="([^"]*\/proseries\/triathletes\/[^"]+)"/i);
    const name = decode(firstMatch(row, /<span class="fullname">[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/i));
    const country2 = firstMatch(row, /flagsvg\/4x3\/([a-z]{2})\.svg/i).toUpperCase();
    const countryName = decode(firstMatch(row, /<span class="label">([\s\S]*?)<\/span>/i));
    const total = number(firstMatch(row, /views-field-points[^>]*>([\s\S]*?)<\/td>/i));
    const nid = firstMatch(row, /data-athlete-nid="(\d+)"/i);
    return { country2, countryName, name, nid, position, profile: absolute(profile), total };
  }).filter(row => row.position && row.name && row.profile && Number.isFinite(row.total));
}

async function fetchAllMen() {
  const rows = [];
  const seen = new Set();
  for (let page = 0; page < 60; page += 1) {
    const url = page ? `${STANDINGS_URL}?page=${page}` : STANDINGS_URL;
    const parsed = parseStandings(await getHtml(url));
    let added = 0;
    for (const row of parsed) {
      const slug = slugFromProfile(row.profile);
      if (!seen.has(slug)) {
        rows.push(row);
        seen.add(slug);
        added += 1;
      }
    }
    process.stdout.write(`Página ${page + 1}: ${parsed.length} filas masculinas; ${added} nuevas\n`);
    if (!parsed.length || !added) break;
  }
  return rows;
}

function cell(row, field) {
  return decode(firstMatch(row, new RegExp(`headers="view-${field}-table-column"[^>]*>([\\s\\S]*?)<\\/td>`, 'i')));
}

function ordinal(value) {
  if (!/^\d+$/.test(value)) return value;
  const n = Number(value);
  const mod100 = n % 100;
  const suffix = mod100 >= 11 && mod100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th');
  return `${n}${suffix}`;
}

function parseNiceResults(html) {
  const tableStart = html.indexOf('<table class="cols-7">');
  const tableEnd = html.indexOf('</table>', tableStart);
  const table = html.slice(tableStart, tableEnd + 8);
  const tbody = firstMatch(table, /<tbody>([\s\S]*?)<\/tbody>/i);
  return [...tbody.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)].map(([, row]) => {
    const profile = firstMatch(row, /<a href="([^"]*\/proseries\/triathletes\/[^"]+)"/i);
    const name = decode(firstMatch(row, /race--results--name-plate--fullname[\s\S]*?<a[^>]*>([\s\S]*?)<\/a>/i));
    const finish = cell(row, 'wtc-finishrankgroup');
    const rawPoints = cell(row, 'wtc-points');
    return {
      slug: slugFromProfile(profile),
      name,
      country2: firstMatch(row, /flagsvg\/4x3\/([a-z]{2})\.svg/i).toUpperCase(),
      countryName: decode(firstMatch(row, /<span class="label">([\s\S]*?)<\/span>/i)),
      result: {
        bike: cell(row, 'wtc-biketime'),
        counted: false,
        date: 'September 13, 2026',
        event: 'Precision Fuel & Hydration IRONMAN 70.3 World Championship',
        eventUrl: NICE_URL.replace(/\/results$/, ''),
        points: number(rawPoints),
        position: ordinal(finish),
        run: cell(row, 'wtc-runtime'),
        swim: cell(row, 'wtc-swimtime'),
        time: cell(row, 'wtc-finishtime'),
        type: 'IRONMAN 70.3',
      },
    };
  }).filter(row => row.slug && row.name);
}

function isFullIronman(result) {
  return result.type === 'IRONMAN';
}

function markCountedByRule(results) {
  for (const result of results) result.counted = false;
  const full = results.filter(r => r.points > 0 && isFullIronman(r)).sort((a, b) => b.points - a.points).slice(0, 3);
  const eligible = [...full, ...results.filter(r => r.points > 0 && !isFullIronman(r))]
    .sort((a, b) => b.points - a.points)
    .slice(0, 5);
  for (const result of eligible) result.counted = true;
  return eligible.reduce((sum, result) => sum + result.points, 0);
}

function findOfficialSubset(results, total) {
  const positive = results.filter(r => r.points > 0);
  let solution = null;
  function visit(index, selected, sum, fullCount) {
    if (sum === total) {
      solution = [...selected];
      return true;
    }
    if (index >= positive.length || selected.length >= 5 || sum > total) return false;
    for (let i = index; i < positive.length; i += 1) {
      const result = positive[i];
      const nextFull = fullCount + (isFullIronman(result) ? 1 : 0);
      if (nextFull > 3) continue;
      selected.push(result);
      if (visit(i + 1, selected, sum + result.points, nextFull)) return true;
      selected.pop();
    }
    return false;
  }
  visit(0, [], 0, 0);
  return solution;
}

const [currentMen, niceResults] = await Promise.all([
  fetchAllMen(),
  getHtml(NICE_URL).then(parseNiceResults),
]);

if (niceResults.length !== 56) throw new Error(`Se esperaban 56 resultados de Niza y se obtuvieron ${niceResults.length}`);
if (currentMen.length < oldData.men.length) throw new Error(`La lista masculina se redujo inesperadamente: ${currentMen.length}`);

const oldBySlug = new Map(oldData.men.map(athlete => [slugFromProfile(athlete.profile), athlete]));
const niceBySlug = new Map(niceResults.map(row => [row.slug, row]));
let exactByRule = 0;
let exactBySubset = 0;
const mismatches = [];

const men = currentMen.map(summary => {
  const slug = slugFromProfile(summary.profile);
  const previous = oldBySlug.get(slug);
  const nice = niceBySlug.get(slug);
  const results = (previous?.results || SUPPLEMENTAL_RESULTS.get(slug) || [])
    .filter(result => !/World Championship/i.test(result.event) || result.date !== 'September 13, 2026')
    .map(result => ({ ...result }));
  if (nice) results.unshift({ ...nice.result });

  let calculatedSum = markCountedByRule(results);
  let ruleCalculatedCounted = true;
  if (calculatedSum === summary.total) {
    exactByRule += 1;
  } else {
    const officialSubset = findOfficialSubset(results, summary.total);
    if (officialSubset) {
      for (const result of results) result.counted = officialSubset.includes(result);
      calculatedSum = summary.total;
      ruleCalculatedCounted = false;
      exactBySubset += 1;
    } else {
      ruleCalculatedCounted = false;
      mismatches.push({ name: summary.name, official: summary.total, calculated: calculatedSum });
    }
  }

  return {
    ...summary,
    results,
    totalEvents: results.filter(result => result.counted).length,
    ruleCalculatedCounted,
    calculatedSum,
    ...(calculatedSum !== summary.total ? { officialDiscrepancy: summary.total - calculatedSum } : {}),
    ...(slug === 'leonardo-allegri' ? { officialPositionAnomaly: true } : {}),
  };
});

const output = { men, women: oldData.women };
await writeFile(DATA_PATH, `${JSON.stringify(output, null, 2)}\n`);

process.stdout.write(`Clasificación masculina: ${men.length} atletas\n`);
process.stdout.write(`Niza masculina: ${niceResults.length} resultados (incluidos ${niceResults.filter(r => r.result.position === 'DNF').length} DNF)\n`);
process.stdout.write(`Totales exactos por regla: ${exactByRule}; exactos por selección oficial: ${exactBySubset}; diferencias: ${mismatches.length}\n`);
if (mismatches.length) process.stdout.write(`${JSON.stringify(mismatches, null, 2)}\n`);
