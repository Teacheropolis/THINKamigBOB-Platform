  var wcGrades = { "K\u20132": 1, "3\u20134": 2, "5\u20136": 3, "7\u20138": 4, "High school": 5, "Custom": 1 };
  var wcGenres = {
    "Reflection": ["What did you try? What did you learn? What would you change?", "What would you try next?", "i learned, next time, i noticed, i changed, i would, i will, i tried"],
    "Scientific explanation": ["Explain what happened. Use a result from your test to explain why.", "What did you observe or measure?", "observed, measured, test, results, evidence, noticed"],
    "Math reasoning": ["Show your solution and explain how you know it works.", "How could you check your answer?", "equals, added, divided, multiplied, subtracted, total, sum, difference"],
    "Narrative": ["Tell a story with a beginning, a middle and an ending.", "How did the character feel or change?", "felt, thought, said, saw, heard, wanted"],
    "Persuasive writing": ["State your opinion. Give a reason and a supporting example.", "What example would help convince your reader?", "i think, i believe, should, must, in my opinion, i propose"],
    "Custom": ["Write about your activity.", "What detail could help your reader?", ""]
  };
  var wcChecks = { caps: "Capital letters", end: "End punctuation", words: "Word list", details: "Supporting details", reason: "Reason words", order: "Transitions", proof: "Observations or numbers", focus: "Writing type clues", revision: "Revision" };
  function wcPreset(grade, genre) {
    const on = ["caps", "end", "words", "focus", "revision"];
    if (grade !== "K\u20132") on.push("details");
    if (["Scientific explanation", "Math reasoning", "Persuasive writing"].includes(genre)) on.push("proof", "reason");
    if (genre === "Narrative" || ["5\u20136", "7\u20138", "High school"].includes(grade)) on.push("order");
    return { grade, genre, on, min: wcGrades[grade], prompt: wcGenres[genre][0], terms: "", examples: "", spelling: "", misconceptions: "", extra: "", enabled: true };
  }
  function wcTokens(t) {
    return (t.toLowerCase().match(/[\p{L}\p{N}]+(?:['’][\p{L}]+)*/gu) || []).join(" ");
  }
  function wcPairs(text) {
    return text.split("\n").map((line) => line.split("=>").map((v) => v.trim())).filter((p) => p.length === 2 && p[0] && p[1]);
  }
  function wcEvaluate(text, cfg, prior = "") {
    const t = text.trim(), tokens = " " + wcTokens(t) + " ", results = [];
    const sentences = t.split(/(?<!\d)[.!?]+|[.!?]+(?!\d)|\n+/u).filter((s) => wcTokens(s));
    const words = wcTokens(t).split(" ").filter(Boolean).length;
    const has = (p) => !!wcTokens(p) && tokens.includes(" " + wcTokens(p) + " ");
    const match = (list) => list.split(/[,\n]/).map((s) => s.trim()).find(has);
    const check = (key, yes, ok, tip) => {
      if (cfg.on.includes(key)) results.push({ key, yes: !!yes, text: yes ? ok : tip });
    };
    if (!words) return { words: 0, count: 0, results: [{ yes: false, text: "Write a few words to get started." }] };
    check("caps", sentences.every((s) => !/^\P{L}*\p{Ll}/u.test(s)), "I see capital letters at sentence starts.", "Check the first letter of each sentence.");
    check("end", /[.!?][”’"')]*$/.test(t), "I see punctuation at the end.", "Add a period, question mark or exclamation point at the end.");
    if (cfg.terms.trim()) {
      const hit = match(cfg.terms);
      check("words", hit, "I found \u201C" + hit + "\u201D.", "Could you use one of these words? " + cfg.terms);
    }
    const feature = (key, list, tip) => {
      const hit = match(list);
      check(key, hit, "I spotted \u201C" + hit + "\u201D.", tip);
    };
    feature("details", "for example, for instance, such as, including, one example, like, specifically", "What is one specific example or detail?");
    feature("reason", "because, since, so that, therefore, this means, as a result, that is why", "Why did that happen? Try explaining your reason.");
    feature("order", "first, next, then, later, finally, after, before, at last, also, however", "Would a word like \u201Cfirst\u201D or \u201Cthen\u201D help the reader follow along?");
    check("proof", /\d/.test(t) || match("i saw, i measured, i noticed, observed, results, data, weighed, held, counted"), "I found a number or observation clue.", "What did you see, count or measure?");
    const genre = wcGenres[cfg.genre];
    if (genre[2] || cfg.extra) feature("focus", genre[2] + "," + cfg.extra, genre[1]);
    if (prior) check("revision", prior.trim() !== t, "This draft is different from your last saved version.", "What could you explain more clearly this time?");
    for (const [a, b] of wcPairs(cfg.spelling)) if (has(a)) results.push({ yes: false, text: "Check \u201C" + a + "\u201D. Did you mean \u201C" + b + "\u201D?" });
    for (const [a, b] of wcPairs(cfg.misconceptions)) if (has(a)) results.push({ yes: false, text: b });
    if (sentences.length < cfg.min) results.push({ yes: false, text: "Your teacher suggests " + cfg.min + " sentences. What else can you tell your reader?" });
    if (cfg.on.includes("details") && /\bbridge\b/i.test(t) && /\b(stronger|improved|changed|fixed)\b/i.test(t) && !match("folded, added, glued, taped, bent, moved")) {
      results.push({ yes: false, text: "What did you change on your bridge? Why did that help?" });
      if (!/\d/.test(t)) results.push({ yes: false, text: "How much weight did your bridge hold after the change?" });
    }
    return { words,count:sentences.length,results };
  }
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const modes=['BOB + Teacher','BOB only','Teacher only','BOB drafts, teacher approves','Completion only'];
const genres=Object.keys(wcGenres);
const assignments=[
 ['Looksee','Bridge Challenge','What did you change after your first test? How did it help your bridge?',0,0],
 ['Writing Prompts','Explain your results','Why did the folded bridge hold more coins? Use an observation.',1,0],
 ['Notebook','My engineering notes','What did you try today? What will you try next?',0,0],
 ['Evidence Vault','Project reflection','What does your evidence show?',0,1],
 ['Media labels','Photo, video or screenshot','Write a short label explaining what the picture shows.',5,1],
 ['Thinkerings','Bridge math','Your bridge held 8 coins instead of 2. How many more did it hold? Explain.',2,0],
 ['Tinkerings','Pixilart story','Tell a story about a robot crossing your pixel bridge.',3,1],
 ['Writing Prompts','Make a case','Should we build with paper or straws? Give a reason and an example.',4,0],
 ['Help','Ask for help','What do you need help with?',5,2],
 ['Messages','Private message','What would you like your teacher to know?',5,2],
 ['Notebook','Turn in a page','Choose a page to share as evidence or explain your design.',0,0],
 ['Whiteboard','Explain your sketch','Describe the parts of your sketch.',5,0],
 ['Outside work','Project link or description','What did you create in another program?',5,0]
];
const make=([area,title,prompt,g,m])=>({...wcPreset('3–4',genres[g]),area,title,prompt,m,rules:'',optional:area==='Notebook'&&title==='My engineering notes',...(area==='Media labels'?{min:1,on:['caps','words']}: {})});
const coach=(text,c,prior)=>{
 const a=wcEvaluate(text,c,prior),hits=a.results.filter(x=>x.yes),tips=a.results.filter(x=>!x.yes);
 for(const line of c.rules.split('\n').reverse()){
 const [phrase,tip]=line.split('=>').map(x=>x.trim());
 if(phrase&&tip&&!(' '+wcTokens(text)+' ').includes(' '+wcTokens(phrase)+' '))tips.unshift({text:tip})}
 const praise=hits.find(x=>['proof','reason','focus','details','words','revision'].includes(x.key))||hits[0];
 return [praise?.text||'You have '+a.words+' words so far.',tips[0]?.text||wcGenres[c.genre][1],tips[1]?.text].filter(Boolean)
};
const css=`
*{box-sizing:border-box} :host{display:block;font:16px/1.48 system-ui;color:#13344b;background:#f5f2e9;min-height:100dvh;overflow-wrap:anywhere}
header{background:linear-gradient(105deg,#0c283d,#124861);color:white;border-bottom:4px solid #d5a749}
.wrap,main{max-width:1150px;margin:auto;padding:18px clamp(14px,3vw,34px)}
.flex,nav,.tools{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.spread{justify-content:space-between}
header img{height:76px;width:74px;object-fit:contain}h1,h2,h3,p{margin:0}h1,h2{font-family:Georgia,serif;line-height:1.16}h1{font-size:clamp(25px,3vw,36px)}h2{font-size:27px}h3{font-size:17px}
small,.tag{font-weight:700;color:#486070;font-size:13px}header small{color:#ffdc8b;letter-spacing:1px}
button,textarea,input,select{font:inherit;color:inherit;border-radius:10px;border:1px solid #98afb6;background:white;padding:10px 13px;max-width:100%;min-width:0}
button{cursor:pointer;font-size:15px;font-weight:700;line-height:1.3;min-height:42px}
button:hover{filter:brightness(.94)}button:focus-visible,:focus-visible{outline:3px solid #d28a15;outline-offset:2px}
button:disabled{opacity:.6;cursor:default}
header button{color:#113049;background:#e7eff3}button.gold,[aria-pressed=true]{color:#182733;background:linear-gradient(#ffe4a0,#f3bd54);border-color:#c89b42}
.go{color:white;background:#08675b;border-color:#065448}.purple{background:#604291;color:white}.nav{background:#103c58;color:white}
nav{margin-top:14px;gap:6px}nav button{background:transparent;color:white;border-color:#90b4c2}
.grid{display:grid;grid-template-columns:minmax(245px,30%) minmax(0,1fr);gap:18px;margin-top:16px;align-items:start}
article,aside,.stats{padding:22px;border:1px solid #d4dcd8;border-radius:17px;background:white;box-shadow:0 3px 8px #1837500a}
article>*+*,.stack>*+*,.note>*+*{margin-top:13px}
aside{padding:10px;max-height:68vh;overflow:auto}
aside button{width:100%;text-align:left;display:block;padding:13px;border:1px solid transparent;border-bottom-color:#dbe3e5;border-radius:8px}
aside button.active{background:#e0f4ee;border-color:#82c2ac;box-shadow:inset 4px 0 #087469}
aside small,label,textarea,select,input:not([type=checkbox]){display:block;width:100%}
label{font-size:14px;font-weight:700}textarea,select,input{margin-top:5px;font-size:16px;font-weight:450}textarea{resize:vertical;min-height:80px;line-height:1.5;background:#fffdf7}
textarea.paper{font-size:18px;background:repeating-linear-gradient(#fffdf6 0 30px,#dce6ea 30px 31px);line-height:31px;padding:0 13px}
.note{border-radius:12px;padding:15px;background:#e4f5ed;color:#164f3d;border-left:5px solid #128155;white-space:pre-line}
.teacher{background:#e6f2ff;color:#124467;border-color:#2276aa}.reply{background:#f0eafa;color:#553683;border-color:#7652ad}
.muted{background:#f4f6f6;border-color:#b3c4cd;color:#2f4a5d}.warn{background:#fff1cb;border-color:#cb871c;color:#684408}
.tag{color:#126458;letter-spacing:.6px;text-transform:uppercase}.stats{padding:8px;display:grid;grid-template-columns:repeat(5,1fr);gap:6px}
.stats button{border:none;background:#edf4f5}.stats button[aria-pressed=true]{background:#fff0c9;box-shadow:inset 0 0 0 2px #e6ac42}
.stats b{display:block;font:700 26px Georgia;margin-bottom:4px}
audio,video,img{max-width:100%;max-height:300px}summary{font-weight:700;cursor:pointer}details{padding:12px;background:#f5f8f8;border-radius:10px}
input[type=checkbox]{width:18px;height:18px;vertical-align:middle;accent-color:#08675b}
@media(max-width:730px){.grid{grid-template-columns:1fr;gap:10px}aside{max-height:174px}article{padding:15px}header img{height:52px;width:50px}.stats{grid-template-columns:repeat(3,1fr)}button{font-size:14px;padding:8px}.wrap,main{padding:12px}nav{margin-top:10px}.stats button{font-size:12px}}
`;
export function feedbackPractice({tour,form,read,save,teacher,show,vaultDemo}){
 const tasks=assignments.map(make), names=['Sample Bob','Copper Fox','Nova Gear','Pixel Pine','Rocket Reed','Maple Star','Lunar Loop','Sunny Cog'];
 const records=[],drafts={},replies={},comments={},rotation=[],seen=new WeakSet(),clips={},versions={};
 let asked=false;let tab='write',id=0,setting=0,selected=0,filter='All work',goal=2,day=1,notice='',review=false,focusName=0,rec=null,stream,stopping=false,dictation,requesting=false;
 const dialog=document.createElement('dialog');dialog.setAttribute('aria-label','BOB’s Feedback Assistant');
 dialog.style.cssText='inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;overflow:auto;background:#f5f2e9';
 const host=document.createElement('div');dialog.append(host);tour.append(dialog);
 const ui=host.attachShadow({mode:'open'}),q=s=>ui.querySelector(s);
 const btn=(a,t,cl='',val='',extra='')=>'<button class="'+cl+'" data-a="'+a+'" data-v="'+esc(val)+'" '+extra+'>'+esc(t)+'</button>';
 const opts=(list,v)=>list.map((x,i)=>'<option value="'+i+'" '+(i===v?'selected':'')+'>'+esc(x)+'</option>').join('');
 const label=i=>tasks[i].area+' · '+tasks[i].title;
 const now=()=>new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit'});
 function add(n,i,text,extra={}){
  const c=tasks[i], prior=records.find(x=>x.n===n&&x.i===i);
  const r={key:records.length,n,i,text,m:c.m,title:label(i),prompt:c.prompt,day,at:now(),log:[],...extra};
  if(![8,9].includes(i)&&[0,1,3].includes(c.m)&&(!c.optional||extra.asked)){
   r.tips=coach(text,c,prior?.text);if(c.m!==3)r.log.push({kind:'bob',text:r.tips.slice(0,2).join(' '),at:now()})
  }
  records.unshift(r);return r
 }
 const help=r=>r.help||[8,9].includes(r.i)&&!r.done;
 const pending=r=>r.log.at(-1)?.kind==='reply';
 const normal=r=>!r.done&&(r.m===0||r.m===3)&&!r.note;
 const needs=r=>normal(r)&&r.tips&&wcTokens(r.text).split(' ').length<6;
 const byKey=k=>records.find(x=>x.key===k);
 const latest=n=>records.find(r=>r.n===n);
 const studentLink=document.createElement('button');studentLink.className='tour-btn';studentLink.type='button';
 tour.querySelector('[data-teacher-view]').before(studentLink);
 const unread=()=>records.filter(r=>!r.n&&r.new);
 function badge(){studentLink.textContent=unread().length?'New teacher feedback ('+unread().length+')':'Writing & feedback'}
 function seed(){
  add(0,2,'I tried a zigzag fold. I wonder if taller folds would help.',{note:true,asked:true});
  const r=add(0,0,'I folded the paper. It held 8 coins instead of 2.',{done:true,new:true});
  r.log.push({kind:'teacher',text:'You compared both tests. How could you make sure the next test is fair?',at:now()});
  add(1,1,'it worked');add(2,5,'Eight minus two equals six. My bridge held six more coins.');
  add(3,8,'Can you help me measure the gap between the books?',{help:true});
  add(4,3,'I noticed that the flat paper sagged after two coins.');
  add(5,7,'I think paper is best because you can fold it.');
  const f=add(6,0,'My bridge fell.',{done:true});
  f.log.push({kind:'teacher',text:'What did you try next?',at:now()},{kind:'reply',text:'I taped the two sides together.',at:now()});
  add(7,0,'I changed the supports because one end kept slipping.');
  badge()
 }
 seed();
 function sync(){
  const {items,notes}=read();
  for(const x of [...items].reverse())if(!seen.has(x)){
   seen.add(x);if(!x.example&&!x.fromFeedback)add(0,x.type==='Reflection'?3:x.projectUrl?12:4,x.type==='Reflection'?x.detail:x.title,{media:x.demoMediaUrl,video:x.type==='Video'})
  }
  for(const x of [...notes].reverse())if(!seen.has(x)){
   seen.add(x);if(!x.activity?.startsWith('Example'))add(0,x.attempts||x.activity?8:9,x.text||x.mood||'Check-in',{source:x,help:true})
  }
  for(const r of records)if(r.source)for(const x of r.source.replies)if(!seen.has(x)){
   seen.add(x);r.log.push({kind:'teacher',text:x.text,at:now()});r.done=true;r.help=false;r.new=true
  }
  badge()
 }
 function target(){
  const prior=n=>rotation.findLast(x=>x.n===n)?.day||0;
  const eligible=names.map((_,n)=>n).filter(n=>records.some(r=>r.n===n&&normal(r))&&!rotation.some(x=>x.n===n&&x.day===day));
  const left=Math.max(0,goal-rotation.filter(x=>x.day===day).length);
  return eligible.sort((a,b)=>prior(a)-prior(b)||a-b).slice(0,left).map(n=>records.find(r=>r.n===n&&normal(r)))
 }
 const filters=()=>({'All work':records,'Today’s turn':target(),'Help first':records.filter(help),'Student replies':records.filter(pending),'Check in':records.filter(needs),'BOB coached':records.filter(r=>r.log.some(x=>x.kind==='bob')),'Awaiting approval':records.filter(r=>r.m===3&&!r.done),'Teacher only':records.filter(r=>r.m===2&&!r.done),'Notebook':records.filter(r=>r.i===2||r.i===10),'Reviewed':records.filter(r=>r.done)});
 const role=()=>['queue','settings'].includes(tab);
 const box=(kind,title,t)=>'<div class="note '+kind+'"><h3>'+esc(title)+'</h3><p>'+esc(t)+'</p></div>';
 function thread(r){
  return (r.media?(r.video?'<video controls src="'+esc(r.media)+'"></video>':'<img alt="Student evidence" src="'+esc(r.media)+'">'):'')+
   r.log.map(x=>'<div class="note '+x.kind+'"><h3>'+({bob:'BOB’s coaching',teacher:'Teacher feedback',reply:role()?'Student reply':'My response'})[x.kind]+' · '+x.at+'</h3>'+(x.text?'<p>'+esc(x.text)+'</p>':'')+(x.audio?'<audio controls src="'+x.audio+'"></audio>':'')+'</div>').join('')
 }
 function list(rows){
  return rows.map(r=>'<button class="'+(selected===r.key?'active':'')+'" data-a="pick" data-v="'+r.key+'"><small>'+esc(role()?names[r.n]:'Day '+r.day+' · '+r.at)+'</small>'+esc(r.title)+'<small>'+esc(help(r)?'Help requested':pending(r)?'Student reply':r.new&&!role()?'New teacher feedback':r.done?'Teacher responded':r.m===3?'Waiting for approval':r.note?'Saved page':r.m===4?'Completed':'Submitted')+'</small></button>').join('')||'<p>No work in this view.</p>'
 }

const quick=['I like how you explained your thinking.','What evidence supports your answer?','Can you tell me more about your improvement?','What would you try differently?','Let’s talk about this next class.','You’re ready for your next challenge!'];
const examples=['my bridge was stronger','The folded paper held eight coins.','I changed my design.','I tested it.','Folded paper bridge after eight coins','I got six.','The robot crossed the bridge.','I think paper is best.','How do I make the supports stand up?','Can we talk after class?','I added paper supports.','I drew the base.','I made a pixel bridge.'];
const examplesFor=i=>i===0?'Continue with BOB':'Check my writing';
const canCoach=c=>[0,1].includes(c.m);
const privateTask=i=>[8,9].includes(i);
function write(){
 const c=tasks[id],d=drafts[id]??'',last=records.find(r=>!r.n&&r.i===id),advice=review&&(!c.optional||asked)&&canCoach(c)&&d.trim()?coach(d,c,last?.text):[];
 return '<div class="grid"><aside>'+tasks.map((t,i)=>'<button data-a="task" data-v="'+i+'" class="'+(i===id?'active':'')+'"><small>'+esc(t.area)+'</small>'+esc(t.title)+'</button>').join('')+'</aside><article><div class="flex spread"><span class="tag">'+esc(c.area)+'</span><small>'+esc(privateTask(id)?'Teacher only':c.optional?'Optional coaching':modes[c.m])+'</small></div><h2>'+esc(c.title)+'</h2><p>'+esc(c.prompt)+'</p>'+
 (id===10?btn('copy','Use my latest Notebook page'):'')+
 '<label>My '+(privateTask(id)?'message':'writing')+'<textarea class="paper" id="draft" rows="4" maxlength="2500" placeholder="Start here…">'+esc(d)+'</textarea></label><div class="tools">'+btn('example','Try a sample')+btn('speak','Read aloud')+btn('stop','Stop')+btn('dictate','Speak my answer')+'</div><small id="voice" role="status"></small>'+
 (privateTask(id)?box('teacher','For your teacher','BOB won’t evaluate this message. In practice, only the sample teacher receives it.'):id===2?'<p>Your teacher can see saved pages. Turn in a page separately to add it to your evidence.</p>':'')+
 (advice.length?box('','BOB’s coaching',advice.slice(0,3).join('\n'))+(id===0?'<label>What detail from your test supports your answer?<textarea id="more" rows="2" maxlength="500">'+esc(versions[id]||'')+'</textarea></label>':''):'')+
 '<div class="tools">'+(review?btn('edit','Go back and improve')+btn('submit',id===2?'Save page':privateTask(id)?'Send to teacher':'Yes, I’m ready to turn it in','go'):
 (canCoach(c)?btn('review',examplesFor(id),'go'):'')+btn('ready',id===2?'Save page':privateTask(id)?'Send to teacher':'Turn in',canCoach(c)?'':'go'))+'</div>'+
 (review?'<small>Check your work before you confirm. You can still make changes.</small>':'')+
 (last?'<div class="flex spread"><small>Previous work · '+esc(last.at)+'</small>'+btn('history','See feedback','',last.key)+'</div>':'')+'</article></div>'
}
function detail(r){
 if(!r)return '<article>Select a submission to read it.</article>';
 const teacherView=role(),draft=r.tips?.slice(0,2).join(' ')||'';
 return '<article><div class="flex spread"><span class="tag">'+esc(teacherView?names[r.n]:'My work')+' · Day '+r.day+' · '+r.at+'</span><small>'+esc(modes[r.m])+'</small></div><h2>'+esc(r.title)+'</h2><p>'+esc(r.prompt)+'</p>'+box('muted',teacherView?'Student work':'What I wrote',r.text)+
 (r.more?box('muted','Supporting detail',r.more):'')+thread(r)+
 (teacherView?
 ((r.tips&&r.m===3&&!r.done)?box('warn','BOB’s draft · Only you can see this',draft):'')+
 (needs(r)?'<small>Short response · Check whether this student needs support.</small>':'')+
 '<h3>Teacher feedback</h3><div class="tools">'+(draft?btn('suggest','Use BOB’s draft','gold'):'')+btn('blank','Write my own')+'</div><details><summary>Quick comments</summary><div class="tools">'+quick.map((t,i)=>btn('quick',t,'',i)).join('')+'</div></details>'+
 '<label>Edit before sending<textarea rows="3" id="comment" maxlength="1500">'+esc(comments[r.key]??(r.m===3&&!r.done?draft:''))+'</textarea></label>'+
 (clips[r.key]?'<audio controls src="'+clips[r.key]+'"></audio>'+btn('discard','Remove recording'):'')+
 '<div class="tools">'+btn('record','Record voice reply')+btn('send',r.m===3&&!r.done?'Approve & send':'Send feedback','go')+'</div><p id="voice" role="status"></p>'+
 (r.log.some(x=>x.kind==='teacher')?'<small>'+(r.new?'Waiting for student to open':'Opened by student')+'</small>':''):
 '<div class="tools">'+(r.new?btn('read','Mark feedback read','nav'):'')+(!privateTask(r.i)?btn('revise','Revise my work'):'')+(r.i===2?btn('turnpage','Turn in this page','go'):'')+(!help(r)?btn('help','Ask my teacher for help'):'')+'</div>'+
 (r.log.some(x=>x.kind==='teacher')?'<label>My response<textarea rows="2" id="reply" maxlength="900">'+esc(replies[r.key]||'')+'</textarea></label>'+btn('reply','Reply to teacher','purple'):'<p>Saved. Teacher comments will appear here.</p>'))+'</article>'
}
function queue(){
 const fs=filters(),rows=fs[filter].filter(r=>!focusName||r.n===focusName-1);
 if(!rows.some(r=>r.key===selected))selected=rows[0]?.key??-1;
 return '<div class="stats">'+Object.keys(fs).slice(1,6).map(x=>'<button data-a="filter" data-v="'+esc(x)+'" aria-pressed="'+(x===filter)+'"><b>'+new Set(fs[x].map(r=>r.n)).size+'</b>'+x+'</button>').join('')+'</div><div class="grid"><div class="stack"><label>Review queue<select id="filter">'+opts(Object.keys(fs),Object.keys(fs).indexOf(filter))+'</select></label><label>Student<select id="who">'+opts(['All students',...names],focusName)+'</select></label><aside>'+list(rows)+'</aside></div>'+detail(byKey(selected))+'</div>'
}
function settings(){
 const c=tasks[setting];
 return '<div class="grid"><div class="stack"><article><h3>Daily teacher rotation</h3><label>Students per class<select id="goal">'+opts(['2','3','5','Everyone','Custom'],[2,3,5,8].includes(goal)?[2,3,5,8].indexOf(goal):4)+'</select></label><label>Daily goal<input id="count" type="number" min="1" max="8" value="'+goal+'"></label><p>Day '+day+' · '+rotation.filter(x=>x.day===day).length+' reviewed</p><p>Students waiting longest go first. Help requests and replies have their own queues.</p>'+btn('day','Try the next day')+'</article>'+btn('new','Add assignment','nav')+'</div><article><h2>Feedback settings</h2><label>Assignment<select id="setting">'+opts(tasks.map((_,i)=>label(i)),setting)+'</select></label>'+
 (privateTask(setting)?box('teacher','Teacher only','Help and personal messages always go directly to the teacher.'):
 '<label>Who gives feedback?<select id="mode">'+opts(modes,c.m)+'</select></label><p>'+['BOB coaches immediately. Include this in the teacher rotation.','BOB coaches automatically. No routine teacher review.','Only the teacher responds.','Only the teacher sees the suggestion until they approve it.','Confirm submission without coaching.'][c.m]+'</p>'+
 '<label>Assignment title<input id="title" value="'+esc(c.title)+'" maxlength="90"></label><label>Directions<textarea id="prompt">'+esc(c.prompt)+'</textarea></label><div class="flex"><label>Grade<select id="grade">'+opts(Object.keys(wcGrades),Object.keys(wcGrades).indexOf(c.grade))+'</select></label><label>Writing type<select id="genre">'+opts(genres,genres.indexOf(c.genre))+'</select></label></div>'+
 '<label>Suggested sentences<input type="number" id="min" min="1" max="12" value="'+c.min+'"></label><label>Vocabulary · separate with commas<input id="terms" value="'+esc(c.terms)+'"></label><label>Rubric rules · one per line<textarea id="rules" placeholder="because => Explain why the result changed.">'+esc(c.rules)+'</textarea></label><small>Use a phrase, then => and a tip to show if that phrase is missing. These checks cannot verify accuracy.</small><details><summary>Writing checks</summary>'+Object.entries(wcChecks).map(([k,v])=>'<label><input type="checkbox" data-check="'+k+'" '+(c.on.includes(k)?'checked':'')+'> '+esc(v)+'</label>').join('')+'</details><small>Changes apply immediately to new work in this tab. Grade and writing type reset the suggested checks.</small>')+'</article></div>'
}
function draw(message=''){
 const teach=role(),mine=records.filter(r=>!r.n);
 if(tab==='history'&&!mine.some(x=>x.key===selected))selected=mine[0]?.key;
 ui.innerHTML='<style>'+css+'</style><header><div class="wrap"><div class="flex spread"><div class="flex"><img alt="" src="./assets/images/thinkery-bob.svg#idle"><div><small>BOBISCOOL · '+(teach?'TEACHER':'SAMPLE BOB')+'</small><h1>'+(teach?'BOB’s Feedback Assistant':'My writing & feedback')+'</h1></div></div><div class="tools">'+btn('switch',teach?'View as student':'View as teacher','gold')+btn('close',teach?'Teacher dashboard':'Student dashboard')+'</div></div><nav>'+ (teach?[['queue','Today’s feedback'],['settings','Feedback settings']]:[['write','Write'],['history','My feedback'+(unread().length?' ('+unread().length+')':'')]]).map(([v,t])=>btn('tab',t,'',v,'aria-pressed="'+(tab===v)+'"')).join('')+'</nav></div></header><main><div class="flex spread"><small>Practice only · Use sample work. Reload to reset.</small><small>'+(teach?'Bridge Class · Day '+day+' · Counts show students':'Bridge Class · Grade 4')+'</small></div><div role="status" id="status" style="margin:10px 0">'+(message?box('warn','',message):'')+'</div>'+
 (tab==='write'?write():tab==='settings'?settings():tab==='queue'?queue():'<div class="grid"><aside>'+list(mine)+'</aside>'+detail(byKey(selected))+'</div>')+'</main>';
 badge()
}

function quiet(){window.speechSynthesis?.cancel();dictation?.abort();dictation=null}
function warn(t){const el=q('#voice')||q('#status');el.textContent=t;el.scrollIntoView({block:'nearest'})}
function audioEnd(){stream?.getTracks().forEach(t=>t.stop());stream=null;rec=null;stopping=false;requesting=false}
async function record(r,b){
 if(rec){if(rec.state==='recording'){stopping=true;rec.stop()}return}
 if(requesting)return;
 requesting=true;
 try{
  warn('Allow microphone access to record. Stops after 60 seconds.');
  stream=await navigator.mediaDevices.getUserMedia({audio:true});
  if(!dialog.open){stream?.getTracks().forEach(t=>t.stop());audioEnd();return}
  const recorder=rec=new MediaRecorder(stream),parts=[];
  rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
  rec.onstop=()=>{
   if(parts.length){if(clips[r.key])URL.revokeObjectURL(clips[r.key]);clips[r.key]=URL.createObjectURL(new Blob(parts,{type:recorder.mimeType}))}
   audioEnd();draw(parts.length?'Play the recording before sending.':'No audio captured. Please try again.')
  };
  rec.onerror=()=>{audioEnd();warn('Could not record. You can type a reply.')};
  rec.start();b.textContent='Stop recording';warn('Recording · Stop before switching views.');
  setTimeout(()=>{if(rec===recorder&&rec.state==='recording')rec.stop()},60000)
 }catch{audioEnd();warn('Microphone unavailable. You can type a reply.')}
}
const busy=()=>rec||requesting||stopping;
ui.addEventListener("input",e=>{
 const {id:k,value:v}=e.target;
 if(k==='draft')drafts[id]=v;
 if(k==='more')versions[id]=v;
 if(k==='comment')comments[selected]=v;
 if(k==='reply')replies[selected]=v;
 if(['title','prompt','terms','rules'].includes(k))tasks[setting][k]=v;
 if(k==='min')tasks[setting].min=Math.min(12,Math.max(1,+v||1));
 if(k==='count')goal=Math.min(8,Math.max(1,Math.round(+v)||1))
});
ui.addEventListener("change",e=>{
 const k=e.target.id,v=+e.target.value,c=tasks[setting];
 if(busy()){warn('Stop recording first.');return}
 if(k==='filter')filter=Object.keys(filters())[v];
 else if(k==='who')focusName=v;
 else if(k==='setting')setting=v;
 else if(k==='goal'){if(v===4){q('#count').focus();q('#count').select();return}goal=[2,3,5,8][v]}
 else if(k==='grade'||k==='genre'){
  const g=wcPreset(k==='grade'?Object.keys(wcGrades)[v]:c.grade,k==='genre'?genres[v]:c.genre);
  Object.assign(c,{grade:g.grade,genre:g.genre,min:g.min,on:g.on})
 }else if(k==='mode')c.m=v;
 else if(e.target.dataset.check){const x=e.target.dataset.check;c.on=e.target.checked?[...c.on,x]:c.on.filter(y=>y!==x);return}
 else return;
 draw()
});
function openTeacher(key){
 tab='queue';filter='All work';focusName=0;selected=key??records[0].key
}
function openStudent(){
 const r=unread()[0]||records.find(x=>!x.n);
 tab='history';selected=r.key
}
function close(){quiet();dialog.close()}
function open(t){
 sync();if(t==='teacher')openTeacher();else if(t==='history')openStudent();else tab='write';
 draw();if(!dialog.open)dialog.showModal();dialog.scrollTop=0
}
dialog.oncancel=e=>{if(busy())e.preventDefault();else quiet()};
dialog.onclose=quiet;
ui.addEventListener("click",async e=>{
 const b=e.target.closest('[data-a]');if(!b)return;
 const a=b.dataset.a,v=b.dataset.v,r=byKey(selected),c=tasks[id],d=(drafts[id]||'').trim();
 if(busy()&&a!=='record'){warn('Finish recording first.');return}
 quiet();let msg='',focus='',top=false;
 switch(a){
 case 'switch':
  if(role())openStudent();else openTeacher(tab==='history'?selected:undefined);top=true;break;
 case 'close':{const teach=role();close();if(teach)teacher();else show('inventors-workshop');return}
 case 'tab':tab=v;if(tab==='history')openStudent();if(tab==='queue')openTeacher();break;
 case 'task':id=+v;review=false;focus='#draft';break;
 case 'pick':selected=+v;focus='article';break;
 case 'filter':filter=v;focusName=0;selected=-1;break;
 case 'new':tasks.push(make(['Writing Prompts','New writing task','Describe your work.',5,0]));setting=tasks.length-1;focus='#title';break;
 case 'day':day++;openTeacher();filter='Today’s turn';msg='Day '+day+' · New review list';break;
 case 'example':drafts[id]=examples[id]||'I tested my design.';review=false;break;
 case 'copy':drafts[id]=records.find(x=>!x.n&&x.i===2)?.text||'';break;
 case 'speak':{
  if(!window.speechSynthesis){warn('Read aloud is unavailable in this browser.');return}
  const u=new SpeechSynthesisUtterance(d||c.prompt);u.rate=.9;
  window.speechSynthesis.speak(u);return}
 case 'stop':return;
 case 'dictate':{
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){warn('Dictation is unavailable. Try Chromebook dictation.');return}
  const field=q('#draft'),s=dictation=new SR();s.lang='en-US';
  s.onresult=e=>{if(s!==dictation)return;field.value=(field.value+' '+e.results[0][0].transcript).trim().slice(0,2500);drafts[id]=field.value;warn('Check the words before turning in.')};
  s.onerror=()=>{if(s===dictation)warn('Dictation stopped. You can type instead.')};
  try{s.start();warn('Listening…')}catch{warn('Dictation is unavailable.')}return}
 case 'review':case 'ready':
  if(!d){warn('Write something first.');return}
  asked=a==='review';review=true;focus='.tools:last-of-type';break;
 case 'edit':review=false;focus='#draft';break;
 case 'submit':{
  if(!d){warn('Write something first.');return}
  const more=(versions[id]||'').trim();
  const entry=add(0,id,d,{more,asked:asked&&canCoach(c),note:id===2,help:privateTask(id)});
  if(id===0)save(d+(more?'\n'+more:''));
  if(id===10||id===3||id===4){entry.evidence=true;vaultDemo.addWriting(c.title,d)}
  if(privateTask(id)){
   entry.source={text:d,at:Date.now(),activity:c.title,replies:[]};seen.add(entry.source);read().notes.unshift(entry.source)
  }
  selected=entry.key;tab='history';drafts[id]='';versions[id]='';review=false;top=true;
  msg=id===2?'Page saved. Your teacher can see it.':entry.evidence?'Submitted to the practice evidence list.':privateTask(id)?'Sent to your sample teacher.':'Turned in. Your sample teacher can see your work.';break}
 case 'history':tab='history';selected=+v;break;
 case 'read':r.new=false;msg='Feedback marked as read.';break;
 case 'help':r.help=true;msg='Added to your teacher’s help list.';break;
 case 'reply':
  if(!replies[r.key]?.trim()){warn('Write your response first.');return}
  r.new=false;r.log.push({kind:'reply',text:replies[r.key].trim(),at:now()});replies[r.key]='';msg='Your teacher received your response.';break;
 case 'turnpage':case 'revise':id=a==='turnpage'?10:r.i;drafts[id]=r.text;versions[id]=r.more||'';review=false;tab='write';focus='#draft';break;
 case 'quick':case 'blank':case 'suggest':{
  const field=q('#comment');field.value=comments[r.key]=a==='quick'?quick[+v]:a==='suggest'?r.tips.slice(0,2).join(' '):'';field.focus();return}
 case 'record':return record(r,b);
 case 'discard':URL.revokeObjectURL(clips[r.key]);delete clips[r.key];break;
 case 'send':{
  const text=q('#comment').value.trim(),audio=clips[r.key];if(!text&&!audio){warn('Write or record a comment first.');return}
  if(normal(r)&&!rotation.some(x=>x.n===r.n&&x.day===day))rotation.push({day,n:r.n});
  r.log.push({kind:'teacher',text,audio,at:now()});
  if(r.source&&text){const reply={at:Date.now(),text};seen.add(reply);r.source.replies.push(reply)}
  r.new=true;r.done=true;r.help=false;delete comments[r.key];delete clips[r.key];
  msg='Feedback sent to '+names[r.n]+'. '+(!r.n?'Choose View as student to read it.':'Switching to student shows Sample Bob only.');
  break}
 default:return
 }
 draw(msg);if(top)dialog.scrollTop=0;
 if(focus){const el=q(focus);if(el){if(el.tagName==='ARTICLE')el.tabIndex=-1;el.focus({preventScroll:true});el.scrollIntoView({block:'nearest'})}}
});
studentLink.onclick=()=>open(unread().length?'history':'student');
form.querySelector('button.tour-btn:last-of-type').textContent='Continue with BOB';
form.onsubmit=e=>{e.preventDefault();id=0;drafts[0]=form.querySelector('#weekly-reflection-response').value;review=true;open('student')};
const go=document.createElement('button');go.type='button';go.className='tour-btn';go.textContent='Write in my Notebook';go.onclick=()=>{id=2;review=false;open('student')};tour.querySelector('[data-screen="lookbook"] .tour-box').append(go);
return {open,sync,records,seen}
}

