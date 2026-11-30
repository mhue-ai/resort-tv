import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {bundledMusicUrl,upgradeOriginalPlaylist} from './public/music-library.js';
const theme=JSON.parse(await readFile(new URL('./public/theme.json',import.meta.url)));
test('all default music is local, attributed, and matches the downloaded bytes',async()=>{
 const manifest=JSON.parse(await readFile(new URL('./public/music/manifest.json',import.meta.url)));
 assert.equal(theme.music.tracks.length,8);
 for(const track of theme.music.tracks){assert.match(track.url,/^\/music\/[a-z-]+\.mp3$/);assert.equal(track.artist,'Kevin MacLeod');assert.equal(track.license,'CC BY 4.0');
 const file=await readFile(new URL('./public'+track.url,import.meta.url));const record=manifest.find(r=>r.url===track.url);assert.equal(createHash('sha256').update(file).digest('hex'),record.sha256);assert.ok(file.length>100000);assert.ok(file.subarray(0,3).toString()==='ID3'||file[0]===255);
 }
});
test('original playlist upgrades while custom playlists and volume survive',()=>{
 const old={volume:0.12,tracks:theme.music.tracks.slice(0,4).map(t=>({...t,url:'https://incompetech.com/music/royalty-free/mp3-royaltyfree/'+encodeURIComponent(t.title)+'.mp3'}))};
 assert.equal(upgradeOriginalPlaylist(old,theme.music).tracks.length,8);assert.equal(upgradeOriginalPlaylist(old,theme.music).volume,0.12);
 old.tracks[0].url='https://example.com/own.mp3';assert.equal(upgradeOriginalPlaylist(old,theme.music),old);
 assert.equal(bundledMusicUrl(old.tracks[0].url,theme.music.tracks),old.tracks[0].url);
 assert.equal(bundledMusicUrl(old.tracks[1].url,theme.music.tracks),theme.music.tracks[1].url);
});
