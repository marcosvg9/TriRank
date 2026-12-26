import assert from 'node:assert/strict';
import fs from 'node:fs';
import {extend} from './history.mjs';
const data=JSON.parse(fs.readFileSync('triathlon_2026_data.json','utf8'));
const recorded=data.history;
const saved=structuredClone(recorded);
assert.deepEqual(extend(recorded,data),saved,'La misma publicación no debe crear duplicados');
assert.equal(data.coverage.relay.rows.length>=45,true);
for(const [id,stamp] of Object.entries(data.coverage.broadcasts)){
 const r=data.next.ironman.races.find(r=>r.id===id);
 assert.ok(r&&stamp.startsWith(r.date)&&Number.isFinite(Date.parse(stamp)));
}
const key='2027olympicmen',before=recorded[key].length;
const changed=structuredClone(data.next.olympic);
data.next.olympic=changed;
changed.men.reverse();
assert.deepEqual(extend(recorded,data),saved,'La reordenación sin cambio de puesto no cuenta');
changed.men.reverse();
changed.men[0].total+=1;
extend(recorded,data);
assert.equal(recorded[key].length,before+1);
assert.deepEqual(recorded[key].slice(0,before),saved[key]);
assert.deepEqual(recorded['2026olympicmen'],saved['2026olympicmen']);
changed.meta.updated='2020-01-01';
changed.men[0].total+=1;
assert.throws(()=>extend(recorded,data),/Fecha histórica/);
console.log('Histórico: cortes únicos, independencia de temporadas y protección de fechas OK');
