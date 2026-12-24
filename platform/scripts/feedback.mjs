import {messageTargets,destinations,actionButtons} from './message-actions.mjs';
import {chromVoice4} from './thinkery-guide.mjs';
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
// Original coaching prompts. Ohio science content and NGSS engineering are separate sources.
const science={
3:[
 ['Earth resources','3.ESS.1–3','soil|rock|sand|water|resource','Which resource did you use? Label it and tell how its properties helped.','What could you reuse so you need less of this resource?'],
 ['Inherited traits','3.LS.1–2','trait|offspring|parent|fur|beak','Point to one trait shared by a parent and its young.','How might a difference help one animal survive?'],
 ['Matter and states','3.PS.1–2','solid|liquid|gas|shape|volume','What is a solid or a liquid in your picture? How do you know?','What would happen to its shape in a different container?'],
 ['Forms of energy','3.PS.3','light|heat|sound|magnet|electric','Where did you notice light, sound, heat or another kind of energy?','Which observation helped you identify that kind of energy?']],
4:[
 ['Weathering and erosion','4.ESS.1–3','weather|erosion|erod|sediment|flow|deposit','Show where rock broke down or where water moved soil.','Which part changed in place, and which material moved?'],
 ['Habitats and fossils','4.LS.1–2','fossil|habitat|surviv|shelter|food','What clue tells you about the environment this organism lived in?','How could a change in that environment affect survival?'],
 ['Conservation of matter','4.PS.1','mass|weigh|gram|matter|scale','Where is all the material after it changed?','How could you compare the total mass before and after the change?'],
 ['Energy transfer','4.PS.2','electric|circuit|heat|light|sound|transfer|battery','Where did the energy start? Draw an arrow to show where it went.','What changed that helps you trace the energy?']],
5:[
 ['Sun, Earth and patterns','5.ESS.1–3','sun|orbit|shadow|rotat|axis|planet','Label Earth and the Sun. What pattern did you observe?','How could your model explain a change in shadows during one day?'],
 ['Food webs','5.LS.1–2','producer|consumer|decompos|food|energy|sun','Show one path that energy takes from sunlight through a food web.','What does the direction of each arrow tell us about energy?'],
 ['Forces and motion','5.PS.1','force|push|pull|mass|heavier|lighter','Show the direction of the push or pull. What happened to the motion?','How would you test a different mass while keeping the push the same?'],
 ['Light and sound','5.PS.2','light|reflect|refract|vibrat|pitch|sound','Trace the light path or mark the part making the vibration.','What changed when you adjusted just one part of your setup?']],
6:[
 ['Rocks, minerals and soil','6.ESS.1–5','mineral|soil|rock|grain|texture|hardness','Which property could you measure to identify this sample?','How does your evidence support that identification or use?'],
 ['Cells and living systems','6.LS.1–4','cell|tissue|organ|membrane|nucleus','Label a structure and explain its job in a living system.','How does that structure help the whole system function?'],
 ['Particles and changes of state','6.PS.1–2','particle|atom|motion|temperature|molecule','Draw particles before and after heating. Use arrows to show motion.','What changed about particle motion or spacing? What stayed the same?'],
 ['Kinetic and potential energy','6.PS.3','kinetic|potential|height|speed|motion','Mark two positions. Where is the object moving fastest?','How do position and motion relate to the energy at each point?'],
 ['Speed and direction','6.PS.4','speed|direction|time|distance|second|meter','Label the distance, elapsed time and direction.','How do the measurements support your comparison of speeds?']]
};
function bank(g){
 const ms=g===6,code=ms?'MS-ETS1-':'3–5-ETS1-';
 return [['Writing only','','','',''],
 ['Design goals and limits',code+'1','goal|limit|must|material|cost|time','What must your design do? Name one limit you had to work with.',ms?'Which constraint affected your design most? What did you trade off?':'Which part helps you meet that goal?'],
 ['Compare designs',code+'2','both|more|less|better|instead|compared|than','Show two ideas. How did each meet the goal?',ms?'Which criteria did you use to compare both designs systematically?':'What result makes you choose one idea over the other?'],
 ['Fair tests and redesign',code+'3','\\d|measur|held|weigh|count|record|second|trial',ms?'What did the test data show about each design?':'What did you measure or count in each test?',ms?'Which parts of the two designs would you combine based on those results?':'What did you keep the same to make the test fair?'],
 ...(ms?[['Model and improve',code+'4','model|trial|version|data','Which part of your model could you change and test again?','How did the data guide your next version?']]:[]),
 ...(science[g]||[])]
}
function contentTip(c,t){
 const row=bank(c.level)[c.topic];
 if(!row?.[1])return '';
 const clue=new RegExp(row[2],'i').test(t);
 return row[clue?4:3]
}
function activeTopic(c){const x=bank(c.level)[c.topic];return x?.[1]?x[1]+' · '+x[0]:''}
function topicPicker(c,opts){
 const options=bank(c.level);
 return '<div class="note teacher"><h3>Science & engineering</h3><label>Content grade<select id="level">'+opts(['Grade 3','Grade 4','Grade 5','Grade 6'],c.level-3)+'</select></label><label>Focus for this assignment<select id="topic">'+opts(options.map(row=>row[0]+(row[1]?' · '+row[1]:'')),c.topic)+'</select></label>'+
 (c.topic?'<p>'+esc(options[c.topic][3])+'</p><p>Follow-up · '+esc(options[c.topic][4])+'</p>':'')+
 '<small>BOB uses clues in the writing to choose a question. You decide whether the science is correct.</small><details><summary>Sources</summary><p><a href="https://education.ohio.gov/Topics/Learning-in-Ohio/Science/Ohios-Learning-Standards-and-MC" target="_blank" rel="noopener">Ohio science standards</a></p><p>Additional engineering guidance from NGSS · <a href="https://www.nextgenscience.org/dci-arrangement/3-5-ets1-engineering-design" target="_blank" rel="noopener">Grades 3–5</a> and <a href="https://www.nextgenscience.org/dci-arrangement/ms-ets1-engineering-design" target="_blank" rel="noopener">Middle school</a>.</p></details></div>'
}

const make=([area,title,prompt,g,m])=>({...wcPreset('3–4',genres[g]),area,title,prompt,m,level:4,topic:title==='Bridge Challenge'||title==='Explain your results'?3:0,rules:'',optional:area==='Notebook'&&title==='My engineering notes',...(area==='Media labels'?{min:1,on:['caps','words']}: {})});
const coach=(text,c,prior,extra="")=>{
 const a=wcEvaluate(text,c,prior),hits=a.results.filter(x=>x.yes),tips=a.results.filter(x=>!x.yes);
 for(const line of c.rules.split('\n').reverse()){
 const [phrase,tip]=line.split('=>').map(x=>x.trim());
 if(phrase&&tip&&!(' '+wcTokens(text)+' ').includes(' '+wcTokens(phrase)+' '))tips.unshift({text:tip})}
 const authored=wcPairs(c.misconceptions||'').find(([phrase])=>wcTokens(phrase)&&(' '+wcTokens(text+' '+extra)+' ').includes(' '+wcTokens(phrase)+' '))?.[1];
 const praise=hits.find(x=>['proof','reason','focus','details','words','revision'].includes(x.key))||hits[0];
 return [...new Set([authored,contentTip(c,text+' '+extra),praise?.text||'You have '+a.words+' words so far.',tips[0]?.text||wcGenres[c.genre][1],tips[1]?.text].filter(Boolean))]
};
// Only student-visible authored text and explicit headings enter the reader.
export function readSections(r){
 const parts=[];
 const put=(key,label,body)=>{if(body?.trim())parts.push({key,label,body:body.trim()})};
 put('title','',r.activityTitle);
 put('work','What I wrote',r.text);
 put('caption','What my drawing shows',r.art?.caption);
 put('detail','Supporting detail',r.more);
 for(const [i,x] of r.log.entries()){
  if(x.kind==='bob'||x.kind==='teacher')put('note'+i,x.kind==='bob'?'BOB’s coaching':'Teacher feedback',x.text)
 }
 return parts
}
function professor(){
 return `<svg class="professor" viewBox="0 0 200 191" role="img" aria-label="Professor BOB in a scholar’s cap and bow tie">
 <defs><clipPath id="bust"><circle cx="100" cy="107" r="82"/></clipPath>
 <linearGradient id="cap" x2="0" y2="1"><stop stop-color="#33577a"/><stop offset="1" stop-color="#071d36"/></linearGradient></defs>
 <circle cx="100" cy="107" r="82" fill="#fcf2ca" stroke="#e4b453" stroke-width="4"/>
 <g clip-path="url(#bust)">
 <image x="-41" y="18" width="266" height="258" href="./assets/images/whiteboard-bob.webp"/>
 <g stroke="#621c2b" stroke-width="2" fill="#b33443"><path d="M100 108L82 100Q77 110 82 119L100 112 118 119Q122 110 118 100Z"/><rect x="95" y="104" width="10" height="12" rx="3" fill="#e05450"/></g>
 <path d="M25 149Q61 135 100 154Q139 135 175 149L168 197H32Z" fill="#763b23" stroke="#552617" stroke-width="3"/>
 <path d="M29 145Q63 134 100 151Q137 134 171 145L164 182Q130 172 100 189Q70 172 36 182Z" fill="#fffdf1" stroke="#b9813e" stroke-width="3"/>
 <path d="M100 151V188M43 155Q67 149 91 161M46 164Q67 159 91 170M157 155Q133 149 109 161M154 164Q133 159 109 170" fill="none" stroke="#ad884f" stroke-width="2"/>
 </g>
 <g fill="url(#cap)" stroke="#061e31" stroke-width="2"><path d="M63 26L65 53Q100 40 135 53L137 26Z"/><path d="M19 24L100 3L181 24L100 45Z"/></g>
 <path d="M100 24L166 33V72" fill="none" stroke="#da972a" stroke-width="4"/><g fill="#ffcc52" stroke="#8e5f16"><ellipse cx="100" cy="23" rx="7" ry="4"/><path d="M165 68L158 91Q166 95 174 91L167 68Z"/><circle cx="166" cy="69" r="5"/></g>
 </svg>`
}
const profCss=`
.reader{background:#113954;color:#fff;border:2px solid #1f5369;display:flex;align-items:center;gap:14px;padding:12px;border-radius:16px;position:sticky;top:4px;z-index:2;box-shadow:0 3px 9px #10304326}
.professor{width:114px;flex:none}
.reader h3{color:#ffdd93;font:700 21px Georgia,serif}
.reader small{color:#e5f6ff;display:block;margin:5px 0}
.reader .tools{gap:6px}.reader button{color:#102c44;padding:8px 11px}
.reader .tools button:disabled{opacity:.7}
.track{scroll-margin:195px 0 25px}
.track.now{outline:3px solid #e5a327;outline-offset:3px;border-radius:9px}
@media(max-width:620px){.reader{padding:8px;gap:8px}.professor{width:68px}.reader h3{font-size:17px}.reader button{font-size:13px;min-height:35px;padding:6px}.reader small{font-size:12px}.track{scroll-margin-top:224px}}
@media(max-height:480px){.reader{position:static}.track{scroll-margin-top:12px}}
`;


const css=`
.sketch{padding:14px;background:#eff6f6;border:1px solid #98bcb8;border-radius:14px}
.sheet{display:block;width:100%;background:white;outline:1px solid #9ab0ba;border-radius:8px;aspect-ratio:720/350}
#pad{touch-action:none;cursor:crosshair;user-select:none;background:radial-gradient(#dee8ea 1px,transparent 1.5px) 0 0/18px 18px,white}
#arttools .tools{gap:5px}#arttools button{padding:8px}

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
 let reading=null,previewParts=[];
function readerBar(){
 return '<section class="reader">'+professor()+'<div><h3>Professor BOB</h3><small id="reading-status" role="status">Listen to your work and feedback.</small><div class="tools">'+btn('readwork','▶ Read to me','gold')+btn('readpause','Pause','','','disabled')+btn('readend','Stop','','','disabled')+'</div></div></section>'
}
function controls(message){
 const info=q('#reading-status');if(!info)return;
 info.textContent=message;
 const pa=q('[data-a="readpause"]');
 pa.disabled=!reading;pa.textContent=reading?.paused?'Resume':'Pause';
 q('[data-a="readend"]').disabled=!reading;
 q('[data-a="readwork"]').textContent=reading?'↻ Restart':'▶ Read to me'
}
function clearReader(message){
 reading=null;
 q('.track.now')?.classList?.remove('now');
 if(message)controls(message);
}
function playPart(s){
 if(reading!==s||s.paused)return;
 if(s.index===s.queue.length){clearReader('Finished reading.');return}
 const part=s.queue[s.index],synth=window.speechSynthesis;
 const u=new SpeechSynthesisUtterance(part.speech);
 u.lang='en-US';u.rate=.9;
 const voice=chromVoice4(synth.getVoices());if(voice)u.voice=voice;
 s.current=u;
 u.onstart=()=>{
  if(reading!==s||s.current!==u)return;
  q('.track.now')?.classList.remove('now');
  const block=q('[data-track="'+part.key+'"]');
  if(block){block.classList.add('now');const rect=block.getBoundingClientRect();if(rect.top<q('.reader').getBoundingClientRect().bottom||rect.bottom>innerHeight-20)block.scrollIntoView({block:'start'})}
  controls('Reading · '+(part.label||'Title'));
 };
 u.onend=()=>{if(reading===s&&s.current===u){s.index++;playPart(s)}};
 u.onerror=()=>{if(reading===s&&s.current===u)clearReader('Unable to read aloud. Check the voice settings and try again.')};
 synth.speak(u)
}
function startReader(parts){
 quiet();ui.querySelectorAll?.('audio,video').forEach(m=>m.pause());
 if(!window.speechSynthesis||!window.SpeechSynthesisUtterance){controls('Read aloud isn’t available here. Try Chrome.');return}
 const queue=[];
 for(const p of parts){
  const words=((p.label?p.label+'. ':'')+p.body).replace(/\bBOB\b/g,'Bob').trim().split(/\s+/);
  let line='';
  for(const word of words){
   if(line&&(line.length+word.length>148||line.length>78&&/[.?!]$/.test(line))){queue.push({...p,speech:line});line=''}
   line+=(line?' ':'')+word
  }
  if(line)queue.push({...p,speech:line})
 }
 reading={queue,index:0,paused:false};controls('Getting ready to read…');playPart(reading)
}
function toggleReader(){
 const s=reading;if(!s)return;
 s.paused=!s.paused;
 if(s.paused){s.current=null;window.speechSynthesis.cancel();controls('Paused.')}
 else {controls('Resuming…');playPart(s)}
}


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
  const r={key:records.length,n,i,text,m:c.m,title:label(i),activityTitle:c.title,prompt:c.prompt,day,at:now(),log:[],...extra};
  if(![8,9].includes(i)&&[0,1,3].includes(c.m)&&(!c.optional||extra.asked)){
   r.focus=activeTopic(c);r.tips=coach(text,c,prior?.text,[extra.more,extra.art?.caption].filter(Boolean).join(' '));if(c.m!==3)r.log.push({kind:'bob',text:r.tips.slice(0,2).join(' '),at:now()})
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
  r.log.push({kind:'teacher',text:'Open your Notebook and compare both tests. What did you keep the same?',at:now()});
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
 const box=(kind,title,t,key='')=>'<div '+(key?'data-track="'+key+'" ':'')+'class="'+(key?'track ':'')+'note '+kind+'"><h3>'+esc(title)+'</h3><p>'+esc(t)+'</p></div>';
 function thread(r){
  return (r.media?(r.video?'<video controls src="'+esc(r.media)+'"></video>':'<img alt="Student evidence" src="'+esc(r.media)+'">'):'')+
   r.log.map((x,i)=>'<div data-track="note'+i+'" class="track note '+x.kind+'"><h3>'+({bob:'BOB’s coaching',teacher:'Teacher feedback',reply:role()?'Student reply':'My response'})[x.kind]+' · '+x.at+'</h3>'+(x.text?'<p>'+esc(x.text)+'</p>':'')+(x.audio?'<audio controls src="'+x.audio+'"></audio>':'')+'</div>').join('')
 }
 function list(rows){
  return rows.map(r=>'<button class="'+(selected===r.key?'active':'')+'" data-a="pick" data-v="'+r.key+'"><small>'+esc(role()?names[r.n]:'Day '+r.day+' · '+r.at)+'</small>'+esc(r.title)+'<small>'+esc(help(r)?'Help requested':pending(r)?'Student reply':r.new&&!role()?'New teacher feedback':r.done?'Teacher responded':r.m===3?'Waiting for approval':r.note?'Saved page':r.m===4?'Completed':'Submitted')+'</small></button>').join('')||'<p>No work in this view.</p>'
 }

const art={},palette=['#14324b','#1769ae','#a63039','#187655','#873ba7','#bd5609'];
let drag=null;
const fresh=()=>({shapes:[],redo:[],ink:0,tool:'pen',caption:'',hand:false,label:'',open:true});
const hasInk=s=>s?.shapes.some(p=>p.points);
const labels=s=>s.shapes.filter(p=>p.name).map(p=>p.name);
function artChecks(s,text){
 if(!hasInk(s))return [];
 const names=labels(s),tips=[];
 if(!names.length&&!s.hand)tips.push('Label the important parts. Choose Label, type a name, then tap the drawing where it belongs.');
 const ref=/\b(drawing|drew|diagram|sketch|picture|illustration|arrow[s]?|label[s]?|model|image|figure)\b/i;
 const words=t=>wcTokens(t).split(' ').filter(Boolean);
 const linked=text.split(/[.!?\n]/).some(t=>words(t).length>=4&&
 ((ref.test(t)&&!/\b(i drew (a |my )?(picture|drawing)|this is my (drawing|picture)|i made a drawing)\s*$/i.test(t))||
 (names.some(n=>wcTokens(n).length>=3&&(' '+wcTokens(t)+' ').includes(' '+wcTokens(n)+' '))&&/\b(show\w*|because|helps?|holds?|held|keeps?|moves?|stops?|supports?|connects?|changes?|makes?|lets?|used|works?|goes|points?|did|represents?)\b/i.test(t))));
 if(!linked&&words(s.caption).length<3)tips.push('Tell what your drawing shows. Try “My drawing shows how '+(names[0]?'the '+names[0]:'___')+' helps ___.”');
 return tips
}
function graphic(p,i){
 if(p.name){
 const w=p.width;
 return '<g data-index="'+i+'" transform="translate('+p.x+' '+p.y+')" style="cursor:move"><rect width="'+w+'" height="34" rx="7" fill="#fff3c9" stroke="#845508" stroke-width="1.6"/><text x="9" y="24" font-family="system-ui" font-size="21" font-weight="bold" fill="#122f49" '+(w>260?'textLength="'+(w-18)+'" lengthAdjust="spacingAndGlyphs"':'')+'>'+esc(p.name)+'</text></g>'
 }
 return '<polyline stroke="'+p.color+'" points="'+p.points.join(' ')+'" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="4"/>'
}
function artImage(s,editing=false){
 return '<svg '+(editing?'id="pad" tabindex="0" aria-label="Drawing area"':'role="img" aria-label="'+esc(s.caption||'Student drawing')+'"')+' class="sheet" viewBox="0 0 720 350" xmlns="http://www.w3.org/2000/svg">'+s.shapes.map(graphic).join('')+'</svg>'
}
function savedDrawing(r){
 const s=r.art;if(!hasInk(s))return '';
 return '<section class="stack"><h3>'+ (role()?'Student drawing':'My drawing')+'</h3>'+artImage(s)+(labels(s).length?'<small>Labels · '+esc(labels(s).join(', '))+'</small>':s.hand?'<small>Student marked labels as handwritten</small>':'')+(s.caption?box('muted','What my drawing shows',s.caption,'caption'):'')+
 (role()&&r.artTips.length?box('warn','Check the drawing',r.artTips.join('\n')):'')+'</section>'
}
function artTools(s){
 return '<div class="tools">'+btn('pen','✎ Pen',s.tool==='pen'?'nav':'')+btn('label','＋ Label',s.tool==='label'?'gold':'')+btn('undo','Undo','','',s.shapes.length?'':'disabled')+btn('redo','Redo','','',s.redo.length?'':'disabled')+btn('hideart','Hide drawing')+'</div>'+
 (s.tool==='label'?'<div class="flex"><label>Label name<input id="tagtext" maxlength="26" placeholder="e.g. folded support" value="'+esc(s.label)+'"></label>'+btn('place','Place in center','gold')+'<small>Tap where the label goes or place it in the center. Drag it to move it.</small></div>':
 '<div class="tools">'+palette.map((color,i)=>'<button data-a="ink" data-v="'+i+'" aria-label="'+['Navy','Blue','Red','Green','Purple','Orange'][i]+'" aria-pressed="'+(i===s.ink)+'" style="border-radius:50%;width:36px;min-height:36px;padding:0;background:'+color+';color:white">'+(s.ink===i?'✓':'')+'</button>').join('')+'</div>')
}
function sketch(){
 const s=art[id];
 if(!s?.open)return btn('openart',hasInk(s)?'Edit drawing':'✎ Add a drawing','nav')+(hasInk(s)?'<div id="artstatus" role="status"></div>':'');
 return '<section class="stack sketch"><h3>Draw your idea</h3><p>Add labels and tell what your drawing shows.</p><div class="stack" id="arttools">'+artTools(s)+'</div>'+artImage(s,true)+
 '<label><input id="hand" type="checkbox" '+(s.hand?'checked':'')+'> I wrote labels by hand</label><label>What my drawing shows<textarea class="track" data-track="caption" id="caption" rows="2" maxlength="450" placeholder="My drawing shows how…">'+esc(s.caption)+'</textarea></label><div id="artstatus" aria-live="polite"></div></section>'
}
function remind(){
 const s=art[id],area=q('#artstatus');if(!area||!s)return;
 const tips=artChecks(s,(drafts[id]||'')+'\n'+(versions[id]||''));
 area.innerHTML=hasInk(s)?(tips.length?box('warn','Drawing check',tips.join('\n')):box('','✓ Drawing check','Check that your reader can find each part you described.')):''
}
function refreshPad(){
 const s=art[id];q('#pad').innerHTML=s.shapes.map(graphic).join('');q('#arttools').innerHTML=artTools(s);remind()
}
const clip=(v,max)=>Math.max(0,Math.min(v,max));
function place(x,y){
 const s=art[id],name=s.label.trim();
 if(!name){q('#tagtext').focus();q('#tagtext').placeholder='Type the part’s name first';return}
 const ctx=document.createElement('canvas').getContext('2d');ctx.font='bold 21px system-ui';
 const width=Math.min(380,Math.ceil(ctx.measureText(name).width)+24);
 s.shapes.push({name,width,x:clip(x-width/2,720-width),y:clip(y-17,316)});s.label='';s.redo=[];refreshPad()
}
function bindArt(){
 drag=null;if(tab!=='write'||!art[id])return;
 const s=art[id],pad=q('#pad');remind();if(!pad)return;
 const pos=e=>{const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(pad.getScreenCTM().inverse());return [clip(Math.round(p.x),720),clip(Math.round(p.y),350)]};
 pad.onpointerdown=e=>{
  if(drag||e.button!==0)return;e.preventDefault();
  const [x,y]=pos(e),hit=e.target.closest('[data-index]');
  if(!hit&&s.tool==='label'){place(x,y);return}
  pad.setPointerCapture(e.pointerId);
  if(hit){const p=s.shapes[+hit.dataset.index];drag={p,hit,dx:x-p.x,dy:y-p.y,pid:e.pointerId};return}
  const p={color:palette[s.ink],points:[x+','+y,(x+.1)+','+y]};
  s.shapes.push(p);s.redo=[];pad.insertAdjacentHTML('beforeend',graphic(p));drag={p,hit:pad.lastElementChild,pid:e.pointerId}
 };
 pad.onpointermove=e=>{
  if(!drag||drag.pid!==e.pointerId)return;
  const [x,y]=pos(e),{p,hit}=drag;
  if(p.name){p.x=clip(x-drag.dx,720-p.width);p.y=clip(y-drag.dy,316);hit.setAttribute('transform','translate('+p.x+' '+p.y+')')}
  else{p.points.push(x+','+y);hit.setAttribute('points',p.points.join(' '))}
 };
 pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{if(drag?.pid===e.pointerId){drag=null;refreshPad()}}
}
function artAction(a,v){
 const s=art[id]??=fresh();
 if(a==='openart'||a==='hideart'){s.open=a==='openart';draw();q(s.open?'.sketch':'[data-a="openart"]').scrollIntoView({block:'nearest'});return}
 if(a==='place')return place(360,175);
 if(a==='undo'&&s.shapes.length)s.redo.push(s.shapes.pop());
 if(a==='redo'&&s.redo.length)s.shapes.push(s.redo.pop());
 if(a==='ink')s.ink=+v;
 if(a==='pen'||a==='label')s.tool=a;
 refreshPad();if(a==='label')q('#tagtext').focus()
}

const quick=['I like how you explained your thinking.','What evidence supports your answer?','Can you tell me more about your improvement?','What would you try differently?','Let’s talk about this next class.','You’re ready for your next challenge!'];
const examples=['my bridge was stronger','The folded paper held eight coins.','I changed my design.','I tested it.','Folded paper bridge after eight coins','I got six.','The robot crossed the bridge.','I think paper is best.','How do I make the supports stand up?','Can we talk after class?','I added paper supports.','I drew the base.','I made a pixel bridge.'];
const examplesFor=i=>i===0?'Continue with BOB':'Check my writing';
const canCoach=c=>[0,1].includes(c.m);
const privateTask=i=>[8,9].includes(i);
function reviewAdvice(){
 const c=tasks[id],d=drafts[id]||'',last=records.find(r=>!r.n&&r.i===id);
 return canCoach(c)&&d.trim()?coach(d,c,last?.text,[art[id]?.caption,versions[id]].filter(Boolean).join(' ')).slice(0,3):[]
}
function write(){
 const c=tasks[id],d=drafts[id]??'',last=records.find(r=>!r.n&&r.i===id),advice=review&&(!c.optional||asked)?reviewAdvice():[];previewParts=advice;
 return '<div class="grid"><aside>'+tasks.map((t,i)=>'<button data-a="task" data-v="'+i+'" class="'+(i===id?'active':'')+'"><small>'+esc(t.area)+'</small>'+esc(t.title)+'</button>').join('')+'</aside><article><div class="flex spread"><span class="tag">'+esc(c.area)+'</span><small>'+esc(privateTask(id)?'Teacher only':c.optional?'Optional coaching':modes[c.m])+'</small></div>'+(advice.length?readerBar():'')+'<h2 class="track" data-track="title">'+esc(c.title)+'</h2><p>'+esc(c.prompt)+'</p>'+
 (id===10?btn('copy','Use my latest Notebook page'):'')+
 '<label>My '+(privateTask(id)?'message':'writing')+'<textarea class="paper track" data-track="work" id="draft" rows="4" maxlength="2500" placeholder="Start here…">'+esc(d)+'</textarea></label><div class="tools">'+btn('example','Try a sample')+btn('speak','Read aloud')+btn('stop','Stop')+btn('dictate','Speak my answer')+'</div><small id="voice" role="status"></small>'+
 (privateTask(id)?'':sketch())+
 (privateTask(id)?box('teacher','For your teacher','BOB won’t evaluate this message. In practice, only the sample teacher receives it.'):id===2?'<p>Your teacher can see saved pages. Turn in a page separately to add it to your evidence.</p>':'')+
 (advice.length?box('','BOB’s coaching',advice.slice(0,3).join('\n'),'note0')+(id===0?'<label>What detail from your test supports your answer?<textarea class="track" data-track="detail" id="more" rows="2" maxlength="500">'+esc(versions[id]||'')+'</textarea></label>':''):'')+
 '<div class="tools">'+(review?btn('edit','Go back and improve')+btn('submit',id===2?'Save page':privateTask(id)?'Send to teacher':'Yes, I’m ready to turn it in','go'):
 (canCoach(c)?btn('review',examplesFor(id),'go'):'')+btn('ready',id===2?'Save page':privateTask(id)?'Send to teacher':'Turn in',canCoach(c)?'':'go'))+'</div>'+
 (review?'<small>Check your work before you confirm. You can still make changes.</small>':'')+
 (last?'<div class="flex spread"><small>Previous work · '+esc(last.at)+'</small>'+btn('history','See feedback','',last.key)+'</div>':'')+'</article></div>'
}
function detail(r){
 if(!r)return '<article>Select a submission to read it.</article>';
 const teacherView=role(),draft=r.tips?.slice(0,2).join(' ')||'';
 return '<article><div class="flex spread"><span class="tag">'+esc(teacherView?names[r.n]:'My work')+' · Day '+r.day+' · '+r.at+'</span><small>'+esc(modes[r.m])+'</small></div>'+(teacherView?'':readerBar())+'<h2 class="track" data-track="title">'+esc(teacherView?r.title:r.activityTitle)+'</h2><p>'+esc(r.prompt)+'</p>'+box('muted',teacherView?'Student work':'What I wrote',r.text,'work')+
 savedDrawing(r)+(teacherView&&r.focus?'<small>'+esc(r.focus)+'</small>':'')+(r.more?box('muted','Supporting detail',r.more,'detail'):'')+thread(r)+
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
 '<label>Assignment title<input id="title" value="'+esc(c.title)+'" maxlength="90"></label><label>Directions<textarea id="prompt">'+esc(c.prompt)+'</textarea></label><div class="flex"><label>Writing level<select id="grade">'+opts(Object.keys(wcGrades),Object.keys(wcGrades).indexOf(c.grade))+'</select></label><label>Writing type<select id="genre">'+opts(genres,genres.indexOf(c.genre))+'</select></label></div>'+
 topicPicker(c,opts)+'<details><summary>Teach BOB a follow-up question</summary><p>When BOB finds a phrase in this assignment, he asks your question first. Use one phrase and question per line. The first match wins.</p><label>Phrase => question<textarea id="misconceptions" maxlength="2400" placeholder="stronger => How many coins did each bridge hold?">'+esc(c.misconceptions)+'</textarea></label><small>Applies to future coaching in this practice tab. Use a question that works even if a student disagrees with the phrase.</small></details>'+'<label>Suggested sentences<input type="number" id="min" min="1" max="12" value="'+c.min+'"></label><label>Vocabulary · separate with commas<input id="terms" value="'+esc(c.terms)+'"></label><label>Rubric rules · one per line<textarea id="rules" placeholder="because => Explain why the result changed.">'+esc(c.rules)+'</textarea></label><small>Use a phrase, then => and a tip to show if that phrase is missing. These checks cannot verify accuracy.</small><details><summary>Writing checks</summary>'+Object.entries(wcChecks).map(([k,v])=>'<label><input type="checkbox" data-check="'+k+'" '+(c.on.includes(k)?'checked':'')+'> '+esc(v)+'</label>').join('')+'</details><small>Changes apply immediately to new work in this tab. Grade and writing type reset the suggested checks.</small>')+'</article></div>'
}
function draw(message=''){
 if(reading)quiet();
 const teach=role(),mine=records.filter(r=>!r.n);
 if(tab==='history'&&!mine.some(x=>x.key===selected))selected=mine[0]?.key;
 ui.innerHTML='<style>'+css+profCss+'</style><header><div class="wrap"><div class="flex spread"><div class="flex">'+(teach||tab==='write'&&!review?'<img alt="" src="./assets/images/thinkery-bob.svg#idle">':'')+'<div><small>BOBISCOOL · '+(teach?'TEACHER':'SAMPLE BOB')+'</small><h1>'+(teach?'BOB’s Feedback Assistant':'My writing & feedback')+'</h1></div></div><div class="tools">'+btn('switch',teach?'View as student':'View as teacher','gold')+btn('close',teach?'Teacher dashboard':'Student dashboard')+'</div></div><nav>'+ (teach?[['queue','Today’s feedback'],['settings','Feedback settings']]:[['write','Write'],['history','My feedback'+(unread().length?' ('+unread().length+')':'')]]).map(([v,t])=>btn('tab',t,'',v,'aria-pressed="'+(tab===v)+'"')).join('')+'</nav></div></header><main><div class="flex spread"><small>Practice only · Use sample work. Reload to reset.</small><small>'+(teach?'Bridge Class · Day '+day+' · Counts show students':'Bridge Class · Practice')+'</small></div><div role="status" id="status" style="margin:10px 0">'+(message?box('warn','',message):'')+'</div>'+
 (tab==='write'?write():tab==='settings'?settings():tab==='queue'?queue():'<div class="grid"><aside>'+list(mine)+'</aside>'+detail(byKey(selected))+'</div>')+'</main>';
 badge();bindArt();
 if(!teach){
  const api=tour.querySelector('[data-demo-student-dashboard]')?.bobActions;
  if(api)for(const note of ui.querySelectorAll?.('.note[data-track^="note"]:not(.reply)')||[]){
   const ids=messageTargets(note.querySelector('p')?.textContent||'').filter(x=>x!=='feedback'||tab!=='history');
   actionButtons(note,{available:api.available,open:key=>{
    if(!api.available(key))return false;
    quiet();
    if(!['notebook','feedback','writing','messages'].includes(key))close();
    return api.open(key)
   }},ids)
  }
 }
}

function quiet(){if(reading)clearReader('Stopped.');window.speechSynthesis?.cancel();dictation?.abort();dictation=null}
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
 if(reading)quiet();
 if(k==='draft')drafts[id]=v;
 if(k==='caption')art[id].caption=v;
 if(k==='tagtext')art[id].label=v;
 if(k==='hand')art[id].hand=e.target.checked;
 if(k==='more')versions[id]=v;if(['draft','caption','more','hand'].includes(k))remind();
 if(k==='comment')comments[selected]=v;
 if(k==='reply')replies[selected]=v;
 if(['title','prompt','terms','rules','misconceptions'].includes(k))tasks[setting][k]=v;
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
 } else if(k==='level'){
  c.level=v+3;if(c.topic>3)c.topic=0;
  const g=wcPreset(c.level<5?'3–4':'5–6',c.genre);Object.assign(c,{grade:g.grade,min:g.min,on:g.on})
 }
 else if(k==='topic')c.topic=v;
 else if(k==='mode')c.m=v;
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
 if(['notebook','writing','messages'].includes(t)){id={notebook:2,writing:1,messages:9}[t];review=false}
 sync();if(t==='teacher')openTeacher();else if(t==='history'||t==='feedback')openStudent();else tab='write';
 draw();if(!dialog.open)dialog.showModal();dialog.scrollTop=0
}
ui.addEventListener('play',()=>{if(reading)quiet()},true);
dialog.oncancel=e=>{if(busy())e.preventDefault();else quiet()};
dialog.onclose=quiet;
ui.addEventListener("click",async e=>{
 const b=e.target.closest('[data-a]');if(!b)return;
 const a=b.dataset.a,v=b.dataset.v,r=byKey(selected),c=tasks[id],d=(drafts[id]||'').trim();
 if(busy()&&a!=='record'){warn('Finish recording first.');return}
 if(a==='readwork'&&!role()){
  if(tab==='history'&&r&&!r.n)startReader(readSections(r));
  else if(tab==='write'&&previewParts.length){
    const revised=reviewAdvice();
    const note=q('[data-track="note0"] p');if(note)note.textContent=revised.join('\n');
    startReader(readSections({activityTitle:c.title,text:d,art:art[id],more:versions[id],log:[{kind:'bob',text:revised.join(' ')}]}))
  }
  return
 }
 if(a==='readpause'){toggleReader();return}
 if(a==='readend'){quiet();return}
 quiet();let msg='',focus='',top=false;
 if(['pen','label','undo','redo','ink','place','openart','hideart'].includes(a))return artAction(a,v);
 switch(a){
 case 'switch':
  if(role()){if(r&&!r.n){tab='history';selected=r.key}else openStudent()}else openTeacher(tab==='history'?selected:undefined);top=true;break;
 case 'close':{const teach=role();close();if(teach)teacher();else show('inventors-workshop');return}
 case 'tab':tab=v;if(tab==='history')openStudent();if(tab==='queue')openTeacher();break;
 case 'task':id=+v;review=false;focus='#draft';break;
 case 'pick':selected=+v;focus='article';break;
 case 'filter':filter=v;focusName=0;selected=-1;break;
 case 'new':tasks.push(make(['Writing Prompts','New writing task','Describe your work.',5,0]));setting=tasks.length-1;focus='#title';break;
 case 'day':day++;openTeacher();filter='Today’s turn';msg='Day '+day+' · New review list';break;
 case 'example':drafts[id]=examples[id]||'I tested my design.';review=false;break;
 case 'copy':{const page=records.find(x=>!x.n&&x.i===2);drafts[id]=page?.text||'';art[id]=structuredClone(page?.art);break}
 case 'speak':{
  if(!window.speechSynthesis){warn('Read aloud is unavailable in this browser.');return}
  const u=new SpeechSynthesisUtterance(d||c.prompt);u.rate=.9;
  window.speechSynthesis.speak(u);return}
 case 'stop':return;
 case 'dictate':{
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){warn('Dictation is unavailable. Try Chromebook dictation.');return}
  const field=q('#draft'),s=dictation=new SR();s.lang='en-US';
  s.onresult=e=>{if(s!==dictation)return;field.value=(field.value+' '+e.results[0][0].transcript).trim().slice(0,2500);drafts[id]=field.value;remind();warn('Check the words before turning in.')};
  s.onerror=()=>{if(s===dictation)warn('Dictation stopped. You can type instead.')};
  try{s.start();warn('Listening…')}catch{warn('Dictation is unavailable.')}return}
 case 'review':case 'ready':
  if(artChecks(art[id],d+'\n'+(versions[id]||'')).length&&d){asked=a==='review';review=true;draw();q('#artstatus').scrollIntoView({block:'center'});return}
  if(!d){warn('Write something first.');return}
  asked=a==='review';review=true;focus='.tools:last-of-type';break;
 case 'edit':review=false;focus='#draft';break;
 case 'submit':{
  if(!d){warn('Write something first.');return}
  const more=(versions[id]||'').trim();
  const image=hasInk(art[id])?structuredClone(art[id]):null;
  if(image){image.redo=[];image.label='';image.tool='pen';image.open=true}
  const entry=add(0,id,d,{more,art:image,artTips:artChecks(image,d+'\n'+more),asked:asked&&canCoach(c),note:id===2,help:privateTask(id)});
  if(id===0)save(d+(more?'\n'+more:''));
  if(id===10||id===3||id===4){entry.evidence=true;vaultDemo.addWriting(c.title,d+(image?.caption?'\n'+image.caption:''),image?URL.createObjectURL(new Blob([artImage(image).replace('<svg ','<svg width="720" height="350" ')],{type:'image/svg+xml'})):'')}
  if(privateTask(id)){
   entry.source={text:d,at:Date.now(),activity:c.title,replies:[]};seen.add(entry.source);read().notes.unshift(entry.source)
  }
  delete art[id];selected=entry.key;tab='history';drafts[id]='';versions[id]='';review=false;top=true;
  msg=id===2?'Page saved. Your teacher can see it.':entry.evidence?'Submitted to the practice evidence list.':privateTask(id)?'Sent to your sample teacher.':'Turned in. Your sample teacher can see your work.';break}
 case 'history':tab='history';selected=+v;break;
 case 'read':r.new=false;msg='Feedback marked as read.';break;
 case 'help':r.help=true;msg='Added to your teacher’s help list.';break;
 case 'reply':
  if(!replies[r.key]?.trim()){warn('Write your response first.');return}
  r.new=false;r.log.push({kind:'reply',text:replies[r.key].trim(),at:now()});replies[r.key]='';msg='Your teacher received your response.';break;
 case 'turnpage':case 'revise':id=a==='turnpage'?10:r.i;art[id]=structuredClone(r.art);drafts[id]=r.text;versions[id]=r.more||'';review=false;tab='write';focus='#draft';break;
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

