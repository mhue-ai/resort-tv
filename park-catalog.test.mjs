import {test} from 'node:test';
import assert from 'node:assert/strict';
import {selectParks} from './park-catalog.mjs';
import {time,dateKey} from './public/park-time.js';
test('mixed-region dates and hours use each park timezone',()=>{
 const date=new Date('2026-11-30T02:00:00Z');
 assert.equal(dateKey('America/Los_Angeles',date),'2026-11-29');
 assert.equal(dateKey('Europe/Paris',date),'2026-11-30');
 assert.equal(dateKey('Asia/Tokyo',date),'2026-11-30');
 assert.equal(time(date,'Asia/Tokyo'),'11:00 AM');
 assert.equal(time(date,'America/Los_Angeles'),'6:00 PM');
});
test('park selection retains ordering and rejects unknowns, duplicates and excess',()=>{
 const catalog=Array.from({length:13},(_,i)=>({id:String(i),name:String(i)}));
 assert.deepEqual(selectParks(catalog,['2','0']).map(p=>p.id),['2','0']);
 assert.throws(()=>selectParks(catalog,['unknown']));assert.throws(()=>selectParks(catalog,['1','1']));assert.throws(()=>selectParks(catalog,catalog.map(p=>p.id)));
});
