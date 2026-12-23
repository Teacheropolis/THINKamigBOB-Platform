import test from "node:test";
import assert from "node:assert/strict";
import {installActivityPlayer} from "../platform/scripts/activity-player.mjs";
import {classroomToolsPatch,resolveClassroomTools} from "../platform/scripts/classroom-tools.mjs";

test("Float BOB defaults on, follows class defaults and daily changes",()=>{
  assert.equal(resolveClassroomTools({},"2026-12-23",{}).autoFloatBob,true);
  const settings=classroomToolsPatch({defaults:{autoFloatBob:false},today:{date:"2026-12-23",tools:{autoFloatBob:true}}});
  assert.equal(resolveClassroomTools(settings,"2026-12-23").autoFloatBob,true);
  assert.equal(resolveClassroomTools(settings,"2026-12-24").autoFloatBob,false);
});

test("PiP requested during student click, native tab kept, no duplicate, teacher off and locked links honored",async t=>{
  let click,requests=0,locked=false,allow="true",release;
  const controls=new Map();
  const node=key=>{
    if(!controls.has(key))controls.set(key,Object.assign(new EventTarget(),{
      classList:{toggle(){}},setAttribute(k,v){this[k]=v},showModal(){this.open=true},close(){this.open=false},
      remove(){},querySelector:node,append(){},focus(){}
    }));
    return controls.get(key);
  };
  const win=Object.assign(new EventTarget(),{
    matchMedia:()=>({matches:true}),
    documentPictureInPicture:{requestWindow(){requests++;return new Promise(resolve=>release=resolve)}},
    open(){assert.fail("Native tab must not be opened a second time")}
  });
  const url="https://www.pixilart.com/draw";
  const source={href:url,tagName:"A",dataset:{activityMode:"external",activityUrl:url,activityTitle:"Drawing"},
    hasAttribute:k=>k==="data-activity-launch",
    closest:q=>q.startsWith("[data-activity-launch]")?source:q.includes("aria-disabled")&&locked?source:null};
  const root={addEventListener(k,fn){if(k==="click")click=fn},querySelectorAll:()=>[source],
    querySelector:q=>q===".platform-student-home"?{dataset:{autoFloatBob:allow}}:null};
  Object.assign(globalThis,{window:win,location:{href:"https://example.org/platform/"},document:{
    baseURI:"https://example.org/platform/",body:node("body"),createElement:node},
    MutationObserver:class{observe(){} disconnect(){}}});
  t.after(()=>{for(const key of ["window","location","document","MutationObserver"])delete globalThis[key]});
  const player=installActivityPlayer({root,practice:true,getContext:()=>({key:"sample",role:"student"})});
  t.after(()=>player.dispose());
  const event={target:source,preventDefault(){this.defaultPrevented=true}};
  click(event);
  assert.equal(requests,1);assert.ok(!event.defaultPrevented);
  assert.match(node("[data-player-fallback]").textContent,/Let’s Go/);
  click(event);assert.equal(requests,1);
  player.finish();
  let closed=false;release({close(){closed=true}});await Promise.resolve();assert.ok(closed);
  allow="false";click(event);assert.equal(requests,1);assert.ok(!event.defaultPrevented);
  player.finish();allow="true";locked=true;click(event);assert.equal(requests,1);assert.ok(event.defaultPrevented);
});
