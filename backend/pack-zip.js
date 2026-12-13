// UTF-8 ZIP with stored entries. No external runtime, network calls or third-party archive dependency.
function createBuildZip(files){
 const encoder=new TextEncoder();
 const rows=files.map(f=>{
  if(!/^[0-9]{2}_[a-zA-Z0-9_]+\.(?:md|html|csv|py|sql|json)$/.test(f.name))throw Error('Unexpected file path');
  const name=encoder.encode(f.name),data=encoder.encode(f.content);
  let crc=-1;
  for(const n of data){crc^=n;for(let k=0;k<8;k++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
  return {name,data,crc:(~crc)>>>0};
 });
 const bytes=new Uint8Array(rows.reduce((n,r)=>n+76+r.name.length*2+r.data.length,22));
 const view=new DataView(bytes.buffer);let off=0;
 function u16(v){view.setUint16(off,v,true);off+=2;}
 function u32(v){view.setUint32(off,v,true);off+=4;}
 function blob(v){bytes.set(v,off);off+=v.length;}
 function meta(r){u16(20);u16(2048);u16(0);u16(0);u16(33);u32(r.crc);u32(r.data.length);u32(r.data.length);u16(r.name.length);u16(0);}
 for(const r of rows){r.offset=off;u32(0x04034b50);meta(r);blob(r.name);blob(r.data);}
 const start=off;
 for(const r of rows){u32(0x02014b50);u16(20);meta(r);u16(0);u16(0);u16(0);u32(0);u32(r.offset);blob(r.name);}
 const size=off-start;u32(0x06054b50);u16(0);u16(0);u16(rows.length);u16(rows.length);u32(size);u32(start);u16(0);
 return bytes;
}

