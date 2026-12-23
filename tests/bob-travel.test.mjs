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

test("PiP requested during student click, original tab resumed, no duplicate, teacher off and locked links honored",async t=>{
  let click,requests=0,locked=false,allow="true",release;
  let launches=0,focuses=0,blocked=false;
  const anchor={click(){launches++}};
  const tab={focus(){focuses++},document:{createElement:()=>anchor,body:{append(){}}}};
  const controls=new Map();
  const node=key=>{
    if(!controls.has(key))controls.set(key,Object.assign(new EventTarget(),{
      classList:{toggle(){}},toggleAttribute(k,v){this[k]=v},setAttribute(k,v){this[k]=v},showModal(){this.open=true},close(){this.open=false},
      removeAttribute(){},remove(){},querySelector:node,append(){},focus(){}
    }));
    return controls.get(key);
  };
  const win=Object.assign(new EventTarget(),{
    setInterval,clearInterval,
    matchMedia:()=>({matches:true}),
    documentPictureInPicture:{requestWindow(){requests++;return new Promise(resolve=>release=resolve)}},
    open(...args){if(blocked)return null;tab.args=args;return tab}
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
  let docked=false,style;
  root.ownerDocument={head:{append(el){style=el}},createElement:()=>({remove(){style=null}})};
  root.setAttribute=k=>{if(k==="data-bob-docked")docked=true};
  root.removeAttribute=k=>{if(k==="data-bob-docked")docked=false};
  let shots=0,requestedMode,saves=0,stages=0;
  const vault={dataset:{},querySelector:selector=>selector.includes("evidence-save")?{click(){saves++}}:selector.includes("Screenshot")?{}:null};
  const original=root.querySelector;
  root.querySelector=q=>q.startsWith("[data-evidence-foundation]")?vault:original(q);
  win.focus=()=>{};win.navigator={mediaDevices:{}};
  const player=installActivityPlayer({root,practice:true,onScreenshot:()=>{stages++;return true},canCaptureEvidence:()=>true,
    takeScreenshot:async({mode})=>{shots++;requestedMode=mode;if(mode==="external" && shots>1)return new Blob(["test"],{type:"image/png"});throw Error("picker cancelled")},getContext:()=>({key:"sample",role:"student"})});
  t.after(()=>player.dispose());
  const event={target:source,preventDefault(){this.defaultPrevented=true}};
  click(event);
  assert.ok(docked);
  assert.match(style.textContent,/visibility:hidden/);
  assert.equal(controls.has("img"),false);
  assert.equal(requests,1);assert.ok(event.defaultPrevented);
  assert.match(node("[data-player-fallback]").textContent,/Let’s Go/);
  assert.deepEqual(tab.args,["about:blank","_blank"]);
  assert.equal(tab.opener,null);
  assert.equal(anchor.href,url);
  const shot=node("[data-player-shot]");
  assert.equal(shot.hidden,false);
  assert.match(shot.textContent,/Screenshot Drawing/);
  assert.equal(node("[data-player-reopen]").hidden,true);
  await shot.onclick();
  assert.equal(requestedMode,"external");
  assert.equal(shots,1);
  assert.equal(launches,1);
  assert.equal(shot.disabled,false);
  assert.equal(anchor.rel,"noreferrer noopener");
  const resume=node("button"),back=node("[data-player-back]");
  back.onclick();
  assert.equal(resume.hidden,false);
  assert.match(resume.textContent,/Resume Drawing/);
  resume.onclick();
  assert.equal(resume.hidden,true);
  assert.equal(launches,1);
  assert.equal(focuses,1);
  assert.equal(requests,2);
  tab.closed=true;
  back.onclick();resume.onclick();
  assert.equal(launches,1);
  assert.match(node("[data-player-status]").textContent,/Look for/);
  assert.equal(requests,3);
  tab.closed=false;
  player.finish();
  assert.equal(docked,false);assert.equal(style,null);
  let closed=false;release({close(){closed=true}});await Promise.resolve();assert.ok(closed);
  allow="false";event.defaultPrevented=false;blocked=true;click(event);
  assert.equal(node("[data-player-fallback]").hidden,false);
  blocked=false;node("[data-player-fallback]").onclick(event);
  assert.equal(launches,2);
  back.onclick();resume.onclick();
  assert.equal(focuses,2);assert.equal(launches,2);
  back.onclick();locked=true;resume.onclick();
  assert.equal(focuses,2);assert.ok(resume.hidden);
  assert.equal(requests,3);assert.ok(event.defaultPrevented);
  player.finish();allow="true";locked=true;event.defaultPrevented=false;click(event);assert.equal(requests,3);assert.ok(event.defaultPrevented);

  // Simulate a school policy denying PiP. Keep the approved link, controls
  // and navigation working without creating a second activity tab.
  locked=false;
  const fallback=node("div");
  fallback.style={};
  const shadow={querySelector:node};
  fallback.attachShadow=()=>shadow;
  fallback.ownerDocument={defaultView:win,createElement:()=>({})};
  node("#bob").classList={remove(){}};
  win.documentPictureInPicture.requestWindow=async()=>{throw Error("disabled")};
  const allowed={...event,defaultPrevented:false};
  click(allowed);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(allowed.defaultPrevented,true);
  assert.equal(node("[data-player-fallback]").href,url);
  assert.match(node("[data-player-status]").textContent,/stays here/);
  assert.equal(node("[data-player-tools]").textContent,"Close toolbox");
  assert.match(node("#bob").src,/#idle$/);
  assert.equal(docked,true);
  assert.equal(shadow.innerHTML.match(/id="bob"/g).length,1);
  assert.match(shadow.innerHTML,/#bob\{[^}]*background:transparent/);
  assert.match(shadow.innerHTML,/#picture\{[^}]*background:white/);
  assert.match(shadow.innerHTML,/<img id="bob" alt=""><\/button><div id="heading">/);
  node("#tutorial").onclick();
  assert.equal(node("#lesson").hidden,false);
  assert.equal(node("#program").textContent,"Pixilart");
  assert.match(node("#stepText").textContent,/Pencil/);
  assert.equal(node("#pixels").hidden,false);
  node("#next").onclick();
  node("#next").onclick();
  assert.match(node("#stepText").textContent,/Bucket/);
  node("#more").onclick();
  node("#tutorial").onclick();
  assert.match(node("#stepText").textContent,/Bucket/);
  node("#prev").onclick();
  assert.match(node("#stepText").textContent,/corners/);
  node("#topics").value="6";node("#topics").onchange();
  assert.equal(node("#next").textContent,"Done ✓");
  node("#next").onclick();
  assert.equal(node("#tools").hidden,true);
  node("#coach").onclick();
  assert.equal(node("#guide").hidden,false);
  node("#snap").onclick();
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(requestedMode,"external");
  assert.equal(stages,0);
  assert.equal(saves,0);
  node("#keep").onclick();
  assert.equal(stages,1);
  assert.equal(saves,1);
  assert.equal(resume.hidden,false);
  player.finish();
  assert.equal(docked,false);assert.equal(style,null);
  assert.equal(node("[data-player-tools]").disabled,false);
});
