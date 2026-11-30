export const PARKS = [
  {id:'75ea578a-adc8-4116-a54d-dccb60765ef9',name:'Magic Kingdom',symbol:'✦'},
  {id:'47f90d2c-e191-4239-a466-5892ef59a88b',name:'EPCOT',symbol:'◈'},
  {id:'288747d1-8b4f-4a64-867e-ea7c9b27bad8',name:'Hollywood Studios',symbol:'★'},
  {id:'1c84a229-8862-4648-9c71-378ddd2c7693',name:'Animal Kingdom',symbol:'❋'}
];
export const parkDate = (date=new Date()) => new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).format(date);
export function normalizeLive(data) {
 if (!Array.isArray(data.liveData)) throw new Error('Invalid live response');
 return data.liveData.filter(x=>x.entityType==='ATTRACTION'||x.entityType==='SHOW').map(x=>({id:x.id,name:x.name,type:x.entityType,status:x.status||'UNKNOWN',wait:Number.isFinite(x.queue?.STANDBY?.waitTime)?x.queue.STANDBY.waitTime:null,updated:x.lastUpdated||null,showtimes:(x.showtimes||[]).map(t=>({start:t.startTime,end:t.endTime,type:t.type}))}));
}
export function normalizeSchedule(data) {
 if (!Array.isArray(data.schedule)) throw new Error('Invalid schedule response');
 return data.schedule.map(s=>({date:s.date,type:s.type,description:s.description||'',open:s.openingTime,close:s.closingTime}));
}
export function todayHours(schedule,date=parkDate()) {return schedule.filter(s=>s.date===date && s.type==='OPERATING');}
