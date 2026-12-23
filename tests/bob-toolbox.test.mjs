import test from "node:test";
import assert from "node:assert/strict";
import {captureActivityScreenshot} from "../platform/scripts/activity-player.mjs";
import {bobToolbox} from "../platform/scripts/bob-toolbox.mjs";

for(const mode of ["toolbox","external","embedded","window"]){
 const required=mode==="toolbox"?"window":"browser";
 test(mode+" accepts only "+required+" and ends sharing before encoding", async () => {
  for (const surface of ["monitor","window","browser",undefined]){
    let stops=0,draws=0;
    const track={getSettings:()=>({displaySurface:surface}),stop(){stops++}};
    const media={async getDisplayMedia(opts){
      assert.equal(opts.video.displaySurface,required);
      assert.equal(opts.surfaceSwitching,"exclude");
      assert.equal(opts.audio,false);
      assert.equal(opts.monitorTypeSurfaces,"exclude");
      return {getTracks:()=>[track],getVideoTracks:()=>[track]};
    }};
    const page={createElement:tag=>tag==="video"?
      {readyState:3,videoWidth:800,videoHeight:600,play(){},pause(){}}:
      {getContext:()=>({drawImage(){draws++}}),toBlob(cb){assert.equal(stops,1);cb(new Blob(["a"]));}}};
    const shot=captureActivityScreenshot({mode,media,page});
    if(surface===required)assert.equal((await shot).type,"image/png");
    else await assert.rejects(shot);
    assert.equal(draws,Number(surface===required));
    assert.equal(stops,1);
  }
});

}

test("floating and inline controls, preview, messages, navigation and cleanup", async t=>{
  const win=Object.assign(new EventTarget(),{setInterval,clearInterval,navigator:{},resizeTo(){},close(){this.closed=true}});
  const doc={defaultView:win,createElement(tag){return {tag,ownerDocument:doc,children:[],attrs:{},setAttribute(k,v){this.attrs[k]=v},append(...children){this.children.push(...children)},replaceChildren(...children){this.children=children},querySelector(sel){return find(this,el=>sel.startsWith(".")&&el.attrs?.class?.split(" ").includes(sel.slice(1)))}}}};
  function find(el,predicate){for(const child of el.children||[]){if(predicate(child))return child;const found=find(child,predicate);if(found)return found;}}
  const nodes=new Map();
  const node=id=>{
    if(!nodes.has(id))nodes.set(id,Object.assign(doc.createElement(id),{classList:{remove(){}},hidden:true,removeAttribute(){},focus(){},append(...els){this.children.push(...els);this.row=els.at(-1)}}));
    return nodes.get(id);
  };
  const shadow={querySelector:node};
  const host={ownerDocument:doc,attachShadow:()=>shadow,remove(){}};
  const root={querySelector:q=>q==="student-bob-studio"?{dataset:{student:"s",room:"r"}}:null};
  const calls=[];
  t.mock.method(globalThis,"fetch",async(path,options)=>{
    if(path.startsWith("/api/bob-help?"))return {ok:true,json:async()=>({engines:[]})};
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
      assert.match(node("#snap").title,floating?/Choose Window/:/Choose Chrome Tab/);
      assert.match(shadow.innerHTML,/id="snap">📷 Screenshot/);
      assert.match(shadow.innerHTML,/id="keep">Save to Evidence Vault/);
      assert.match(shadow.innerHTML,/id="retry">Retake/);
      await click("snap");assert.equal(node("#preview").hidden,false);assert.match(node("#bob").src,/#photo$/);
      await click("cancel");assert.equal(staged,0);assert.equal(node("#snap").textContent,"📷 Screenshot");
      await click("snap");await click("retry");await click("keep");assert.equal(staged,1);
      await click("help");
      const help=node("#help-flow");
      assert.equal(help.hidden,false);
      const chosen=()=>find(help,el=>el.tag==="button"&&el.textContent.includes("Reread the directions"));
      chosen().onclick();
      find(help,el=>el.tag==="button"&&el.textContent.includes("I tried it")).onclick();
      assert.ok(find(help,el=>el.textContent==="1 of 3 tried"));
      find(help,el=>el.tag==="button"&&el.textContent.includes("Ask a classmate")).onclick();
      find(help,el=>el.tag==="button"&&el.textContent.includes("Change my mind")).onclick();
      assert.ok(find(help,el=>el.textContent==="1 of 3 tried"));
      find(help,el=>el.tag==="button"&&el.textContent.includes("Ask a classmate")).onclick();
      find(help,el=>el.tag==="button"&&el.textContent.includes("I tried it")).onclick();
      find(help,el=>el.tag==="button"&&el.textContent.includes("Try a different way")).onclick();
      find(help,el=>el.tag==="button"&&el.textContent.includes("I tried it")).onclick();
      const text=find(help,el=>el.tag==="textarea");text.value="Where do I fold?";text.oninput();
      await find(help,el=>el.tag==="button"&&el.textContent==="Ask my teacher").onclick();
      assert.ok(calls.some(c=>c.action==="help"&&c.text==="Where do I fold?"&&c.activity==="Bridge"&&c.attempts.length===3));
      await click("messages");
      node("#notes textarea").value="Private note";await click("send");assert.ok(calls.some(c=>c.action==="send"&&c.text==="Private note"));
      await click("messages");assert.match(node("#threads").row.textContent,/Teacher · Try again/);
      await click("book");assert.equal(route,"captains-log");
      await click("home");assert.equal(route,"inventors-workshop");
    }finally{dispose()}
    assert.ok(closed);
  }
});
