function reviewDraft(app,scan){
 const low=scan.rows.filter(r=>r.stars<=2),grouped=new Map();
 for(const review of low){if(review.topic!=='Chưa rõ')grouped.set(review.topic,1+(grouped.get(review.topic)||0));}
 const top=[...grouped].sort((a,b)=>b[1]-a[1])[0];
 if(!top)return null;
 const [topic,count]=top;
 const tests={
 'Đăng nhập':'Quan sát người dùng mới đăng nhập và xác thực trước khi sửa luồng.',
 'Hiệu năng':'Đo thời gian khởi động và tỷ lệ hoàn tất tác vụ trên hai cấu hình máy.',
 'Quảng cáo':'Cho người dùng thử hai phiên bản với thời điểm hiển thị quảng cáo khác nhau.',
 'Thanh toán':'Kiểm tra người dùng hiểu phí và hoàn tất một giao dịch thử đến đâu.',
 'Tính năng':'Phỏng vấn người dùng có cùng nhu cầu và kiểm tra một bản mẫu nhỏ.',
 'Trải nghiệm':'Quan sát người mới hoàn thành tác vụ đầu tiên và ghi lại bước bị vướng.'
 };
 return {title:app.name+' · '+topic,hypothesis:'Mô hình gắn nhãn “'+topic+'” cho '+count+'/'+low.length+' nhận xét 1–2 sao trong mẫu '+scan.rows.length+' nhận xét. '+tests[topic]+
  '\nNguồn nhận xét '+scan.id+' · '+localized(scan.observed_at)+'. Đây là giả thuyết cần người phụ trách kiểm tra.',
  measure:'Đặt ngưỡng trước khi thử, ví dụ ít nhất 7/10 người hoàn thành tác vụ.',stop_rule:'Đặt ngưỡng dừng trước khi thử, ví dụ dưới 4/10 người hoàn thành tác vụ.'};
}
function historyPlot(rows){
 const series=[...rows].reverse();
 const valid=series.filter(x=>x.rank!=null);
 if(valid.length<2)return '';
 const width=560,height=136,lo=1,hi=Math.max(...series.map(x=>x.depth),2),start=Date.parse(series[0].day),end=Date.parse(series.at(-1).day);
 const posX=row=>32+(Date.parse(row.day)-start)/(end-start||1)*(width-48);
 const posY=row=>12+(row.rank-lo)/(hi-lo)*(height-31);
 let d='',previous=null;const circles=[];
 for(const r of series){
   if(!r.rank){previous=null;continue;}
   const continuous=previous&&Date.parse(r.day)-Date.parse(previous.day)===86400e3;
   d+=(continuous?' L':' M')+posX(r).toFixed(2)+' '+posY(r).toFixed(2);
   circles.push(`<circle cx="${posX(r)}" cy="${posY(r)}" r="3" fill="#2660df"><title>${dayText(r.day)} · #${r.rank}</title></circle>`);previous=r;
 }
 return `<div class="miniChart"><svg class="historyPlot" role="img" aria-label="Thứ hạng theo ngày" viewBox="0 0 ${width} ${height}"><path d="M32 12H544 M32 117H544" fill="none" stroke="#dfe7f0"/><text x="2" y="16" font-size="11">#1</text><text x="2" y="120" font-size="11">#${hi}</text><path d="${d}" fill="none" stroke="#2660df" stroke-width="2.5"/>${circles.join('')}</svg><small>${dayText(series[0].day)} – ${dayText(series.at(-1).day)} · Đoạn trống biểu thị ngày thiếu dữ liệu.</small></div>`;
}
