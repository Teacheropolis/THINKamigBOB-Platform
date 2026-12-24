import test from "node:test";
import assert from "node:assert/strict";
import { appIdForUrl, studentAppDecisions, websiteAccessList, CONFIRMATION_DURATION, classroomDate } from "../../platform/scripts/class-app-access.mjs";
const now=Date.UTC(2026,11,21,20,0);
const settings={tools:["dance","builder","zap"],machinesStart:"anytime",classroomTools:{defaults:{extras:true}},appAccessTimeZone:"America/New_York"};
const decisions=(patch={},steps=[],studentId="sam")=>studentAppDecisions({settings:{...settings,...patch},steps,studentId,now});
test("only exact registered app origins are recognized",()=>{
  assert.equal(appIdForUrl("https://dance.thinkamigbob.com/explore"),"dance");
  assert.equal(appIdForUrl("https://evil.example/dance.thinkamigbob.com"),null);
  assert.equal(appIdForUrl("https://dance.thinkamigbob.com.evil.example"),null);
});
test("locked, scheduled, catch-up and teacher-confirmed access are independent per student",()=>{
  let access=decisions({appRules:{dance:{mode:"locked"},builder:{mode:"scheduled",startsAt:now-1,endsAt:now+1000},zap:{mode:"confirmed"}},appRequirementGrants:{other:now+1000}});
  assert.equal(access.dance.allowed,false);assert.equal(access.builder.allowed,true);assert.equal(access.zap.allowed,false);
  access=decisions({appRules:{zap:{mode:"confirmed"}},appRequirementGrants:{sam:now+CONFIRMATION_DURATION}});
  assert.equal(access.zap.allowed,true);
  access=decisions({appRules:{zap:{mode:"confirmed"}},appRequirementGrants:{sam:now-1}});
  assert.equal(access.zap.allowed,false);
  access=decisions({thinkeryPriority:{catchUpMode:"first"},catchUpWork:{sam:{old:"pending"},other:{old:"complete"}}});
  assert.equal(access.dance.allowed,false);
  assert.equal(decisions({thinkeryPriority:{catchUpMode:"first"},catchUpWork:{sam:{old:"pending"},other:{old:"complete"}}},[],"other").dance.allowed,true);
});
test("explicit locks override released app assignments, expired steps do not unlock an app",()=>{
  const step={id:"lesson",status:"released",resources:[{url:"https://thinkamigbob-classroom-test.pages.dev/"}]};
  assert.equal(decisions({},[step]).studio.allowed,true);
  assert.equal(decisions({appRules:{studio:{mode:"locked"}}},[step]).studio.allowed,false);
  assert.equal(decisions({},[{...step,id:"quick-"+(now-1)+"-old"}]).studio.allowed,false);
  assert.equal(decisions({},[{...step,status:"draft"}]).studio.allowed,false);
});
test("website list removes expired and draft sites, separates conditional apps and exports no private URLs",()=>{
  const result=websiteAccessList({now,settings:{...settings,appRules:{dance:{mode:"locked"},builder:{mode:"confirmed"}}},steps:[
    {id:"current",status:"released",resources:[{url:"https://scratch.mit.edu/projects/123?private=abc"},{url:"https://docs.google.com/document/d/private-student-id/edit"}]},
    {id:"quick-"+(now-1)+"-old",status:"released",resources:[{url:"https://old.example/"}]},
    {id:"draft",status:"draft",resources:[{url:"https://draft.example/"}]},
  ]});
  assert.deepEqual(result.current,["docs.google.com","scratch.mit.edu","zap.thinkamigbob.com"]);
  assert.deepEqual(result.conditional,["builder.thinkamigbob.com"]);
  assert.equal(classroomDate(Date.UTC(2026,11,22,2),"America/New_York"),"2026-12-21");
});

import { protectedSchoolAppResponse } from "../../platform/integrations/cloudflare/class-app-gateway.mjs";
test("protected app adapter fails closed on direct requests and never sends identity to assets",async()=>{
  let fetched=0;
  const request=new Request("https://school-app.example/assets/game.js?private=student-id",{headers:{cookie:"session=private",authorization:"private"}});
  const privateAssets={fetch:async req=>{fetched++;assert.equal(req.headers.get("cookie"),null);assert.equal(req.headers.get("authorization"),null);assert.equal(new URL(req.url).search,"");return new Response("asset",{headers:{"set-cookie":"test=bad","cache-control":"public"}})}};
  assert.equal((await protectedSchoolAppResponse({request,appId:"dance",privateAssets})).status,503);
  assert.equal((await protectedSchoolAppResponse({request,appId:"dance",privateAssets,authorize:async()=>({app:"dance",allowed:false})})).status,403);
  assert.equal((await protectedSchoolAppResponse({request,appId:"dance",privateAssets,authorize:async()=>({app:"builder",allowed:true})})).status,403);
  assert.equal(fetched,0);
  const response=await protectedSchoolAppResponse({request,appId:"dance",privateAssets,authorize:async()=>({app:"dance",allowed:true})});
  assert.equal(response.status,200);assert.equal(response.headers.get("set-cookie"),null);assert.equal(response.headers.get("cache-control"),"private, no-store");assert.equal(fetched,1);
});

import { websiteReminderEnabled, setWebsiteReminderEnabled, permanentSchoolAppHosts } from "../../platform/scripts/class-app-access.mjs";
test("reminder opt-out is teacher-specific, defaults on, and can be restored in settings",()=>{
  const values=new Map(),storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};
  assert.equal(websiteReminderEnabled(storage,"teacher-a"),true);
  assert.equal(setWebsiteReminderEnabled(storage,"teacher-a",false),true);
  assert.equal(websiteReminderEnabled(storage,"teacher-a"),false);
  assert.equal(websiteReminderEnabled(storage,"teacher-b"),true);
  assert.equal(setWebsiteReminderEnabled(storage,"teacher-a",true),true);
  assert.equal(websiteReminderEnabled(storage,"teacher-a"),true);
  assert.equal(setWebsiteReminderEnabled({setItem(){throw Error("blocked")}},"teacher-a",false),false);
});
test("only protected school origins can be permanently allowed regardless of class app locks",()=>{
  const registry={dance:"https://school-dance.example/",builder:"https://builder.thinkamigbob.com/",zap:"https://zap.example/private",studio:"http://studio.example/"};
  assert.deepEqual(permanentSchoolAppHosts().protectedApps,[]);
  assert.equal(permanentSchoolAppHosts().pendingApps.length,4);
  const common={now,protectedRegistry:registry,settings:{tools:[],appRules:{dance:{mode:"locked"}},classroomTools:{defaults:{extras:false}}}};
  const result=websiteAccessList(common);
  assert.deepEqual(result.current,["school-dance.example"]);
  assert.deepEqual(result.protectedApps.map(app=>app.id),["dance"]);
  assert.deepEqual(result.pendingApps.map(app=>app.id),["builder","zap","studio"]);
  const unlocked=websiteAccessList({...common,settings:{...common.settings,appRules:{dance:{mode:"open"}}}});
  assert.deepEqual(unlocked.current,result.current);
  assert.equal(studentAppDecisions({settings:common.settings,studentId:"sam",now}).dance.allowed,false);
});

import { currentClassWebsiteResources } from "../../platform/scripts/class-app-access.mjs";
test("planning library, unassigned groups, paused Google assignments and prior links are excluded",()=>{
  const input={
    saved:[{url:"https://later.example/"}],
    prepared:{url:"https://prepared.example/"},
    history:[{url:"https://past.example/"}],
    audienceRows:[
      {audienceType:"whole-class",resources:[{url:"https://scratch.mit.edu/projects/1"}]},
      {audienceType:"teacher-group",audienceIds:[],resources:[{url:"https://unused-group.example/"}]},
      {audienceType:"students",audienceIds:["sam"],resources:[{url:"https://www.pixilart.com/draw"}]}
    ],
    researchLinks:[{url:"https://research.example/"}],
    googleAssignments:[{status:"active",url:"https://classroom.google.com/a"},{status:"paused",url:"https://paused.example/"}]
  };
  const current=websiteAccessList({now,extras:false,otherResources:currentClassWebsiteResources(input)}).current;
  assert.deepEqual(current,["classroom.google.com","research.example","scratch.mit.edu","www.pixilart.com"]);
});
test("outside domains leave current list only when the last active assignment is removed or expires",()=>{
  const one={id:"lesson",status:"released",resources:[{url:"https://scratch.mit.edu/projects/1"}]};
  const two={id:"quick-"+(now+1000)+"-2",status:"released",resources:[{url:"https://scratch.mit.edu/projects/2"}]};
  const list=(steps,at=now)=>websiteAccessList({now:at,extras:false,steps}).current;
  assert.deepEqual(list([one,two]),["scratch.mit.edu"]);
  assert.deepEqual(list([two]),["scratch.mit.edu"]);
  assert.deepEqual(list([two],now+1000),[]);
  assert.deepEqual(list([{...one,status:"draft"}]),[]);
});

test("assign-until-removed is active for website lists and app access until withdrawn",()=>{
  const step={id:"quick-0-studio",status:"released",resources:[{url:"https://thinkamigbob-classroom-test.pages.dev/"},{url:"https://scratch.mit.edu/projects/1"}]};
  assert.equal(decisions({},[step]).studio.allowed,true);
  assert.deepEqual(websiteAccessList({now,extras:false,steps:[step]}).current,["scratch.mit.edu","thinkamigbob-classroom-test.pages.dev"]);
  assert.equal(decisions({},[{...step,status:"draft"}]).studio.allowed,false);
});
