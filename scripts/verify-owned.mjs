import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const source=(name)=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const target=new DatabaseSync(':memory:');
target.exec('PRAGMA foreign_keys=ON;');
target.exec(source('drizzle/0013_owned.sql'));
target.exec('CREATE TABLE trending_charts(id TEXT PRIMARY KEY, store TEXT, country TEXT, collection TEXT, category TEXT, data_day TEXT, observed_at TEXT, source_updated TEXT);CREATE TABLE trending_chart_entries(chart_id TEXT,app_id TEXT,rank INTEGER);');
function prepare(query,values=[]){
  const statement=target.prepare(query);
  return {bind:(...p)=>prepare(query,p),all:async()=>({results:statement.all(...values)}),execute:()=>statement.run(...values)};
}
const db={prepare,batch:async(query)=>{target.exec('BEGIN');try{for(const q of query)q.execute();target.exec('COMMIT');}catch(error){target.exec('ROLLBACK');throw error;}}};
const {ownedBoard,importOwnedReport}=new Function('problem','sql','list','hash','now',source('backend/owned.js')+';return {ownedBoard,importOwnedReport}')(
  (s,m)=>Object.assign(new Error(m),{status:s}),(db,q,...p)=>db.prepare(q).bind(...p),
  async(db,q,...p)=>(await db.prepare(q).bind(...p).all()).results,async s=>String((await import('node:crypto')).createHash('sha256').update(s).digest('hex')),()=>new Date().toISOString()
);
const headings=['SKU','Title','Apple Identifier','Parent Identifier','Product Type Identifier','Units','Developer Proceeds','Begin Date','End Date','Country Code','Currency of Proceeds'];
const records=[
  ['MAIN','Main','123456','','1F','50','.70','12/11/2026','12/11/2026','US','USD'],
  ['MAIN','Main','123456','','1F','-5','.70','12/11/2026','12/11/2026','US','USD'],
  ['MAIN.IAP','Membership','987654','MAIN','IAY','3','10','12/11/2026','12/11/2026','US','USD'],
  ['MAIN','Main','123456','','7F','75','0','12/11/2026','12/11/2026','US','USD'],
  ['MAIN','Main','123456','','1F','12','1.00','12/11/2026','12/11/2026','GB','GBP']
];
const apple=(rows=records)=>({reportType:'apple_sales',vendor:'123',reportText:[headings,...rows].map(row=>row.join('\t')).join('\r\n')});
await importOwnedReport(db,apple());
await importOwnedReport(db,apple());
let board=await ownedBoard(db,{});
assert.equal(board.imports.length,1);
assert.equal(board.summary.find(x=>x.metric==='apple_proceeds'&&x.unit==='USD').total,61.5);
assert.equal(board.summary.find(x=>x.metric==='apple_proceeds'&&x.unit==='GBP').total,12);
assert.equal(board.summary.find(x=>x.metric==='apple_app_units').total,57);
target.exec("INSERT INTO trending_charts VALUES('old','ios','US','top_free','all','2026-12-11','2026-12-11T00:00:01',NULL); INSERT INTO trending_charts VALUES('new','ios','US','top_free','all','2026-12-11','2026-12-11T00:00:02',NULL); INSERT INTO trending_chart_entries VALUES('old','123456',3)");
board=await ownedBoard(db,{ownedRegion:'US'});assert(board.rows.every(r=>r.rank==null));
target.exec("INSERT INTO trending_chart_entries VALUES('new','123456',5)");
board=await ownedBoard(db,{ownedRegion:'US'});assert(board.rows.every(r=>r.rank===5));
await importOwnedReport(db,apple(records.slice(0,2)));
board=await ownedBoard(db,{});assert.equal(board.summary.length,2);assert.equal(board.regions.includes('GB'),false);
await assert.rejects(importOwnedReport(db,apple([records[0],['MAIN','Main','123456','','1F','2','0','12/12/2026','12/12/2026','US','USD']])));
const play={reportType:'play_installs',reportText:'Date,Package Name,Country,Daily User Installs,Installs on active devices,Daily Device Uninstalls\n2026-12-11,com.taki.demo,VN,5,10,\n2026-12-12,com.taki.demo,VN,0,8,2'};
await importOwnedReport(db,play);
await importOwnedReport(db,play);
board=await ownedBoard(db,{ownedStore:'android',ownedRegion:'VN',from:'2026-12-12',to:'2026-12-12'});
assert.equal(board.summary.find(x=>x.metric==='active_devices').total,null);
assert.equal(board.rows.find(x=>x.metric==='user_installs').value,0);assert.equal(board.rows.length,3);
assert.equal((await ownedBoard(db,{ownedRegion:'VN',to:'2026-12-11'})).rows.length,2);
await assert.rejects(importOwnedReport(db,{...play,reportText:play.reportText+'\n2026-12-11,com.taki.demo,VN,5,10,'}));
await assert.rejects(ownedBoard(db,{from:'2026-02-30'}));
console.log('Owned analytics verified: sales, refunds, per-unit proceeds, currencies, chart revisions, missing values, filters, replacement and retries.');
