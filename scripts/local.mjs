import { DatabaseSync } from 'node:sqlite';
import { createServer } from 'node:http';
import { readFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export function openDatabase(file) {
  const sqlite = new DatabaseSync(file);
  sqlite.exec('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000');
  if (!sqlite.prepare("SELECT name FROM sqlite_master WHERE name='trending_charts'").get()) {
    sqlite.exec('BEGIN');
    try { sqlite.exec(readFileSync(new URL('../drizzle/0000_market.sql',import.meta.url),'utf8')); sqlite.exec('COMMIT'); }
    catch(error){sqlite.exec('ROLLBACK');throw error;}
  }
  if (!sqlite.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='scan_settings'").get()) {
    sqlite.exec('BEGIN');
    try {
      sqlite.exec(readFileSync(new URL('../drizzle/0001_coverage.sql',import.meta.url),'utf8'));
      sqlite.exec('COMMIT');
    } catch (error) {sqlite.exec('ROLLBACK'); throw error;}
  }
  if (!sqlite.prepare("SELECT name FROM pragma_table_info('scan_settings') WHERE name='interval_days'").get()) {
    sqlite.exec('BEGIN');
    try {
      sqlite.exec(readFileSync(new URL('../drizzle/0002_frequency.sql',import.meta.url),'utf8'));
      sqlite.exec('COMMIT');
    } catch (error) {sqlite.exec('ROLLBACK'); throw error;}
  }
  if (!sqlite.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='project_specs'").get()) {
    sqlite.exec('BEGIN');
    try {
      sqlite.exec(readFileSync(new URL('../drizzle/0003_hunter.sql',import.meta.url),'utf8'));
      sqlite.exec('COMMIT');
    } catch (error) {sqlite.exec('ROLLBACK'); throw error;}
  }
  if (!sqlite.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='niche_volume'").get()) {
    sqlite.exec('BEGIN');
    try {
      sqlite.exec(readFileSync(new URL('../drizzle/0004_niches.sql',import.meta.url),'utf8'));
      sqlite.exec('COMMIT');
    } catch (error) {sqlite.exec('ROLLBACK'); throw error;}
  }
  if (!sqlite.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='rival_monitors'").get()) {
    sqlite.exec('BEGIN');
    try {
      sqlite.exec(readFileSync(new URL('../drizzle/0005_rivals.sql',import.meta.url),'utf8'));
      sqlite.exec('COMMIT');
    } catch (error) {sqlite.exec('ROLLBACK'); throw error;}
  }
  if (!sqlite.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='builder_packs'").get()) {
    sqlite.exec('BEGIN');
    try {
      sqlite.exec(readFileSync(new URL('../drizzle/0006_builder.sql',import.meta.url),'utf8'));
      sqlite.exec('COMMIT');
    } catch (error) {sqlite.exec('ROLLBACK'); throw error;}
  }
  if (!sqlite.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='business_cases'").get()) {
    sqlite.exec('BEGIN');
    try {
      sqlite.exec(readFileSync(new URL('../drizzle/0007_business.sql',import.meta.url),'utf8'));
      sqlite.exec('COMMIT');
    } catch (error) {sqlite.exec('ROLLBACK'); throw error;}
  }
  if (!sqlite.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='scanner_editions'").get()) {
    sqlite.exec('BEGIN');
    try {
      sqlite.exec(readFileSync(new URL('../drizzle/0008_scanner.sql',import.meta.url),'utf8'));
      sqlite.exec('COMMIT');
    } catch (error) {sqlite.exec('ROLLBACK'); throw error;}
  }
  if (!sqlite.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='validation_refresh'").get()) {
    sqlite.exec('BEGIN');
    try { sqlite.exec(readFileSync(new URL('../drizzle/0009_validation.sql',import.meta.url),'utf8')); sqlite.exec('COMMIT'); }
    catch(error) { sqlite.exec('ROLLBACK'); throw error; }
  }
  const addedMigrations = [
    ['0010_aso','aso_campaigns'], ['0011_studio','studio_follows'],
    ['0012_market_evidence','market_assets'], ['0013_owned','owned_report_partitions'],
    ['0014_visibility','visibility_monitors'], ['0015_coverage_health','coverage_plan_days'],
    ['0016_review_audit','review_audit_decisions'], ['0017_products','product_links'],
    ['0018_experiments','mvp_experiments'],
    ['0019_aso_pacing','aso_source_limits']
  ];
  for (const [migration, table] of addedMigrations) {
    if(sqlite.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name=?").get(table))continue;
    sqlite.exec('BEGIN IMMEDIATE');
    try {
      if(!sqlite.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name=?").get(table))
        sqlite.exec(readFileSync(new URL('../drizzle/'+migration+'.sql',import.meta.url),'utf8'));
      sqlite.exec('COMMIT');
    } catch(error){sqlite.exec('ROLLBACK');throw error;}
  }
  function bind(statement,params) {
    return {bind:(...values)=>bind(statement,values),first:async()=>sqlite.prepare(statement).get(...params)||null,
      all:async()=>({results:sqlite.prepare(statement).all(...params)}),
      run:async()=>({meta:sqlite.prepare(statement).run(...params)}),
      execute:()=>sqlite.prepare(statement).run(...params)};
  }
  return {prepare:statement=>bind(statement,[]),batch:async statements=>{
    sqlite.exec('BEGIN IMMEDIATE');
    try{const result=statements.map(st=>st.execute());sqlite.exec('COMMIT');return result;}
    catch(error){sqlite.exec('ROLLBACK');throw error;}
  }};
}
if (process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const {default:worker}=await import('../dist/server/index.js');
  mkdirSync('data',{recursive:true});
  const env={DB:openDatabase(process.env.TAKI_DB||'data/taki.sqlite'),OPENAI_API_KEY:process.env.OPENAI_API_KEY,OPENAI_MODEL:process.env.OPENAI_MODEL,OLLAMA_URL:process.env.OLLAMA_URL,OLLAMA_MODEL:process.env.OLLAMA_MODEL};
  for(const name of ['PEEKLY_API_KEY','ASOLYTICS_PUBLIC_API_TOKEN','SERPAPI_KEY','TAKI_VISIBILITY_DAILY_CALLS','TAKI_TELEGRAM_TOKEN','TAKI_TELEGRAM_CHAT_ID','TAKI_SLACK_WEBHOOK','TAKI_DISCORD_WEBHOOK']){
    if(process.env[name])env[name]=process.env[name];
  }
  if(process.argv.includes('--collect')){
    const response=await worker.fetch(new Request('http://localhost/api/daily',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}),env);
    const data=await response.json();console.log(JSON.stringify(data));process.exitCode=data.ok?0:1;
  }else{
    const idx=process.argv.indexOf('--port');const port=Number(idx>=0?process.argv[idx+1]:process.env.PORT||8787);
    createServer(async(req,res)=>{
      try{
        let body='';for await(const chunk of req){body+=chunk;if(body.length>1600000){res.writeHead(413);res.end();return;}}
        const request=new Request('http://'+req.headers.host+req.url,{method:req.method,headers:req.headers,...(req.method==='POST'?{body}: {})});
        const r=await worker.fetch(request,env);res.writeHead(r.status,Object.fromEntries(r.headers));res.end(Buffer.from(await r.arrayBuffer()));
      }catch{res.writeHead(500);res.end('Request failed');}
    }).listen(port,'127.0.0.1',()=>console.log('TAKI App Intelligence · http://127.0.0.1:'+port));
  }
}

