import {Readable} from 'node:stream';
import {pipeline} from 'node:stream/promises';
const origin='https://www.tikicow.com';
export function channelURL(value,base=origin+'/live/program/index.m3u8'){
 const url=new URL(value,base);
 if(url.origin!==origin||!url.pathname.startsWith('/live/program/')||url.username||url.password)throw Error('Outside Channel 4 feed');
 return url;
}
export function rewritePlaylist(text,base){
 const local=value=>'/api/channel4?url='+encodeURIComponent(channelURL(value,base).href);
 return text.split('\n').map(line=>line.startsWith('#')?line.replace(/URI="([^"]+)"/g,(_,uri)=>`URI="${local(uri)}"`):line.trim()?local(line.trim()):line).join('\n');
}
export async function relayChannel(req,res,url){
 const target=channelURL(url.searchParams.get('url')||'/live/program/index.m3u8');
 const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),20000);
 res.on('close',()=>controller.abort());
 try{
  let current=target,response;
  for(let redirects=0;redirects<4;redirects++){
   response=await fetch(current,{redirect:'manual',signal:controller.signal,headers:req.headers.range?{Range:req.headers.range}:{}});
   if(response.status>=300&&response.status<400){await response.body?.cancel();current=channelURL(response.headers.get('location'),current);continue;}break;
  }
  if(!response.ok){await response.body?.cancel();res.writeHead(502);res.end('Channel 4 is temporarily unavailable');return;}
  const type=response.headers.get('content-type')||'application/octet-stream';
  if(current.pathname.endsWith('.m3u8')){const body=rewritePlaylist(await response.text(),current);res.writeHead(200,{'Content-Type':'application/vnd.apple.mpegurl','Cache-Control':'no-store'});res.end(body);}
  else{const headers={'Content-Type':type,'Cache-Control':'no-store'};for(const name of ['content-range','accept-ranges','content-length'])if(response.headers.has(name))headers[name]=response.headers.get(name);res.writeHead(response.status,headers);await pipeline(Readable.fromWeb(response.body),res);}
 }finally{clearTimeout(timer);}
}
