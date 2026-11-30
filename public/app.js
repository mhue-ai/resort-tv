import {bundledMusicUrl,upgradeOriginalPlaylist} from './music-library.js';
import {time,dateKey} from './park-time.js';
const nativeTV=typeof AndroidHost!=='undefined';
if(!globalThis.structuredClone)globalThis.structuredClone=x=>JSON.parse(JSON.stringify(x));
if(!Object.hasOwn)Object.hasOwn=(x,k)=>Object.prototype.hasOwnProperty.call(x,k);
const $=s=>document.querySelector(s);
let channelActive=false;
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const storageKey='resort-tv-theme-v1';
const defaults=await fetch('/theme.json').then(r=>r.json());
const parkPhotos=await fetch('/park-photos.json').then(r=>r.ok?r.json():{}).catch(()=>({}));
defaults.parkPhotos={};
const scene=await fetch('/scene.svg').then(r=>r.text());
let theme=structuredClone(defaults),data=null,mode='welcome',parkIndex=0,playing=false,rotation=null,search='',openOnly=false,offline=false,toastTimer;
const parkZone=p=>p.timezone||'America/New_York';
const artKeys={'75ea578a-adc8-4116-a54d-dccb60765ef9':'magicKingdom','47f90d2c-e191-4239-a466-5892ef59a88b':'epcot','288747d1-8b4f-4a64-867e-ea7c9b27bad8':'hollywood','1c84a229-8862-4648-9c71-378ddd2c7693':'animalKingdom'};
const stale=p=>offline||!!p.liveError||!p.liveAt||Date.now()-p.liveAt>180000;
const oldSchedule=p=>offline||!!p.scheduleError||!p.scheduleAt||Date.now()-p.scheduleAt>180000;
const dateString=d=>new Intl.DateTimeFormat('en-US',{timeZone:'UTC',month:'long',day:'numeric',year:'numeric'}).format(new Date(d+'T12:00:00Z'));
function assetValid(s){return !s||/^https?:\/\//i.test(s)||/^data:image\/(png|jpeg|webp);base64,/i.test(s)||/^\/(?!\/)/.test(s);}
function validateTheme(input){
 if(!input||input.version!==1)throw Error('Please import a version 1 theme.');
 const out=structuredClone(defaults);
 out.parkPhotos={};for(const [id,url] of Object.entries(input.parkPhotos||{})){if(!/^[a-f0-9-]{36}$/i.test(id)||typeof url!=='string'||url.length>2000||!assetValid(url))throw Error('Invalid park photo URL');out.parkPhotos[id]=url;}
 for(const key of ['brand','colors','fonts','layout','settings','copy','artwork','music']){
  if(input[key]&&typeof input[key]==='object') for(const field of Object.keys(out[key])) if(Object.hasOwn(input[key],field)) out[key][field]=input[key][field];
 }
 for(const value of Object.values(out.colors))if(typeof value!=='string'||!/^#[0-9a-f]{6}$/i.test(value))throw Error('Colors must use six-digit hex values.');
 for(const [key,value]of Object.entries(out.brand))if(typeof value!=='string'||value.length>(['logo','background'].includes(key)?1500000:100))throw Error('Invalid brand field: '+key);
 for(const value of Object.values(out.copy))if(typeof value!=='string'||value.length>200)throw Error('Text labels must be under 200 characters.');
 for(const value of Object.values(out.fonts))if(typeof value!=='string'||value.length>150||/[;{}<>]/.test(value))throw Error('Invalid font stack.');
 if(!assetValid(out.brand.logo)||!assetValid(out.brand.background))throw Error('Images must be PNG/JPEG/WebP uploads, local paths or HTTP(S) URLs.');
 for(const value of Object.values(out.artwork))if(typeof value!=='string'||value.length>1500000||!assetValid(value))throw Error('Invalid scene image URL.');
 out.layout.sidebar=Math.max(24,Math.min(36,Number(out.layout.sidebar)||28));
 out.layout.radius=Math.max(0,Math.min(24,Number(out.layout.radius)||0));
 out.settings.rotationSeconds=Math.max(10,Math.min(120,Number(out.settings.rotationSeconds)||18));
 out.settings.reducedMotion=out.settings.reducedMotion===true;out.settings.autoRotate=out.settings.autoRotate!==false;
 if(!Array.isArray(out.settings.parkIds)||!out.settings.parkIds.length||out.settings.parkIds.length>12||new Set(out.settings.parkIds).size!==out.settings.parkIds.length||out.settings.parkIds.some(id=>typeof id!=='string'||!(/^[a-f0-9-]{36}$/i).test(id)))throw Error('Choose between 1 and 12 unique parks.');
 if(out.settings.tripDate && (!/^\d{4}-\d{2}-\d{2}$/.test(out.settings.tripDate)||Number.isNaN(Date.parse(out.settings.tripDate))))throw Error('Invalid vacation date.');
 if(!Array.isArray(out.music.tracks)||out.music.tracks.length>50)throw Error('Use up to 50 music tracks.');
 out.music.tracks=out.music.tracks.map(t=>{const item={};for(const k of ['title','artist','url','source','license','licenseUrl']){if(typeof t[k]!=='string'||t[k].length>2000)throw Error('Each track needs title, artist, url, source, license and licenseUrl.');item[k]=t[k];}for(const k of ['url','source','licenseUrl'])if(!(k==='url'&&defaults.music.tracks.some(t=>t.url===item.url))&&!/^https?:\/\//i.test(item[k]))throw Error('Music and credit links must be HTTP(S) URLs.');return item;});
 out.music.volume=Math.max(0,Math.min(1,Number(out.music.volume)||0));
 return out;
}
try{const saved=localStorage.getItem(storageKey);if(saved)theme=validateTheme(JSON.parse(saved));}catch{}
if(theme.brand.name==='EVERAFTER'){theme.brand.name=defaults.brand.name;if(theme.brand.monogram==='E')theme.brand.monogram=defaults.brand.monogram;}
theme.music=upgradeOriginalPlaylist(theme.music,defaults.music);
try{data=JSON.parse(localStorage.getItem('resort-tv-last-data'));if(Array.isArray(data?.parks)){data.parks=theme.settings.parkIds.map(id=>data.parks.find(p=>p.id===id)).filter(p=>p&&Array.isArray(p.live)&&Array.isArray(p.schedule));offline=true;}else data=null;}catch{data=null;}
function notify(message){$('#toast').textContent=message;$('#toast').style.display='block';clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').style.display='none',3500);}
function trip(){if(!theme.settings.tripDate)return null;return Math.round((Date.parse(theme.settings.tripDate+'T00:00:00Z')-Date.parse(dateKey()+'T00:00:00Z'))/86400000);}
function applyTheme(){
 for(const [k,v]of Object.entries(theme.colors))document.documentElement.style.setProperty('--'+k,v);
 document.documentElement.style.setProperty('--heading',theme.fonts.heading);document.documentElement.style.setProperty('--body',theme.fonts.body);
 document.documentElement.style.setProperty('--sidebar',theme.layout.sidebar+'%');document.documentElement.style.setProperty('--radius',theme.layout.radius+'px');
 document.body.classList.toggle('reduced-motion',theme.settings.reducedMotion);
 document.title=theme.brand.name+' · Resort TV';$('#brand-name').textContent=theme.brand.name;$('#brand-subtitle').textContent=theme.brand.subtitle;
 $('#brand-mark').replaceChildren();
 if(theme.brand.logo){const img=new Image();img.src=theme.brand.logo;img.alt=theme.brand.name;img.onerror=()=>{$('#brand-mark').textContent=theme.brand.monogram;notify('Logo unavailable. Showing your monogram.');};$('#brand-mark').append(img);}else $('#brand-mark').textContent=theme.brand.monogram;
 artworkKey='';
 $('#footer-copy').textContent=theme.copy.footer;render();updateClock();resetRotation();
}
let artworkKey='';
function renderArtwork(){
 const parkId=data?.parks?.[parkIndex]?.id;const key=mode==='channel'?(artKeys[parkId]||parkId||'generic'):'welcome';
 const record=parkPhotos[parkId];const useCredit=mode==='channel'&&!theme.parkPhotos[parkId]&&!artKeys[parkId]&&record;
 const url=mode==='channel'?(theme.parkPhotos[parkId]||(artKeys[parkId]?theme.artwork[key]:record?.url)||theme.artwork.generic):(theme.brand.background||theme.artwork.welcome);
 const next=key+'|'+url;if(next===artworkKey)return;artworkKey=next;
 const host=$('#artwork');host.innerHTML=scene;host.classList.remove('photo-scene');
 $('#photo-credit').hidden=true;if(useCredit){$('#photo-credit').href=record.source;$('#photo-credit').textContent=record.artist+' · '+record.license;$('#photo-credit').title=record.title+' — displayed cropped to fit; license: '+record.licenseUrl;}
 if(url){const img=new Image();img.alt='';img.onload=()=>{if(artworkKey!==next)return;host.replaceChildren(img);host.classList.add('photo-scene');$('#photo-credit').hidden=!useCredit;};img.onerror=()=>{if(artworkKey===next)notify('Scene unavailable. Showing the built-in illustration.');};img.src=url;}
}
function updateClock(){
 const active=(mode==='channel'||mode==='waits')?data?.parks?.[parkIndex]:null;const zone=active?parkZone(active):'America/New_York';$('#clock-time').textContent=time(new Date(),zone);
 $('#clock-date').textContent=new Intl.DateTimeFormat('en-US',{timeZone:zone,weekday:'short',month:'short',day:'numeric'}).format(new Date())+' · '+(active?zone:theme.copy.parkTimeLabel);
 if(data){const valid=data.parks.map(p=>p.liveAt).filter(Boolean);$('#data-time').textContent=valid.length?(data.parks.some(stale)?'Saved / partial data · ':'Fetched ')+time(Math.min(...valid)):'Park feed unavailable';}
}
function hours(p){const list=p.schedule.filter(s=>s.date===dateKey(parkZone(p))&&s.type==='OPERATING');return list.length?list.map(s=>time(s.open,parkZone(p))+' – '+time(s.close,parkZone(p))).join(' / '):'Hours unavailable';}
function extras(p){return p.schedule.filter(s=>s.date===dateKey(parkZone(p))&&s.type!=='OPERATING').map(s=>(s.description||'Special hours')+': '+time(s.open,parkZone(p))+' – '+time(s.close,parkZone(p)));}
function renderSidebar(){
 $('#sidebar').innerHTML=`<h2>${escape(theme.copy.today)}</h2><div class="sidebar-date">Park-local dates &amp; hours</div>`+(data?.parks?data.parks.slice(Math.floor(parkIndex/4)*4,Math.floor(parkIndex/4)*4+4).map(p=>`<div class="park-summary"><div class="park-symbol">${escape(p.symbol)}</div><div><h3>${escape(p.name)}</h3><div class="park-hours">${escape(hours(p))}</div>${oldSchedule(p)?'<div class="park-extra">Schedule not refreshed</div>':''}<div class="park-extra">${escape(dateKey(parkZone(p))+' · '+parkZone(p)+(p.timezoneUnavailable?' (zone unverified)':''))}<br>${escape(extras(p)[0]||'')}</div></div></div>`).join(''):'<div class="empty-state">Connecting to today’s park schedules…</div>')+`<div class="sidebar-message">${data?.parks?.some(p=>stale(p)||oldSchedule(p))?'Some information could not be refreshed. Saved readings are labeled; check the park app before making plans.':'A little planning, a lot of possibility. Special-event admission may be required for extra hours.'}</div>`;
}
function setMode(next){mode=next;search='';render();resetRotation();}
function nav(){const focusedMode=document.activeElement?.dataset?.mode;const names=['welcome','channel','waits','countdown'];const labels=['welcomeTab','channelTab','waitsTab','countdownTab'];const icons=['⌂','▤','◷','✧'];$('#screen-tabs').innerHTML=names.map((n,i)=>`<button data-mode="${n}" class="${mode===n?'active':''}" aria-current="${mode===n?'page':'false'}"><span class="nav-symbol" aria-hidden="true">${icons[i]}</span>${escape(theme.copy[labels[i]])}</button>`).join('');$('#screen-tabs').querySelectorAll('button').forEach(b=>b.onclick=()=>{setMode(b.dataset.mode);});if(focusedMode)$('#screen-tabs').querySelector('[data-mode="'+focusedMode+'"]')?.focus();}
function picker(){return `<div class="park-picker">${data.parks.map((p,i)=>`<button data-park="${i}" class="${i===parkIndex?'selected':''}" aria-pressed="${i===parkIndex}">${escape(p.name)}</button>`).join('')}</div>`;}
function bindParks(){document.querySelectorAll('[data-park]').forEach(b=>b.onclick=()=>{parkIndex=Number(b.dataset.park);search='';render();resetRotation();});}
function waitLabel(ride){if(ride.status!=='OPERATING')return ({DOWN:'Paused',CLOSED:'Closed',REFURBISHMENT:'Refurbishment'})[ride.status]||'Unknown';return ride.wait===null?'Not posted':String(ride.wait);}
function render(){
 parkIndex=Math.min(parkIndex,Math.max(0,(data?.parks?.length||1)-1));$('#tv').dataset.mode=mode;renderArtwork();nav();renderSidebar();const el=$('#content');const c=theme.copy;const days=trip();
 if(mode==='welcome'){
  el.innerHTML=`<div class="welcome-band"><div class="welcome-kicker">${escape(c.welcome)}</div><h1>${escape(theme.brand.family)}</h1><span>${escape(c.welcomeNote)}</span></div><div class="welcome-caption"><span>${escape(c.eyebrow)}</span>${days!==null&&days>0?'<strong>'+days+' days until your vacation</strong>':''}</div>`;

 }else if(mode==='countdown'){
  el.innerHTML=`<div class="eyebrow">${escape(c.countdownTab)}</div><h1 class="screen-title countdown-copy">${escape(c.countdownTitle)}</h1>${days===null?`<div class="welcome-copy"><p>${escape(c.countdownNote)}</p><button class="screen-action" id="set-vacation">${escape(c.setTrip)}</button></div>`:days>0?`<div class="countdown-number">${days}</div><div class="countdown-unit">DAYS TO GO</div><div class="countdown-date">${dateString(theme.settings.tripDate)}</div>`:`<div class="welcome-copy"><h1>${days===0?'Today’s the day.':'A trip to remember.'}</h1><p>${dateString(theme.settings.tripDate)}</p><button class="screen-action" id="set-vacation">Plan another vacation</button></div>`}`;
  if($('#set-vacation'))$('#set-vacation').onclick=showEditor;
 }else if(!data?.parks?.length){el.innerHTML='<div class="info-screen"><div class="eyebrow">PARK INFORMATION</div><h1 class="screen-title">Connecting to the parks</h1><p class="empty-state">Live information will appear here when the feed is available. Welcome screens and personalization work offline.</p><button id="retry-data">Retry connection</button></div>';$('#retry-data').onclick=refresh;}
 else {
  const p=data.parks[parkIndex];const rides=p.live.filter(r=>r.type==='ATTRACTION');
  if(mode==='channel'){
   const top=[...rides].filter(r=>r.status==='OPERATING'&&r.wait!==null).sort((a,b)=>b.wait-a.wait).slice(0,4);
   const next=p.live.flatMap(r=>(r.showtimes||[]).filter(t=>t.type!=='Operating' && new Date(t.start)>new Date() && dateKey(parkZone(p),new Date(t.start))===dateKey(parkZone(p))).map(t=>({name:r.name,start:t.start}))).sort((a,b)=>new Date(a.start)-new Date(b.start)).slice(0,2);
   el.innerHTML=`<div class="broadcast-heading"><span>${escape(theme.brand.name)}</span><h1>${escape(c.today)}</h1></div><div class="broadcast-lower"><div class="eyebrow">${escape(c.channelTitle)}</div><h2>${escape(p.name)}</h2><div class="broadcast-hours">${escape(hours(p))} · ${escape(parkZone(p))}${oldSchedule(p)?' · saved schedule':''}</div><div class="broadcast-shows">${next.length?next.map(t=>escape(t.name)+' <b>'+time(t.start,parkZone(p))+'</b>').join(' &nbsp; · &nbsp; '):escape(c.channelNote)}</div><div class="channel-dots">${data.parks.map((x,i)=>`<span class="${i===parkIndex?'selected':''}" aria-hidden="true"></span>`).join('')}</div></div><div class="broadcast-ticker"><span class="ticker-label">${stale(p)?'SAVED WAITS':'STANDBY'}<small>${escape(c.minuteLabel)}</small></span><div>${top.length?top.slice(0,3).map(r=>`<span>${escape(r.name)} <b>${r.wait}</b></span>`).join(''):'No posted operating waits available'}</div></div>`;

  }else{
   el.innerHTML=`<div class="info-screen"><div class="eyebrow">${escape(c.waitsTab)}</div><h1 class="screen-title">${escape(c.waitsTitle)}</h1>${picker()}<div class="wait-controls"><input id="ride-search" aria-label="Search attractions" placeholder="Search attractions" value="${escape(search)}"><label><input type="checkbox" id="open-only" ${openOnly?'checked':''}>Open only</label></div><div class="screen-meta">${stale(p)?'Saved / unavailable data':'Current posted waits'} · ${p.liveAt?'Retrieved '+time(p.liveAt):'No successful retrieval'} · Minutes</div><table class="wait-table"><thead><tr><th>ATTRACTION</th><th>STATUS</th><th>WAIT</th></tr></thead><tbody id="ride-rows"></tbody></table></div>`;
   renderRows();$('#ride-search').oninput=e=>{search=e.target.value;renderRows();};$('#open-only').onchange=e=>{openOnly=e.target.checked;renderRows();};
  }
  bindParks();
 }
 updateClock();
}
function renderRows(){const p=data.parks[parkIndex];const list=p.live.filter(r=>r.type==='ATTRACTION'&&r.name.toLowerCase().includes(search.toLowerCase())&&(!openOnly||r.status==='OPERATING')).sort((a,b)=>(a.status==='OPERATING'?0:1)-(b.status==='OPERATING'?0:1)||(b.wait??-1)-(a.wait??-1)||a.name.localeCompare(b.name));$('#ride-rows').innerHTML=list.length?list.map(r=>`<tr><td>${escape(r.name)}</td><td class="status">${escape(({OPERATING:'Open',DOWN:'Paused',CLOSED:'Closed',REFURBISHMENT:'Refurbishment'})[r.status]||'Unknown')}</td><td class="wait-value" title="${escape(r.updated?'Provider last change: '+new Date(r.updated).toLocaleString():'No provider timestamp')}">${escape(waitLabel(r))}</td></tr>`).join(''):'<tr><td colspan="3">No matching attraction data.</td></tr>';}
function resetRotation(){clearInterval(rotation);if(playing&&!channelActive&&theme.settings.autoRotate!==false)rotation=setInterval(()=>{if(keyboardControls&&$('#tv').contains(document.activeElement)||Date.now()<interactionHoldUntil||document.activeElement?.matches('input,textarea,select')||$('#editor').open||$('#park-picker-dialog').open||$('#music-playlist').closest('details')?.open)return;if(mode==='welcome'){mode='channel';parkIndex=0;}else if(mode==='channel'){if(parkIndex<(data?.parks?.length||1)-1)parkIndex++;else mode='welcome';}else mode='welcome';render();},theme.settings.rotationSeconds*1000);}
function setPlaying(value){playing=value;resetRotation();}

function tvFullscreen(){return document.fullscreenElement===$('#tv')||$('#tv').classList.contains('broadcast-mode');}
async function exitTVFullscreen(){if(nativeTV){AndroidHost.exitApp();return;}if(document.fullscreenElement)await document.exitFullscreen();$('#tv').classList.remove('broadcast-mode','controls-idle');document.body.classList.remove('broadcast-open');clearTimeout(idleControlsTimer);updateFullscreenLabels();}
$('#fullscreen').onclick=async()=>{if(tvFullscreen()){await exitTVFullscreen();return;}setPlaying(true);if(!musicWanted)startMusic();try{await $('#tv').requestFullscreen();}catch{$('#tv').classList.add('broadcast-mode');document.body.classList.add('broadcast-open');keyboardControls=false;showTVControls();}updateFullscreenLabels();};
let idleControlsTimer=null,keyboardControls=false,interactionHoldUntil=0;
function showTVControls(event){if(event?.type==='keydown')keyboardControls=true;else if(event?.type==='pointermove'||event?.type==='pointerdown')keyboardControls=false;if(!tvFullscreen()&&!channelActive)return;$('#tv').classList.remove('controls-idle');clearTimeout(idleControlsTimer);idleControlsTimer=setTimeout(()=>{if((!tvFullscreen()&&!channelActive)||keyboardControls||document.querySelector('dialog[open]'))return;const focused=document.activeElement;if(focused?.closest('.tv-nav,.tv-footer,.channel-toolbar'))focused.blur();$('#tv').classList.add('controls-idle');},5000);}
$('#tv').addEventListener('pointermove',showTVControls);$('#tv').addEventListener('pointerdown',showTVControls);$('#tv').addEventListener('focusin',showTVControls);
document.addEventListener('fullscreenchange',()=>{clearTimeout(idleControlsTimer);$('#tv').classList.remove('controls-idle');keyboardControls=false;if(document.fullscreenElement===$('#tv'))showTVControls();});
$('#exit-fullscreen').onclick=exitTVFullscreen;
// A single input router keeps remote Back distinct from fullscreen and playback.
document.addEventListener('keydown',e=>{
 const dialog=document.querySelector('dialog[open]');const focused=document.activeElement;
 if(!dialog&&!tvFullscreen()&&!channelActive&&!focused?.closest('#tv'))return;
 const typing=focused?.matches('textarea,select,input:not([type=checkbox]):not([type=radio]):not([type=button])');
 const back=['Escape','BrowserBack','GoBack'].includes(e.key)||[461,10009].includes(e.keyCode)||(e.key==='Backspace'&&!typing);
 if(back&&focused?.matches('textarea,select')){e.preventDefault();(dialog?$('#settings-back'):$('#tv-music'))?.focus();return;}
 if(back){if(dialog){e.preventDefault();if(dialog.id==='editor'&&settingsIndex>=0){openSettingsHome();$('#settings-home button:not([hidden])').focus();}else dialog.close();return;}if(channelActive){e.preventDefault();leaveChannel();return;}if(tvFullscreen()){e.preventDefault();exitTVFullscreen();return;}return;}
 interactionHoldUntil=Date.now()+15000;
 const wasIdle=$('#tv').classList.contains('controls-idle');showTVControls(e);
 if(focused?.matches('textarea,select'))return;
 if(focused?.matches('input[type=file],input[type=color]')&&['Enter','Select','Accept'].includes(e.key)){if(e.key!=='Enter'){e.preventDefault();focused.click();}return;}
 if(['MediaPlayPause','MediaPlay','MediaPause'].includes(e.key)){e.preventDefault();if(channelActive){if(e.key==='MediaPause')channelVideo.pause();else if(e.key==='MediaPlay')playChannelVideo();else $('#channel-pause').click();}else $('#music-toggle').click();return;}
 if(typing&&!['ArrowUp','ArrowDown'].includes(e.key)){if(e.key==='Enter'&&!focused.matches('textarea')){e.preventDefault();(dialog?$('#settings-back'):$('#tv-music'))?.focus();}return;}
 const direction=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key);
 const ok=['Enter','Select','Accept'].includes(e.key);
 if(!dialog&&wasIdle&&(direction||ok)){e.preventDefault();(channelActive?$('#back-resort'):$('#screen-tabs button.active')).focus();return;}
 if(direction){e.preventDefault();const scope=dialog||(channelActive?$('#channel-player'):$('#tv'));
  const candidates=[...scope.querySelectorAll('button,a[href],input,select,textarea,summary')].filter(el=>!el.disabled&&el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden');
  if(!candidates.includes(focused)){(channelActive?$('#back-resort'):candidates[0])?.focus();return;}
  const rect=focused.getBoundingClientRect(),x=rect.x+rect.width/2,y=rect.y+rect.height/2;
  const horizontal=e.key==='ArrowLeft'||e.key==='ArrowRight',sign=(e.key==='ArrowLeft'||e.key==='ArrowUp')?-1:1;
  const ranked=candidates.filter(el=>el!==focused).map(el=>{const r=el.getBoundingClientRect(),dx=r.x+r.width/2-x,dy=r.y+r.height/2-y;return {el,forward:(horizontal?dx:dy)*sign,cross:Math.abs(horizontal?dy:dx)};}).filter(p=>p.forward>1).sort((a,b)=>(a.forward+3*a.cross)-(b.forward+3*b.cross));
  if(ranked[0]){ranked[0].el.focus();ranked[0].el.scrollIntoView({block:'nearest',inline:'nearest'});}return;
 }
 if(ok&&!focused?.matches('button,a[href],input,summary')){e.preventDefault();(channelActive?$('#back-resort'):$('#screen-tabs button.active')).focus();}
 else if(['Select','Accept'].includes(e.key)||(ok&&focused?.matches('input[type=checkbox],input[type=radio]'))){e.preventDefault();focused.click();}
},true);
$('#tv').addEventListener('pointerdown',()=>{interactionHoldUntil=Date.now()+15000;});
let refreshing=false;
async function refresh(){
 if(refreshing)return;refreshing=true;const requested=theme.settings.parkIds.join(',');
 try{const r=await fetch('/api/parks?ids='+encodeURIComponent(requested),{signal:AbortSignal.timeout(40000)});if(!r.ok)throw Error();const next=await r.json();if(requested!==theme.settings.parkIds.join(','))return;if(!Array.isArray(next.parks)||next.parks.length!==theme.settings.parkIds.length)throw Error();
  // Keep browser-saved successful values if the restarted server has no cached readings.
  next.parks=next.parks.map(p=>{const prior=data?.parks?.find(x=>x.id===p.id);if(!p.liveAt&&prior?.liveAt){p.live=prior.live;p.liveAt=prior.liveAt;}if(!p.scheduleAt&&prior?.scheduleAt){p.schedule=prior.schedule;p.scheduleAt=prior.scheduleAt;}return p;});
  data=next;offline=false;try{localStorage.setItem('resort-tv-last-data',JSON.stringify(data));}catch{}
 }catch{offline=true;}finally{refreshing=false;if(requested!==theme.settings.parkIds.join(',')){refresh();return;}$('#connection').textContent=offline?'Offline · saved information':data?.parks.some(p=>stale(p)||oldSchedule(p))?'Park feed partially available':'Park data connected';
  // Keep search focus and scroll during background refreshes.
  if(mode==='waits'&&$('#ride-rows')&&data?.parks){renderRows();renderSidebar();updateClock();const p=data.parks[parkIndex];$('#content .screen-meta').textContent=(stale(p)?'Saved / unavailable data':'Current posted waits')+' · '+(p.liveAt?'Retrieved '+time(p.liveAt):'No successful retrieval')+' · Minutes';}else render();
 }
}
const fieldMap={'edit-name':['brand','name'],'edit-subtitle':['brand','subtitle'],'edit-monogram':['brand','monogram'],'edit-family':['brand','family'],'edit-welcome':['copy','welcome'],'edit-date':['settings','tripDate'],'edit-logo':['brand','logo'],'edit-background':['brand','background'],'edit-heading':['fonts','heading'],'edit-body':['fonts','body'],'edit-sidebar':['layout','sidebar'],'edit-radius':['layout','radius'],'edit-rotation':['settings','rotationSeconds']};
function fillForm(){draftParks=new Set(theme.settings.parkIds);draftPhotos={...theme.parkPhotos};$('#park-photo-fields').replaceChildren();renderParkPhotoFields();$('#park-catalog-search').value='';renderCatalog();loadCatalog();for(const [id,[group,key]]of Object.entries(fieldMap))$('#'+id).value=theme[group][key];$('#edit-copy').value=JSON.stringify(theme.copy,null,2);$('#edit-motion').checked=theme.settings.reducedMotion;$('#edit-auto-rotate').checked=theme.settings.autoRotate!==false;$('#sidebar-output').textContent=theme.layout.sidebar+'%';$('#color-fields').innerHTML=Object.entries(theme.colors).map(([key,value])=>`<label><input type="color" data-color="${key}" value="${value}">${key[0].toUpperCase()+key.slice(1)}</label>`).join('');$('#artwork-fields').innerHTML=Object.entries(theme.artwork).map(([key,value])=>`<label>${({generic:'Other parks scene (shared)',welcome:'Default welcome panorama',magicKingdom:'Magic Kingdom scene',epcot:'EPCOT scene',hollywood:'Hollywood Studios scene',animalKingdom:'Animal Kingdom scene'})[key]}<input data-artwork="${key}" value="${escape(value)}"></label>`).join('');$('#editor-status').textContent='';}
let parkCatalog=[],catalogLoading=false,draftParks=new Set(),catalogPage=0,catalogFilter='';
let draftPhotos={};
function renderParkPhotoFields(){document.querySelectorAll('[data-park-photo]').forEach(input=>draftPhotos[input.dataset.parkPhoto]=input.value);$('#park-photo-fields').innerHTML=[...draftParks].map(id=>{const p=parkCatalog.find(p=>p.id===id)||data?.parks?.find(p=>p.id===id);return `<label>${escape(p?p.name+' · '+(p.destination||''):id)}<input data-park-photo="${escape(id)}" value="${escape(draftPhotos[id]||'')}" placeholder="Default park photo or shared illustration"></label>`;}).join('');}
$('#select-park').onclick=()=>{$('#quick-parks').innerHTML=(data?.parks||[]).map((p,i)=>`<button data-quick-park="${i}"><strong>${escape(p.name)}</strong><small>${escape(p.destination||'')}</small></button>`).join('')||'<p>Park information is loading. You can still edit your selection below.</p>';$('#quick-parks').querySelectorAll('button').forEach(button=>button.onclick=()=>{parkIndex=Number(button.dataset.quickPark);setMode('channel');$('#park-picker-dialog').close();});quickPage=0;paginateQuick();$('#park-picker-dialog').showModal();$('#quick-parks button')?.focus();};
$('#close-park-picker').onclick=()=>$('#park-picker-dialog').close();
$('#edit-park-selection').onclick=()=>{$('#park-picker-dialog').close();showEditor();openSettingsSection(0);};
function renderCatalog(){
 $('#park-selection-count').textContent=draftParks.size+' / 12 parks selected';
 const query=$('#park-catalog-search').value.toLowerCase();
 const matching=parkCatalog.filter(p=>(p.name+' '+p.destination).toLowerCase().includes(query)&&(!catalogFilter||(catalogFilter==='Selected'?draftParks.has(p.id):(p.name+' '+p.destination).toLowerCase().includes(catalogFilter.toLowerCase()))));
 const pages=Math.max(1,Math.ceil(matching.length/4));catalogPage=Math.min(catalogPage,pages-1);$('#catalog-page').textContent=(catalogPage+1)+' / '+pages+' · '+matching.length+' parks';$('#catalog-prev').disabled=catalogPage===0;$('#catalog-next').disabled=catalogPage===pages-1;if(document.activeElement?.disabled)$('#catalog-filters button').focus();
 $('#park-catalog').innerHTML=matching.slice(catalogPage*4,catalogPage*4+4).map(p=>`<label class="catalog-park"><input type="checkbox" data-catalog-id="${escape(p.id)}" ${draftParks.has(p.id)?'checked':''}><span>${escape(p.name)}<small>${escape(p.destination)}</small></span></label>`).join('')||'<p class="hint">'+(parkCatalog.length?'No matching parks.':'Loading park directory…')+'</p>';
 $('#park-catalog').querySelectorAll('input').forEach(input=>input.onchange=()=>{if(input.checked){if(draftParks.size>=12){input.checked=false;$('#editor-status').textContent='Choose up to 12 parks. Uncheck one to add another.';return;}draftParks.add(input.dataset.catalogId);}else draftParks.delete(input.dataset.catalogId);renderParkPhotoFields();$('#park-selection-count').textContent=draftParks.size+' / 12 parks selected';});
}
async function loadCatalog(){if(catalogLoading||parkCatalog.length)return;catalogLoading=true;$('#retry-catalog').hidden=true;try{const r=await fetch('/api/catalog',{signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error();const result=await r.json();parkCatalog=result.parks.sort((a,b)=>a.destination.localeCompare(b.destination)||a.name.localeCompare(b.name));renderCatalog();renderParkPhotoFields();}catch{$('#park-catalog').textContent='Park directory unavailable. Your current selection is preserved.';$('#retry-catalog').hidden=false;}finally{catalogLoading=false;}}
$('#park-catalog-search').oninput=()=>{catalogPage=0;renderCatalog();};$('#retry-catalog').onclick=loadCatalog;
function showEditor(){editorReturn=document.activeElement;fillForm();homePage=0;openSettingsHome();$('#editor').showModal();$('#settings-home button').focus();}
$('#personalize').onclick=showEditor;$('#close-editor').onclick=()=>$('#editor').close();$('#edit-sidebar').oninput=e=>$('#sidebar-output').textContent=e.target.value+'%';
$('#customize-assets').onclick=showEditor;
function readForm(){const next=structuredClone(theme);next.copy=JSON.parse($('#edit-copy').value);next.settings.parkIds=[...draftParks];document.querySelectorAll('[data-park-photo]').forEach(input=>draftPhotos[input.dataset.parkPhoto]=input.value);next.parkPhotos={...draftPhotos};for(const [id,[group,key]]of Object.entries(fieldMap))next[group][key]=$('#'+id).value;next.settings.reducedMotion=$('#edit-motion').checked;next.settings.autoRotate=$('#edit-auto-rotate').checked;document.querySelectorAll('[data-color]').forEach(i=>next.colors[i.dataset.color]=i.value);document.querySelectorAll('[data-artwork]').forEach(i=>next.artwork[i.dataset.artwork]=i.value);return validateTheme(next);}
function save(next){localStorage.setItem(storageKey,JSON.stringify(next));const changed=next.settings.parkIds.join(',')!==theme.settings.parkIds.join(',');theme=next;if(changed){parkIndex=0;if(data)data.parks=data.parks.filter(p=>theme.settings.parkIds.includes(p.id));}applyTheme();syncMusic();if(changed)refresh();}
$('#theme-form').onsubmit=e=>{e.preventDefault();try{save(readForm());$('#editor').close();notify('Your theme is saved on this browser.');}catch(error){$('#editor-status').textContent='Could not save: '+error.message;}};
const presets={classic:defaults.colors,tropical:{ribbon:'#285952',welcomeBand:'#226c72',navSurface:'#f4e8cc',navInk:'#21443e',panel:'#164e53',navy:'#103b3c',blue:'#265c58',gold:'#ebcc93',cream:'#faf5e5',muted:'#adcdc5',sky:'#315b70',horizon:'#e4ab87',land:'#184a45',water:'#317c77'},violet:{ribbon:'#583854',welcomeBand:'#4a426f',navSurface:'#eee1ed',navInk:'#3b3153',panel:'#40375d',navy:'#26243f',blue:'#484161',gold:'#e0bde7',cream:'#f7f0fc',muted:'#bcb5cf',sky:'#343450',horizon:'#c68aab',land:'#302e49',water:'#494766'}};
document.querySelectorAll('[data-preset]').forEach(b=>b.onclick=()=>{for(const [key,value]of Object.entries(presets[b.dataset.preset]))$(`[data-color="${key}"]`).value=value;$('#editor-status').textContent='Palette selected. Save & preview to apply.';});
for(const type of ['logo','background'])$('#upload-'+type).onchange=async e=>{const file=e.target.files[0];if(!file)return;if(file.size>1024*1024||!['image/png','image/jpeg','image/webp'].includes(file.type)){$('#editor-status').textContent='Choose a PNG, JPEG or WebP no larger than 1 MB.';return;}const reader=new FileReader();reader.onload=()=>{$('#edit-'+type).value=reader.result;$('#editor-status').textContent='Image ready. Save & preview to apply.';};reader.readAsDataURL(file);};
$('#export-theme').onclick=()=>{try{const next=readForm();if(nativeTV){AndroidHost.exportTheme(JSON.stringify(next,null,2));return;}const url=URL.createObjectURL(new Blob([JSON.stringify(next,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='resort-tv-theme.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);$('#editor-status').textContent='Theme exported, including your current form changes.';}catch(e){$('#editor-status').textContent=e.message;}};
$('#import-theme').onchange=async e=>{try{const file=e.target.files[0];if(!file)return;if(file.size>3500000)throw Error('Theme file is too large.');const next=validateTheme(JSON.parse(await file.text()));save(next);fillForm();$('#editor-status').textContent='Imported and saved. Your theme is now active.';}catch(error){$('#editor-status').textContent='Import failed: '+error.message;}finally{e.target.value='';}};
$('#reset-theme').onclick=()=>{try{save(structuredClone(defaults));fillForm();$('#editor-status').textContent='Original theme restored.';}catch(e){$('#editor-status').textContent=e.message;}};
const soundtrack=$('#soundtrack');let musicIndex=0,musicWanted=false,musicSignature='',musicFailures=0,musicAttempt=0;
function musicStatus(message){$('#music-status').textContent=message;$('#music-toggle').textContent=musicWanted?'Pause music':'Enable music';$('#music-toggle').setAttribute('aria-pressed',String(musicWanted));$('#tv-music').setAttribute('aria-pressed',String(musicWanted));$('#tv-music').textContent=musicWanted?'♫ Pause music':'♫ Enable music';const track=theme.music.tracks[musicIndex];$('#footer-copy').textContent=musicWanted&&track?track.title+' · '+track.artist+' · '+track.license:theme.copy.footer;const credit=$('#music-attribution');credit.replaceChildren();if(track){const source=document.createElement('a');source.href=track.source;source.target='_blank';source.rel='noopener';source.textContent='Music: '+track.title+' — '+track.artist+' ('+new URL(track.source).hostname.replace(/^www\./,'')+')';const license=document.createElement('a');license.href=track.licenseUrl;license.target='_blank';license.rel='noopener';license.textContent=track.license;license.setAttribute('aria-label','Music license: '+track.license);credit.append(source,document.createTextNode(' · '),license);}}
function selectTrack(){const t=theme.music.tracks[musicIndex];if(t){soundtrack.src=bundledMusicUrl(t.url,defaults.music.tracks);soundtrack.muted=false;musicStatus('Ready: '+t.title+' — '+t.artist);}else{soundtrack.removeAttribute('src');musicWanted=false;musicStatus('No music configured.');}}
function syncMusic(){soundtrack.volume=theme.music.volume;$('#music-volume').value=theme.music.volume;$('#music-playlist').value=JSON.stringify(theme.music.tracks,null,2);$('#music-credits').innerHTML=theme.music.tracks.map(t=>`<p><strong>${escape(t.title)}</strong> — ${escape(t.artist)} · <a href="${escape(t.source)}" target="_blank" rel="noopener">Source</a> · <a href="${escape(t.licenseUrl)}" target="_blank" rel="noopener">${escape(t.license)}</a></p>`).join('');const signature=JSON.stringify(theme.music.tracks);if(signature!==musicSignature){musicAttempt++;soundtrack.pause();musicSignature=signature;musicIndex=0;musicFailures=0;selectTrack();if(musicWanted)startMusic();}$('#music-toggle').disabled=!theme.music.tracks.length;$('#music-next').disabled=!theme.music.tracks.length;}
async function startMusic(){if(channelActive||!theme.music.tracks.length)return;const attempt=++musicAttempt;musicWanted=true;musicStatus('Loading music…');try{await soundtrack.play();if(attempt!==musicAttempt)return;musicFailures=0;const t=theme.music.tracks[musicIndex];musicStatus('Playing: '+t.title+' — '+t.artist+' · '+t.license);}catch(error){if(attempt!==musicAttempt||error.name==='AbortError')return;if(error.name==='NotAllowedError'){musicWanted=false;musicStatus('Select Enable music to start the soundtrack. Screens cycle automatically.');}else skipFailed();}}
function nextTrack(){musicAttempt++;soundtrack.pause();musicIndex=(musicIndex+1)%Math.max(1,theme.music.tracks.length);selectTrack();if(musicWanted)startMusic();}
function skipFailed(){if(!musicWanted)return;musicFailures++;if(musicFailures>=theme.music.tracks.length){musicWanted=false;soundtrack.pause();musicStatus('Music unavailable. Check the connection or replace the playlist, then retry.');return;}nextTrack();}
soundtrack.addEventListener('ended',nextTrack);
$('#music-toggle').onclick=()=>{if(musicWanted){musicWanted=false;musicAttempt++;soundtrack.pause();musicStatus('Music paused.');}else{musicFailures=0;startMusic();}};
$('#music-next').onclick=()=>{musicFailures=0;nextTrack();};
$('#tv-music').onclick=()=>$('#music-toggle').click();
$('#music-volume').oninput=e=>{soundtrack.volume=Number(e.target.value);};
$('#music-volume').onchange=e=>{const next=structuredClone(theme);next.music.volume=Number(e.target.value);try{save(next);}catch(error){notify(error.message);}};
$('#music-save').onclick=()=>{try{const next=structuredClone(theme);next.music.tracks=JSON.parse($('#music-playlist').value);save(validateTheme(next));notify('Playlist and credits saved.');}catch(error){notify('Playlist not saved: '+error.message);}};
$('#music-reset').onclick=()=>{const next=structuredClone(theme);next.music=structuredClone(defaults.music);try{save(next);}catch(error){notify(error.message);}};
const channelVideo=$('#channel-video');let channelHls=null,channelSession=0,resortBefore=null;
function channelStatus(text,retry=false){$('#channel-status').textContent=text;$('#channel-retry').hidden=!retry;}
function disposeChannel(){channelSession++;channelHls?.destroy();channelHls=null;channelVideo.pause();channelVideo.removeAttribute('src');channelVideo.load();}
async function playChannelVideo(){const session=channelSession;try{await channelVideo.play();}catch(error){if(channelActive&&session===channelSession&&error.name!=='AbortError'){channelStatus('Select Play TV to start playback.');$('#channel-pause').textContent='Play TV';}}}
function loadChannel(){disposeChannel();const session=channelSession;channelStatus('Connecting to Channel 4…');$('#channel-pause').textContent='Pause TV';const feed='/api/channel4';
 if(window.Hls?.isSupported()){channelHls=new Hls({maxBufferLength:20,maxMaxBufferLength:40});channelHls.on(Hls.Events.MANIFEST_PARSED,()=>{if(channelActive&&session===channelSession)playChannelVideo();});channelHls.on(Hls.Events.ERROR,(_,detail)=>{if(session!==channelSession||!channelActive)return;if(detail.fatal){channelHls?.destroy();channelHls=null;channelStatus('Channel 4 is unavailable. Retry or return to the resort channel.',true);}});channelHls.loadSource(feed);channelHls.attachMedia(channelVideo);}
 else if(channelVideo.canPlayType('application/vnd.apple.mpegurl')){channelVideo.src=feed;playChannelVideo();}else channelStatus('This browser cannot play this live stream. Return to the resort channel or try a current browser.',true);
}
function enterChannel(){if(channelActive)return;resortBefore={mode,parkIndex,playing,music:musicWanted};channelActive=true;setPlaying(false);musicAttempt++;musicWanted=false;soundtrack.pause();musicStatus('Resort music paused while Channel 4 is selected.');$('#tv').classList.add('watching-channel');$('#channel-player').hidden=false;for(const id of ['music-toggle','music-next','tv-music'])$('#'+id).disabled=true;if(nativeTV){$('#channel-player').hidden=true;AndroidHost.playChannel();}else loadChannel();showTVControls();$('#back-resort').focus();}
function leaveChannel(){if(!channelActive)return;channelActive=false;disposeChannel();$('#channel-player').hidden=true;$('#tv').classList.remove('watching-channel');mode=resortBefore.mode;parkIndex=resortBefore.parkIndex;render();setPlaying(resortBefore.playing);for(const id of ['music-toggle','music-next','tv-music'])$('#'+id).disabled=!theme.music.tracks.length;if(resortBefore.music)startMusic();else musicStatus('Music paused.');$('#watch-tv').focus();showTVControls();}
$('#watch-tv').onclick=e=>{e.preventDefault();enterChannel();};$('#back-resort').onclick=leaveChannel;$('#channel-retry').onclick=loadChannel;
$('#channel-pause').onclick=()=>{if(channelVideo.paused)playChannelVideo();else channelVideo.pause();};
$('#channel-mute').onclick=()=>{channelVideo.muted=!channelVideo.muted;$('#channel-mute').textContent=channelVideo.muted?'Unmute TV':'Mute TV';};
$('#channel-fullscreen').onclick=()=>$('#fullscreen').click();
$('#channel-controls').onclick=()=>{showTVControls({type:'keydown'});$('#channel-pause').focus();};
channelVideo.addEventListener('click',()=>showTVControls({type:'pointerdown'}));
function updateFullscreenLabels(){$('#fullscreen').textContent=tvFullscreen()?'Exit fullscreen':'Full screen';$('#channel-fullscreen').textContent=tvFullscreen()?'Exit fullscreen':'Fullscreen';}
document.addEventListener('fullscreenchange',updateFullscreenLabels);
channelVideo.addEventListener('playing',()=>{if(channelActive){channelStatus('');$('#channel-pause').textContent='Pause TV';}});
channelVideo.addEventListener('pause',()=>{$('#channel-pause').textContent='Play TV';});
channelVideo.addEventListener('waiting',()=>{if(channelActive)channelStatus('Buffering Channel 4…');});
channelVideo.addEventListener('error',()=>{if(channelActive&&!channelHls)channelStatus('Channel 4 could not load. Retry or return to the resort channel.',true);});

let editorReturn=null;
let settingsSections=[],settingsIndex=-1,settingsPage=0,homePage=0,quickPage=0;
function pageSize(){return innerWidth<600||innerHeight<600?2:4;}
function paginateQuick(){const items=[...$('#quick-parks').children],size=pageSize(),pages=Math.max(1,Math.ceil(items.length/size));quickPage=Math.min(quickPage,pages-1);items.forEach((el,i)=>el.hidden=Math.floor(i/size)!==quickPage);$('#quick-page').textContent=(quickPage+1)+' / '+pages;$('#quick-prev').disabled=!quickPage;$('#quick-next').disabled=quickPage===pages-1;if(document.activeElement?.disabled)$('#quick-parks button:not([hidden])')?.focus();}
function openSettingsHome(){settingsIndex=-1;settingsSections.forEach(s=>s.hidden=true);$('#settings-home').hidden=false;$('#settings-back').hidden=true;$('#settings-title').textContent='Customize your channel';updateSettingsPage();}
function openSettingsSection(index){settingsIndex=index;settingsPage=0;$('#settings-home').hidden=true;settingsSections.forEach((s,i)=>s.hidden=i!==index);$('#settings-back').hidden=false;$('#settings-title').textContent=settingsSections[index].querySelector('h3').textContent;updateSettingsPage();$('#settings-back').focus();}
function updateSettingsPage(){
 const home=settingsIndex<0,section=settingsSections[settingsIndex];
 const items=home?[...$('#settings-home').children]:[...section.querySelectorAll('.setting-items > label')];
 const size=home?(innerHeight<500?2:innerWidth<600||innerHeight<600?4:6):pageSize(),pages=Math.max(1,Math.ceil(items.length/size));
 if(home)homePage=Math.min(homePage,pages-1);else settingsPage=Math.min(settingsPage,pages-1);
 const page=home?homePage:settingsPage;items.forEach((el,i)=>el.hidden=Math.floor(i/size)!==page);
 $('#settings-page').textContent=(page+1)+' / '+pages;$('#settings-prev').disabled=!page;$('#settings-next').disabled=page===pages-1;for(const id of ['settings-prev','settings-page','settings-next'])$('#'+id).hidden=pages===1;if(document.activeElement?.disabled||document.activeElement?.closest('[hidden]')){(home?$('#settings-home button:not([hidden])'):[...section.querySelectorAll('input,button,summary')].find(el=>!el.disabled&&el.getClientRects().length))?.focus();}
}
function setupTVSettings(){
 const form=$('#theme-form');settingsSections=[...form.querySelectorAll(':scope > section')];
 form.querySelector('h2').id='settings-title';$('#close-editor').textContent='Close';form.querySelector('.editor-intro').remove();
 const back=document.createElement('button');back.id='settings-back';back.type='button';back.textContent='← Categories';back.onclick=()=>{openSettingsHome();$('#settings-home button:not([hidden])').focus();};form.querySelector('header').prepend(back);
 const home=document.createElement('div');home.id='settings-home';home.setAttribute('aria-label','Customization categories');form.querySelector('header').after(home);
 const icons=['◎','◈','⌂','▧','▣','◇','◐','Aa','✎','⇄'];
 settingsSections.forEach((section,i)=>{
 const button=document.createElement('button');button.type='button';button.innerHTML='<span aria-hidden="true">'+(icons[i]||'♫')+'</span><strong>'+section.querySelector('h3').textContent+'</strong>';button.onclick=()=>openSettingsSection(i);home.append(button);
 if(i===0)return;
 section.querySelectorAll('.form-row').forEach(row=>{if(row.querySelector('label'))row.replaceWith(...row.children);});
 const fields=section.querySelector('#artwork-fields,#park-photo-fields,#color-fields');
 if(fields)fields.classList.add('setting-items');
 else{const labels=[...section.children].filter(el=>el.tagName==='LABEL');if(labels.length){const grid=document.createElement('div');grid.className='setting-items';section.append(grid);labels.forEach(el=>grid.append(el));}}
 });
 const footer=$('.editor-bottom');footer.insertAdjacentHTML('afterbegin','<button type="button" id="settings-prev">← Previous</button><span id="settings-page" aria-live="polite"></span><button type="button" id="settings-next">Next →</button>');
 $('#settings-prev').onclick=()=>{if(settingsIndex<0)homePage--;else settingsPage--;updateSettingsPage();};$('#settings-next').onclick=()=>{if(settingsIndex<0)homePage++;else settingsPage++;updateSettingsPage();};
 $('#park-catalog').insertAdjacentHTML('beforebegin','<div id="catalog-filters" class="filter-buttons"></div>');
 for(const name of ['All','Selected','Disney','Universal','Six Flags']){const b=document.createElement('button');b.type='button';b.textContent=name;b.setAttribute('aria-pressed',String(name==='All'));b.onclick=()=>{catalogFilter=name==='All'?'':name;catalogPage=0;$('#catalog-filters').querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));renderCatalog();};$('#catalog-filters').append(b);}
 $('#park-catalog').insertAdjacentHTML('afterend','<div class="pager"><button type="button" id="catalog-prev">← Previous parks</button><span id="catalog-page" aria-live="polite"></span><button type="button" id="catalog-next">Next parks →</button></div>');
 $('#catalog-prev').onclick=()=>{catalogPage--;renderCatalog();};$('#catalog-next').onclick=()=>{catalogPage++;renderCatalog();};
 $('#quick-parks').insertAdjacentHTML('afterend','<div class="pager"><button id="quick-prev">← Previous</button><span id="quick-page" aria-live="polite"></span><button id="quick-next">Next →</button></div>');$('#quick-prev').onclick=()=>{quickPage--;paginateQuick();};$('#quick-next').onclick=()=>{quickPage++;paginateQuick();};
 $('#close-park-picker').textContent='← Back to resort';
 $('#editor').addEventListener('close',()=>{if(editorReturn?.isConnected&&editorReturn.getClientRects().length)editorReturn.focus();else $('#customize-assets').focus();showTVControls();});
 $('#editor').setAttribute('aria-labelledby','settings-title');$('#park-picker-dialog').setAttribute('aria-label','Select your park');
 const observer=new MutationObserver(()=>{if($('#editor').open)updateSettingsPage();});for(const id of ['park-photo-fields','artwork-fields','color-fields'])observer.observe($('#'+id),{childList:true});
 addEventListener('resize',()=>{paginateQuick();if($('#editor').open)updateSettingsPage();});
}

if(nativeTV){
 document.documentElement.classList.add('android-tv');$('#tv').classList.add('broadcast-mode');document.body.classList.add('broadcast-open');
 const section=document.createElement('section');section.className='native-music-settings';section.innerHTML='<h3>Music & playlist</h3>';const dock=$('.music-dock');
 for(const id of ['music-volume','music-playlist'])section.append($('#'+id).closest('label'));
 const actions=document.createElement('div');actions.className='presets';for(const id of ['music-toggle','music-next','music-save','music-reset']){const button=$('#'+id);button.type='button';actions.append(button);}section.append(actions,$('#music-status'));$('#theme-form').insertBefore(section,$('.editor-bottom'));
 let resumeMusic=false;
 window.resortTV={
  channelClosed:()=>leaveChannel(),
  back(){if(!document.querySelector('dialog[open]'))return false;document.activeElement.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true,cancelable:true}));return true;},
  key(key){const el=document.activeElement; if(el?.matches('textarea,select')||el?.matches('input')&&['Enter','ArrowLeft','ArrowRight'].includes(key))return false;
   const event=new KeyboardEvent('keydown',{key,bubbles:true,cancelable:true});el.dispatchEvent(event);if(key==='Enter'&&!event.defaultPrevented)el.click();return true;},
  suspend(){resumeMusic=resumeMusic||musicWanted;musicAttempt++;soundtrack.pause();musicWanted=false;},
  resume(){if(resumeMusic&&!channelActive){resumeMusic=false;startMusic();}}
 };
 $('#exit-fullscreen').textContent='Exit app';showTVControls();
}
setupTVSettings();applyTheme();syncMusic();setPlaying(true);startMusic();refresh();setInterval(refresh,60000);setInterval(updateClock,1000);
