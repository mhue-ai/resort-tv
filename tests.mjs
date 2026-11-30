import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeLive,normalizeSchedule,todayHours,parkDate} from './data.mjs';
test('missing waits stay missing; real zero stays zero; unknown status stays unknown',()=>{
 const rows=normalizeLive({liveData:[{id:'a',entityType:'ATTRACTION',status:'OPERATING',queue:{STANDBY:{waitTime:0}}},{id:'b',entityType:'ATTRACTION',status:'OPERATING'},{id:'c',entityType:'ATTRACTION',status:'NEW_STATUS'},{id:'d',entityType:'RESTAURANT'}]});
 assert.equal(rows.length,3);assert.equal(rows[0].wait,0);assert.equal(rows[1].wait,null);assert.equal(rows[2].status,'NEW_STATUS');
});
test('regular hours exclude early entry and ticketed events',()=>{
 const rows=normalizeSchedule({schedule:[{date:'2026-11-29',type:'OPERATING',openingTime:'2026-11-29T09:00:00-05:00',closingTime:'2026-11-29T18:00:00-05:00'},{date:'2026-11-29',type:'TICKETED_EVENT',description:'Special Ticketed Event'},{date:'2026-11-30',type:'OPERATING'}]});assert.equal(todayHours(rows,'2026-11-29').length,1);assert.deepEqual(todayHours(rows,'2026-12-01'),[]);
});
test('park calendar remains Eastern across UTC midnight',()=>{assert.equal(parkDate(new Date('2026-11-30T02:00:00Z')),'2026-11-29');});
test('malformed provider responses fail instead of becoming empty live data',()=>{assert.throws(()=>normalizeLive({}));assert.throws(()=>normalizeSchedule({}));});
