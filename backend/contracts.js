// The emitted SQLite is a standalone reference, not a migration on the TAKI Site.
function buildSql(topic,v,screens){
 const events=screens.map(s=>"'"+s.event+"'").join(',');
 const optional=v.options.includes('feedback')?`
CREATE TABLE feedback(
 run_id TEXT PRIMARY KEY REFERENCES runs(id) ON DELETE CASCADE,
 score INTEGER NOT NULL CHECK(score BETWEEN 1 AND 5),
 reason TEXT, recorded_at TEXT NOT NULL
);`:'';
 return `-- SQLite 3.38+ · Run once on an empty database. Enable foreign_keys on every connection.
PRAGMA foreign_keys=ON;
BEGIN;
CREATE TABLE owners(
 id TEXT PRIMARY KEY, created_at TEXT NOT NULL,
 analytics_enabled INTEGER NOT NULL DEFAULT 0 CHECK(analytics_enabled IN (0,1))
);
CREATE TABLE runs(
 id TEXT PRIMARY KEY, owner_id TEXT NOT NULL REFERENCES owners(id) ON DELETE CASCADE,
 template TEXT NOT NULL DEFAULT '${buildDomains[topic.key][0]}' CHECK(template='${buildDomains[topic.key][0]}'),
 state TEXT NOT NULL CHECK(state IN ('draft','active','completed','abandoned')),
 payload TEXT NOT NULL CHECK(json_valid(payload) AND json_type(payload)='object'),
 revision INTEGER NOT NULL DEFAULT 1 CHECK(revision>0),
 created_at TEXT NOT NULL, updated_at TEXT NOT NULL,
 UNIQUE(id,owner_id)
);
CREATE INDEX runs_history ON runs(owner_id,updated_at DESC,id);
CREATE TABLE outcomes(
 run_id TEXT PRIMARY KEY REFERENCES runs(id) ON DELETE CASCADE,
 summary TEXT NOT NULL CHECK(json_valid(summary) AND json_type(summary)='object'),
 finished_at TEXT NOT NULL
);
CREATE TRIGGER completed_only BEFORE INSERT ON outcomes
WHEN NOT EXISTS(SELECT 1 FROM runs WHERE id=NEW.run_id AND state='completed')
BEGIN SELECT RAISE(ABORT,'run_not_completed'); END;
CREATE TRIGGER terminal_run BEFORE UPDATE ON runs
WHEN OLD.state IN ('completed','abandoned') OR NEW.revision<>OLD.revision+1 OR NEW.owner_id<>OLD.owner_id
 OR (OLD.state='active' AND NEW.state='draft') OR (OLD.state='draft' AND NEW.state='completed')
BEGIN SELECT RAISE(ABORT,'invalid_run_update'); END;
CREATE TABLE requests(
 owner_id TEXT NOT NULL REFERENCES owners(id) ON DELETE CASCADE,
 request_key TEXT NOT NULL, fingerprint TEXT NOT NULL,
 run_id TEXT NOT NULL, response_json TEXT NOT NULL CHECK(json_valid(response_json)),
 created_at TEXT NOT NULL, PRIMARY KEY(owner_id,request_key),
 FOREIGN KEY(run_id,owner_id) REFERENCES runs(id,owner_id) ON DELETE CASCADE
);
CREATE TABLE events(
 id TEXT PRIMARY KEY, owner_id TEXT NOT NULL REFERENCES owners(id) ON DELETE CASCADE,
 run_id TEXT, name TEXT NOT NULL CHECK(name IN (${events})),
 recorded_at TEXT NOT NULL, duration_ms INTEGER CHECK(duration_ms>=0),
 FOREIGN KEY(run_id,owner_id) REFERENCES runs(id,owner_id) ON DELETE CASCADE
);
CREATE TRIGGER consent_gate BEFORE INSERT ON events
WHEN NOT EXISTS(SELECT 1 FROM owners WHERE id=NEW.owner_id AND analytics_enabled=1)
BEGIN SELECT RAISE(ABORT,'consent_required'); END;
${optional}
COMMIT;
`;
}
function buildContract(v,item){
 const ref=name=>({'$ref':'#/components/schemas/'+name});
 const str={type:'string',minLength:1,maxLength:128},integer={type:'integer',minimum:1};
 const obj=(properties,required=Object.keys(properties))=>({type:'object',additionalProperties:false,properties,required});
 const json=schema=>({'application/json':{schema}});
 const parameter=(name,where,schema,required=true)=>({name,in:where,required,schema});
 const path=parameter('id','path',str),key=parameter('Idempotency-Key','header',str),rev=parameter('If-Match','header',{type:'string',pattern:'^"[1-9][0-9]*"$'});
 const req=name=>({required:true,content:json(ref(name))});
 const errors={400:'JSON không hợp lệ',401:'Chưa xác thực',404:'Không tìm thấy hoặc không thuộc người dùng',409:'Trùng khóa với yêu cầu khác hoặc sai trạng thái',412:'Phiên bản đã thay đổi',422:'Dữ liệu không hợp lệ',429:'Giới hạn yêu cầu',503:'Tạm thời không thể ghi'};
 function route(op,summary,params,body,success,response){
  const responses=Object.fromEntries(Object.entries(errors).map(([k,description])=>[k,{description,content:json(ref('Error'))}]));
  responses[success]={description:success===204?'Đã xóa':'Thành công',...(response?{content:json(ref(response))}:{})};
  return {operationId:op,summary,parameters:params,...(body?{requestBody:req(body)}:{}),responses};
 }
 const payload={type:'object',description:'Trạng thái '+buildDomains[item.key][0]+' · '+buildDomains[item.key][4],additionalProperties:true};
 const schemas={
   Create:obj({payload}),Update:obj({state:{type:'string',enum:['active','abandoned']},payload}),
   Finish:obj({summary:{type:'object',additionalProperties:true}}),
   Run:obj({id:str,template:{type:'string',enum:[buildDomains[item.key][0]]},revision:integer,state:{type:'string',enum:['draft','active','completed','abandoned']},payload,updatedAt:{type:'string',format:'date-time'}}),
   Page:obj({items:{type:'array',items:ref('Run')},nextCursor:{type:['string','null']}}),
   Outcome:obj({runId:str,summary:{type:'object',additionalProperties:true},finishedAt:{type:'string',format:'date-time'}}),
   Error:obj({code:str,message:{type:'string'},traceId:str})
 };
 const paths={
  '/runs':{post:route('createRun','Tạo phiên nháp',[key],'Create',201,'Run'),get:route('listRuns','Lịch sử của chủ phiên',[parameter('cursor','query',str,false),parameter('limit','query',{type:'integer',minimum:1,maximum:50,default:20},false)],null,200,'Page')},
  '/runs/{id}':{get:route('getRun','Đọc một phiên',[path],null,200,'Run'),patch:route('editRun','Cập nhật bản nháp hoặc bỏ phiên',[path,key,rev],'Update',200,'Run'),delete:route('deleteRun','Xóa cùng dữ liệu phụ thuộc',[path,rev],null,204,null)},
  '/runs/{id}/outcome':{post:route('finishRun','Kết thúc và lưu kết quả trong một giao dịch',[path,key,rev],'Finish',201,'Outcome'),get:route('getOutcome','Đọc lại kết quả',[path],null,200,'Outcome')}
 };
 if(v.options.includes('feedback')){
  schemas.Feedback=obj({score:{type:'integer',minimum:1,maximum:5},reason:{type:'string',maxLength:120}},['score']);
  paths['/runs/{id}/feedback']={put:route('setFeedback','Thay phản hồi cho một phiên đã hoàn tất',[path,key],'Feedback',200,'Feedback')};
 }
 return JSON.stringify({openapi:'3.1.0',info:{title:v.name+' · Hợp đồng đồng bộ đề xuất',version:'1.0.0'},servers:[{url:'/api/v1'}],
  security:[{session:[]}],paths,components:{securitySchemes:{session:{type:'http',scheme:'bearer'}},schemas}},null,2)+'\n';
}
function builderSqlTest(v){
 return `"""Run with Python 3 in the extracted folder. Uses only an in-memory database."""
import sqlite3
from pathlib import Path
import json

def require_rejection(statement):
    try:
        db.execute(statement)
    except sqlite3.IntegrityError:
        return
    raise AssertionError(statement)

base = Path(__file__).resolve().parent
api = json.loads((base / '06_openapi.json').read_text(encoding='utf8'))
assert api['openapi'] == '3.1.0'
assert '/runs/{id}/outcome' in api['paths']
db = sqlite3.connect(':memory:')
db.executescript((base / '05_schema.sql').read_text(encoding='utf8'))
db.execute("INSERT INTO owners(id,created_at) VALUES ('a','now'), ('b','now')")
db.execute("INSERT INTO runs(id,owner_id,state,payload,created_at,updated_at) VALUES ('x','a','draft','{}','now','now')")
require_rejection("INSERT INTO outcomes VALUES ('x','{}','now')")
require_rejection("UPDATE runs SET state='active' WHERE id='x'")
require_rejection("INSERT INTO events VALUES ('1','a','x','home_seen','now',0)")
db.execute("UPDATE owners SET analytics_enabled=1 WHERE id='a'")
db.execute("INSERT INTO events VALUES ('2','a','x','home_seen','now',0)")
db.execute("UPDATE runs SET state='active',revision=2 WHERE id='x'")
db.execute("UPDATE runs SET state='completed',revision=3 WHERE id='x'")
db.execute("INSERT INTO outcomes VALUES ('x','{}','now')")
require_rejection("UPDATE runs SET state='active',revision=4 WHERE id='x'")
require_rejection("INSERT INTO outcomes VALUES ('x','{}','now')")
require_rejection("INSERT INTO requests VALUES ('b','k','h','x','{}','now')")
${v.options.includes('feedback')?`require_rejection("INSERT INTO feedback VALUES ('x',6,NULL,'now')")
db.execute("INSERT INTO feedback VALUES ('x',4,NULL,'now')")`:''}
db.execute("DELETE FROM owners WHERE id='a'")
for table in ['runs','events','requests','outcomes'${v.options.includes('feedback')?",'feedback'":''}]:
    assert db.execute('SELECT count(*) FROM '+table).fetchone()[0]==0
print("SQLite constraints, isolation, deletion and basic API structure passed.")
`;
}

