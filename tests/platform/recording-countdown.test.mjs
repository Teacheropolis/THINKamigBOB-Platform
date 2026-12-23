import test from 'node:test';
import assert from 'node:assert/strict';
import {countdown} from '../../platform/scripts/recording-countdown.mjs';

function setup(t){
 t.mock.timers.enable({apis:['setTimeout']});
 const doc=Object.assign(new EventTarget(),{defaultView:new EventTarget(),createElement:()=>({style:{},setAttribute(){},remove(){}})});
 const button=Object.assign(new EventTarget(),{textContent:'Start',ownerDocument:doc,isConnected:true,closest:()=>null});
 const status={textContent:'Ready',before(){}};
 let starts=0;
 const cancel=countdown(button,status,()=>true,()=>starts++);
 return {button,status,doc,cancel,starts:()=>starts};
}
test('starts only after three full seconds',t=>{
 const {status,starts}=setup(t);
 for(const number of [3,2,1]){
  assert.ok(status.textContent.includes(String(number)));
  t.mock.timers.tick(999);assert.equal(starts(),0);
  t.mock.timers.tick(1);
 }
 assert.equal(starts(),1);
});
for(const cause of ['click','visibilitychange','disconnected','release'])test('cancel on '+cause,t=>{
 const {doc,button,cancel,starts}=setup(t);
 if(cause==='click')button.dispatchEvent(new Event('click'));
 if(cause==='visibilitychange')doc.dispatchEvent(new Event('visibilitychange'));
 if(cause==='disconnected')button.isConnected=false;
 if(cause==='release')cancel();
 for(let n=0;n<4;n++)t.mock.timers.tick(1000);
 assert.equal(starts(),0);assert.equal(button.textContent,'Start');
});
