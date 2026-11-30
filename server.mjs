import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {PARKS,normalizeLive,normalizeSchedule} from './data.mjs';
import {relayChannel} from './channel-relay.mjs';
import {getCatalog,selectParks,parkMetadata} from './park-catalog.mjs';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'public');
const port=Number(process.env.PORT||4173);
const cache=new Map();
const pending=new Map();
async function collect(park,kind,normalize) {
 const key=park.id+'/'+kind;const old=cache.get(key);
 if(old && Date.now()-old.at<60000) return old;
 try {
  const response=await fetch('https://api.themeparks.wiki/v1/entity/'+key,{signal:AbortSignal.timeout(12000),headers:{Accept:'application/json'}});
  if(!response.ok) throw new Error('Provider HTTP '+response.status);
  const result={value:normalize(await response.json()),at:Date.now(),error:null}; cache.set(key,result);return result;
 } catch(error){return {value:old?.value||[],at:old?.at||null,error:error.message};}
}
async function snapshot(parks){
 return {fetchedAt:new Date().toISOString(),parks:await Promise.all(parks.map(async original=>{
  const park=await parkMetadata(original);
  const [live,schedule]=await Promise.all([collect(park,'live',normalizeLive),collect(park,'schedule',normalizeSchedule)]);
  return {...park,live:live.value,schedule:schedule.value,liveAt:live.at,scheduleAt:schedule.at,liveError:live.error,scheduleError:schedule.error};
 }))};
}
const mime={'.mp3':'audio/mpeg','.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml'};
const server=http.createServer(async(req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('Referrer-Policy','no-referrer');
 if(req.method!=='GET'){res.writeHead(405);res.end();return;}
 try{
  const url=new URL(req.url,'http://localhost');
  if(url.pathname==='/api/channel4'){await relayChannel(req,res,url);return;}
  if(url.pathname==='/api/catalog'){res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-cache'});res.end(JSON.stringify({parks:await getCatalog()}));return;}
  if(url.pathname==='/api/parks'){
   let parks;try{parks=selectParks(await getCatalog(),url.searchParams.get('ids')?.split(','));}catch(error){res.writeHead(400,{'Content-Type':'application/json'});res.end(JSON.stringify({error:error.message}));return;}
   const key=parks.map(p=>p.id).join(',');if(!pending.has(key))pending.set(key,snapshot(parks).finally(()=>pending.delete(key)));
   const data=await pending.get(key);res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data));return;
  }
  // Explicit files only: this preview never exposes the surrounding workspace.
  const allowed={'/':'index.html','/index.html':'index.html','/app.js':'app.js','/styles.css':'styles.css','/theme.json':'theme.json','/scene.svg':'scene.svg'};
  allowed['/hls.js']='hls.js';
  allowed['/park-time.js']='park-time.js';
  allowed['/park-photos.json']='park-photos.json';
  allowed['/music-library.js']='music-library.js';
  if(/^\/music\/[a-z-]+\.mp3$/.test(url.pathname))allowed[url.pathname]=url.pathname.slice(1);
  const file=allowed[url.pathname];if(!file){res.writeHead(404);res.end('Not found');return;}
  const body=await readFile(path.join(root,file));res.writeHead(200,{'Content-Type':mime[path.extname(file)],'Cache-Control':'no-cache'});res.end(body);
 }catch(error){if(!res.headersSent){res.writeHead(500,{'Content-Type':'application/json'});res.end(JSON.stringify({error:'Local server error'}));}else res.destroy();console.error(error.message);}
});
server.listen(port,'127.0.0.1',()=>console.log('Resort TV preview: http://127.0.0.1:'+port));
