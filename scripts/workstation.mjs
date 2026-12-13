import {DatabaseSync, backup} from 'node:sqlite';
import {scopeKey,sourceLabel,cleanRows} from '../dist/server/index.js';
import {existsSync,mkdirSync,readFileSync,writeFileSync,readdirSync,renameSync,rmSync,linkSync} from 'node:fs';
import {join,dirname,basename} from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomUUID,createHash} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';

const sha = s => createHash('sha256').update(s).digest('hex');
const vnTime = (stamp=Date.now())=>new Date(stamp+7*3600000).toISOString();
const stamp = ()=>new Date().toISOString();
function readJSON(file, fallback) {
  if(!existsSync(file)) return fallback;
  return JSON.parse(readFileSync(file,'utf8'));
}
function storeJSON(file, contents) {
  const temp=file+'.'+randomUUID();
  writeFileSync(temp,JSON.stringify(contents),{mode:0o600});
  renameSync(temp,file);
}
function integrity(file){
  const db=new DatabaseSync(file,{readOnly:true});
  try{
    if(db.prepare('PRAGMA quick_check').get().quick_check!=='ok'||db.prepare('PRAGMA foreign_key_check').get())throw Error('Bản sao lỗi toàn vẹn.');
    db.prepare('SELECT id,store,observed_at FROM trending_charts LIMIT 1').get();
  } finally { db.close(); }
}

export async function snapshot(source,target) {
  const temp=target+'.'+randomUUID();
  const db=new DatabaseSync(source,{readOnly:true});
  try {
    await backup(db,temp);
    integrity(temp);
    linkSync(temp,target);
  } finally {
    db.close();
    rmSync(temp,{force:true});
  }
}

// Copy a consistent SQLite snapshot, including committed records still in WAL.
export async function installDatabase(data,file,starter) {
  const seed=starter instanceof URL?fileURLToPath(starter):starter;
  if(existsSync(file))return '';
  for(const version of ['2.5','1.9']) {
    const previous=join(dirname(data),version,'taki.sqlite');
    if(!existsSync(previous))continue;
    const staging=join(data,'upgrade-'+randomUUID()+'.sqlite');
    await snapshot(previous,staging);
    // Finish the schema upgrade and import non-personal reference data before publishing the new profile.
    const {openDatabase}=await import('./local.mjs');
    const migrated=openDatabase(staging);
    migrated.close();
    const target=new DatabaseSync(staging);
    try{
      target.exec('PRAGMA foreign_keys=ON');
      target.prepare('ATTACH DATABASE ? AS seed').run(seed);
      target.exec('BEGIN');
      for(const table of ['trending_charts','trending_chart_entries','review_scans','factory_repositories','factory_editions','factory_projects']){
        const available=target.prepare("SELECT 1 FROM seed.sqlite_master WHERE type='table' AND name=?").get(table);
        if(available)target.exec('INSERT OR IGNORE INTO main.'+table+' SELECT * FROM seed.'+table);
      }
      target.exec('COMMIT');
      target.exec('DETACH DATABASE seed');
    }finally {target.close();}
    integrity(staging);
    renameSync(staging,file);
    storeJSON(join(data,'migration.json'),{from:version,at:stamp()});
    return version;
  }
  await snapshot(seed,file);
  return 'seed';
}

export function exportDay(db,date){
  const day=date||db.prepare('SELECT MAX(data_day) AS day FROM trending_charts').get().day;
  const heads=db.prepare('SELECT * FROM (SELECT *,row_number() OVER(PARTITION BY store,country,category,collection ORDER BY COALESCE(source_updated,observed_at) DESC,observed_at DESC,id DESC) n FROM trending_charts WHERE data_day=?) WHERE n=1 ORDER BY id').all(day);
  const entries=db.prepare('SELECT rank,app_id,title,publisher,image,genre,rating,released FROM trending_chart_entries WHERE chart_id=? ORDER BY rank');
  const charts=heads.map(({n,...h})=>({head:h,rows:entries.all(h.id)}));
  if(!charts.length)throw Error('Chưa có bảng để xuất ngày này.');
  return {format:'TAKI-charts-1',day,charts,checksum:sha(JSON.stringify(charts))};
}

// Use the same row order and normalisation as saveSnapshot before trusting a transferred chart ID.
function verifyChart(h,rows){
  const key=scopeKey(h);
  if(h.source!==sourceLabel(h))throw Error('Tên nguồn không khớp kho hoặc loại bảng.');
  const restored=cleanRows(h.store,rows.map(r=>({...r,id:r.app_id,name:r.title})));
  if(sha(JSON.stringify([key,restored]))!==h.digest)
    throw Error('Nội dung bảng '+key+' không khớp mã dữ liệu gốc.');
  return key;
}
function validText(v,n){return typeof v==='string'&&v.length<=n&&!/[\x00-\x08\x0b-\x1f]/.test(v);}
export function mergeDay(db,bundle){
  const {day,charts,checksum,format}=bundle;
  const invalid=()=>{throw Error('Tệp đồng bộ thiếu dữ liệu hoặc sai mã kiểm tra.');};
  if(format!=='TAKI-charts-1'||!/^\d{4}-\d{2}-\d{2}$/.test(day)||day>vnTime().slice(0,10)||
     !Number.isFinite(Date.parse(day))||new Date(day).toISOString().slice(0,10)!==day||
     !Array.isArray(charts)||!charts.length||charts.length>500||sha(JSON.stringify(charts))!==checksum)invalid();
  const head=db.prepare('INSERT INTO trending_charts(id,store,country,collection,category,data_day,observed_at,source_updated,source,depth,verified_depth,digest,ingestion) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)');
  const entry=db.prepare('INSERT INTO trending_chart_entries(chart_id,rank,app_id,title,publisher,image,genre,rating,released) VALUES(?,?,?,?,?,?,?,?,?)');
  const seen=db.prepare('SELECT * FROM trending_charts WHERE id=?');
  const storedRows=db.prepare('SELECT rank,app_id,title,publisher,image,genre,rating,released FROM trending_chart_entries WHERE chart_id=? ORDER BY rank');
  const scopes=new Set();
  let added=0;
  db.exec('BEGIN IMMEDIATE');
  try {
    for(const {head:h,rows} of charts){
      const expected=h.store+'_'+h.country+'_'+day+'_'+String(h.digest).slice(0,24);
      if(!['ios','android'].includes(h.store)||!/^[A-Z]{2}$/.test(h.country)||h.data_day!==day||
         !['top_free','top_paid','top_grossing'].includes(h.collection)||!/^[a-z_]{1,36}$/.test(h.category)||
         !/^[a-f0-9]{64}$/.test(h.digest)||h.id!==expected||!validText(h.source,180)||
         !Array.isArray(rows)||rows.length!==(h.verified_depth??h.depth)||rows.length<1||rows.length>200||
         h.depth!==Math.min(100,rows.length)||!Number.isFinite(Date.parse(h.observed_at))||
         Date.parse(h.observed_at)>Date.now()+3600000||!Number.isFinite(Date.parse(h.source_updated||h.observed_at))||
         vnTime(Date.parse(h.source_updated||h.observed_at)).slice(0,10)!==day)invalid();
      const ids=new Set();
      for(const [index,r] of rows.entries()){
        if(r.rank!==index+1||typeof r.app_id!=='string'||ids.has(r.app_id)||!(h.store==='ios'?/^\d{4,16}$/:/^[\w]+(?:\.[\w]+)+$/).test(r.app_id)||
           !validText(r.title,300)||!r.title.trim()||r.title!==r.title.trim()||!validText(r.publisher||'',300)||!validText(r.genre||'',100)||
           (r.image&&!/^https:\/\/[\w.-]+\.(mzstatic\.com|googleusercontent\.com|ggpht\.com)\//i.test(r.image))||
           (r.released&&(!/^\d{4}-\d{2}-\d{2}$/.test(r.released)||!Number.isFinite(Date.parse(r.released))||new Date(r.released).toISOString().slice(0,10)!==r.released))||
           (r.rating!=null&&(!Number.isFinite(r.rating)||r.rating<0||r.rating>5)))invalid();
        ids.add(r.app_id);
      }
      const key=verifyChart(h,rows);
      if(scopes.has(key))invalid();
      scopes.add(key);
      const previous=seen.get(h.id);
      if(previous){
        if(previous.digest!==h.digest||previous.data_day!==day||scopeKey(previous)!==key)invalid();
        const stored=storedRows.all(h.id);
        if(stored.length!==rows.length||stored.some((r,i)=>r.rank!==i+1))invalid();
        verifyChart(previous,stored);
        continue;
      }
      head.run(h.id,h.store,h.country,h.collection,h.category,day,h.observed_at,h.source_updated,h.source,h.depth,h.verified_depth,h.digest,'sync');
      for(const r of rows)entry.run(h.id,r.rank,r.app_id,r.title,r.publisher,r.image,r.genre,r.rating,r.released);
      added++;
    }
    db.exec('COMMIT');
  } catch(error) {db.exec('ROLLBACK');throw error;}
  return {day,added,skipped:charts.length-added};
}

export function workstation(file,env,worker,previous){
  const data=dirname(file),dir=join(data,'backups');
  mkdirSync(dir,{recursive:true,mode:0o700});
  const config=readJSON(join(data,'integrations.json'),{});
  for(const key of ['TAKI_TELEGRAM_TOKEN','TAKI_TELEGRAM_CHAT_ID','OLLAMA_MODEL','OPENAI_API_KEY','OPENAI_MODEL','SERPAPI_KEY','PEEKLY_API_KEY','ASOLYTICS_PUBLIC_API_TOKEN']){
    if(!env[key]&&typeof config[key]==='string'&&config[key])env[key]=config[key];
  }
  const stateFile=join(data,basename(file)+'.jobs.json');
  const log=readJSON(stateFile,{enabled:true,day:null,history:[]});
  const db=new DatabaseSync(file);
  db.exec('PRAGMA busy_timeout=5000; PRAGMA foreign_keys=ON');
  const originalOllama={url:env.OLLAMA_URL,model:env.OLLAMA_MODEL};
  const selectModel=()=>{
    env.OLLAMA_URL=log.model?'http://127.0.0.1:11434':originalOllama.url;
    env.OLLAMA_MODEL=log.model||originalOllama.model;
  };
  selectModel();
  async function models(){
    try{
      const result=await fetch('http://127.0.0.1:11434/api/tags',{redirect:'error',signal:AbortSignal.timeout(4000)});
      if(!result.ok)throw Error();
      return (await result.json()).models.map(m=>m.name).filter(v=>typeof v==='string'&&v.length<=200);
    }catch{throw Error('Chưa kết nối được Ollama trên máy. Kiểm tra dịch vụ tại cổng 11434.');}
  }
  const migration=readJSON(join(data,'migration.json'),{from:previous});
  const backups=()=>readdirSync(dir).filter(n=>/^TAKI-[\w.-]+\.sqlite$/.test(n)).sort().reverse();
  let busy=false,progress=null;
  const save=()=>storeJSON(stateFile,log);
  async function copy(kind){
    const name='TAKI-'+stamp().replace(/:/g,'-')+'-'+kind+'.sqlite';
    await snapshot(file,join(dir,name));
    for(const n of backups().filter(n=>n.endsWith('-auto.sqlite')).slice(7))rmSync(join(dir,n));
    return name;
  }
  async function api(path,body={}){
    const response=await worker.fetch(new Request('http://localhost/api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),env);
    const result=await response.json();
    if(!response.ok)throw Object.assign(Error(result.error||'HTTP '+response.status),{status:response.status});
    return result;
  }
  const query=(resource,params={})=>api('query',{resource,...params});
  async function run(){
    if(busy)return;
    busy=true;
    const day=vnTime().slice(0,10);
    const stats={day,started:stamp(),scheduled:0,observed:0,aso:0,reviews:0,errors:[],stage:'Sao lưu'};
    progress=stats;
    const paused=new Set();
    for(const [store,until] of Object.entries(log.cooldown||{})){
      if(Date.parse(until)>Date.now())paused.add(store);
    }
    const record=(tag,error,store)=>{
      if(error.status===429||/HTTP (401|403|429)/.test(error.message)){
        if(store)paused.add(store);
        if(store&&(error.status===429||error.message.includes('HTTP 429'))){
          log.cooldown??={};
          log.cooldown[store]=new Date(Date.now()+15*60000).toISOString();
          save();
        }
      }
      stats.errors.push(tag+' · '+error.message.slice(0,180));
    };
    try{
      await copy('auto');
      const planASO=await query('aso-plan');
      for(const gate of planASO.sourceLimits)paused.add(gate.store);
      const plan=await api('coverage-health-record');
      stats.scheduled=plan.items.length;
      const health=await query('coverage-health',{span:7});
      const key=r=>[r.store,r.country,r.category,r.collection].join('/');
      const tracked=new Map(health.rows.map(r=>[key(r),r]));
      stats.stage='Lấy bảng xếp hạng';
      for(const task of plan.items.sort((a,b)=>Number(b.country==='VN')-Number(a.country==='VN'))){
        const row=tracked.get(key(task));
        const saved=db.prepare('SELECT 1 FROM trending_charts WHERE store=? AND country=? AND category=? AND collection=? AND data_day=?').get(task.store,task.country,task.category,task.collection,day);
        if(saved){stats.observed++;continue;}
        if(paused.has(task.store)||row?.lastError?.match(/HTTP (401|403|429)/))continue;
        if(vnTime().slice(0,10)!==day)throw Error('Đã đổi ngày tại Việt Nam.');
        try{
          const result=await api('coverage-health-retry',{...task,day});
          if(result.matched)stats.observed++;
          else stats.errors.push(task.store+'/'+task.country+' · Nguồn trả ngày '+result.day);
        }catch(error){record(task.store+'/'+task.country,error,task.store);}
        await delay(900);
      }
      stats.stage='Đối thủ và từ khóa';
      for(const job of planASO.jobs){
        if(paused.has(job.store))continue;
        if(vnTime().slice(0,10)!==day)throw Error('Đã đổi ngày tại Việt Nam.');
        try{await api('aso-'+job.kind,{...job,day});stats.aso++;}
        catch(error){record(job.store+' ASO',error,job.store);}
        await delay(4000);
      }
      const jobs=[...(await query('rival-plan')).items.map(j=>({...j,route:'rival-capture'})),
        ...(await query('studio-plan')).items.map(j=>({...j,route:'studio-refresh'}))];
      for(const j of jobs){
        if(paused.has(j.store))continue;
        try{await api(j.route,{...j,day});}catch(error){record(j.route,error,j.store);}
        await delay(1500);
      }
      stats.stage='Phân tích phản hồi';
      const board=await query('validation',{day,country:'VN'});
      for(const j of board.batch){
        if(paused.has(j.store))continue;
        try{
          const r=await api('validation-refresh',{country:'VN',day,...j});
          if(r.status!=='done')record(j.kind,Error(r.detail||'Mẫu đang chờ nguồn'),j.store);
          else if(j.kind==='reviews')stats.reviews++;
        }catch(error){record(j.kind,error,j.store);}
        await delay(1500);
      }
      stats.stage='Tạo bản tin CEO';
      for(const endpoint of ['daily-ideas','scanner-save','factory-save']){
        try{
          const receipt=await api(endpoint,{day,country:'VN',agent:log.agent===true,search:log.search===true});
          if(endpoint==='factory-save'){
            stats.edition=receipt.id;
            const first=receipt.items.find(i=>i.refs.length>=2);
            if(first){
              const pack=await api('factory-project',{country:'VN',day,key:first.key,platform:'mobile',
                repositories:first.repositories.slice(0,3).map(r=>r.name)});
              stats.project=pack.id;
            }
          }
        }catch(error){record(endpoint,error);}
      }
      if(log.telegram&&stats.edition){
        try{await api('factory-send',{country:'VN',id:stats.edition});}
        catch(error){record('Telegram',error);}
      }
      stats.paused=[...paused].filter(Boolean);
    }catch(error){record(stats.stage,error);}
    finally {
      stats.finished=stamp();
      stats.stage=stats.errors.length||stats.observed<stats.scheduled||stats.paused?.length?'Còn thiếu nguồn':'Hoàn thành';
      log.day=day;
      log.history=[stats,...log.history].slice(0,14);
      busy=false;
      progress=null;
      save();
    }
  }
  function tick(){
    const current=vnTime();
    if(log.enabled&&!busy&&current.slice(11,16)>='04:30'&&log.day!==current.slice(0,10))run().catch(console.error);
  }
  const status=()=>({...log,progress,migration,backups:backups(),folder:data,telegramReady:!!(env.TAKI_TELEGRAM_TOKEN&&env.TAKI_TELEGRAM_CHAT_ID),aiReady:!!(env.OPENAI_API_KEY||env.OLLAMA_URL)});
  return {
    start(){
      if(process.env.TAKI_DISABLE_TIMER==='1')return;
      setTimeout(tick,15000).unref();
      setInterval(tick,60000).unref();
    },
    async handle(path,bytes,res){
      const reply=(code,value)=>{res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(value));};
      try{
        const body=JSON.parse(bytes.toString()||'{}');
        if(path==='/local/status')return reply(200,status());
        if(path==='/local/models')return reply(200,{names:await models()});
        if(path==='/local/options'){
          if(body.model!==undefined){
            if(body.model!==''&&!(await models()).includes(body.model))throw Error('Mô hình chưa có trên máy.');
            log.model=body.model;
            selectModel();
          }
          for(const key of ['enabled','telegram','agent','search'])if(typeof body[key]==='boolean')log[key]=body[key];
          save();return reply(200,status());
        }
        if(path==='/local/export')return reply(200,exportDay(db,body.day));
        if(busy)return reply(409,{error:'Máy chủ đang chạy một tác vụ khác.'});
        if(path==='/local/run'){run().catch(console.error);return reply(202,status());}
        if(path==='/local/backup'||path==='/local/import'){
          busy=true;
          try{
            const name=await copy('manual');
            return reply(200,path==='/local/backup'?{name}:mergeDay(db,body));
          }finally{busy=false;}
        }
        if(path==='/local/download'&&backups().includes(body.name)){
          integrity(join(dir,body.name));
          res.writeHead(200,{'Content-Type':'application/octet-stream','Cache-Control':'no-store'});
          res.end(readFileSync(join(dir,body.name)));return;
        }
        reply(404,{error:'Tệp không tồn tại.'});
      }catch(error){reply(422,{error:error.message});}
    }
  };
}
