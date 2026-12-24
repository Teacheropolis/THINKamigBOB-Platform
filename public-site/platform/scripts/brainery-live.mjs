import { BRAINERY_CARDS, STANDARDS, SOURCE_LINKS, DEFAULT_CONFIG, validateConfig, validateRule, activeCards, allCards, analyze, matchRule, normalize, feedback } from "./brainery-core.mjs";

const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt=(r)=>r.code==="STEM practice"||r.code==="Other learning"?r.code:r.code+" · Grade "+r.grade;
const areas={ESS:"Earth & space",PS:"Physical science",LS:"Life science",STEM:"STEM practices",OTHER:"Other learning"};
const source=(r)=>r.kind==="teacher"?["Teacher-approved · not independently verified",r.url]:SOURCE_LINKS[r.source]||SOURCE_LINKS.probe;
const sourceMarkup=r=>{const [name,url]=source(r);return url&&/^https:\/\//.test(url)?'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(name)+'</a>':esc(name)};
function createDialog(title){
 const d=document.createElement("dialog");d.className="bob-brainery-dialog";d.setAttribute("aria-label",title);
 d.innerHTML='<header><div><h2>'+esc(title)+'</h2></div><button type="button" data-brain-close>Close</button></header><section class="bb-content"></section>';
 document.body.append(d);d.querySelector('[data-brain-close]').onclick=()=>d.close();
 d.addEventListener("close",()=>{window.speechSynthesis?.cancel();d.remove()});
 d.showModal();return d;
}
function sayControls(host,text){
 const bar=document.createElement("div");bar.className="bb-actions bb-reading";bar.innerHTML='<button type="button" data-read>Read aloud</button><button type="button" data-pause>Pause / resume</button><button type="button" data-restart>Restart</button><button type="button" data-stop>Stop</button><span role="status"></span>';
 host.append(bar);const output=bar.querySelector("span");
 function say(){
  if(!window.speechSynthesis||!window.SpeechSynthesisUtterance){output.textContent="Read aloud is unavailable in this browser.";return}
  window.speechSynthesis.cancel();const utterance=new SpeechSynthesisUtterance(text());
  const voices=window.speechSynthesis.getVoices();if(voices[3])utterance.voice=voices[3];
  utterance.rate=0.9;utterance.onend=()=>output.textContent="";utterance.onerror=()=>output.textContent="";
  window.speechSynthesis.speak(utterance);output.textContent="Reading…";
 }
 bar.querySelector("[data-read]").onclick=say;bar.querySelector("[data-restart]").onclick=say;
 bar.querySelector("[data-pause]").onclick=()=>{if(window.speechSynthesis?.paused)window.speechSynthesis.resume();else window.speechSynthesis?.pause()};
 bar.querySelector("[data-stop]").onclick=()=>{window.speechSynthesis?.cancel();output.textContent=""};
}
const imageUrl=new URL("./assets/images/thinkery-bob.svg",location.href).href;
let active=null,observer=null,dialog=null,attached=new WeakSet(),previewStore=new Map();
function validContext(ctx){return active===ctx&&!ctx.controller.signal.aborted}
async function readLibrary(ctx){
 if(!validContext(ctx))throw Error("Class changed.");
 if(ctx.preview)return previewStore.get(ctx.classId)||{revision:0,config:DEFAULT_CONFIG()};
 const url="/api/bob-brainery"+(ctx.role==="teacher"?"?classId="+encodeURIComponent(ctx.classId):"");
 const r=await fetch(url,{credentials:"include",cache:"no-store",signal:ctx.controller.signal});
 if(!r.ok)throw Error("Secure Brainery unavailable. Try again when the classroom service reconnects.");
 const j=await r.json();
 if(!validContext(ctx))throw Error("Class changed.");
 return {revision:j.revision,config:validateConfig(j.config)};
}
async function saveLibrary(ctx,snapshot,config){
 if(ctx.role!=="teacher"||!validContext(ctx))throw Error("Teacher access required.");
 config=validateConfig(config);
 if(ctx.preview){const next={revision:snapshot.revision+1,config};previewStore.set(ctx.classId,next);return next}
 const r=await fetch("/api/bob-brainery?classId="+encodeURIComponent(ctx.classId),{method:"PUT",credentials:"include",cache:"no-store",signal:ctx.controller.signal,headers:{"Content-Type":"application/json"},body:JSON.stringify({revision:snapshot.revision,config,approved:true})});
 if(r.status===409)throw Error("Another teacher window changed the library. Close and reopen Brainery before saving again.");
 if(!r.ok)throw Error("Not saved. The secure service rejected the change; please try again.");
 const j=await r.json();if(!validContext(ctx))throw Error("Class changed.");return {revision:j.revision,config:validateConfig(j.config)};
}
const gradeOptions=(selected,all=true)=>(all?'<option value="all">All grades</option>':'')+["3","4","5","6"].map(g=>'<option value="'+g+'"'+(g===selected?' selected':'')+'>Grade '+g+'</option>').join("");
const standardOptions=(v,g="all",custom=false)=>(custom?'<option value="" disabled'+(!v?' selected':'')+'>Choose a standard or area</option>':'<option value="all">All standards</option>')+STANDARDS.filter(r=>g==="all"||r.grade===g).map(r=>'<option value="'+esc(r.code)+'"'+(r.code===v?' selected':'')+'>'+esc(r.code+" · "+r.topic)+'</option>').join("")+(custom?'<option value="STEM practice"'+(v==="STEM practice"?' selected':'')+'>STEM practice · all grades</option><option value="Other learning"'+(v==="Other learning"?' selected':'')+'>Other learning · vocabulary, content, math or writing</option>':'');
const btn=(label,action,val="")=>'<button type="button" data-bb-'+action+'="'+esc(val)+'">'+esc(label)+'</button>';
const explain=(r)=>'<p><b>Science or learning idea:</b> '+esc(r.fact)+'</p>'+(r.misconception?'<p><b>Possible misconception:</b> '+esc(r.misconception)+'</p>':'')+(r.phrases?.length?'<p><b>Specific clues:</b> '+r.phrases.map(esc).join(" · ")+'</p>':'')+'<p><b>BOB asks:</b> '+esc(r.coach)+'</p>'+(r.evidence?'<p><b>Investigate:</b> '+esc(r.evidence)+'</p>':'')+(r.vocabulary?'<p><b>Vocabulary:</b> '+esc(r.vocabulary)+'</p>':'')+(r.example?'<p><b>Approved example:</b> '+esc(r.example)+'</p>':'')+'<small>'+sourceMarkup(r)+'</small>';
function teacherMatches(text,config,canTeach=true){
 const {enabled,hits}=analyze(text,config);
 if(!enabled)return '<p>Science coaching is off for this class.</p>';
 return '<p><b>'+hits.length+' possible misconception clue'+(hits.length===1?'':'s')+'</b> · Teacher judgment required. No automatic grade.</p>'+hits.map(({rule,phrase})=>'<article class="bb-match"><b>'+esc(fmt(rule)+" · "+rule.topic)+'</b><p>Matched wording: “'+esc(phrase)+'”</p>'+explain(rule)+(canTeach?btn("Teach BOB another clue","teach",rule.code):"")+'</article>').join("")+(!hits.length?'<p>No phrase matched. This does not demonstrate scientific accuracy.</p>':'');
}
function studentMarkup(text,config,options){
 const a=feedback(text,config,options);
 if(!a.enabled)return '<p>Science coaching is turned off for this class.</p>'+a.drawingTips.map(t=>'<p>'+esc(t)+'</p>').join("");
 const hits=a.hits.slice(0,3);
 const references=activeCards(config).filter(r=>r.kind==="teacher"&&r.type==="reference");
 return (hits.length?'<p>I noticed an idea to explore. You can revise or talk with your teacher.</p>'+hits.map(({rule})=>'<article class="bb-match"><b>'+esc(rule.topic)+'</b><p>'+esc(rule.coach)+'</p>'+(rule.evidence?'<details><summary>Try investigating</summary><p>'+esc(rule.evidence)+'</p></details>':'')+(rule.vocabulary?'<p><b>Word bank:</b> '+esc(rule.vocabulary)+'</p>':'')+(rule.example?'<details><summary>Teacher-approved example</summary><p>'+esc(rule.example)+'</p></details>':'')+'</article>').join(""):'<p>I didn’t spot a familiar science clue. That doesn’t prove your science is accurate. What did you observe or measure to support your idea?</p>')+a.drawingTips.map(t=>'<p>'+esc(t)+'</p>').join("")+(references.length?'<details><summary>Teacher’s knowledge and vocabulary</summary>'+references.map(r=>'<article class="bb-match"><b>'+esc(r.topic)+'</b><p>'+esc(r.fact)+'</p><p>'+esc(r.coach)+'</p>'+(r.vocabulary?'<p><b>Words:</b> '+esc(r.vocabulary)+'</p>':'')+(r.example?'<p><b>Example:</b> '+esc(r.example)+'</p>':'')+'</article>').join("")+'</details>':'');
}

async function openTeacher(ctx,initialCode="",reviewText=""){
 if(!validContext(ctx)||ctx.role!=="teacher")return;
 if(dialog?.open)dialog.close();const d=dialog=createDialog("BOB’s Brainery"),body=d.querySelector(".bb-content");
 body.textContent="Loading your class’s secure knowledge library…";
 let snapshot;try{snapshot=await readLibrary(ctx)}catch(e){if(d.open)body.textContent=e.message;return}
 if(!validContext(ctx)||!d.open)return;
 let mode=initialCode?"teach":reviewText?"test":"library",grade="all",area="all",query="",draft=null,prefill=initialCode,sample=reviewText,notice="",busy=false;
 function state(){return snapshot.config}
 async function persist(next,success){
  if(busy)return false;busy=true;body.querySelectorAll("button,select,input,textarea").forEach(e=>e.disabled=true);
  try{snapshot=await saveLibrary(ctx,snapshot,next);notice=success+(ctx.preview?" (fictional preview only)":"");return true}
  catch(e){notice=e.message;return false}
  finally{busy=false;if(d.open)body.querySelectorAll("button,select,input,textarea").forEach(e=>e.disabled=false)}
 }
 function filtered(){
  return allCards(state()).filter(r=>(grade==="all"||r.grade===grade||r.grade==="all")&&(area==="all"||area===r.strand)&&(!query||normalize([r.topic,r.code,r.fact,r.misconception,r.vocabulary,...r.phrases].join(" ")).includes(normalize(query))));
 }
 function cards(){
  const list=filtered();
  return '<p>'+list.length+' knowledge cards</p>'+list.map(r=>'<details class="bb-card"><summary><b>'+esc(fmt(r)+" · "+r.topic)+'</b><small>'+esc(r.kind==="research"?"Research-documented":r.kind==="teacher"?"Teacher-approved":"Diagnostic probe")+(state().disabled.includes(r.id)?" · Disabled":"")+'</small></summary>'+explain(r)+'<div class="bb-actions">'+btn(state().disabled.includes(r.id)?"Enable":"Disable","toggle",r.id)+(r.kind==="teacher"?btn("Edit","edit",r.id)+btn("Remove","remove",r.id):btn("Teach BOB another clue","teach",r.code))+'</div></details>').join("");
 }
 function library(){return '<div class="bb-filter"><label>Grade<select data-bb-grade>'+gradeOptions(grade)+'</select></label><label>Area<select data-bb-area><option value="all">All areas</option>'+Object.entries(areas).map(([k,v])=>'<option value="'+k+'"'+(area===k?" selected":"")+'>'+v+'</option>').join("")+'</select></label><label>Find a concept<input data-bb-query placeholder="Energy, cells, soil…" value="'+esc(query)+'"></label></div><div data-bb-cards>'+cards()+'</div>'}
 function teach(){
  const r=draft||{},fld=(name,label,value,placeholder,max,required=false)=>'<label>'+label+'<textarea name="'+name+'" rows="2" maxlength="'+max+'" '+(required?"required":"")+' placeholder="'+esc(placeholder)+'">'+esc(value||"")+'</textarea></label>';
  return '<p>Teach BOB general knowledge, not student names or work. Only approved entries are saved to this class’s secure library and shared for coaching.</p><form data-bb-teach-form><label>Knowledge type<select name="type"><option value="clue"'+(r.type!=="reference"?" selected":"")+'>Misconception / writing clue</option><option value="reference"'+(r.type==="reference"?" selected":"")+'>Reference, vocabulary or approved example</option></select></label><label>Ohio standard or other learning area<select name="code" required>'+standardOptions(r.code||prefill,"all",true)+'</select></label><label>Topic<input name="topic" maxlength="100" required value="'+esc(r.topic||"")+'" placeholder="e.g. Magnetic materials"></label>'+fld("fact","Accurate idea / explanation",r.fact,"What is the idea students should understand?",700,true)+fld("misconception","Possible misunderstanding",r.misconception,"What thinking should BOB help students reconsider?",600)+fld("phrases","Specific phrases · one per line",r.phrases?.join("\n"),"all metals are magnetic\nevery metal sticks to a magnet",3520)+fld("coach","Guiding question",r.coach,"What could you investigate?",500,true)+fld("evidence","Evidence or activity suggestion",r.evidence,"Try an observation or fair test.",600)+fld("vocabulary","Vocabulary and meanings (optional)",r.vocabulary,"Explain useful words in student-friendly language.",300)+fld("example","Approved example (optional; original or yours)",r.example,"A good example of reasoning, not a student submission.",500)+'<label>Source link (optional)<input name="url" type="url" maxlength="500" value="'+esc(r.url||"")+'" placeholder="https://"></label><div class="bb-test"><label>Fictional sample to check<textarea name="sample" maxlength="1500" rows="3"></textarea></label>'+btn("Test this clue","preview")+'<p data-bb-preview-result role="status"></p></div><label class="bb-check"><input type="checkbox" name="approve" required> I verified the accuracy, and approve this general knowledge for student coaching.</label><div class="bb-actions"><button type="submit" class="bb-primary">'+(draft?"Save approved changes":"Approve & teach BOB")+'</button>'+btn("Cancel","tab","library")+'</div></form>';
 }
 function test(){return '<p>Use fictional or anonymized writing to test the current class’s enabled knowledge. No test text is saved.</p><div class="bb-actions">'+btn("Plant food","sample","Plants get their food from the soil.")+btn("Air and mass","sample","Air has no mass.")+btn("Revised thinking","sample","I used to think plants get their food from the soil, but now I know they make sugars using light.")+'</div><label>Sample writing<textarea data-bb-sample rows="5" maxlength="5000">'+esc(sample)+'</textarea></label>'+btn("Check science thinking","run")+'<div data-bb-result></div>'}
 function render(){
  if(!d.open||!validContext(ctx))return;
  const s=state().scope;
  body.innerHTML='<div class="bb-summary"><strong>'+STANDARDS.length+' Ohio content standards · '+allCards(state()).length+' coaching cards</strong><span>'+ (ctx.preview?"Fictional preview · changes are session-only":"Secure class library · approved rules survive sign-out and device changes")+'</span></div><section class="bb-filter"><label class="bb-check"><input type="checkbox" data-bb-enabled'+(s.enabled?" checked":"")+'> Student science coaching</label><label>Class grade<select data-bb-scope-grade>'+gradeOptions(s.grade)+'</select></label><label>Current standard focus<select data-bb-scope-code>'+standardOptions(s.standard,s.grade)+'</select></label></section><nav class="bb-actions">'+["library","teach","test"].map((m,i)=>'<button type="button" data-bb-tab="'+m+'" aria-pressed="'+(mode===m)+'">'+["Knowledge Library","Teach BOB","Test feedback"][i]+'</button>').join("")+'</nav><p data-bb-notice role="status">'+esc(notice)+'</p>'+(mode==="teach"?teach():mode==="test"?test():library())+'<footer><b>Research & limits</b><p><a target="_blank" rel="noopener" href="'+SOURCE_LINKS.probe[1]+'">Ohio science standards</a> · <a target="_blank" rel="noopener" href="'+SOURCE_LINKS.mosart[1]+'">MOSART misconceptions</a> · <a target="_blank" rel="noopener" href="https://assess.bscs.org/science/pages/about">BSCS/AAAS research</a></p><p>Research-documented cards paraphrase reported misconceptions; diagnostic probes are original checking ideas, not claims about prevalence. BOB matches specific words and phrases, not meaning, and never grades automatically. Generic teacher-approved knowledge is stored for this class; student writing stays with its existing writing activity and is not sent to an AI service.</p></footer>';
 }
 function formRule(form){const fields=new FormData(form);return validateRule({id:draft?.id||"teacher-"+crypto.randomUUID(),code:fields.get("code"),type:fields.get("type"),topic:fields.get("topic"),fact:fields.get("fact"),misconception:fields.get("misconception"),phrases:String(fields.get("phrases")).split("\n").map(s=>s.trim()).filter(Boolean),coach:fields.get("coach"),evidence:fields.get("evidence"),vocabulary:fields.get("vocabulary"),example:fields.get("example"),url:fields.get("url")})}
 function run(){sample=body.querySelector("textarea[data-bb-sample]")?.value||sample;const out=body.querySelector("[data-bb-result]");out.innerHTML=sample.trim()?'<h3>What BOB would say</h3>'+studentMarkup(sample,state(),{})+'<h3>Teacher view</h3>'+teacherMatches(sample,state()):"<p>Enter a fictional sample first.</p>"}
 body.onclick=async event=>{
  const button=event.target.closest("button");if(!button||busy)return;const a=button.dataset;
  if(a.bbTab){mode=a.bbTab;draft=null;prefill="";notice="";render();return}
  if(a.bbTeach!==undefined){mode="teach";draft=null;prefill=a.bbTeach;notice="";render();return}
  if(a.bbEdit){draft=state().custom.find(r=>r.id===a.bbEdit);if(!draft)return;mode="teach";render();return}
  if(a.bbToggle){const next={...state(),disabled:state().disabled.includes(a.bbToggle)?state().disabled.filter(id=>id!==a.bbToggle):[...state().disabled,a.bbToggle]};await persist(next,"Clue setting saved.");render();return}
  if(a.bbRemove){if(!confirm("Remove this teacher-approved knowledge card from the class library?"))return;const next={...state(),custom:state().custom.filter(r=>r.id!==a.bbRemove),disabled:state().disabled.filter(id=>id!==a.bbRemove)};await persist(next,"Knowledge card removed.");render();return}
  if(a.bbSample!==undefined){sample=a.bbSample;body.querySelector("textarea[data-bb-sample]").value=sample;run();return}
  if(a.bbRun!==undefined){run();return}
  if(a.bbPreview!==undefined){const f=button.closest("form"),out=f.querySelector("[data-bb-preview-result]");try{const r=formRule(f);out.textContent=r.type==="reference"?"Reference approved for browsing; it will not automatically flag misconceptions.":matchRule(f.elements.sample.value,r)?"Possible clue · BOB asks: "+r.coach:"No matching clue. Try a variant or check the wording."}catch(err){out.textContent=err.message}}
 };
 body.oninput=e=>{if(e.target.hasAttribute("data-bb-query")){query=e.target.value;body.querySelector("[data-bb-cards]").innerHTML=cards()}};
 body.onchange=async e=>{
  const a=e.target.dataset,s={...state().scope};
  if(a.bbGrade!==undefined){grade=e.target.value;render()}
  if(a.bbArea!==undefined){area=e.target.value;render()}
  if(a.bbEnabled!==undefined||a.bbScopeGrade!==undefined||a.bbScopeCode!==undefined){
   if(a.bbEnabled!==undefined)s.enabled=e.target.checked;
   if(a.bbScopeGrade!==undefined){s.grade=e.target.value;s.standard="all"}
   if(a.bbScopeCode!==undefined)s.standard=e.target.value;
   await persist({...state(),scope:s},"Class coaching focus saved.");render();
  }
 };
 body.onsubmit=async e=>{
  const f=e.target;if(!f.matches("[data-bb-teach-form]"))return;e.preventDefault();e.stopPropagation();
  if(busy)return;
  try{if(!f.elements.approve.checked)throw Error("Approve the verified knowledge before saving.");const r=formRule(f),next={...state(),custom:[...state().custom.filter(v=>v.id!==r.id),r]};
   if(await persist(next,"BOB learned your approved knowledge. Students can use it in their next feedback check.")){mode="library";draft=null;query=r.topic;grade="all";area="all";render()}
   else body.querySelector("[data-bb-notice]").textContent=notice;
  }catch(err){body.querySelector("[data-bb-notice]").textContent=err.message}
 };
 render();if(mode==="test"&&sample)run();
}

async function openStudent(ctx,field=null,title="My writing",initialText=""){
 if(!validContext(ctx)||ctx.role!=="student")return;
 if(dialog?.open)dialog.close();
 const d=dialog=createDialog("BOB’s Feedback Assistant"),body=d.querySelector(".bb-content");
 const text=field?.value??initialText;
 body.innerHTML='<div class="bb-bob"><img src="'+esc(imageUrl)+'" alt="BOB"><div><h3 data-bb-title>'+esc(title||"My writing")+'</h3><p>Let’s think it through together.</p></div></div><label>What I Wrote<textarea data-bb-text rows="5" maxlength="5000">'+esc(text)+'</textarea></label><p>Check your science thinking. This is a suggestion, not a grade.</p><fieldset class="bb-drawing"><legend>If you included a drawing</legend><label class="bb-check"><input type="checkbox" data-bb-drawing> I have a drawing</label><label class="bb-check"><input type="checkbox" data-bb-described> I explained what my drawing shows</label><label class="bb-check"><input type="checkbox" data-bb-labels> I checked my drawing’s labels</label></fieldset><div class="bb-actions">'+btn("Check my thinking","student-run")+ (field?btn("Use my edited writing","apply"):"")+'</div><h3>BOB’s Coaching</h3><div role="status" data-bb-student-result>Loading knowledge…</div><div data-bb-reading></div>';
 const output=body.querySelector("[data-bb-student-result]"),writer=body.querySelector("[data-bb-text]");
 let running=false,config;
 async function run(){
  if(running)return;running=true;output.textContent="Checking…";
  try{config=(await readLibrary(ctx)).config;if(!validContext(ctx)||!d.open)return;
   const sample=writer.value.trim();
   if(!sample){output.textContent="Write or paste a little of your thinking first.";return}
   output.innerHTML=studentMarkup(sample,config,{drawing:body.querySelector("[data-bb-drawing]").checked,described:body.querySelector("[data-bb-described]").checked,labelsConfirmed:body.querySelector("[data-bb-labels]").checked});
  }catch(e){if(d.open)output.textContent=e.message}
  finally{running=false}
 }
 sayControls(body.querySelector("[data-bb-reading]"),()=>title+". What I wrote. "+writer.value+". BOB's coaching. "+output.innerText);
 body.querySelector("[data-bb-student-run]").onclick=run;
 body.querySelector("[data-bb-apply]")?.addEventListener("click",()=>{
  if(!validContext(ctx)||!field?.isConnected||field.readOnly||field.disabled){output.textContent="The original writing field is not available. Copy your writing before closing.";return}
  if(field.maxLength>0&&writer.value.length>field.maxLength){output.textContent="Shorten your writing to "+field.maxLength+" characters first.";return}
  field.value=writer.value;field.dispatchEvent(new Event("input",{bubbles:true}));d.close();field.focus();
 });
 void run();
}
function titleFor(field){
 const form=field.closest("form[data-form=weekly-reflection]"),activity=form?.elements.activityChoice;
 if(activity?.value==="__other__")return form.elements.activityOther?.value||"My reflection";
 if(activity?.value)return activity.selectedOptions[0]?.textContent||"My reflection";
 if(field.matches('[aria-label="Notebook excerpt"]'))return "Engineering notebook";
 if(field.matches("[data-evidence-reflection]"))return field.closest("[data-evidence-foundation]")?.dataset.stepTitle||"My evidence";
 if(field.closest("[data-coaching-question]"))return "My follow-up answer";
 return "My writing";
}
const writingFields='textarea#weekly-reflection-response, [data-coaching-question] textarea, textarea[data-evidence-reflection], textarea[aria-label="Notebook excerpt"], textarea[data-whiteboard-text]';
function attach(ctx){
 if(!validContext(ctx))return;
 if(ctx.role==="teacher"){
  const nav=ctx.root.querySelector("[data-my-tools] [data-dashboard-nav]");
  if(nav&&!nav.querySelector("[data-brainery-teacher-button]")){
   const b=document.createElement("button");b.type="button";b.className="bb-launch platform-button";b.dataset.braineryTeacherButton="";b.textContent="BOB’s Brainery · Teach BOB";b.onclick=()=>openTeacher(ctx);nav.append(b);
  }
  for(const row of ctx.root.querySelectorAll("[data-brainery-review]")){
   if(attached.has(row))continue;attached.add(row);
   row.querySelector("button").onclick=()=>openTeacher(ctx,"",row.dataset.braineryReview);
  }
 }else{
  for(const item of ctx.root.querySelectorAll("[data-brainery-saved]")){
   if(attached.has(item))continue;attached.add(item);
   item.querySelector("button").onclick=()=>void openStudent(ctx,null,item.dataset.braineryTitle||"My writing",item.dataset.brainerySaved);
  }
  for(const field of ctx.root.querySelectorAll(writingFields)){
   if(attached.has(field))continue;attached.add(field);
   const wrap=document.createElement("div");wrap.className="bb-inline";
   const b=document.createElement("button");b.type="button";b.className="bb-launch";b.textContent="Check science thinking with BOB";
   b.onclick=()=>{if(field.isConnected&&!field.disabled&&!field.closest("[aria-disabled=true], [inert]"))void openStudent(ctx,field,titleFor(field))};
   wrap.append(b);(field.closest("label")||field).after(wrap);
  }
  for(const host of [document.querySelector("#hubBar"),document.querySelector("#classCastleShell"),ctx.root.querySelector(".platform-student-header-tools")].filter(Boolean)){
   if(host.querySelector(":scope > [data-brainery-student-button]"))continue;
   const b=document.createElement("button");b.type="button";b.className="bb-launch";b.dataset.braineryStudentButton="";b.textContent="Check my writing";b.onclick=()=>void openStudent(ctx);host.append(b);
  }
 }
}
export function savedBraineryMarkup(text,title){
 return typeof text==="string"&&text.trim()?'<div class="bb-inline" data-brainery-saved="'+esc(text.slice(0,5000))+'" data-brainery-title="'+esc(title||"My writing")+'"><button type="button" class="bb-launch">Review BOB’s coaching</button></div>':"";
}
export async function showBraineryInline(region,text){
 const ctx=active;
 if(!ctx||ctx.role!=="student"||!region?.isConnected||!text?.trim())return;
 try{const {config}=await readLibrary(ctx);if(!validContext(ctx)||!region.isConnected||!config.scope.enabled)return;
 const matches=analyze(text,config).hits;if(!matches.length)return;
 region.querySelector("[data-brainery-inline-coach]")?.remove();
 const panel=document.createElement("div");panel.dataset.braineryInlineCoach="";panel.className="bb-match";
 panel.innerHTML='<strong>BOB’s science coaching</strong>'+studentMarkup(text,config,{});
 region.prepend(panel);
 }catch{/* An optional coaching check never prevents submission. */}
}
export function reviewBraineryMarkup(entry){
 const sample=[entry.detail||entry.explanation||"",...(entry.followUps||[]).map(x=>x.answer||"")].filter(v=>typeof v==="string").join("\n").trim();
 return sample?'<div data-brainery-review="'+esc(sample.slice(0,5000))+'" class="bb-inline"><button type="button" class="bb-launch">Review science thinking · Teach BOB</button></div>':"";
}
export function mountBrainery({root,state,classId,preview}){
 const role=state?.role;
 const key=JSON.stringify([role,state?.teacherId,state?.studentId,classId,preview]);
 if(active?.key!==key||active?.root!==root){
  active?.controller.abort();observer?.disconnect();if(dialog?.open)dialog.close();attached=new WeakSet();
  document.querySelectorAll("[data-brainery-student-button]").forEach(b=>b.remove());
  active=null;
  if(!root||!classId||!["teacher","student"].includes(role))return;
  active={key,root,role,classId,preview,controller:new AbortController()};
  const ctx=active;observer=new MutationObserver(()=>attach(ctx));observer.observe(root,{childList:true,subtree:true});
 }
 if(active)attach(active);
}
