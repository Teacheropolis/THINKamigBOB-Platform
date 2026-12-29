import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
const path=new URL("../public-site/student-sandbox/",import.meta.url),read=name=>fs.readFileSync(new URL(name,path),"utf8");
const base=()=>({getItem:()=>null,setItem:()=>{throw Error("real storage write")},removeItem(){},clear(){}});
for(const url of ["https://practice.example/?student-sandbox=1","https://live.example/student-sandbox/index.html"]){
 const nativeLocal=base(),nativeSession=base(), location=new URL(url), window={localStorage:nativeLocal,sessionStorage:nativeSession,fetch:async()=>({ok:true})};
 const context={window,location,URL,URLSearchParams,document:{addEventListener(){}},alert(){}};
 vm.runInNewContext(read("student-sandbox-boot.js"),context);
 assert.equal(window.StudentSandbox.active,true);assert.notEqual(window.localStorage,nativeLocal);assert.notEqual(window.sessionStorage,nativeSession);
 window.localStorage.setItem("class","mock");assert.equal(window.localStorage.getItem("class"),"mock");assert.equal(window.sessionStorage.getItem("class"),null);
 await assert.rejects(window.fetch("/api/think-vote"),/Network requests/);
 assert.equal((await window.fetch("data:text/plain,ok")).ok,true);
}
const page=read("index.html");
for(const feature of ["castle","spark","bobsday","think","extra","write","vault","notebook","lookbook","look","communication","toolbox","boost","live","board","vote","results","review","lifeline","unified","finish"])assert.ok(page.includes('["'+feature+'",'),feature);
assert.ok(page.indexOf("student-sandbox-boot.js")<page.indexOf("bob-live-ui.js"));
assert.match(page,/StudentSandbox.active\)\{resolve\(null\);return;/);
assert.match(page,/credentialless=true/);
assert.match(page,/ThinkVote.seedBoards\(r\)/);
assert.match(page,/ThinkVote.seedVotes\(r\)/);
assert.match(page,/showCastleHome\(true,false\);\s*\} else if\(practiceMode\)/);
console.log("Sandbox: separate memory storage, network blocking, fictional stage shortcuts and actual student-mode startup verified.");
