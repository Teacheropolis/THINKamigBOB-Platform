// Editable organizer catalog for the existing classroom whiteboard. No student data or network calls.
import { createWhiteboardObject } from './whiteboard-objects.mjs';
import { ORGANIZER_COACH_LEVELS, buildOrganizerCoach, showOrganizerCoach } from './organizer-coach.mjs';
import { STUDIO_IMAGE_LIMIT, studioClipboardImages, studioImageFrame, normalizeStudioImages, moveStudioImage, resizeStudioImage, readStudioImageFile, beginStudioPreview, currentStudioPreview, studioPreviewImage } from './template-studio-images.mjs';

const entry = (id, category, name, prompt, fields, layout = 'grid', extra = {}) => ({ id, category, name, prompt, fields, layout, ...extra });
export const THINKING_TEMPLATES = Object.freeze([
  entry('cer','Writing','CER — Claim, Evidence, Reasoning','Make a claim. Support it with evidence and explain how the evidence supports your claim.',['Claim','Evidence','Reasoning'],'rows',{draft:true}),
  entry('race','Writing','RACE','Restate the question, answer it, cite evidence and explain how it supports your answer.',['R — Restate','A — Answer','C — Cite evidence','E — Explain'],'grid',{draft:true}),
  entry('racer','Writing','RACER','Restate, answer, cite evidence, explain and review your response.',['R — Restate','A — Answer','C — Cite evidence','E — Explain','R — Review / restate'],'grid',{draft:true}),
  entry('tag','Writing','TAG — Peer feedback','Give helpful, specific feedback on a piece of work.',['T — Tell something you like','A — Ask a question','G — Give a suggestion'],'rows'),
  entry('oreo','Writing','OREO — Opinion writing','State an opinion, give a reason and example or evidence, then restate your opinion.',['O — Opinion','R — Reason','E — Example / evidence','O — Opinion again'],'sandwich',{draft:true}),
  entry('sandwich','Writing','Sandwich paragraph','Plan a topic sentence, supporting details and a closing sentence.',['Topic sentence','Supporting detail 1','Supporting detail 2','Supporting detail 3','Closing sentence'],'sandwich',{draft:true}),
  entry('peel','Writing','PEEL','State a point, give evidence, explain it and link to your main idea.',['Point','Evidence','Explanation','Link'],'grid',{draft:true}),
  entry('pow','Writing','POW','Pick an idea, organize your notes, then write and say more.',['Pick my idea','Organize my notes','Write and say more'],'rows',{draft:true}),
  entry('tree','Writing','TREE — Opinion paragraph','Plan a topic sentence, reasons, explanation and ending.',['Topic sentence','Reasons','Explain the reasons','Ending'],'grid',{draft:true}),
  entry('main-tree','Main idea','Main Idea Tree','Identify the main idea and important supporting details.',['Main idea','Detail 1','Detail 2','Detail 3'],'tree'),
  entry('main-house','Main idea','Main Idea House','Build a strong main idea with supporting details and a conclusion.',['Main idea','Detail 1','Detail 2','Detail 3','Conclusion'],'house'),
  entry('main-web','Main idea','Main Idea Web','Connect the main idea to important details.',['Main idea','Detail 1','Detail 2','Detail 3','Detail 4'],'web'),
  entry('main-pyramid','Main idea','Main Idea Pyramid','Move from topic to main idea, details, evidence and summary.',['Topic','Main idea','Important details','Supporting evidence','Summary'],'pyramid'),
  entry('paragraph-1','Writing','One paragraph','Plan one complete paragraph.',['Topic sentence','Supporting detail 1','Supporting detail 2','Supporting detail 3','Closing sentence'],'rows',{draft:true}),
  entry('paragraph-4','Writing','Four paragraphs','Plan an introduction, two body paragraphs and a conclusion.',['Introduction','Body paragraph 1','Body paragraph 2','Conclusion'],'grid',{draft:true}),
  entry('paragraph-5','Writing','Five paragraphs','Plan an introduction, three body paragraphs and a conclusion.',['Introduction','Body paragraph 1','Body paragraph 2','Body paragraph 3','Conclusion'],'grid',{draft:true}),
  entry('video-general','Watch with BOB','Short video notes','Watch the video. Record important ideas using words, drawings or labels.',['Before watching — prediction','Important idea','Sketch a discovery','Still wondering'],'video',{simple:['Two discoveries','Draw something you learned','One question']}),
  entry('video-science','Watch with BOB','Science Video Detective','Observe the phenomenon and explain what the video helps you understand.',['Topic / phenomenon','What I observed','Important science words','Draw and label','How or why it happens','Something I wonder'],'video',{simple:['What I noticed','Draw and label','My question']}),
  entry('video-social','Watch with BOB','Social Studies Explorer','Watch for people, places, events and why they matter.',['Who?','What happened?','When and where?','Why did it happen?','Why is it important?','Draw a map, person or event'],'video',{simple:['Who or what?','Where or when?','Why it matters']}),
  entry('video-stem','Watch with BOB','STEM Video Investigator','Look for the problem, the design and ways to improve it.',['Problem being solved','Materials or tools','How it works','Sketch the design','What could be improved?','What could I try?'],'video',{simple:['Problem / design','Draw a tool or design','What could I try?']}),
  entry('video-career','Watch with BOB','Career Explorer','Explore the job, the tools and skills needed, and how it helps people.',['Career name and job','Tools / technology','Skills and education','How it helps others','School subjects that connect','Would I enjoy this career? Why?'],'video',{simple:['Career and what they do','Draw a tool they use','Would I enjoy this career? Why?']}),
  entry('321','Note-taking','3–2–1','Record three discoveries, two interesting facts and one question.',['3 things I learned','2 interesting facts','1 question'],'rows'),
  entry('21','Note-taking','2–1','Record two discoveries and one question.',['2 discoveries','1 question'],'rows'),
  entry('see-think-wonder','Note-taking','See, Think, Wonder','Record what you see, what you think and what you wonder.',['See','Think','Wonder'],'rows'),
  entry('kwl','Note-taking','KWL','Record what you know, want to know and learned.',['Know','Want to know','Learned'],'grid'),
  entry('notice-wonder','Note-taking','Notice & Wonder','Record an observation and a question.',['I notice','I wonder'],'grid'),
  entry('sketch-notes','Note-taking','Sketch Notes','Use words, sketches, labels, symbols and arrows.',['My visual notes'],'grid'),
  entry('cornell','Note-taking','Cornell Notes','Record cues or questions, notes and a summary.',['Cues / questions','Notes','Summary'],'cornell'),
  entry('vocabulary','Note-taking','Vocabulary Detective','Explain a word, draw it and give an example.',['Word','Meaning','Picture','Example'],'grid'),
  entry('five-w','Note-taking','Five Ws & How','Record the essential information.',['Who','What','When','Where','Why','How'],'grid'),
  entry('swbst','Note-taking','Somebody–Wanted–But–So–Then','Summarize a story or event.',['Somebody','Wanted','But','So','Then'],'steps'),
  entry('fact-opinion','Note-taking','Fact or Opinion','Sort information into fact and opinion.',['Facts','Opinions'],'grid'),
  entry('big-idea','Note-taking','Big Idea, Little Details','Identify essential information and supporting details.',['Big idea','Little details'],'rows'),
  entry('used-think','Reflection','I Used to Think, Now I Think','Show how your understanding changed.',['I used to think','Now I think'],'grid'),
  entry('qae','Note-taking','Question, Answer, Evidence','Answer a question and support your answer with evidence.',['Question','Answer','Evidence'],'rows'),
  entry('venn-2','Thinking','Two-Circle Venn','Compare and contrast two ideas.',['Idea 1','Idea 2'],'venn'),
  entry('venn-3','Thinking','Three-Circle Venn','Compare and contrast three ideas.',['Idea 1','Idea 2','Idea 3'],'venn'),
  entry('frayer','Thinking','Frayer Model','Explore a term using definitions, characteristics, examples and non-examples.',['Definition','Characteristics','Examples','Non-examples','Topic'],'frayer'),
  entry('cause-effect','Thinking','Cause & Effect','Explain what caused an event and what happened as a result.',['Cause','Effect'],'steps'),
  entry('cause-multi','Thinking','Multiple Causes & Effects','Identify causes, the event and effects.',['Causes','Event','Effects'],'steps'),
  entry('variables','Science & STEM','Experiment Variables','Plan a fair test by identifying the variables.',['Independent — change','Dependent — measure','Controlled — keep the same'],'grid'),
  entry('groups','Science & STEM','Control & Experimental Groups','Compare the control and experimental groups in a fair test.',['Control group','Experimental group','What stays the same?'],'grid'),
  entry('experiment','Science & STEM','Experiment Planner','Plan a test and record what happens.',['Question','Hypothesis','Materials','Procedure','Variables / control','Results'],'grid'),
  entry('engineering','Science & STEM','Ask, Make, Improve, Grow','Plan, build, test and improve your solution.',['Ask','Make','Improve','Grow'],'grid'),
  entry('fair-test','Science & STEM','Fair Test','Plan what changes, what is measured and what stays the same.',['What I change','What I measure','What stays the same'],'rows'),
  entry('observe','Science & STEM','Observation Journal','Record observations with drawings, labels and measurements.',['Draw and label','Observations','Measurements','Questions'],'grid'),
  entry('prediction','Science & STEM','Predictions & Results','Make a prediction, record the result and explain it.',['Prediction','Actual result','Explanation'],'grid'),
  entry('properties','Science & STEM','Materials & Properties','Compare materials, their properties and evidence for their uses.',['Material','Properties','Uses','Evidence'],'grid'),
  entry('design-compare','Science & STEM','Design Comparison','Compare designs and use testing evidence to improve them.',['Design A','Design B','Test results','Improvements'],'grid'),
  entry('parts-functions','Science & STEM','Parts & Functions','Draw and label parts and explain their functions.',['Labeled drawing','Functions / explanations'],'grid'),
  entry('system-model','Science & STEM','System Model','Model inputs, processes, outputs and relationships.',['Inputs','Processes','Outputs'],'steps'),
  entry('steps','Thinking','Visual Step-by-Step','Show the steps in order. Add directions, drawings or images.',['Step 1','Step 2','Step 3','Step 4'],'steps'),
  entry('before-after','Thinking','Before & After','Show what changed over time.',['Before','After'],'steps'),
  entry('draw-label','Thinking','Draw & Label','Draw your idea and label its important parts.',['Draw and label'],'grid'),
  entry('draw-explain','Thinking','Draw & Explain','Use a drawing and words to explain your thinking.',['My drawing','My explanation'],'grid'),
  entry('sort','Thinking','Sort & Classify','Sort information into useful groups.',['Group 1','Group 2','Group 3'],'grid'),
  entry('problem-solution','Thinking','Problem & Solution','Show a problem and propose a solution.',['Problem','Solution'],'steps'),
  entry('blank','Thinking','Blank Thinking Space','Show your thinking in any way that makes sense.',['Thinking space'],'grid'),
  entry('data-detective','Graphs & Data','Data Detective — graph planning','Make a graph with a title, labels, key and scale. Describe the data.',['Graph title / axes / scale','Data and key','What the graph shows'],'grid'),
  entry('custom','My Templates','Quick Build','Choose the number of editable boxes and give each one a heading.',['Box 1','Box 2','Box 3','Box 4'],'grid'),
]);

export const UNIVERSAL_PROMPTS = Object.freeze([
  ['Show What You Know', 'Show what you know about today’s topic using drawings, words or labels.'],
  ['Make It Make Sense', 'Explain today’s idea so someone younger than you could understand it.'],
  ['Picture Your Thinking', 'Create a picture that represents something you learned.'],
  ['Label It!', 'Draw and label the important parts of what we are learning.'],
  ['Connect It!', 'Show how two or more ideas are connected.'],
  ['What’s Missing?', 'Identify and add the information that is missing.'],
  ['Find the BOBoo', 'Find a mistake and show how to correct it.'],
  ['Prove It!', 'Show evidence that supports your answer.'],
  ['Step by Step', 'Show the steps of a process in the correct order.'],
  ['Same but Different', 'Show how two things are alike and different.'],
  ['Sort It Out', 'Organize information into groups that make sense.'],
  ['Predict It!', 'Show what you think will happen next and why.'],
  ['Design It!', 'Create a possible solution to a problem.'],
  ['Another Way', 'Show a different way to solve or explain something.'],
  ['Before and After', 'Show how something changes over time.'],
  ['My Biggest Discovery', 'Show the most important thing you learned today.'],
  ['Still Wondering', 'Show something you still have questions about.'],
  ['Teach BOB', 'Pretend BOB knows nothing about today’s topic. Teach him what you know.'],
]);

export function organizerDirectionsChoice(templatePrompt, directions) {
  if(directions===templatePrompt)return '';
  return UNIVERSAL_PROMPTS.some(([,prompt])=>prompt===directions)?directions:'__custom__';
}

export function approvedYouTubeId(value) {
  if (!String(value ?? '').trim()) return '';
  try {
    const url = new URL(String(value).trim());
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return '';
    const host = url.hostname.toLowerCase();
    const id = host === 'youtu.be' ? url.pathname.split('/')[1] : ['youtube.com','www.youtube.com','m.youtube.com','www.youtube-nocookie.com','youtube-nocookie.com'].includes(host) ? (url.searchParams.get('v') || url.pathname.match(/^\/(?:embed|shorts)\/([^/]+)\/?$/)?.[1]) : '';
    return /^[\w-]{11}$/.test(id ?? '') ? id : '';
  } catch { return ''; }
}

const short = (text, limit = 120) => String(text ?? '').trim().slice(0, limit);
const colors = ['#e5eee9','#e3edf5','#f5ebd4','#ede5f3','#e6f0ed','#f5e6df'];
const make = (type, values) => createWhiteboardObject(type, values);
const WIDTH = 900, HEIGHT = 520;

// Fit labels inside native single-line whiteboard text objects; long directions are wrapped into editable lines.
function wrap(value, width) {
  const words = short(value, 280).split(/\s+/), lines = []; let current = '';
  for (let word of words) {
    if (current && current.length + word.length + 1 > width) { lines.push(current); current = ''; }
    while (word.length > width) { lines.push(word.slice(0,width)); word=word.slice(width); }
    if (word) current += (current ? ' ' : '') + word;
  }
  if (current) lines.push(current);
  return lines;
}
function page(title) { return { title:short(title,40), objects:[], background:{type:'white'} }; }
function text(p, label, x,y,w,size=20,color='#243e42',bold=true) {
  const value=short(label); if (!value) return;
  const fontSize=Math.max(11, Math.min(size, Math.floor(w / Math.max(1,value.length*.58))));
  p.objects.push(make('text',{text:value,x,y,width:w,height:fontSize*1.2,fontSize,fontFamily:'Arial',color,bold,rotation:0,background:'transparent'}));
}
function shape(p,type,x,y,w,h,fillColor, color='#718f85',size=2){p.objects.push(make(type,{x,y,width:w,height:h,color,size,...(fillColor?{fillColor}:{}),rotation:0}));}
function line(p,x1,y1,x2,y2,type='line'){shape(p,type,x1,y1,x2-x1,y2-y1,null,'#718f85',2);}
function header(p,title,topic,directions){
  text(p,title,24,10,852,26,'#214e43');
  let y=45;
  if(topic){text(p,topic,24,y,852,20,'#284e63');y+=27;}
  for(const l of wrap(directions, 95)){text(p,l,24,y,852,16,'#465858',false);y+=20;}
  return Math.max(84,y+8);
}
function panel(p,label,x,y,w,h,index=0,{fill,outline='rectangle'}={}){
  shape(p,outline,x,y,w,h,fill??colors[index%colors.length]);
  text(p,label,x+10,y+8,w-20,19);
}
function grid(p,fields,x,y,w,h,cols){
  cols=Math.max(1,Math.min(fields.length,cols));const rows=Math.ceil(fields.length/cols), gap=12;
  const colW=(w-gap*(cols-1))/cols,rowH=(h-gap*(rows-1))/rows;
  fields.forEach((label,i)=>panel(p,label,x+(i%cols)*(colW+gap),y+Math.floor(i/cols)*(rowH+gap),colW,rowH,i));
}
function draftPage(title,topic){const p=page('Writing draft');const y=header(p,'Writing draft',topic,'Use your plan to write your own response.');panel(p,'My writing',24,y,852,HEIGHT-y-20,0,{fill:'#fffef8'});for(let row=y+65;row<HEIGHT-32;row+=30)line(p,40,row,860,row);return p;}

// Native objects remain independently editable (not flattened screenshots); safe for the existing assignment payload.
export function makeThinkingBoard({templateId, title, topic='', directions, fields, layout, columns=2, videoUrl='', simple=false, includeDraft=false, coachLevel='guided', coachGoal='', coachStart='', images=[]}={}){
  const t=THINKING_TEMPLATES.find(x=>x.id===templateId);if(!t)throw new Error('Choose a template.');
  const name=short(title,60)||t.name;
  const prompts=Array.isArray(fields)?fields:(simple&&t.simple?t.simple:t.fields);
  const labels=prompts.slice(0,12).map((v,i)=>short(v,80)||`Box ${i+1}`);if(!labels.length)throw new Error('Add at least one content box.');
  const mode=layout||t.layout;const urlId=approvedYouTubeId(videoUrl);
  if(String(videoUrl).trim()&&!urlId)throw new Error('Use a valid HTTPS YouTube video link.');
  const p=page(name), top=header(p,name,short(topic,120),directions??t.prompt), x=24,w=852,h=HEIGHT-top-20;
  if(mode==='venn'&&(labels.length===2||labels.length===3)){
    const Three=labels.length===3,diam=Three?Math.min(h*.60,285):Math.min(h,355), cx=450, cy=top+h/2;
    const positions=Three?[[cx-diam*.39,cy-diam*.23],[cx+diam*.39,cy-diam*.23],[cx,cy+diam*.31]]:[[cx-diam*.34,cy],[cx+diam*.34,cy]];
    positions.forEach(([a,b],i)=>{shape(p,'ellipse',a-diam/2,b-diam/2,diam,diam,null,['#4b8eab','#648f60','#bd8641'][i],3);text(p,labels[i],a-diam*.29, Three&&i===2?b+diam*.28:b-diam*.38,diam*.58,18);});
  }else if(mode==='frayer'&&labels.length===5){
    const pw=(w-12)/2, ph=(h-12)/2; labels.slice(0,4).forEach((label,i)=>{const a=x+(i%2)*(pw+12),b=top+Math.floor(i/2)*(ph+12);shape(p,'rectangle',a,b,pw,ph,colors[i]);const pad=i===3?68:10;text(p,label,a+pad,b+8,pw-pad-10,19);});shape(p,'ellipse',392,top+h/2-58,116,116,'#f5e4b9','#9d8247',3);text(p,labels[4],403,top+h/2-12,94,18);
  }else if(mode==='video'){
    const vw=420,vh=236;shape(p,'rectangle',x,top,vw,vh,'#e7edef');
    if(urlId)p.objects.push(make('youtube',{videoId:urlId,x,y:top,width:vw,height:vh}));else text(p,'No video selected. Add a teacher-approved YouTube link.',x+12,top+85,vw-24,18);
    panel(p,'Video notes / sketch',x,top+vh+12,vw,Math.max(55,h-vh-12),3);
    grid(p,labels,x+vw+14,top,w-vw-14,h,labels.length>3?2:1);
  }else if(mode==='tree'&&labels.length>=2){
    const children=labels.slice(1), rootW=280,rootH=82, childY=top+rootH+40, childW=(w-(children.length-1)*12)/children.length;
    children.forEach((_,i)=>line(p,450,top+rootH,x+i*(childW+12)+childW/2,childY));panel(p,labels[0],450-rootW/2,top,rootW,rootH,2);grid(p,children,x,childY,w,HEIGHT-childY-20,children.length);
  }else if(mode==='house'&&labels.length===5){
    shape(p,'triangle',x,top,w,100,'#eed8ad','#ab8953');text(p,labels[0],300,top+58,300,20);grid(p,labels.slice(1,4),x+12,top+110,w-24,h-182,3);panel(p,labels[4],x,top+h-64,w,64,1);
  }else if(mode==='web'&&labels.length===5){
    const bw=280,bh=(h-30)/2,px=[x,x+w-bw,x,x+w-bw],py=[top,top,top+bh+30,top+bh+30];
    px.forEach((a,i)=>line(p,450,top+h/2,a+bw/2,py[i]+bh/2));px.forEach((a,i)=>panel(p,labels[i+1],a,py[i],bw,bh,i));shape(p,'ellipse',365,top+h/2-50,170,100,'#f5e4b9','#9d8247',2);text(p,labels[0],380,top+h/2-12,140,18);
  }else if(mode==='cornell'&&labels.length===3){
    panel(p,labels[0],x,top,245,h*.68,0);panel(p,labels[1],x+257,top,w-257,h*.68,1);panel(p,labels[2],x,top+h*.68+12,w,h*.32-12,2);
  }else if(mode==='sandwich'||mode==='pyramid'){
    const gap=7,rh=(h-gap*(labels.length-1))/labels.length;
    labels.forEach((label,i)=>{const width=mode==='pyramid'?Math.min(w,270+i*(w-270)/Math.max(1,labels.length-1)):w-(i===0||i===labels.length-1?70:0);panel(p,label,450-width/2,top+i*(rh+gap),width,rh,i,{fill:mode==='sandwich'&&(i===0||i===labels.length-1)?(t.id==='oreo'?'#d6c2ad':'#ebd3a4'):undefined});});
  }else if(mode==='steps'){
    const cols=labels.length>4?Math.min(4,Math.ceil(labels.length/2)):labels.length,rows=Math.ceil(labels.length/cols),gap=24,cw=(w-(cols-1)*gap)/cols,ch=(h-(rows-1)*gap)/rows;
    labels.forEach((label,i)=>{const a=x+(i%cols)*(cw+gap),b=top+Math.floor(i/cols)*(ch+gap);panel(p,`${i+1}. ${label.replace(/^Step \d+\s*/i, 'Step')}`,a,b,cw,ch,i);if(i%cols<cols-1&&i<labels.length-1)line(p,a+cw+2,b+ch/2,a+cw+gap-2,b+ch/2,'arrow');});
  }else grid(p,labels,x,top,w,h,mode==='rows'?Math.ceil(labels.length/6):Math.max(1,Math.min(4,Number(columns)||2)));
  for(const {id,src,x,y,width,height} of normalizeStudioImages(images))p.objects.push(make('image',{id,src,x,y,width,height,rotation:0}));
  const defaults=simple&&t.simple?t.simple:t.fields;
  const customized=labels.length!==defaults.length||labels.some((value,i)=>value!==defaults[i])||mode!==t.layout;
  p.organizerCoach=buildOrganizerCoach({templateId:t.id,level:coachLevel,goal:coachGoal,start:coachStart,directions:directions??t.prompt,fields:labels,customized});
  const pages=[p];
  if(includeDraft){const draft=draftPage(name,short(topic,120));draft.organizerCoach=buildOrganizerCoach({templateId:'writing-draft',level:coachLevel});pages.push(draft);}
  return {title:name,pages,currentPageIndex:0,gridUnit:'plain'};
}

export const TEMPLATE_CANVAS = Object.freeze({width:WIDTH,height:HEIGHT});

// The preview uses the same coordinates and shape/text primitives as the actual board;
// it deliberately doesn't embed a video until the teacher opens the board.
export function drawThinkingPreview(canvas, board, {selectedImageId=''}={}) {
  const token=beginStudioPreview(canvas),pending=[];
  canvas.width=WIDTH;canvas.height=HEIGHT;const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,WIDTH,HEIGHT);
  for (const o of board.pages[0].objects) {
    ctx.save();ctx.strokeStyle=o.color||'#718f85';ctx.lineWidth=o.size||2;ctx.fillStyle=o.fillColor||'#243e42';
    if(o.type==='text'){ctx.fillStyle=o.color;ctx.font=`${o.bold?'700':'400'} ${o.fontSize}px Arial`;ctx.fillText(o.text,o.x,o.y+o.height-o.fontSize*.12);}
    else if(o.type==='image'){const record=studioPreviewImage(canvas,o.src);if(record.loaded)ctx.drawImage(record.image,o.x,o.y,o.width,o.height);else if(!record.failed)pending.push(record.ready);}
    else if(o.type==='youtube'){ctx.fillStyle='#172d35';ctx.fillRect(o.x,o.y,o.width,o.height);ctx.fillStyle='#fff';ctx.font='700 22px Arial';ctx.textAlign='center';ctx.fillText('▶  Teacher-selected video',o.x+o.width/2,o.y+o.height/2);}
    else{ctx.beginPath();if(o.type==='ellipse')ctx.ellipse(o.x+o.width/2,o.y+o.height/2,o.width/2,o.height/2,0,0,Math.PI*2);else if(o.type==='triangle'){ctx.moveTo(o.x+o.width/2,o.y);ctx.lineTo(o.x+o.width,o.y+o.height);ctx.lineTo(o.x,o.y+o.height);ctx.closePath();}else if(o.type==='line'||o.type==='arrow'){ctx.moveTo(o.x,o.y);ctx.lineTo(o.x+o.width,o.y+o.height);if(o.type==='arrow'){const angle=Math.atan2(o.height,o.width);for(const d of [-.55,.55]){ctx.moveTo(o.x+o.width,o.y+o.height);ctx.lineTo(o.x+o.width-12*Math.cos(angle+d),o.y+o.height-12*Math.sin(angle+d));}}}else ctx.rect(o.x,o.y,o.width,o.height);if(o.fillColor)ctx.fill();ctx.stroke();}ctx.restore();
  }
  const selected=board.pages[0].objects.find(o=>o.type==='image'&&o.id===selectedImageId);
  if(selected){const {x,y,width,height}=selected;ctx.save();ctx.strokeStyle='#176fbd';ctx.lineWidth=3;ctx.setLineDash([6,3]);ctx.strokeRect(x,y,width,height);ctx.setLineDash([]);ctx.fillStyle='#176fbd';ctx.fillRect(x+width-8,y+height-8,16,16);ctx.strokeStyle='white';ctx.lineWidth=2;ctx.strokeRect(x+width-8,y+height-8,16,16);ctx.restore();}
  if(pending.length)Promise.all(pending).then(()=>{if(currentStudioPreview(canvas,token))drawThinkingPreview(canvas,board,{selectedImageId});});
}

const STUDIO_CSS=`
.bob-template-studio {box-sizing:border-box;width:min(1100px,96vw);max-height:92vh;border:2px solid #876d42;border-radius:15px;color:#203b3c;background:#faf8f0;padding:0;font:16px/1.45 system-ui,sans-serif;box-shadow:0 18px 70px #102f4566;}
.bob-template-studio::backdrop{background:#102f45b3}.bob-template-studio *, .bob-template-studio *::before,.bob-template-studio *::after{box-sizing:border-box}
.bob-template-studio header{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:18px 22px;background:#234d43;color:#fff;border-bottom:4px solid #bda16a;}
.bob-template-studio h2,.bob-template-studio h3,.bob-template-studio p{margin:0}.bob-template-studio h2{font-size:1.45rem}.bob-template-studio h3{font-size:1.05rem;margin-top:5px}
.bob-template-studio header p{color:#f2e7c9;font-size:.86rem}.bob-template-studio button,.bob-template-studio input,.bob-template-studio select,.bob-template-studio textarea{font:inherit;color:#203b3c;border:1px solid #9caeaa;border-radius:7px;background:white;padding:8px;min-width:0;line-height:1.3}
.bob-template-studio button{cursor:pointer;font-weight:650}.bob-template-studio button:hover{background:#e4eee7}.bob-template-studio button:disabled{opacity:.5;cursor:not-allowed}.bob-template-studio :focus-visible{outline:3px solid #b36d20;outline-offset:2px}.bob-template-studio button.primary{background:#286c4c;color:white;border-color:#286c4c}.bob-template-studio button.primary:hover{background:#1f543b}
.bob-template-studio label{display:grid;gap:4px;font-size:.88rem;font-weight:650}.bob-template-studio .studio-main{display:grid;grid-template-columns:minmax(275px,360px) minmax(0,1fr);gap:20px;padding:20px}.bob-template-studio .studio-fields,.bob-template-studio .studio-right{display:grid;align-content:start;gap:12px}.bob-template-studio .studio-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.bob-template-studio .studio-row>*{flex:1}.bob-template-studio .studio-row>button{flex:0 0 auto}
.bob-template-studio .studio-image-tools{display:grid;gap:8px;padding:11px;background:#e5eef5;border:1px solid #9bb4c8;border-radius:8px}.bob-template-studio .studio-image-tools .studio-row{align-items:end}.bob-template-studio .studio-image-tools input[type=range]{width:100%;padding:4px}.bob-template-studio canvas[data-preview]{touch-action:none;cursor:crosshair}.bob-template-studio canvas[data-preview]:focus-visible{outline:3px solid #176fbd;outline-offset:-3px}.bob-template-studio .studio-preview{background:white;border:1px solid #a9b9af;border-radius:8px;overflow:hidden}.bob-template-studio canvas{display:block;width:100%;height:auto}.bob-template-studio .studio-directions{display:grid;gap:10px;padding:13px;background:#e9f1e9;border:1px solid #a1b7a5;border-radius:8px;min-width:0}.bob-template-studio .studio-directions select,.bob-template-studio .studio-directions textarea{width:100%}.bob-template-studio .studio-directions textarea{font-size:1rem;line-height:1.5}.bob-template-studio .studio-note{font-size:.85rem;color:#52645e}.bob-template-studio textarea{resize:vertical}.bob-template-studio .studio-labels{display:grid;gap:7px;grid-template-columns:repeat(2,minmax(0,1fr))}.bob-template-studio .studio-check{display:flex;align-items:center;gap:8px}.bob-template-studio .studio-check input{width:18px;height:18px}.bob-template-studio .studio-bottom{border-top:1px solid #c7d2c8;padding:14px 22px;display:flex;align-items:center;gap:10px;flex-wrap:wrap}.bob-template-studio .studio-bottom [role=status]{flex:1 1 220px;font-size:.9rem}.bob-template-studio [hidden]{display:none!important}.bob-template-studio .studio-small{font-size:.85rem}
@media(max-width:730px){.bob-template-studio .studio-main{grid-template-columns:1fr;padding:12px}.bob-template-studio header{padding:12px}.bob-template-studio .studio-bottom{padding:12px}}
`;

function readSaved(storage,key){try{const list=JSON.parse(storage?.getItem(key)||'[]');return Array.isArray(list)?list.slice(0,50):[];}catch{return [];}}
function saveSaved(storage,key,list){try{if(!storage)return false;storage.setItem(key,JSON.stringify(list.slice(0,50)));return true;}catch{return false;}}
function opt(select,value,label){const item=document.createElement('option');item.value=value;item.textContent=label;select.append(item);}

/** Teacher-only dialog. onUse receives a new native whiteboard document, preserving the catalog/master. */
export function openThinkingTemplateStudio({onUse, teacherKey='', bobImage='', storage=globalThis.localStorage, initialTemplateId='', initialVideoUrl=''}={}) {
  if(document.querySelector('.bob-template-studio'))return;
  const key=teacherKey?`thinkamigbob.template-studio.v1.${teacherKey}`:'';
  const store=key?storage:null;
  let saved=readSaved(store,key), selection=THINKING_TEMPLATES.find(t=>t.id===initialTemplateId)||THINKING_TEMPLATES[0], labels=[],images=[],selectedImageId='',imagePoint=null,importBusy=false,dragImage=null;
  const d=document.createElement('dialog');d.className='bob-template-studio';d.setAttribute('aria-label',"BOB's Thinking Template Studio");
  d.innerHTML=`<style>${STUDIO_CSS}</style><header><div><h2>BOB’s Thinking Template Studio</h2><p>Choose a template, make it your own, and open it on the whiteboard.</p></div><button type="button" data-close aria-label="Close Template Studio">Close</button></header>
  <div class="studio-main"><section class="studio-fields" aria-label="Template settings">
    <label>Collection<select data-category></select></label><label>Find a template<input type="search" data-search placeholder="CER, career, Venn…"></label><label>Template<select data-template></select></label>
    <label>My saved templates / prompts<select data-saved></select></label><div class="studio-row"><button type="button" data-load>Load</button><button type="button" data-delete>Remove saved</button></div>
    <label>Activity name<input maxlength="60" data-title></label><label>Topic (optional)<input maxlength="120" data-topic placeholder="Today’s topic"></label>
    <label class="studio-check" data-simple-wrap><input type="checkbox" data-simple> Fewer note-taking boxes (Grade 3 starting point)</label>
    <label data-video-wrap>Teacher-approved YouTube link<input type="url" data-video placeholder="https://www.youtube.com/watch?v=…"><span class="studio-note" data-video-status></span></label>
    <label class="studio-check" data-draft-wrap><input type="checkbox" data-draft> Include a separate writing draft page</label>
    <h3>BOB's coaching</h3><label>How much help should BOB give?<select data-coach-level></select></label>
    <p class="studio-note" data-coach-description></p>
    <label data-coach-goal-wrap>Outcome goal (optional override)<textarea data-coach-goal rows="2" maxlength="280"></textarea></label>
    <label data-coach-start-wrap>How to get started (optional override)<textarea data-coach-start rows="2" maxlength="280"></textarea></label>
    <div class="studio-row"><button type="button" data-preview-coach>Preview student introduction</button><button type="button" data-preview-help>Preview student help</button></div>
  </section><section class="studio-right" aria-label="Edit and preview organizer">
    <h3>Editable organizer</h3><div class="studio-row"><label>Layout<select data-layout></select></label><label>Columns<select data-columns></select></label></div>
    <div class="studio-row"><strong>Box headings</strong><button type="button" data-add>Add box</button><button type="button" data-remove>Remove last</button></div><div class="studio-labels" data-labels></div>
    <section class="studio-image-tools" aria-label="Import image">
      <div class="studio-row"><button type="button" data-image-import>Import image</button><span class="studio-note">Copy a picture, then press Ctrl+V (⌘+V on Mac).</span></div>
      <input type="file" data-image-file accept="image/png,image/jpeg,image/webp,image/gif,image/bmp,image/avif" multiple hidden>
      <div class="studio-row" data-image-controls hidden><label>Selected image<select data-image-select aria-label="Selected image"></select></label><label>Size<input type="range" data-image-size min="24" max="900" aria-label="Image size"></label><button type="button" data-image-remove>Remove image</button></div>
      <p class="studio-note" data-image-status role="status">Click a location in the preview to paste there. Drag the image to move it; drag its blue corner to resize.</p>
    </section>
    <div class="studio-preview"><canvas data-preview tabindex="0" aria-label="Editable organizer preview. Paste images here; drag to move or resize."></canvas></div>
    <section class="studio-directions" aria-label="Student directions">
      <h3>Directions for students</h3>
      <label>Ready-to-use directions<select data-prompt></select></label>
      <label>Review or edit the directions<textarea data-directions rows="4" maxlength="280"></textarea></label>
    </section>
    <p class="studio-note">Every heading, text line and shape opens as a native whiteboard object. Use the whiteboard’s Select, Text, Draw, Insert Image and YouTube tools to customize it further. Edit the saved copy, not the original.</p>
    <p class="studio-note" data-graph-note hidden>Graph planning is an editable organizer for now, not the interactive graphing tool.</p>
  </section></div><div class="studio-bottom"><p role="status" data-status>Choose a template to preview it.</p><button type="button" data-save-prompt>Save prompt</button><button type="button" data-save>Save as my template</button><button type="button" class="primary" data-use>Open on whiteboard</button></div>`;
  const q=(sel)=>d.querySelector(`[data-${sel}]`),status=(value)=>q('status').textContent=value;
  ORGANIZER_COACH_LEVELS.forEach(({id,label})=>opt(q('coach-level'),id,label));q('coach-level').value='guided';
  const categories=['All',...new Set(THINKING_TEMPLATES.map(t=>t.category))];categories.forEach(c=>opt(q('category'),c,c));
  opt(q('prompt'),'','Use template directions');for(const [name,prompt] of UNIVERSAL_PROMPTS)opt(q('prompt'),prompt,name);opt(q('prompt'),'__custom__','Custom directions');
  const layouts=[['grid','Boxes / grid'],['rows','Stacked rows'],['steps','Visual steps'],['venn','Venn (2 or 3 circles)'],['frayer','Frayer model'],['video','Video and notes'],['tree','Main idea tree'],['house','Main idea house'],['web','Main idea web'],['pyramid','Pyramid'],['sandwich','Sandwich / OREO'],['cornell','Cornell notes']];
  layouts.forEach(([v,n])=>opt(q('layout'),v,n));for(let n=1;n<=4;n++)opt(q('columns'),String(n),String(n));
  function listTemplates(){const cat=q('category').value,search=q('search').value.trim().toLowerCase();const visible=THINKING_TEMPLATES.filter(t=>(cat==='All'||cat===t.category)&&`${t.name} ${t.category} ${t.fields.join(' ')}`.toLowerCase().includes(search));q('template').replaceChildren();if(!visible.length){opt(q('template'),'','No matching templates');q('template').disabled=true;return;}q('template').disabled=false;visible.forEach(t=>opt(q('template'),t.id,t.name));if(visible.includes(selection))q('template').value=selection.id;else selectTemplate(visible[0]);}
  function listSaved(){q('saved').replaceChildren();opt(q('saved'),'','Select a saved item');saved.forEach((v,i)=>opt(q('saved'),String(i),`${v.kind==='prompt'?'Prompt: ':''}${v.name}`));q('load').disabled=q('delete').disabled=!saved.length||importBusy;}
  function updateOptions(){q('simple-wrap').hidden=!selection.simple;q('video-wrap').hidden=q('layout').value!=='video';q('columns').disabled=q('layout').value!=='grid';q('draft-wrap').hidden=false;q('graph-note').hidden=selection.id!=='data-detective';q('add').disabled=labels.length>=12;q('remove').disabled=labels.length<=1;}
  function renderLabels(){q('labels').replaceChildren();labels.forEach((heading,i)=>{const lab=document.createElement('label');lab.textContent=`Heading ${i+1}`;const inp=document.createElement('input');inp.maxLength=80;inp.value=heading;inp.addEventListener('input',()=>{labels[i]=inp.value;preview();});lab.append(inp);q('labels').append(lab);});updateOptions();}
  function config(){return {templateId:selection.id,title:q('title').value,topic:q('topic').value,directions:q('directions').value,fields:[...labels],layout:q('layout').value,columns:Number(q('columns').value),videoUrl:q('layout').value==='video'?q('video').value:'',simple:q('simple').checked,includeDraft:q('draft').checked,coachLevel:q('coach-level').value,coachGoal:q('coach-goal').value,coachStart:q('coach-start').value,images:images.map(v=>({...v}))};}
  function preview(){q('prompt').value=organizerDirectionsChoice(selection.prompt,q('directions').value);const video=q('video').value.trim();q('video-status').textContent=!video?'Paste a video link to enable playback.':approvedYouTubeId(video)?'Link format is valid. Playback also depends on YouTube embedding permissions and school filters.':'Enter a valid YouTube video or share link.';try {const board=makeThinkingBoard(config());drawThinkingPreview(q('preview'),board,{selectedImageId});const plan=board.pages[0].organizerCoach;
    q('coach-description').textContent=ORGANIZER_COACH_LEVELS.find(x=>x.id===plan.level).description;
    q('coach-goal').placeholder=plan.goal;q('coach-start').placeholder=plan.start;
    q('coach-goal-wrap').hidden=q('coach-start-wrap').hidden=plan.level==='off';
    q('preview-coach').disabled=q('preview-help').disabled=plan.level==='off';q('use').disabled=importBusy;status(importBusy?'Importing image…':'Ready to open or save.');}catch(e){q('use').disabled=true;q('preview-coach').disabled=q('preview-help').disabled=true;status(e.message);}}
  function selectTemplate(t){selection=t;labels=[...t.fields];q('template').value=t.id;q('title').value=t.name;q('topic').value='';q('directions').value=t.prompt;q('prompt').value='';q('layout').value=t.layout;q('columns').value=t.fields.length===3?'3':'2';q('simple').checked=false;q('draft').checked=Boolean(t.draft);q('video').value='';q('coach-goal').value='';q('coach-start').value='';renderLabels();preview();}
  function applyConfig(c){const found=THINKING_TEMPLATES.find(t=>t.id===c.templateId);if(!found)return;selectTemplate(found);q('category').value='All';q('search').value='';listTemplates();q('title').value=c.title;q('topic').value=c.topic;q('directions').value=c.directions;labels=c.fields.slice(0,12);q('layout').value=c.layout;q('columns').value=String(c.columns);q('video').value=c.videoUrl;q('draft').checked=Boolean(c.includeDraft);q('simple').checked=Boolean(c.simple);q('coach-level').value=ORGANIZER_COACH_LEVELS.some(x=>x.id===c.coachLevel)?c.coachLevel:'guided';q('coach-goal').value=c.coachGoal||'';q('coach-start').value=c.coachStart||'';images=normalizeStudioImages(c.images);selectedImageId=images.at(-1)?.id||'';refreshImageControls();imageStatus(images.length?'Saved images restored. Drag to move or resize.':'Click a location in the preview to paste there.');renderLabels();preview();}
  const imageStatus=(message)=>q('image-status').textContent=message;
  function selectedImage(){return images.find(o=>o.id===selectedImageId);}
  function refreshImageControls(){
    q('image-controls').hidden=!images.length;q('image-select').replaceChildren();
    images.forEach((o,i)=>opt(q('image-select'),o.id,`${i+1}. ${o.name}`));
    const image=selectedImage();q('image-select').value=image?.id||'';
    q('image-remove').disabled=!image;q('image-size').disabled=!image;
    if(image){q('image-size').max=String(Math.max(24,Math.floor(Math.max(image.width,image.height)*Math.min((WIDTH-image.x)/image.width,(HEIGHT-image.y)/image.height))));q('image-size').value=String(Math.round(Math.max(image.width,image.height)));}
  }
  function point(event){const rect=q('preview').getBoundingClientRect();return {x:(event.clientX-rect.left)*WIDTH/rect.width,y:(event.clientY-rect.top)*HEIGHT/rect.height};}
  function replaceImage(image){images=images.map(o=>o.id===image.id?image:o);refreshImageControls();preview();}
  async function importFiles(files){
    if(!files.length)return;if(importBusy){imageStatus('Please wait for the current image to finish importing.');return;}
    importBusy=true;q('image-import').disabled=q('save').disabled=q('load').disabled=q('delete').disabled=true;preview();
    let added=0,error='';
    try{
      for(const file of files){if(images.length>=STUDIO_IMAGE_LIMIT){error=`This template holds up to ${STUDIO_IMAGE_LIMIT} images. Remove an image to add another.`;break;}
        try{const decoded=await readStudioImageFile(file,d.ownerDocument);if(!d.isConnected)return;
          const pos=imagePoint||{x:q('layout').value==='video'?660:450,y:260};
          const frame=studioImageFrame(decoded.width,decoded.height,pos.x+added*15,pos.y+added*15);
          const [image]=normalizeStudioImages([{...frame,src:decoded.src,name:decoded.name}]);
          if(!image)throw new Error('Could not prepare this picture.');
          images.push(image);selectedImageId=image.id;added++;
        }catch(e){error=e.message;}
      }
    }finally{importBusy=false;q('image-import').disabled=q('save').disabled=false;q('load').disabled=q('delete').disabled=!saved.length;refreshImageControls();preview();}
    imageStatus(error||(added===1?'Image added. Drag it or use the size slider.':`${added} images added. Drag them or use the size slider.`));
  }
  q('image-import').addEventListener('click',()=>q('image-file').click());
  q('image-file').addEventListener('change',()=>{const files=Array.from(q('image-file').files||[]);q('image-file').value='';void importFiles(files);});
  d.addEventListener('paste',event=>{const files=studioClipboardImages(event.clipboardData);if(!files.length)return;event.preventDefault();event.stopPropagation();void importFiles(files);},{capture:true});
  q('image-select').addEventListener('change',()=>{selectedImageId=q('image-select').value;refreshImageControls();preview();});
  q('image-size').addEventListener('input',()=>{const image=selectedImage();if(image)replaceImage(resizeStudioImage(image,Number(q('image-size').value)/Math.max(image.width,image.height)));});
  function removeSelected(){if(!selectedImage())return;images=images.filter(o=>o.id!==selectedImageId);selectedImageId=images.at(-1)?.id||'';refreshImageControls();preview();imageStatus('Image removed.');}
  q('image-remove').addEventListener('click',removeSelected);
  const previewCanvas=q('preview');
  previewCanvas.addEventListener('pointerdown',event=>{
    if(event.button!==undefined&&event.button!==0)return;const p=point(event);imagePoint=p;const current=selectedImage(),handle=current&&Math.abs(p.x-current.x-current.width)<=18&&Math.abs(p.y-current.y-current.height)<=18;
    const hit=handle?current:[...images].reverse().find(o=>p.x>=o.x&&p.x<=o.x+o.width&&p.y>=o.y&&p.y<=o.y+o.height);
    if(!hit)return;event.preventDefault();previewCanvas.focus({preventScroll:true});previewCanvas.setPointerCapture?.(event.pointerId);selectedImageId=hit.id;dragImage={original:{...hit},start:p,resize:!!handle};refreshImageControls();preview();
  });
  previewCanvas.addEventListener('pointermove',event=>{
    if(!dragImage)return;const p=point(event),{original,start,resize}=dragImage,dx=p.x-start.x,dy=p.y-start.y;
    replaceImage(resize?resizeStudioImage(original,Math.max(.01,1+(dx*original.width+dy*original.height)/(original.width**2+original.height**2))):moveStudioImage(original,original.x+dx,original.y+dy));
  });
  for(const name of ['pointerup','pointercancel','lostpointercapture'])previewCanvas.addEventListener(name,()=>{dragImage=null;});
  previewCanvas.addEventListener('keydown',event=>{
    const image=selectedImage();if(!image)return;
    const shift=event.shiftKey?15:3,offset={ArrowLeft:[-shift,0],ArrowRight:[shift,0],ArrowUp:[0,-shift],ArrowDown:[0,shift]}[event.key];
    if(offset){event.preventDefault();replaceImage(moveStudioImage(image,image.x+offset[0],image.y+offset[1]));}
    else if(event.key==='Delete'||event.key==='Backspace'){event.preventDefault();removeSelected();}
  });
  refreshImageControls();
  q('category').addEventListener('change',listTemplates);q('search').addEventListener('input',listTemplates);q('template').addEventListener('change',()=>{const t=THINKING_TEMPLATES.find(x=>x.id===q('template').value);if(t)selectTemplate(t);});
  q('prompt').addEventListener('change',()=>{if(q('prompt').value==='__custom__'){q('directions').focus();return;}q('directions').value=q('prompt').value||selection.prompt;preview();});
  q('simple').addEventListener('change',()=>{labels=[...(q('simple').checked?selection.simple:selection.fields)];renderLabels();preview();});
  for(const name of ['title','topic','directions','columns','video','draft','coach-level','coach-goal','coach-start'])q(name).addEventListener('input',preview);
  q('layout').addEventListener('change',()=>{updateOptions();preview();});
  function previewCoach(intro){try{const board=makeThinkingBoard(config());showOrganizerCoach({plan:board.pages[0].organizerCoach,title:board.title,intro,host:document.body,bobImage});}catch(e){status(e.message);}}
  q('preview-coach').addEventListener('click',()=>previewCoach(true));q('preview-help').addEventListener('click',()=>previewCoach(false));
  q('add').addEventListener('click',()=>{if(labels.length<12){labels.push(`Box ${labels.length+1}`);renderLabels();preview();q('labels').lastElementChild?.querySelector('input')?.focus();}});
  q('remove').addEventListener('click',()=>{if(labels.length>1){labels.pop();renderLabels();preview();}});
  function persist(item){if(!key){status('Sign in to save templates or prompts.');return;}if(!item.name.trim()){status('Enter an activity name first.');return;}const next=[item,...saved.filter(x=>x.kind!==item.kind||x.name!==item.name)].slice(0,50);if(saveSaved(store,key,next)){saved=next;listSaved();q('saved').value='0';status(`Saved ${item.kind} to this browser.`);}else status('Could not save to this browser.');}
  q('save').addEventListener('click',()=>{try{const c=config();makeThinkingBoard(c);persist({kind:'template',name:short(c.title,60),config:c});}catch(e){status(e.message);}});
  q('save-prompt').addEventListener('click',()=>{const c=config();if(!c.directions.trim()){status('Enter directions before saving.');return;}persist({kind:'prompt',name:short(c.title,60),directions:short(c.directions,280)});});
  q('load').addEventListener('click',()=>{if(q('saved').value==='')return;const item=saved[Number(q('saved').value)];if(item?.kind==='prompt'){q('directions').value=item.directions;preview();}else if(item?.kind==='template')applyConfig(item.config);});
  q('delete').addEventListener('click',()=>{if(q('saved').value==='')return;const next=saved.filter((_,i)=>i!==Number(q('saved').value));if(saveSaved(store,key,next)){saved=next;listSaved();status('Saved item removed.');}else status('Could not remove saved item.');});
  q('use').addEventListener('click',()=>{try{const result=onUse?.(makeThinkingBoard(config()));if(result!==false)d.close();}catch(e){status(e.message);}});
  q('close').addEventListener('click',()=>d.close());d.addEventListener('keydown',event=>event.stopPropagation());d.addEventListener('close',()=>d.remove(),{once:true});
  document.body.append(d);listTemplates();selectTemplate(selection);if(selection.layout==='video'&&approvedYouTubeId(initialVideoUrl)){q('video').value=initialVideoUrl;preview();}listSaved();d.showModal();return d;
}
