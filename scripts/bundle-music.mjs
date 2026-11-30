import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
const theme=JSON.parse(await fs.readFile('public/theme.json','utf8'));
const additions=[['Easy Lemon','USUAN1200076'],['Bossa Antigua','USUAN1700069'],['Local Forecast - Slower','USUAN1300011'],['Beachfront Celebration','USUAN1200022']];
for(const [title,isrc] of additions)if(!theme.music.tracks.some(t=>t.title===title))theme.music.tracks.push({title,artist:'Kevin MacLeod',url:'https://incompetech.com/music/royalty-free/mp3-royaltyfree/'+encodeURIComponent(title)+'.mp3',source:'https://incompetech.com/music/royalty-free/index.html?isrc='+isrc,license:'CC BY 4.0',licenseUrl:'https://creativecommons.org/licenses/by/4.0/'});
let manifest=[];
for(const track of theme.music.tracks){
 const remote=track.url.startsWith('https:')?track.url:'https://incompetech.com/music/royalty-free/mp3-royaltyfree/'+encodeURIComponent(track.title)+'.mp3';
 const name=track.title.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.mp3';const file='public/music/'+name;
 let bytes;try{bytes=await fs.readFile(file);}catch{const res=await fetch(remote,{signal:AbortSignal.timeout(60000)});if(!res.ok)throw Error(track.title+': '+res.status);bytes=Buffer.from(await res.arrayBuffer());if(bytes.length<100000||bytes.subarray(0,100).toString().includes('<html'))throw Error('Invalid audio '+track.title);await fs.writeFile(file,bytes);}
 track.url='/music/'+name;manifest.push({...track,downloadUrl:remote,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex'),retrieved:'2026-11-29',changes:'Original MP3, unmodified. Playback volume is user-adjustable.'});console.log(track.title,bytes.length);
}
await fs.writeFile('public/music/manifest.json',JSON.stringify(manifest,null,2)+'\n');
await fs.writeFile('public/theme.json',JSON.stringify(theme,null,2)+'\n');
await fs.writeFile('public/music/CREDITS.txt',manifest.map(t=>`"${t.title}" Kevin MacLeod (incompetech.com)\nLicensed under Creative Commons: By Attribution 4.0 License\n${t.licenseUrl}\nSource: ${t.source}\n${t.changes}\n`).join('\n'));
