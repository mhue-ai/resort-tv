export function bundledMusicUrl(url, tracks) {
 const match=tracks.find(t=>url===t.url||url==='https://incompetech.com/music/royalty-free/mp3-royaltyfree/'+encodeURIComponent(t.title)+'.mp3');
 return match?.url||url;
}
export function upgradeOriginalPlaylist(music, defaults) {
 const original=['Enchanted Journey','Enchanted Valley','Cattails','Carefree'];
 const unchanged=music.tracks.length===4&&music.tracks.every((t,i)=>t.title===original[i]&&t.artist==='Kevin MacLeod'&&t.url==='https://incompetech.com/music/royalty-free/mp3-royaltyfree/'+encodeURIComponent(t.title)+'.mp3');
 return unchanged?{...music,tracks:defaults.tracks.map(t=>({...t}))}:music;
}
