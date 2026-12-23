import test from "node:test";
import assert from "node:assert/strict";
import {captureActivityScreenshot} from "../platform/scripts/activity-player.mjs";
import {bobToolbox} from "../platform/scripts/bob-toolbox.mjs";

test("one browser frame, stopped before encoding, no display or window capture", async () => {
  for (const surface of ["monitor","window","browser",undefined]){
    let stops=0,draws=0;
    const track={getSettings:()=>({displaySurface:surface}),stop(){stops++}};
    const media={async getDisplayMedia(opts){
      assert.equal(opts.video.displaySurface,"browser");
      assert.equal(opts.audio,false);
      assert.equal(opts.monitorTypeSurfaces,"exclude");
      return {getTracks:()=>[track],getVideoTracks:()=>[track]};
    }};
    const page={createElement:tag=>tag==="video"?
      {readyState:3,videoWidth:800,videoHeight:600,play(){},pause(){}}:
      {getContext:()=>({drawImage(){draws++}}),toBlob(cb){assert.equal(stops,1);cb(new Blob(["a"]));}}};
    const shot=captureActivityScreenshot({mode:"toolbox",media,page});
    if(surface==="browser")assert.equal((await shot).type,"image/png");
    else await assert.rejects(shot);
    assert.equal(draws,Number(surface==="browser"));
    assert.equal(stops,1);
  }
});

test("floating and inline controls, preview, messages, navigation and cleanup", async t=>{
  const win=Object.assign(new EventTarget(),{setInterval,clearInterval,navigator:{},resizeTo(){},close(){this.closed=true}});
  const doc={defaultView:win,createElement:()=>({})};
  const nodes=new Map();
  const node=id=>{
    if(!nodes.has(id))nodes.set(id,{classList:{remove(){}},hidden:true,setAttribute(){},removeAttribute(){},focus(){},replaceChildren(){},append(el){this.row=el}});
    return nodes.get(id);
  };
  const shadow={querySelector:node};
  const host={ownerDocument:doc,attachShadow:()=>shadow,remove(){}};
  const root={querySelector:q=>q==="student-bob-studio"?{dataset:{student:"s",room:"r"}}:null};
  const calls=[];
  t.mock.method(globalThis,"fetch",async(path,options)=>{
    assert.equal(path,"/api/bob-notes");
    calls.push(JSON.parse(options.body));
    return {ok:true,json:async()=>({viewer:"s",items:[{text:"help",replies:[{text:"Try again"}]}]})};
  });
  globalThis.document=doc;
  t.after(()=>{delete globalThis.document;delete globalThis.window});
  for(const floating of [true,false]){
    globalThis.window=floating?{}:win;
    let staged=0,route,closed=false;
    let clock="10:32", phase="Build", tick;
    win.setInterval=(fn,ms)=>{if(ms===1000)tick=fn};
    win.matchMedia=()=>({matches:true});
    const originalQuery=root.querySelector;
    root.querySelector=q=>q==="[data-student-pomodoro-phase]"?{textContent:phase}:originalQuery(q);
    const dispose=bobToolbox({host,root,art:"https://example.org/bob.svg?v=1",active:{key:'["r","s"]',title:"Bridge",directions:"Fold."},
      valid:()=>true,timer:()=>"Class timer: "+clock,capture:async()=>new Blob(["image"]),
      stage:()=>++staged,navigate:id=>route=id,onClose:()=>closed=true});
    try{
      const click=async id=>{node("#"+id).onclick();await new Promise(resolve=>setImmediate(resolve))};
      assert.equal(node("time").textContent,"10:32");
      assert.match(node("#bob").src,/#idle$/);
      clock="05:00";tick();assert.match(node("#bob").src,/#point$/);phase="Clean up";tick();assert.match(node("#bob").src,/#tidy$/);phase="Build";tick();
      await click("coach");assert.equal(node("#guide").hidden,false);
      await click("goal");assert.match(node("#reply").textContent,/Bridge/);
      await click("listen");assert.match(node("#reply").textContent,/Fold/);
      await click("three");assert.match(node("#reply").textContent,/right away/);
      await click("proof");assert.match(node("#reply").textContent,/project tab/);
      await click("return");assert.equal(route,"inventors-workshop");
      await click("coach");
      await click("more");assert.equal(node("#instructions").textContent,"Fold.");
      await click("snap");assert.equal(node("#preview").hidden,false);assert.match(node("#bob").src,/#photo$/);
      await click("cancel");assert.equal(staged,0);
      await click("snap");await click("retry");await click("keep");assert.equal(staged,1);
      await click("help");assert.match(node("#bob").src,/#ask$/);
      node("#saving").textContent="I’m having trouble saving.";
      await click("saving");assert.equal(node("textarea").value,"I’m having trouble saving.");
      node("textarea").value="Where do I fold?";
      await click("send");assert.equal(calls.at(-2).text,"Help with Bridge — Where do I fold?");
      await click("messages");assert.match(node("#threads").row.textContent,/Teacher · Try again/);
      await click("book");assert.equal(route,"captains-log");
      await click("home");assert.equal(route,"inventors-workshop");
    }finally{dispose()}
    assert.ok(closed);
  }
});
