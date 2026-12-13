import { createServer } from 'node:http';
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { setTimeout as delay } from 'node:timers/promises';
import worker from '../dist/server/index.js';

import { pathToFileURL } from 'node:url';
import { installDatabase, workstation } from './workstation.mjs';
process.umask(0o077);
const native = import.meta.url===pathToFileURL(resolve(process.argv[1])).href;
const data = resolve(native ? process.argv[2] : '.');
const sessionFile = join(data,'server.json');
const dbFile = join(data,'taki.sqlite');
const localHost = '127.0.0.1';
const address = port => 'http://' + localHost + ':' + port;
const isMac = native && process.platform === 'darwin';

function show(url) {
  console.log('TAKI App Intelligence 3.0.1 · ' + url);
  if (isMac) execFileSync('/usr/bin/open', [url], {timeout: 15000});
}

async function reopen() {
  for (let trial=0; trial<15; trial++) {
    try {
      const {port, instance} = JSON.parse(readFileSync(sessionFile, 'utf8'));
      if (!Number.isInteger(port) || port<1 || port>65535 || !instance) throw Error();
      const response = await fetch(address(port) + '/local/status', {redirect:'error',signal:AbortSignal.timeout(750)});
      if (!response.ok) continue;
      const info=await response.json();
      if(info.instance===instance){
        show(address(port));
        if(isMac&&!info.version){
          const text='Bản 3.0 đang chạy. Vào AI App Factory → Máy Mac → Dừng máy chủ rồi mở lại bản 3.0.1.';
          execFileSync('/usr/bin/osascript',['-e','on run argv\ndisplay alert "TAKI App Intelligence" message (item 1 of argv)\nend run',text]);
        }
        return;
      }
    } catch { /* The application might still be starting. */ }
    await delay(200);
  }
  throw Error('TAKI đang khởi động. Hãy mở lại ứng dụng sau vài giây.');
}

async function route(req, res, env, instance, server, local) {
  const port = server.address()?.port;
  const host = req.headers.host;
  const origin = 'http://' + host;
  const fail = code => {res.writeHead(code);res.end();};
  if (![localHost+':'+port, 'localhost:'+port].includes(host)) return fail(403);
  if (!req.url.startsWith('/') || req.url.startsWith('//') || req.url.includes('\\')) return fail(400);
  if (req.headers.origin && req.headers.origin!==origin) return fail(403);
  if (req.url==='/local/status' && req.method==='GET') {
    res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});
    return res.end(JSON.stringify({instance,version:'3.0.1'}));
  }
  if (req.url==='/local/stop') {
    if (req.method!=='POST' || req.headers.origin!==origin || req.headers['x-taki-action']!=='stop') return fail(403);
    res.writeHead(200,{'Connection':'close','Cache-Control':'no-store'});
    res.end('OK');
    server.close();
    return;
  }
  if (!['GET','HEAD','POST'].includes(req.method)) return fail(405);
  let size=0;
  const parts=[];
  for await (const chunk of req) {
    size+=chunk.length;
    if (size>(req.url==='/local/import'?32000000:6000000)) return fail(413);
    parts.push(chunk);
  }
  if(req.url.startsWith('/local/')){
    if(req.method!=='POST'||req.headers.origin!==origin||req.headers['x-taki-action']!=='manage')return fail(403);
    return local.handle(req.url,Buffer.concat(parts),res);
  }
  const request = new Request(origin+req.url,{
    method:req.method,headers:req.headers,
    body:req.method==='POST' ? Buffer.concat(parts) : undefined
  });
  const response = await worker.fetch(request,env);
  const headers = Object.fromEntries(response.headers);
  headers['X-Frame-Options']='DENY';
  headers['X-Content-Type-Options']='nosniff';
  res.writeHead(response.status,headers);
  res.end(Buffer.from(await response.arrayBuffer()));
}

function listen(server,port) {
  return new Promise((resolve,reject)=>{
    const onError=error=>{server.off('listening',onReady);reject(error);};
    const onReady=()=>{server.off('error',onError);resolve(server.address().port);};
    server.once('error',onError);
    server.once('listening',onReady);
    server.listen(port,localHost);
  });
}

// SQLite releases this separate lock on exit, including after an unexpected restart.
let lock;
async function start() {
  mkdirSync(data,{recursive:true,mode:0o700});
  lock = new DatabaseSync(join(data,'session.lock'));
  try {
    lock.exec('BEGIN IMMEDIATE');
  } catch(error) {
    lock.close();
    if (error.errcode===5) return reopen();
    throw error;
  }
  const {openDatabase}=await import('./local.mjs');
  const previous=await installDatabase(data,dbFile,new URL('../starter.sqlite',import.meta.url));
  const env={DB:openDatabase(dbFile)};
  for(const key of ['OPENAI_API_KEY','OPENAI_MODEL','OLLAMA_URL','OLLAMA_MODEL','PEEKLY_API_KEY','ASOLYTICS_PUBLIC_API_TOKEN','SERPAPI_KEY','TAKI_VISIBILITY_DAILY_CALLS','TAKI_TELEGRAM_TOKEN','TAKI_TELEGRAM_CHAT_ID','TAKI_SLACK_WEBHOOK','TAKI_DISCORD_WEBHOOK']){
    if(process.env[key])env[key]=process.env[key];
  }
  await serve(dbFile,env,8787,previous);
}

export async function serve(file,env,requested,previous=''){
  const local=workstation(file,env,worker,previous);
  env.LOCAL=true;
  const instance=randomUUID();
  const server=createServer((req,res)=>{
    route(req,res,env,instance,server,local).catch(error=>{
      console.error(new Date().toISOString(),error.message);
      if (!res.headersSent) res.writeHead(500);
      res.end();
    });
  });
  let port;
  try {port=await listen(server,requested);}
  catch(error) {
    if (!native || error.code!=='EADDRINUSE') throw error;
    port=await listen(server,0);
  }
  if(native) writeFileSync(sessionFile,JSON.stringify({port,instance}),{mode:0o600});
  server.once('close',()=>{
    if(native){rmSync(sessionFile,{force:true});lock.close();}
    process.exit(0);
  });
  process.on('SIGTERM',()=>server.close());
  process.on('SIGINT',()=>server.close());
  show(address(port));
  local.start();
}

if(native) start().catch(error=>{
  console.error(new Date().toISOString(),error);
  if (isMac) {
    const text='Không thể mở TAKI 3.0.1. Xem nhật ký trong '+join(data,'localhost.log');
    execFileSync('/usr/bin/osascript',['-e','on run argv\ndisplay alert "TAKI App Intelligence" message (item 1 of argv)\nend run',text]);
  }
  process.exit(1);
});
