import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
const [series,date]=process.argv.slice(2);
const dir=fs.mkdtempSync('./downloads-');
const base='https://stats.protriathletes.org';
const iron='https://www.ironman.com/proseries/';
async function save(name,url){
  const res=await fetch(url,{signal:AbortSignal.timeout(30000)});
  if(!res.ok) throw Error(url+' '+res.status);
  const html=await res.text();
  fs.writeFileSync(dir+'/tri-nov-'+name,html);
  return html;
}
try{
  if(series==='t100'){
    const events=await save('events',base+'/t100/results');
    for(const [id,city] of Object.entries({gc:'gold-coast',spa:'spain',van:'vancouver',dub:'dubai',sin:'singapore',sfo:'san-francisco',riv:'french-riviera',qat:'qatar'})){
      const path='/race/'+city+'-t100/2026/results';
      if(events.includes(path)) await save('t100-'+id,base+path);
    }
    await save('t100-men.html',base+'/t100/points/men');
    await save('t100-women',base+'/t100/points/women');
  }else if(series==='ironman'){
    await save('iron-kona',iron+'races/im-world-championship-kona/results');
    await save('iron-zell',iron+'races/im703-zell-am-see/results');
    for(let i=0;i<50;i++){
      const html=await save(i?'im-page-'+i:'im.html',iron+'standings/2026'+(i?'?page='+i:''));
      if(!html.includes('href="?page='+(i+1)+'"')){
        fs.writeFileSync(dir+'/tri-nov-im-page-'+(i+1),'');
        break;
      }
    }
  }else throw Error(series);
  execFileSync(process.execPath,['import_series_results.mjs',series,dir,date],{stdio:'inherit'});
}finally{
  for(const name of fs.readdirSync(dir)) fs.unlinkSync(dir+'/'+name);
  fs.rmdirSync(dir);
}
