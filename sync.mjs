import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
const date=new Date().toISOString().slice(0,10);
const run=(...args)=>execFileSync(process.execPath,args,{stdio:'inherit',timeout:360000});
const check=()=>{run('build_rankings.mjs');run('qa_rankings.mjs')};
const failures=[];
check();
for(const id of ['olympic','wtcs','t100','ironman']){
  const live=date>='2027-01-01';
  const file=live?'source_data/live_2027.json':id==='wtcs'?'wtcs_2026_data.json':'source_data/'+id+'_2026_official.json';
  const original=fs.readFileSync(file);
  const old=JSON.parse(original);
  try{
    if(live){
      run('live.mjs','live',id,date);
      if(!original.equals(fs.readFileSync(file)))check();
      continue;
    }
    run(['wtcs','olympic'].includes(id)?'world.mjs':'download.mjs',id,date);
    const fresh=JSON.parse(fs.readFileSync(file));
    if(fresh.meta.standingsUpdated<old.meta.standingsUpdated) throw Error('Fecha anterior');
    for(const g of ['men','women']){
      if((fresh[g].pointRows||fresh[g]).length<(old[g].pointRows||old[g]).length) throw Error('Lista incompleta');
    }
    fresh.meta.dataChecked=old.meta.dataChecked;
    if(JSON.stringify(old)===JSON.stringify(fresh)){
      fs.writeFileSync(file,original);
      console.log(id,'sin cambios');
    }else check();
  }catch(error){
    fs.writeFileSync(file,original);
    console.error('::warning::Se conserva la copia anterior de '+id,error.message);
    failures.push(id);
  }
}
try{run('clubs.mjs')}catch{failures.push('ligas FETRI')}
try{run('starts.mjs')}catch{failures.push('inscritos')}
try{run('extras.mjs')}catch{failures.push('relevos/horarios')}
run('pages.mjs');
if(failures.length){
  if(process.env.GITHUB_OUTPUT)fs.appendFileSync(process.env.GITHUB_OUTPUT,'failed='+failures.join(',')+'\n');
  else process.exitCode=1;
}
