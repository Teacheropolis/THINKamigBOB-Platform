// A tab-local rehearsal. Never read a signed-in teacher's classroom or write practice work to it.
export function practiceTeacher({tour,panel,board,session,read,show,code}){
 const dialog=document.createElement('dialog');
 dialog.setAttribute('aria-label','Practice teacher dashboard');
 dialog.style.cssText='padding:0;border:0;inset:0;margin:0;width:100%;height:100%;max-width:none;max-height:none;background:#f2f5f4;color:#133650;overflow:auto';
 tour.append(dialog);
 const host=document.createElement('div');dialog.append(host);
 const ui=host.attachShadow({mode:'open'});
 ui.innerHTML=`<style>
 *{box-sizing:border-box} [hidden]{display:none!important}
 :host{display:block;font:500 16px/1.5 system-ui;color:#133650}
 header{background:linear-gradient(120deg,#0d2940,#184862);color:white;border-bottom:5px solid #cca154}
 .wrap{max-width:1170px;margin:auto;padding:22px 4%}
 .row,nav{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap}
 .brand{display:flex;align-items:center;gap:14px}
 .brand img{width:70px}h1,h2,h3,p{margin:0}h1,h2{font-family:Georgia,serif}h1{font-size:clamp(24px,4vw,34px)}
 small{display:block;font-weight:650;font-size:14px;color:#456274}
 header small{color:#ffde91;letter-spacing:1px}nav{margin-top:20px}
 button,select,input,textarea{font:inherit;color:inherit;border-radius:10px;padding:10px 14px;border:1px solid #89a3ae;background:white}
 button{font-weight:750;cursor:pointer;background:#096963;color:white;border-color:#08514e}
 button:focus-visible,select:focus-visible,input:focus-visible,textarea:focus-visible{outline:3px solid #258fe7;outline-offset:3px}
 nav button,.gold{color:#102b43;background:linear-gradient(#fdfefe,#bbcbd5 44%,#90a9b9 49%,#dbe7ec 87%,#aec4d0);border:2px solid #d7e3e9;box-shadow:inset 0 1px #fff,0 3px 0 #617b8c,0 5px 7px #00182b77}
 nav button{flex:1;min-height:54px;font-size:17px}
 nav button[aria-pressed=true],.gold{background:linear-gradient(#fff2c5,#f4ce74 44%,#eab752 51%,#ffe599 88%,#ffc852);border-color:#f9df9c;box-shadow:inset 0 1px white,0 3px 0 #936526,0 5px 7px #00182b55;color:#132432}
 button:hover{filter:brightness(1.06)}
 .sub{background:white;color:#155754;border:1px solid #73a49f}
 .grid{display:grid;grid-template-columns:1.35fr 1fr;gap:20px;margin:18px 0}
 article{padding:22px;background:white;border:1px solid #c3d2d6;border-radius:17px;box-shadow:0 4px 12px #2646560c}
 h2{font-size:25px}h3{font-size:18px}
 .line{display:block;padding:15px 0;border-bottom:1px solid #dce5e8;overflow-wrap:anywhere}
 .line:last-child{border:0;padding-bottom:0}
 .line p{margin:6px 0;color:#335165;white-space:pre-wrap}
 .pill{background:#e0f2ef;border:1px solid #9ac9c3;color:#12524c;padding:5px 11px;border-radius:10px;font-weight:700;font-size:14px}
 label{display:block;margin:15px 0;font-weight:700}select,textarea{display:block;width:100%;margin-top:6px}
 input[type=checkbox]{width:23px;height:23px;vertical-align:middle;accent-color:#086c60}
 .board{padding:clamp(22px,5vw,60px);background:#123c50;color:#fff9df;border-radius:20px;margin-top:20px;font-size:clamp(22px,3vw,38px)}
 .board h2{color:#ffdc83;font-size:1.35em}.board p{white-space:pre-wrap;overflow-wrap:anywhere;margin:20px 0}
 #data img,video{max-width:100%;max-height:285px}a{color:#075e85}
 #request{margin:14px 0;background:#fff2cb;border:1px solid #d5a554;border-radius:12px;padding:13px}
 @media(max-width:740px){.grid{grid-template-columns:1fr}nav{gap:6px}nav button{font-size:14px;padding:7px 3px;min-height:68px}.brand img{width:50px}article{padding:16px}}
 </style>
 <header><div class="wrap"><div class="row"><div class="brand"><img src="./assets/images/thinkery-bob.svg?v=travel1#idle" alt=""><div><small>BOBISCOOL · PRACTICE</small><h1>Teacher Dashboard</h1></div></div><button class="gold" id="student">View as student →</button></div>
 <nav aria-label="Teacher sections"><button data-tab="settings">Student Platform</button><button data-tab="share">Smartboard &amp; Sharing</button><button data-tab="data">Teacher Data</button></nav></div></header>
 <div class="wrap">
 <div class="row"><div><h3>Sample STEM Class · Bridge Challenge</h3><small id="name"></small></div><span class="pill">Practice only · Resets on reload</span></div>
 <div id="request" hidden></div>
 <section id="settings" class="grid"><article><div class="row"><h2>Today’s Thinkerings</h2><span class="pill" id="count"></span></div><div id="cards"></div></article>
 <article><h2>Student settings</h2><label><input id="auto" type="checkbox" checked> Float BOB on outside links</label>
 <label>Open Tinkerings<select id="rule"><option value="after-starred">After all Must Do steps</option><option value="after-thinkering">After one Thinkering</option><option value="after-evidence">After saving evidence</option><option value="anytime">Anytime</option><option value="teacher-signal">Keep locked</option></select></label>
 <div id="apps"></div><small role="status" id="saved">Changes apply immediately to this practice student.</small></article></section>
 <section id="share" hidden><div class="grid"><article><h2>Class display</h2><label>Message for the class<textarea rows="3" maxlength="320" id="message">Sketch your bridge. Test one change. Save evidence of what you learned.</textarea></label><button id="present">Show class display</button></article>
 <article><h2>Student screens</h2><p class="line">Show this message above the student’s Thinkery cards.</p><button id="post">Show message</button> <button id="hide" class="sub">Remove</button><p id="posted" role="status"></p></article></div></section>
 <section id="data" hidden><div class="grid"><article><h2>Evidence Vault</h2><div id="work"></div></article><article><h2>Looksee</h2><div class="line"><strong>What did you change after your first test? How did it help your bridge?</strong><p id="reflection"></p></div><h2>Messages &amp; help</h2><div id="messages"></div></article></div></section>
 <small>Use View as student and Teacher Dashboard in this tab to keep the same work. No real class records change.</small>
 </div>`;
 const q=id=>ui.getElementById(id);
 const append=(target,tag,text,cls='')=>{const el=document.createElement(tag);el.className=cls;el.textContent=text;target.append(el);return el};
 const announce=()=>q('saved').textContent='Updated for this practice student.';
 const banner=document.createElement('div');banner.className='tour-entry-tip';banner.hidden=true;banner.style.whiteSpace='pre-wrap';panel.before(banner);
 q('auto').onchange=()=>{board.dataset.autoFloatBob=String(q('auto').checked);announce()};
 q('rule').onchange=()=>{
   for(const group of panel.querySelectorAll('[data-tk-rule]'))group.dataset.tkRule=q('rule').value;
   panel.refreshTinkerings?.();announce();
 };
 for(const card of panel.querySelectorAll('[data-tt-app]')){
   const id=card.dataset.ttApp;
   const label=append(q('apps'),'label',card.querySelector('h4').textContent);
   const select=append(label,'select','');
   for(const [key,title] of [['rule','Use Tinkerings rule'],['ask','Ask my teacher'],['soon','Coming soon']])select.add(new Option(title,key));
   select.value=session.modes[id]||'rule';
   select.onchange=()=>{session.modes[id]=select.value;session.refresh?.(id);announce()};
 }
 q('post').onclick=()=>{banner.textContent=q('message').value.trim();banner.hidden=!banner.textContent;q('posted').textContent=banner.hidden?'Enter a message first.':'Showing in The Thinkery.'};
 q('hide').onclick=()=>{banner.hidden=true;q('posted').textContent='Message removed.'};
 q('present').onclick=()=>{
   const stage=document.createElement('dialog');stage.style.cssText=dialog.style.cssText;stage.style.background='#123c50';
   const box=append(stage,'div','','board');append(box,'h2','Bridge Challenge');append(box,'p',q('message').value);
   append(box,'button','Back to dashboard','gold').onclick=()=>stage.close();stage.onclose=()=>stage.remove();ui.append(stage);stage.showModal();
 };
 function render(){
   const {items,notes,reflection}=read();
   const alias=tour.querySelector('#student-orientation-title').textContent;
   q('name').textContent='Sample Student · '+(alias==='Sample Student'?'Sample Bob':alias)+' · Class code '+code;
   q('cards').replaceChildren();let done=0,must=0;
   for(const card of panel.querySelectorAll('.iw-assigned .iw-card')){
     const row=append(q('cards'),'div','','line');
     const state=card.querySelector('[data-plan-step]')?.textContent;
     if(card.hasAttribute('data-must')){must++;if(card.querySelector('[data-plan-done]')?.textContent==='Undo completion')done++}
     append(row,'small',state||'Optional');
     append(row,'h3',card.querySelector('h4')?.textContent);
     append(row,'p',card.dataset.helpDirections||card.querySelector('.iw-body p')?.textContent||'');
   }
   q('count').textContent=done+' of '+must+' complete';
   q('work').replaceChildren();if(!items.length)append(q('work'),'p','No evidence saved yet.','line');
   for(const item of items){
     const row=append(q('work'),'div','','line');
     append(row,'small',item.example?'Example work':item.type+' · '+new Date(item.savedAt).toLocaleTimeString());
     append(row,'h3',item.title);append(row,'p',item.detail);
     if(item.demoMediaUrl){const media=append(row,item.type==='Video'?'video':'img','');media.src=item.demoMediaUrl;media.controls=true;media.alt=item.title}
     if(item.projectUrl||item.demoFileUrl){const a=append(row,'a','Open work');a.href=item.projectUrl||item.demoFileUrl;a.target='_blank';a.rel='noopener noreferrer';if(item.demoFileUrl)a.download=item.fileName}
   }
   q('reflection').textContent=reflection||'No Looksee saved yet.';
   q('messages').replaceChildren();
   if(!notes.length)append(q('messages'),'p','No messages yet.','line');
   for(const note of notes){
     const row=append(q('messages'),'div','','line');
     append(row,'small',note.activity||note.mood||'Message');append(row,'p',note.text||'');
     for(const r of note.replies)append(row,'p','Teacher · '+r.text);
     const field=append(row,'textarea','');field.placeholder='Write a practice reply';field.maxLength=260;field.setAttribute('aria-label','Practice reply');
     append(row,'button','Reply').onclick=()=>{if(field.value.trim()){note.replies.push({at:Date.now(),text:field.value.trim()});render()}};
   }
   const request=q('request');request.replaceChildren();request.hidden=!session.pending;
   if(session.pending && session.until>Date.now()){
     append(request,'strong',session.pending+' ');
     for(const button of session.actions)append(request,'button',button.textContent).onclick=()=>{button.click();render()};
   }
 }
 const select=id=>{for(const b of ui.querySelectorAll('[data-tab]')){const on=b.dataset.tab===id;b.setAttribute('aria-pressed',String(on));q(b.dataset.tab).hidden=!on}};
 for(const b of ui.querySelectorAll('[data-tab]'))b.onclick=()=>select(b.dataset.tab);
 select('settings');
 const open=()=>{
   if(tour.querySelector('[data-evidence-camera-preview]')?.srcObject){window.alert('Stop the camera before switching to the teacher dashboard.');return}
   session.feedback?.sync();render();dialog.showModal();dialog.scrollTop=0;document.title='Teacher Dashboard · Practice'};
 const feedbackButton=append(ui.querySelector('nav'),'button','Feedback Assistant');
 feedbackButton.onclick=()=>{dialog.close();session.feedback.open('teacher')};
 q('student').onclick=()=>dialog.close();
 dialog.onclose=()=>{document.title='Sample Student · Bobiscool';for(const v of ui.querySelectorAll('video'))v.pause()};
 tour.querySelector('[data-teacher-view]').onclick=open;
 return open;
}
