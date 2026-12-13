// Read-only tools for private Sites clients and local MCP inspectors.
const mcpScopeFields = {
  store: {type:'string',enum:['ios','android']},
  country: {type:'string',enum:Object.keys(regions)},
  collection: {type:'string',enum:Object.keys(collections)},
  category: {type:'string',enum:Object.keys(categoryMap)},
  day: {type:'string',format:'date',description:'Optional Vietnam data date (YYYY-MM-DD).'}
};
const mcpSchema = (properties,required=[]) => ({type:'object',properties,required,additionalProperties:false});
const mcpCatalog = [
  {name:'chart_leaders',description:'Top apps and observed rank movement in a stored chart. Returns chart source, date and evidence ID.',inputSchema:mcpSchema({...mcpScopeFields,limit:{type:'integer',minimum:1,maximum:50}},['store','country'])},
  {name:'app_rank_history',description:'Stored chart positions of one app. Null rank means the app was outside that snapshot. Days without observations are omitted.',inputSchema:mcpSchema({...mcpScopeFields,appId:{type:'string'},days:{type:'integer',minimum:1,maximum:90}},['store','country','appId'])},
  {name:'keyword_positions',description:'Read the latest stored organic search sample for an exact keyword, optionally locate an app in the sample.',inputSchema:mcpSchema({store:mcpScopeFields.store,country:mcpScopeFields.country,term:{type:'string',maxLength:120},appId:{type:'string'}},['store','country','term'])},
  {name:'mvp_results',description:'Compare ranked validation ideas with observed trials, independent completions, actual paying users and decisions.',inputSchema:mcpSchema({country:mcpScopeFields.country,day:mcpScopeFields.day,limit:{type:'integer',minimum:1,maximum:10}},['country'])},
  {name:'idea_evidence',description:'Vietnamese product validation briefs with market scores, sample evidence and limitations for the selected market.',inputSchema:mcpSchema({country:mcpScopeFields.country,day:mcpScopeFields.day,limit:{type:'integer',minimum:1,maximum:5}},['country'])}
].map(tool=>({...tool,annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false}}));

function mcpValidate(tool,args){
  if(!args||typeof args!=='object'||Array.isArray(args))throw problem(400,'Tham số cần là một đối tượng.');
  const schema=tool.inputSchema;
  for(const key of schema.required)if(!Object.hasOwn(args,key))throw problem(422,'Thiếu tham số '+key);
  for(const [key,value] of Object.entries(args)){
    const spec=schema.properties[key];
    if(!Object.hasOwn(schema.properties,key))throw problem(422,'Tham số không được hỗ trợ.');
    if(spec.type==='integer'){
      if(!Number.isInteger(value)||value<spec.minimum||value>spec.maximum)throw problem(422,'Giá trị ngoài phạm vi: '+key);
    }else if(typeof value!=='string'||!value.trim()||value.length>(spec.maxLength||200)||spec.enum&&!spec.enum.includes(value)){
      throw problem(422,'Giá trị không hợp lệ: '+key);
    }
    if(spec.format==='date'){
      const day=sourceDate(value),parsed=new Date(day+'T00:00:00Z');
      if(!Number.isFinite(+parsed)||parsed.toISOString().slice(0,10)!==day)throw problem(422,'Ngày không hợp lệ.');
    }
  }
}

async function readMcpTool(db,name,args){
  const scope=scopeOf(args);
  if(name==='chart_leaders'){
    const board=await market(db,scope,args.day);
    return {scope,chartId:board.chart?.id??null,day:board.chart?.data_day??null,source:board.chart?.source??null,previousDay:board.prior?.data_day??null,rows:board.rows.slice(0,args.limit??10).map(({id,name,publisher,rank,delta})=>({id,name,publisher,rank,delta}))};
  }
  if(name==='app_rank_history'){
    const appId=validId(scope.store,args.appId),until=args.day||observedDay(now()),days=args.days??30;
    const from=new Date(Date.parse(until+'T00:00:00Z')-(days-1)*86400000).toISOString().slice(0,10);
    return {scope,appId,from,until,rows:(await historyFor(db,scope,appId,until)).filter(x=>x.day>=from)};
  }
  if(name==='keyword_positions'){
    const appId=args.appId?validId(scope.store,args.appId):null,scan=await saveSearch(db,scope,args.term,false);
    return {store:scope.store,country:scope.country,term:args.term,observedAt:scan?.observed_at??null,scanId:scan?.id??null,sampleSize:scan?.rows.length??null,appId,rank:scan&&appId?rankOf(scan.rows,appId):null,rows:(scan?.rows||[]).slice(0,20)};
  }
  if(name==='mvp_results')return experimentReport(db,scope.country,{...args,limit:args.limit??10});
  const board=await validationBoard(db,scope.country,args.day);
  return {country:scope.country,day:board.day,cards:board.cards.slice(0,args.limit??3).map(card=>({key:card.key,brief:validationBrief(board,card)}))};
}

async function mcpRequest(request,env){
  if(request.method!=='POST')return new Response(null,{status:405,headers:{Allow:'POST'}});
  const origin=request.headers.get('Origin');
  if(origin&&origin!==new URL(request.url).origin)return json({error:'Invalid origin'},403);
  if(!request.headers.get('Content-Type')?.startsWith('application/json'))return json({error:'Expected application/json'},415);
  const raw=await request.text();
  if(raw.length>16000)return json({error:'Request too large'},413);
  const error=(id,code,message)=>json({jsonrpc:'2.0',id,error:{code,message}});
  let m;
  try{m=JSON.parse(raw);}catch{return error(null,-32700,'Parse error');}
  if(m?.jsonrpc!=='2.0'||typeof m.method!=='string'||Object.hasOwn(m,'id')&&!(m.id===null||typeof m.id==='string'||Number.isInteger(m.id)))return error(null,-32600,'Invalid Request');
  if(!Object.hasOwn(m,'id'))return new Response(null,{status:202});
  const result=value=>json({jsonrpc:'2.0',id:m.id,result:value});
  const capabilities={tools:{}},serverInfo={name:'taki-app-intelligence',version:'3.0.0'};
  if(m.method==='server/discover')return result({supportedVersions:['2026-07-28'],capabilities,serverInfo});
  if(m.method==='initialize'){
    const supported=['2026-07-28','2025-11-25','2025-06-18','2025-03-26'];
    return result({protocolVersion:supported.includes(m.params?.protocolVersion)?m.params.protocolVersion:supported[0],capabilities,serverInfo});
  }
  if(m.method==='ping')return result({});
  if(m.method==='tools/list')return result({tools:mcpCatalog});
  if(m.method!=='tools/call')return error(m.id,-32601,'Method not found');
  const tool=mcpCatalog.find(t=>t.name===m.params?.name);
  if(!tool)return error(m.id,-32602,'Unknown tool');
  try{
    const args=m.params.arguments??{};mcpValidate(tool,args);
    const data=await readMcpTool(env.DB,tool.name,args);
    return result({content:[{type:'text',text:JSON.stringify(data)}]});
  }catch(err){
    return result({isError:true,content:[{type:'text',text:err.status?err.message:'Không thể đọc nguồn dữ liệu.'}]});
  }
}
