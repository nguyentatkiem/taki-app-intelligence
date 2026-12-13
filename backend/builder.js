// The generator operates on a single observed country / day. It never estimates competitor revenue.
const builderVersion='TAKI-BUILDER-1.8.0';
const buildRef=a=>a.store+'|'+a.id;
const buildPlatforms={web:'Web di động / PWA',mobile:'Android và iOS',both:'Web, Android và iOS'};
const buildModels={team:'Gói theo đội',sub:'Thuê bao cá nhân',pack:'Mua gói một lần',free:'Miễn phí để kiểm chứng'};
const buildFields={name:90,audience:420,promise:480,goal:320,owner:100,extra:420};
const buildDomains={
 shortfilm:['scenario','Chọn tình huống','Xem và phản hồi','Kết quả và bài tập','scenario_id, scene_id, choice_id, playback_ms, missed_points','Ghi một lựa chọn cho mỗi cảnh. Chỉ chuyển đến nhánh được khai báo, quay lại từ bản nháp đúng mã nội dung và mốc xem.'],
 edit:['clip','Chọn cảnh quay','Biên tập biến thể','So sánh và xuất','asset_id, in_ms, out_ms, variant, caption','Giữ nguyên video nguồn. Mỗi bản dựng dùng vùng cắt hợp lệ và bản xuất riêng.'],
 photo:['photo_set','Tạo bộ ảnh','Căn khung sản phẩm','Duyệt bộ ảnh','sku, asset_ids, crop_rects, ratio','Giữ bản gốc và kiểm tra vùng cắt nằm trong ảnh, không ghi đè tệp đầu vào.'],
 assistant:['brief','Nhập ghi chú','Xác nhận việc','Bảng giao việc','source_ref, tasks, assignee, due_date','Mỗi đầu việc phải có câu nguồn. Đánh dấu trường chưa biết và chặn gửi tự động.'],
 wallet:['shift','Nhập bảng ca','Đối soát','Xuất khoản lệch','shift_id, order_id, amount_vnd, status','Dùng số nguyên VND. Một mã giao dịch chỉ được ghép một lần.'],
 marketplace:['order','Nhập giá vốn','Thử phương án phí','So sánh lãi đơn','sku, base_cost, gross, fees, discount','Tính lãi theo từng cấu hình bằng giá bán trừ giảm giá, giá vốn và phí. Lưu riêng từng giả định.'],
 rides:['trip','Chọn điểm hẹn','Ghép khung giờ','Xác nhận chuyến','meeting_id, starts_at, ends_at, confirmations','Chỉ ghép khung giờ giao nhau. Không thu tọa độ trực tiếp.'],
 messaging:['handoff','Chọn hội thoại','Gắn lời hẹn','Bàn giao ca','thread_ref, promise_id, due_at, owner','Mỗi lời hẹn nối đúng một câu nguồn và người nhận trước khi hoàn tất.'],
 music:['practice','Mục tiêu thời lượng','Tập với tín hiệu','Phân tích thời gian','target_ms, cue_points, take_id, duration_ms','Sắp mốc tăng dần. Bản ghi cá nhân ở máy và có thể xóa.'],
 video:['live_run','Lịch phiên bán','Bảng điều khiển live','Tổng kết phiên','sku_order, current_sku, markers, elapsed_ms','Chỉ một mã hàng đang chạy. Đổi mã vẫn giữ mốc câu hỏi trước.'],
 social:['calendar','Nhập câu chuyện','Xếp lịch đa kênh','Duyệt nội dung','story_id, channel, planned_at, reviewer','Không tự đăng. Chặn trùng cùng kênh và thời điểm khi lưu.'],
 files:['field_order','Danh mục hàng','Ghi đơn ngoại tuyến','Bảng cuối ngày','sku, quantity, order_id, status','Một lần gửi lại không nhân đôi đơn. Tổng số lượng bỏ qua đơn hủy.'],
 study:['dialogue','Chọn tình huống','Luyện nói','Ôn câu trả lời','prompt_id, take_id, criteria, repeat_at','Cho nghe lại trước khi tự đánh giá. Không tải bản ghi lên khi chưa được phép.'],
 location:['delivery','Tạo điểm gặp','Minh họa lối vào','Phiếu giao','place_id, instructions, photo_ref, expires_at','Dùng điểm công cộng. Ảnh cần quyền sử dụng và phải xóa được.'],
 learning:['quiz','Chọn bộ câu hỏi','Làm bài','Ôn phần sai','question_ids, answers, confidence, mistakes','Giữ nguyên đáp án lần đầu, tạo lượt ôn riêng với câu sai.'],
 fitness:['meetup','Lịch cá nhân','Bình chọn buổi tập','Lịch đã chốt','slots, votes, meeting_id, selected_slot','Mỗi người có một lựa chọn đang hiệu lực và có thể đổi trước khi chốt.'],
 food:['meal','Mở đơn nhóm','Gom lựa chọn','Chia phí và chốt','menu_id, picks, fee, deadline','Chia phần lẻ theo thứ tự ổn định, tổng từng phần phải bằng tổng hóa đơn.'],
 camera:['handover','Tạo công việc','Ghép ảnh trước và sau','Xuất biên bản','job_id, before_ref, after_ref, note','Cảnh báo ảnh thiếu cặp. Lưu thời điểm ghi nhận riêng với thời điểm chụp.'],
 cube:['turn','Chọn khối','Dự đoán phép xoay','Ôn lượt sai','cube_state, axis, prediction, moves','Xoay đủ bốn góc vuông trên cùng trục trả lại trạng thái ban đầu.'],
 tidy:['shelf','Chọn quầy','Xếp khay','Kết quả phục vụ','layout, trays, orders, moves','Mỗi ô chứa tối đa một khay. Hoàn tác trả đúng số lượt và trạng thái.'],
 bike:['ride','Chọn cung đường','Giữ nhịp','Điểm chặng','track_id, cues_ms, hits, combo','Dùng đồng hồ đơn điệu. Tạm dừng không làm mất nhịp hoặc ghi điểm.'],
 block:['garden','Chọn khu vườn','Ghép luống cây','Vườn hoàn thành','board_id, rotations, connections, moves','Duyệt từ nguồn qua các cạnh khớp. Hoàn tất khi đủ ba luống, không tính hai lần.'],
 tiles:['pottery','Chọn bộ gốm','Ghép họa tiết','Bộ sưu tập','tile_ids, rotations, pairs, solved','Mỗi mảnh chỉ ghép một lần. Bảo đảm màn đầu có lời giải.'],
 local:['duo','Chọn người chơi','Phối hợp trên một máy','Kết quả chung','players, input_zones, basket, score','Gắn từng chạm vào đúng vùng của một người cho đến khi thả.'],
 chess:['position','Chọn thế','Thử nước đi','Phân tích lời giải','position, move_log, hints, solved','Chặn nước đi không hợp lệ và giữ nguyên lượt khi thử sai.'],
 logic:['case_file','Mở hồ sơ','Nối chứng cứ','Xem lời giải','clues, links, answer_id, attempts','Hai đầu liên kết khác nhau. Đối chiếu lời giải theo mã, không theo vị trí hiển thị.'],
 relax:['mix','Chọn nền âm','Phối chất liệu','Bản phối đã lưu','tracks, gains, tempo, loop_ms','Giới hạn âm lượng, dừng âm khi thoát và giữ đúng nhịp lưu.'],
 rhythm:['beat','Hiệu chỉnh nhịp','Gõ theo mẫu','Độ lệch nhịp','offset_ms, target_ms, hits_ms, streak','Mỗi lần chạm chỉ tính cho một nhịp. Bù độ trễ trước khi so ngưỡng.'],
 football:['play','Chọn đội hình','Vẽ đường chuyền','Phát lại','formation, routes, turns, result','Phát lại cùng trạng thái khởi đầu và chuỗi lượt phải cho cùng kết quả.'],
 traffic:['dock','Lịch chuyến','Điều phối bến','Báo cáo chờ','boats, berths, time_windows, wait_ms','Hai chuyến không dùng cùng bến tại cùng thời điểm. Thời gian chờ không âm.']
};
function builderDefaults(item){
 return {name:item.name,audience:item.audience,promise:item.promise,owner:'Nhóm sản phẩm TAKI',goal:item.goal,
  platform:item.category==='games'?'mobile':'web',model:item.category==='games'?'pack':(['shortfilm','video','social','assistant','marketplace','wallet','files','camera'].includes(item.key)?'team':'sub'),
  extra:'',price:0,volume:0,options:['resume','feedback'],focus:'auto'};
}
const buildFlags={resume:'Tiếp tục khi gián đoạn',feedback:'Phản hồi sau phiên',share:'Xuất kết quả riêng tư',access:'Chế độ dễ tiếp cận',coach:'Bảng theo dõi cho nhóm'};
function validateBuilder(item,input={}){
 if(!input||Array.isArray(input)||typeof input!=='object')throw problem(422,'Thiếu cấu hình dự án.');
 const values={...builderDefaults(item),...input},v={};
 for(const [key,max] of Object.entries(buildFields)){
  const raw=values[key];
  v[key]=key==='extra'&&typeof raw==='string'&&!raw.trim()?'':required(raw,max,key).replace(/[\u0000-\u001f\u007f]+/g,' ');
 }
 if(!Object.hasOwn(buildModels,values.model)||!Object.hasOwn(buildPlatforms,values.platform)||typeof values.model!=='string'||typeof values.platform!=='string')throw problem(422,'Nền tảng hoặc mô hình thu phí chưa hợp lệ.');
 v.model=values.model;v.platform=values.platform;
 if(!Array.isArray(values.options)||values.options.some(x=>typeof x!=='string'||!Object.hasOwn(buildFlags,x)))throw problem(422,'Kiểm tra danh sách tính năng.');
 v.options=Object.keys(buildFlags).filter(k=>values.options.includes(k));
 if(!['auto','speed','clarity','value'].includes(values.focus))throw problem(422,'Hướng khác biệt chưa hợp lệ.');
 v.focus=values.focus;
 for(const k of ['price','volume']){
  v[k]=v.model==='free'?0:values[k];
  if(!Number.isSafeInteger(v[k])||v[k]<0||v[k]>(k==='price'?1000000000:1000000))throw problem(422,'Dùng số nguyên dương hợp lệ cho giá và lượng bán dự kiến.');
 }
 if((v.price>0)!==(v.volume>0))throw problem(422,'Điền cả giá và số lượt mua dự kiến hoặc bỏ trống cả hai.');
 return v;
}
async function builderCatalog(db,scope,day,body){
 const report=await readBrief(db,scope,day,body.briefId);
 const topics=report.items.map(i=>({key:i.key,label:i.label,count:i.apps.length,name:i.name,category:i.category,score:i.score}));
 const key=body.key||report.picks[0]||topics[0]?.key;
 const item=report.items.find(i=>i.key===key);
 if(body.key&&!item)throw problem(404,'Ngách này chưa có trong bản tin. Chọn ngách hoặc ngày khác.');
 const base={dates:report.dates,day:report.day,country:report.country,briefId:report.id,topics,key:key||null,flags:buildFlags,platforms:buildPlatforms,models:buildModels};
 if(!item)return {...base,candidates:[],extras:[]};
 const cards=item.apps;
 const extras=report.items.filter(x=>x.key!==key&&x.category===item.category).flatMap(x=>x.apps.map(a=>({...a,other:x.label})));
 const candidates=[...cards,...extras];
 const pairJson=JSON.stringify(candidates.map(a=>[a.store,a.id]));
 const cutoff=localMidnight(shiftDay(report.day,1));
 const [profiles,reviews,searches]=await Promise.all([
  list(db,`WITH latest AS (
    SELECT id,row_number() OVER(PARTITION BY store,app_id ORDER BY observed_at DESC,id DESC) AS n
    FROM rival_snapshots WHERE country=? AND data_day<=? AND (store,app_id) IN
     (SELECT json_extract(value,'$[0]'),json_extract(value,'$[1]') FROM json_each(?)))
   SELECT s.id,s.store,s.app_id,s.observed_at,s.profile,s.origin FROM rival_snapshots s JOIN latest l ON l.id=s.id WHERE l.n=1 ORDER BY s.store,s.app_id`,report.country,report.day,pairJson),
  list(db,`WITH latest AS (
   SELECT id,row_number() OVER(PARTITION BY store,app_id ORDER BY observed_at DESC,id DESC) AS n
   FROM review_scans WHERE country=? AND observed_at>=? AND observed_at<? AND (store,app_id) IN
     (SELECT json_extract(value,'$[0]'),json_extract(value,'$[1]') FROM json_each(?)))
    SELECT s.id,s.store,s.app_id,s.result_json,s.observed_at FROM review_scans s JOIN latest l ON l.id=s.id WHERE l.n=1`,
   report.country,localMidnight(shiftDay(report.day,-29)),cutoff,pairJson),
  list(db,`SELECT * FROM (SELECT id,observed_at,term,store,result_json,row_number() OVER(PARTITION BY store,term_key ORDER BY observed_at DESC,id DESC) AS n
   FROM keyword_scans WHERE country=? AND observed_at>=? AND observed_at<? AND term_key=?) WHERE n=1 ORDER BY store`,
   report.country,localMidnight(shiftDay(report.day,-29)),cutoff,item.term.toLowerCase())
 ]);
 const searchMap=new Map(searches.map(k=>[k.store,{...k,parsed:JSON.parse(k.result_json)}]));
 const meta=new Map(profiles.map(k=>[k.store+'|'+k.app_id,k]));
 const reviewsMap=new Map(reviews.map(k=>[k.store+'|'+k.app_id,k]));
 function card(a){
   const ref=buildRef(a),record=meta.get(ref),p=record?JSON.parse(record.profile):null;
   const scan=reviewsMap.get(ref),fb=scan?feedbackSummary(scan):null;
   const kw=searchMap.get(a.store),rank=kw?rankOf(kw.parsed,a.id):null;
   return {ref,store:a.store,id:a.id,name:a.name,publisher:a.publisher||p?.publisher||'',image:a.image,rank:a.rank,
     chart:a.chart_id,other:a.other||null,delta:a.delta??null,markets:a.countries?.length||1,
     listing:p?{id:record.id,at:record.observed_at,origin:record.origin,version:p.releases[0]?.version||null,versions:p.releases.length,
       shots:p.assets.length,rating:p.rating,ratings:p.ratings,price:p.price,iap:p.iap,ads:p.ads,mention:p.subscriptionMention}:null,
     feedback:fb?{id:fb.scan,total:fb.total,low:fb.low,unknown:fb.unknown,topic:fb.topic,count:fb.count,at:fb.at}:null,
     keyword:kw?{term:kw.term,id:kw.id,rank,depth:kw.parsed.length,at:kw.observed_at}:null};
 }
 const {apps,places,shops,pain, ...topic}=item;
 return {...base,topic,candidates:cards.map(card),extras:extras.map(card),defaults:builderDefaults(item)};
}
async function builderHistory(db,scope,body){
 if(body.packId){
  const row=await sql(db,'SELECT * FROM builder_packs WHERE country=? AND id=?',scope.country,required(body.packId,64,'mã bộ đặc tả')).first();
  if(!row)throw problem(404,'Không tìm thấy bộ đặc tả đã lưu.');
  return {id:row.id,created:row.created_at,...JSON.parse(row.contents)};
 }
 return {items:await list(db,`SELECT id,country,niche,data_day,name,created_at FROM builder_packs WHERE country=? ORDER BY created_at DESC,id DESC LIMIT 100`,scope.country)};
}
async function builderPack(db,scope,day,body,save){
 const catalog=await builderCatalog(db,scope,day,body);
 if(!catalog.topic||!body.key)throw problem(422,'Chọn một ngách có dữ liệu.');
 const ids=body.refs;
 if(!Array.isArray(ids)||ids.length<2||ids.length>8||new Set(ids).size!==ids.length)throw problem(422,'Chọn 2–8 hồ sơ khác nhau để so sánh.');
 const cards=[...catalog.candidates,...catalog.extras].filter(a=>ids.includes(a.ref));
 if(cards.length!==ids.length||cards.every(a=>a.other))throw problem(422,'Hồ sơ không thuộc bảng này hoặc thiếu app thuộc ngách chính.');
 const config=validateBuilder(catalog.topic,body.config);
 const analysis=summarizeBuilder(cards,config,catalog.topic);
 const result=makeBuildFiles(catalog,cards,config,analysis);
 const contents=JSON.stringify(result);
 const id=await hash(contents);
 let created=null;
 if(save){
  if(body.previewId!==id)throw problem(409,'Bằng chứng hoặc tùy chọn đã thay đổi. Hãy tạo lại bản xem trước.');
  await sql(db,`INSERT OR IGNORE INTO builder_packs(id,country,niche,data_day,created_at,name,config,contents) VALUES(?,?,?,?,?,?,?,?)`,
     id,scope.country,catalog.key,catalog.day,now(),config.name,JSON.stringify(config),contents).run();
  const saved=await sql(db,'SELECT created_at FROM builder_packs WHERE id=? AND country=?',id,scope.country).first();
  if(!saved)throw problem(500,'Chưa xác minh được bộ đặc tả.');
  created=saved.created_at;
 }
 return {id,created,...result};
}

