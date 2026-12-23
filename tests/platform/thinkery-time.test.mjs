import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {onRequest} from '../../functions/api/thinkery-time.js';

function setup(){
 const db=new DatabaseSync(':memory:');
 db.exec('CREATE TABLE bob_looks(owner TEXT PRIMARY KEY,look TEXT NOT NULL,rev INTEGER NOT NULL)');
 const students=['a','b','c'].map(id=>({id,name:id,active:id!=='c'}));
 const env={
  PLATFORM_IDENTITY:{fetch:async r=>{
    const id=r.headers.get('cookie');
    if(!id)return new Response(null,{status:401});
    if(r.url.includes('roster'))return Response.json({roster:{classId:'room',students}});
    return Response.json(id==='teacher'?{teacher:{id}}:{student:{id,classId:'room'}});
  }},
  BOB_STUDIO:{prepare:q=>({bind:(...args)=>({first:()=>db.prepare(q).get(...args),run:()=>({meta:db.prepare(q).run(...args)})})})}
 };
 const call=async(id,body,code=200,room='room')=>{
  const headers={origin:'https://test',cookie:id,'content-type':'application/json','X-Bob-Viewer':encodeURIComponent(JSON.stringify([room,id]))};
  const request=new Request('https://test/api/thinkery-time?classId='+room,{method:body?'POST':'GET',headers,body:JSON.stringify(body)});
  const r=await onRequest({request,env});
  assert.equal(r.status,code);
  return r.json();
 };
 return call;
}
const app='dance',ask={action:'ask',app,reason:'Brain break'},mode={action:'set',app,mode:'ask',revision:0};
test('roster, role, request limits, group grant and expiry',async t=>{
 t.mock.timers.enable({apis:['Date'],now:100000000});
 const call=setup();
 await call('',undefined,401);
 await call('teacher',mode,403,'wrong');
 await call('a',undefined,403,'wrong');
 await call('a',mode,403);
 await call('a',ask,403);
 await call('teacher',mode);
 await call('a',ask);
 await call('a',ask,429);
 assert.equal((await call('b')).entry,null);
 const data=await call('teacher');
 assert.equal(data.entries.length,1);assert.equal(data.roster.length,2);
 const grant={action:'grant',app,minutes:10,ids:['a','b'],revision:data.revision};
 await call('a',grant,403);
 await call('teacher',{...grant,minutes:22},400);
 await call('teacher',{...grant,ids:['c']},400);
 await call('teacher',{...grant,revision:0},409);
 await call('teacher',grant);
 for(const id of grant.ids){
  const s=await call(id);assert.equal(s.entry.until-s.now,600000);assert.equal(s.roster,undefined);
 }
 t.mock.timers.tick(600001);
 assert.equal((await call('a')).entry,null);
});
test('decline and cooldown, pending timeout and Coming Soon',async t=>{
 t.mock.timers.enable({apis:['Date'],now:10000000});
 const call=setup();
 await call('teacher',mode);
 const {entry}=await call('a',ask);
 await call('teacher',{action:'decline',app,token:entry.token,revision:2});
 await call('a',ask,429);
 t.mock.timers.tick(300001);
 await call('a',ask);
 t.mock.timers.tick(900001);
 assert.equal((await call('a')).entry,null);
 await call('teacher',{...mode,revision:4,mode:'soon'});
 await call('a',ask,403);
});
