import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { activityUrl, activitySandbox, launchModeFor, launchModeOptions, activityLaunchMarkup, homeActivityEntries, requestActivityWindow, activityWindowGeometry, focusActivityWindow, captureActivityScreenshot } from "../../platform/scripts/activity-player.mjs";
import { createClassResourceSharing } from "../../platform/scripts/class-resource-sharing.mjs";
import { createActivityDirections } from "../../platform/scripts/activity-directions.mjs";
const base = "https://thinkamigbob-platform.pages.dev/platform/";
const storage = () => {const m=new Map();return {getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};};

test("embedded launches only permit secure valid activity URLs",()=>{
  assert.equal(activityUrl("https://example.com/game",base),"https://example.com/game");
  assert.equal(activityUrl("./game/index.html",base),base+"game/index.html");
  for(const url of ["javascript:alert(1)","data:text/html,evil","blob:https://example.com/id","//evil.example","https://user:pass@example.com","https://example.com/a\\b","http://example.com/game","https://","https://example.com/a\nb"]) assert.equal(activityUrl(url,base),null,url);
  assert.equal(activityUrl("http://example.com/game",base,"external"),"http://example.com/game");
  assert.equal(activityUrl("./game","http://localhost:8123/preview/"),"http://localhost:8123/preview/game");
});

function fakePopup() {
  const popup = {
    opener: {}, closed: false, focusCount: 0, navigations: [],
    close() { this.closed = true; },
    focus() { this.focusCount++; },
  };
  popup.document = {
    createElement(tag) {
      assert.equal(tag,"a");
      return {click() {
        assert.equal(popup.opener,null,"outside site must never receive the opener");
        assert.equal(this.target,"_self");
        assert.equal(this.referrerPolicy,"no-referrer");
        assert.match(this.rel,/noreferrer/);
        popup.navigations.push(this.href);
      }};
    },
    body: {append() {}},
  };
  return popup;
}
test("Activity Window retains a focus handle but detaches its opener before the no-referrer navigation",()=>{
  const calls=[], popup=fakePopup();
  const options={base,screenInfo:{availWidth:1366,availHeight:768},parent:{},open:(...args)=>{calls.push(args);return popup}};
  assert.equal(requestActivityWindow("https://example.com/game",options),popup);
  assert.deepEqual(calls,[["about:blank","_blank","popup=yes,width=1284,height=503,left=41,top=8"]]);
  assert.deepEqual(popup.navigations,["https://example.com/game"]);
  for(const url of ["javascript:alert(1)","https://user:pass@example.com","http://example.com","//example.com"]) assert.equal(requestActivityWindow(url,options),null);
  assert.equal(calls.length,1);
  assert.equal(requestActivityWindow("https://example.com",{...options,open:()=>null}),null);
  assert.equal(requestActivityWindow("https://example.com",{...options,open:()=>{throw Error("blocked")}}),null);
  const locked=fakePopup();
  Object.defineProperty(locked,"opener",{get:()=>({}),set:()=>{}});
  assert.equal(requestActivityWindow("https://example.com",{...options,open:()=>locked}),null);
  assert.deepEqual(locked.navigations,[]);
  assert.equal(locked.closed,true);
  assert.equal(focusActivityWindow(popup),true);
  assert.equal(popup.focusCount,1);
  assert.deepEqual(popup.navigations,["https://example.com/game"]);
  popup.closed=true;
  assert.equal(focusActivityWindow(popup),false);
  assert.equal(focusActivityWindow(null),false);
});

test("popup placement reserves space below the window for the evidence toolbar",()=>{
  const geometry=activityWindowGeometry({availWidth:1366,availHeight:768},{outerWidth:1200,outerHeight:740,screenX:20,screenY:10});
  assert.equal(geometry.height,475);
  assert.equal(geometry.width,1128);
  assert.equal(geometry.top,18);
  assert.equal(geometry.left,56);
});

function screenshotFixture(surface="window") {
  let stopped=0, drawn=0, options, mime;
  const track={readyState:"live",getSettings:()=>({displaySurface:surface}),stop(){stopped++;this.readyState="ended"}};
  const video={readyState:2,videoWidth:1366,videoHeight:768,play:async()=>{},pause(){},srcObject:null};
  const canvas={getContext:()=>({drawImage(source,x,y,w,h){assert.equal(source,video);assert.equal(w,1366);assert.equal(h,768);assert.equal(stopped,0);drawn++}}),toBlob(cb,type){assert.equal(stopped,1);mime=type;cb(new Blob(["test screenshot"],{type}))}};
  const stream={getTracks:()=>[track],getVideoTracks:()=>[track]};
  const media={async getDisplayMedia(input){options=input;return stream}};
  const page={createElement(tag){return tag==="video"?video:canvas}};
  return {media,page,stream,stats:()=>({stopped,drawn,options,mime})};
}

test("one screenshot captures a selected activity window, stops sharing before encoding, and never records audio",async()=>{
  const fixture=screenshotFixture();
  const result=await captureActivityScreenshot({mode:"window",title:"Bridge",media:fixture.media,page:fixture.page});
  assert.equal(result.type,"image/png");assert.equal(result.name,"Bridge-screenshot.png");
  assert.equal(fixture.stats().stopped,1);assert.equal(fixture.stats().drawn,1);
  assert.equal(fixture.stats().options.audio,false);
  assert.equal(fixture.stats().options.monitorTypeSurfaces,"exclude");
  assert.equal(fixture.stats().options.video.displaySurface,"window");
});

test("full monitor and non-tab embedded captures are rejected with tracks immediately stopped",async()=>{
  for(const [mode,surface] of [["window","monitor"],["embedded","window"]]){
    const fixture=screenshotFixture(surface);
    await assert.rejects(captureActivityScreenshot({mode,media:fixture.media,page:fixture.page}),/Choose the activity/);
    assert.equal(fixture.stats().stopped,1);assert.equal(fixture.stats().drawn,0);
  }
  const fixture=screenshotFixture("browser");
  assert.equal((await captureActivityScreenshot({mode:"embedded",media:fixture.media,page:fixture.page})).type,"image/png");
  assert.equal(fixture.stats().options.video.displaySurface,"browser");
});

test("a screen permission result arriving after the activity closes releases the stream without capturing",async()=>{
  const fixture=screenshotFixture(), controller=new AbortController();
  let resolve;
  const pending=captureActivityScreenshot({mode:"window",signal:controller.signal,media:{getDisplayMedia:()=>new Promise(r=>{resolve=r})},page:fixture.page});
  controller.abort();resolve(fixture.stream);
  await assert.rejects(pending,{name:"AbortError"});
  assert.equal(fixture.stats().stopped,1);assert.equal(fixture.stats().drawn,0);
});

test("third-party websites have no top navigation, popup or same-origin privileges",()=>{
  assert.equal(activitySandbox("https://example.com/game",base),"allow-scripts allow-forms");
  assert.equal(activitySandbox("https://builder.thinkamigbob.com/",base),"allow-scripts allow-forms allow-same-origin");
  assert.equal(activitySandbox(base+"game",base),"allow-scripts allow-forms");
  assert.equal(activitySandbox("https://builder.thinkamigbob.com.evil.example/",base),"allow-scripts allow-forms");
  assert.equal(activitySandbox("https://builder.thinkamigbob.com/","https://builder.thinkamigbob.com/"),"allow-scripts allow-forms");
});

test("website resources default embedded and explicit teacher choice overrides it",()=>{
  assert.equal(launchModeFor({url:"https://example.com/game"}),"embedded");
  assert.equal(launchModeFor({url:"https://example.com/game",launchMode:"external"}),"external");
  assert.equal(launchModeFor({url:"https://docs.google.com/presentation/d/abc"}),"external");
  assert.equal(launchModeFor({url:"https://docs.google.com/presentation/d/abc",launchMode:"embedded"}),"embedded");
  assert.match(launchModeOptions({launchMode:"external"}),/value="external" selected/);
  assert.equal(launchModeFor({url:"https://example.com/game",launchMode:"window"}),"window");
  assert.match(launchModeOptions({launchMode:"window"}),/value="window" selected/);
  globalThis.window={location:{href:base}};
  const embedded=activityLaunchMarkup({url:"https://example.com/game",title:'<img onerror="x">'}, "Start");
  assert.match(embedded,/<button/);
  assert.match(embedded,/data-home-activity/);
  assert.doesNotMatch(activityLaunchMarkup({url:"https://example.com/game"}, "Tool", {home:false}), /data-home-activity/);
  assert.doesNotMatch(embedded,/target="_blank"|<img/);
  assert.match(activityLaunchMarkup({url:"https://example.com",launchMode:"external"}, "Start"),/target="_blank" rel="noopener noreferrer"/);
  assert.match(activityLaunchMarkup({url:"https://example.com",launchMode:"window"}, "Start"),/<button.*data-activity-mode="window"/);
  assert.doesNotMatch(activityLaunchMarkup({url:"http://example.com",launchMode:"window"}, "Start"),/data-activity-launch/);
  assert.doesNotMatch(activityLaunchMarkup({url:"javascript:alert(1)"}, "Start"),/data-activity-launch|href=/);
  delete globalThis.window;
});

test("launch preference persists through class assignments and copies",()=>{
  const store=createClassResourceSharing({storage:storage(),now:()=>42});
  const item={title:"Game",url:"https://example.com",type:"Webpage",launchMode:"external"};
  assert.equal(store.prepare("class-a",item).ok,true);
  assert.equal(store.push("class-a").resource.launchMode,"external");
  assert.equal(store.resourcesForStudent("class-a","learner-a")[0].launchMode,"external");
  store.copyPlan("class-a","class-b");
  assert.equal(store.read("class-b").activeResources[0].launchMode,"external");
  store.replaceActive("class-a",[{...item,launchMode:"embedded"}]);
  assert.equal(store.read("class-a").activeResources[0].launchMode,"embedded");
  assert.equal(store.prepare("class-c",{...item,launchMode:"window"}).ok,true);
  assert.equal(store.push("class-c").resource.launchMode,"window");
  store.copyPlan("class-c","class-d");
  assert.equal(store.resourcesForStudent("class-d","learner-a")[0].launchMode,"window");
});

test("lesson steps retain teacher choice on release and reload",()=>{
  const s=storage(), store=createActivityDirections({storage:s,now:()=>42});
  const {card}=store.saveCard("a",{title:"Game",directions:"Play the game",resources:[{title:"Game",mediaType:"webpage",url:"https://example.com",launchMode:"external"}]});
  store.release("a",card.id);
  assert.equal(createActivityDirections({storage:s}).releasedForStudents("a")[0].resources[0].launchMode,"external");
  const alternate=store.saveCard("b",{title:"Game",directions:"",resources:[{title:"Game",mediaType:"webpage",url:"https://example.com",launchMode:"window"}]});
  assert.equal(alternate.ok,true);
  store.release("b",alternate.card.id);
  assert.equal(createActivityDirections({storage:s}).releasedForStudents("b")[0].resources[0].launchMode,"window");
});

test("student integration uses the launcher and the frame policy permits HTTPS only",()=>{
  const app=readFileSync(new URL("../../platform/scripts/platform-app.mjs",import.meta.url),"utf8");
  const player=readFileSync(new URL("../../platform/scripts/activity-player.mjs",import.meta.url),"utf8");
  const headers=readFileSync(new URL("../../public-site/_headers",import.meta.url),"utf8");
  assert.match(app,/activityLaunchMarkup\(active/);
  assert.match(app,/classResourceStudentMarkup\(classId, studentId\)/);
  assert.match(app,/launchMode: row\.querySelector/);
  assert.match(player,/frame\.referrerPolicy = "no-referrer"/);
  assert.match(player,/frame\?\.remove\(\)/);
  assert.match(player,/context\?\.key !== current\.key/);
  assert.match(headers,/frame-src 'self' https:;/);
  assert.match(headers,/frame-ancestors 'none'/);
  assert.match(headers,/camera=\(self\)/);
});

test("production player keeps the same iframe on Back/Resume and destroys it on session change", async()=>{
  const {installActivityPlayer}=await import("../../platform/scripts/activity-player.mjs");
  class Element {
    constructor(tag){if(tag==="iframe")this.credentialless=false;this.tag=tag;this.attrs={};this.nodes=new Map();this.listeners={};this.hidden=false;this.open=false;this.isConnected=true;this.classList={toggle:()=>true};}
    setAttribute(k,v){this.attrs[k]=v}
    querySelector(k){if(!this.nodes.has(k))this.nodes.set(k,new Element(k));return this.nodes.get(k)}
    querySelectorAll(){return this.buttons||[]}
    addEventListener(k,v){this.listeners[k]=v}
    replaceChildren(x){this.child=x}
    remove(){this.removed=true;this.isConnected=false}
    focus(){this.focused=true}
    showModal(){this.open=true}
    close(){this.open=false}
  }
  const body=new Element("body");body.append=(...items)=>{body.children=items};
  const root=new Element("root");
  root.contains=button=>root.buttons?.includes(button);
  let role="student", key="a", validations;
  const windows=[], screenshots=[];
  let evidenceAllowed=true, evidenceOpen=0;
  globalThis.document={body,createElement:tag=>new Element(tag)};
  globalThis.window={location:{href:base},screen:{availWidth:1280,availHeight:800},addEventListener(){},alert(){},confirm:()=>true,open:(...args)=>{const popup=fakePopup();windows.push({args,popup});return popup}};
  globalThis.location={href:base};
  globalThis.MutationObserver=class{constructor(fn){validations=fn}observe(){}disconnect(){}};
  let player;
  try {
    player=installActivityPlayer({root,getContext:()=>({role,key}),getTimer:()=>"12:00",canCaptureEvidence:()=>evidenceAllowed,onScreenshot:file=>{screenshots.push(file);return true},onEvidence:()=>{evidenceOpen++},takeScreenshot:async({mode})=>new File(["test"],mode+".png",{type:"image/png"})});
    const [dialog,resume]=body.children;
    const button=new Element("button");
    button.dataset={activityUrl:"https://example.com/game",activityTitle:"Test game"};
    button.closest=()=>null;button.hasAttribute=()=>false;button.matches=()=>true;root.buttons=[button];
    const click=()=>root.listeners.click({target:{closest:()=>button},preventDefault(){},stopPropagation(){}});
    click();
    assert.equal(dialog.open,true);
    const frame=dialog.querySelector("[data-player-frame]").child;
    assert.equal(frame.src,button.dataset.activityUrl);
    assert.equal(frame.attrs.sandbox,"allow-scripts allow-forms");
    assert.equal(frame.referrerPolicy,"no-referrer");
    evidenceAllowed=false;
    await dialog.querySelector("[data-player-capture]").onclick();
    assert.equal(screenshots.length,0);
    evidenceAllowed=true;
    await dialog.querySelector("[data-player-capture]").onclick();
    assert.equal(screenshots[0].name,"embedded.png");
    assert.equal(evidenceOpen,1);
    assert.equal(resume.hidden,false);assert.equal(frame.removed,undefined);
    resume.onclick();
    dialog.querySelector("[data-player-back]").onclick();
    assert.equal(dialog.open,false);assert.equal(resume.hidden,false);assert.notEqual(frame.removed,true);
    resume.onclick();assert.equal(dialog.open,true);assert.equal(dialog.querySelector("[data-player-frame]").child,frame);
    key="another-student";validations();
    assert.equal(frame.removed,true);assert.equal(resume.hidden,true);assert.equal(dialog.open,false);
    // A shortcut outside the inert platform root is authorized by the original
    // rendered assignment control. An unassigned/locked control cannot launch.
    const outsideButton=new Element("home-button");outsideButton.closest=()=>null;
    const foreign=new Element("unassigned");foreign.matches=()=>true;foreign.dataset=button.dataset;
    player.launchAssigned(foreign,outsideButton);assert.equal(dialog.open,false);
    button.disabled=true;player.launchAssigned(button,outsideButton);assert.equal(dialog.open,false);
    button.disabled=false;
    player.launchAssigned(button,outsideButton);assert.equal(dialog.open,true);
    dialog.querySelector("[data-player-back]").onclick();assert.equal(outsideButton.focused,true);
    resume.onclick();
    const withdrawn=dialog.querySelector("[data-player-frame]").child;
    root.buttons=[];validations();assert.equal(withdrawn.removed,true);

    // The same released activity can use a popup instead of an iframe.
    button.dataset.activityMode="window"; root.buttons=[button];
    player.launchAssigned(button,outsideButton);
    assert.equal(windows.length,1);
    assert.match(windows[0].args[2],/popup=yes/);
    assert.equal(windows[0].popup.opener,null);
    assert.equal(dialog.querySelector("[data-player-frame]").hidden,true);
    assert.equal(dialog.querySelector("[data-player-window]").hidden,false);
    assert.equal(dialog.querySelector("[data-player-fallback]").attrs.href,button.dataset.activityUrl);
    assert.equal(dialog.querySelector("[data-player-fallback]").hidden,true);
    assert.equal(dialog.querySelector("[data-player-reopen]").textContent,"Return to Activity Window");
    // Multiple presses must focus, not duplicate or navigate the activity.
    dialog.querySelector("[data-player-reopen]").onclick();
    dialog.querySelector("[data-player-reopen]").onclick();
    assert.equal(windows.length,1);
    assert.equal(windows[0].popup.focusCount,2);
    assert.deepEqual(windows[0].popup.navigations,[button.dataset.activityUrl]);
    await dialog.querySelector("[data-player-capture]").onclick();
    assert.equal(screenshots[1].name,"window.png");assert.equal(evidenceOpen,2);
    assert.equal(dialog.open,false);assert.equal(resume.hidden,false);
    resume.onclick();
    assert.equal(windows.length,1);assert.equal(windows[0].popup.focusCount,3);
    dialog.querySelector("[data-player-back]").onclick();
    assert.equal(dialog.open,false);assert.equal(resume.hidden,false);
    player.launchAssigned(button,outsideButton);
    assert.equal(windows.length,1);assert.equal(windows[0].popup.focusCount,4);
    // A COOP-isolated or actually closed window cannot safely be distinguished.
    // Return must never create a new one without deliberately ending the activity.
    windows[0].popup.closed=true;
    dialog.querySelector("[data-player-reopen]").onclick();
    assert.equal(windows.length,1);
    assert.match(dialog.querySelector("[data-player-status]").textContent,/window switcher/);
    root.buttons=[];validations();assert.equal(dialog.open,false);assert.equal(resume.hidden,true);
    dialog.querySelector("[data-player-reopen]").onclick();
    assert.equal(windows.length,1);
    let prevented=false;
    dialog.querySelector("[data-player-fallback]").onclick({preventDefault(){prevented=true;}});
    assert.equal(prevented,true);
    // Preview obeys the teacher's current mode selection.
    role="teacher"; root.buttons=[button];
    const preview=new Element("button");
    preview.dataset={activityUrl:button.dataset.activityUrl,activityTitle:"Teacher test"};
    preview.hasAttribute=name=>name==="data-activity-preview";
    // The unsaved lesson resource row uses resourceLaunchMode.
    preview.closest=selector=>selector===".platform-direction-resource-row"?{querySelector:selector=>selector.includes("resourceLaunchMode")?{value:"window"}:null}:null;
    root.listeners.click({target:{closest:()=>preview},preventDefault(){},stopPropagation(){}});
    assert.equal(windows.length,2);
    assert.equal(dialog.querySelector("[data-player-window-practice]").hidden,false);
    await dialog.querySelector("[data-player-capture]").onclick();
    assert.equal(screenshots.length,2);
    player.finish();
    button.dataset.activityMode="embedded";
    const practiceMount=new Element("dialog");practiceMount.append=(...items)=>{practiceMount.children=items};
    const practiceRoot=new Element("student-preview");practiceRoot.buttons=[button];
    const practice=installActivityPlayer({root:practiceRoot,mount:practiceMount,practice:true,getContext:()=>({role:"student",key:"practice"}),getTimer:()=>"08:00"});
    try {
      practiceRoot.listeners.click({target:{closest:()=>button},preventDefault(){},stopPropagation(){}});
      const [practiceDialog,practiceResume]=practiceMount.children;
      assert.equal(practiceDialog.attrs["aria-labelledby"],"practice-activity-player-title");
      const practiceFrame=practiceDialog.querySelector("[data-player-frame]").child;
      assert.equal(practiceFrame.credentialless,true);
      practiceDialog.querySelector("[data-player-back]").onclick();
      assert.equal(practiceResume.hidden,false);
      practice.dispose();
      assert.equal(practiceFrame.removed,true);
      assert.equal(practiceResume.removed,true);
    } finally { practice.dispose(); }
  }finally{
    player?.finish();
    for(const k of ["window","document","location","MutationObserver"])delete globalThis[k];
  }
});

test("student practice preview keeps its original script-free iframe and mounts an isolated player",()=>{
  const app=readFileSync(new URL("../../platform/scripts/platform-app.mjs",import.meta.url),"utf8");
  const player=readFileSync(new URL("../../platform/scripts/activity-player.mjs",import.meta.url),"utf8");
  assert.match(app,/data-preview-demo sandbox="allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads"/);
  assert.match(app,/button\.matches\("\[data-activity-launch\]"\) && button\.closest\(activities\)/);
  assert.match(app,/practiceActivityPlayer\?\.dispose\(\)/);
  assert.match(app,/mount: dialog,\s*practice: true/);
  assert.match(player,/frame\.credentialless = true/);
});

test("home dock only lists available, assigned website activities and deduplicates",()=>{
  globalThis.location={href:base};
  const make=(url,title,blocked=false,disabled=false)=>({dataset:{activityUrl:url,activityTitle:title},disabled,closest:()=>blocked?{}:null});
  const available=make("https://example.com/play","Bridge");
  const duplicate=make("https://example.com/play","Bridge");
  const second=make("https://example.com/another","Science");
  const blocked=make("https://example.com/private","Locked",true);
  const disabled=make("https://example.com/disabled","Disabled",false,true);
  const unsafe=make("javascript:alert(1)","Unsafe");
  const root={querySelectorAll:selector=>{
    assert.equal(selector,"[data-activity-launch][data-home-activity]");
    return [available,duplicate,second,blocked,disabled,unsafe];
  }};
  try {
    assert.deepEqual(homeActivityEntries(root).map(({title,source})=>[title,source]),[["Bridge",available],["Science",second]]);
    available.disabled=true;
    assert.equal(homeActivityEntries(root)[0].source,duplicate);
  } finally {delete globalThis.location;}
});

test("both Bobiscool castle and practice home mount a direct website dock",()=>{
  const hub=readFileSync(new URL("../../platform/scripts/class-hub.mjs",import.meta.url),"utf8");
  const app=readFileSync(new URL("../../platform/scripts/platform-app.mjs",import.meta.url),"utf8");
  assert.match(hub,/installHomeActivityDock\(\{root,mount:view.querySelector/);
  assert.match(hub,/installHomeActivityDock\(\{root:dashboard,mount:toolbar/);
  assert.match(hub,/home=true;dock.show\(true\)/);
  assert.match(hub,/dock.dispose\(\)/);
  assert.match(app,/activityPlayer.launchAssigned\(source, button\)/);
  assert.match(app,/practiceActivityPlayer\?\.launchAssigned\(source, button\)/);
  assert.match(app,/teacherId === "teacher-preview-1" &&\s*!Array.from\(preview.content.querySelectorAll\("\[data-home-activity\]"\)\)/);
});
