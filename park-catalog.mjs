import {PARKS} from './data.mjs';
let catalog=null,catalogAt=0,pending=null;
const metadata=new Map();
export async function getCatalog(){
 if(catalog&&Date.now()-catalogAt<86400000)return catalog;
 if(pending)return pending;
 pending=(async()=>{try{const response=await fetch('https://api.themeparks.wiki/v1/destinations',{signal:AbortSignal.timeout(12000)});if(!response.ok)throw Error('Directory unavailable');const data=await response.json();if(!Array.isArray(data.destinations))throw Error('Invalid directory');catalog=data.destinations.flatMap(d=>(d.parks||[]).map(p=>({id:p.id,name:p.name,destination:d.name,symbol:'✦'})));catalogAt=Date.now();return catalog;}catch(error){if(catalog)return catalog;throw error;}finally{pending=null;}})();return pending;
}
export function selectParks(catalog,ids){
 const requested=ids?.length?ids:PARKS.map(p=>p.id);
 if(requested.length>12||new Set(requested).size!==requested.length)throw Error('Choose between 1 and 12 unique parks');
 return requested.map(id=>{const park=catalog.find(p=>p.id===id);if(!park)throw Error('Unknown park');return park;});
}
export async function parkMetadata(park){
 if(metadata.has(park.id))return {...park,...metadata.get(park.id)};
 try{const response=await fetch('https://api.themeparks.wiki/v1/entity/'+park.id,{signal:AbortSignal.timeout(12000)});if(!response.ok)throw Error();const entity=await response.json();new Intl.DateTimeFormat('en-US',{timeZone:entity.timezone});if(!entity.timezone)throw Error();const value={timezone:entity.timezone};metadata.set(park.id,value);return {...park,...value};}catch{return {...park,timezone:PARKS.some(p=>p.id===park.id)?'America/New_York':'UTC',timezoneUnavailable:true};}
}
