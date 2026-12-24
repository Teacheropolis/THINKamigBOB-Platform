import {shortcut,messageTargets,actionButtons,cardButtons} from './message-actions.mjs';
import {audioControls,bobMuted} from './bob-audio.mjs';
// Chrom Voice 4 always means the fourth US English entry in device order.
export function chromVoice4(voices){
 const male=/\b(male|guy|andrew|brian|evan|aaron|nathan|tom|daniel|alex|fred|oliver|reed|ryan|david|mark|matthew|joey|james|arthur|christopher|rishi|eric|brandon|roger|stephen|jamie|alexander)\b/i;
 const female=/\b(female|zira|samantha|ava|susan|victoria|karen|jenny|aria|emma|michelle|moira|allison|siri female|sandy|shelley|tessa|serena|catherine|zoe|joanna|kendra|salli|kimberly|sara|natasha|hazel)\b|^Google US English$/i;

   const english=voices.filter(v=>/^en\b/i.test(v.lang.replace('_','-')));
   const us=english.filter(v=>/^en[-_]US/i.test(v.lang));
   const fourth=us[3];
   if(fourth)return fourth;
   const numbered=us.find(v=>/\b(?:english|voice)\s*0?4\b/i.test(v.name));
   if(numbered)return numbered;
   const match=v=>male.test(v.name)&&!female.test(v.name);
   return us.find(match)||english.find(match)||us[0]||english[0];
}

const style=`<style>
:is(#student-todays-activities,.guided-page) .bob-guide{display:flex;align-items:center;gap:10px;scroll-margin-top:92px;color:#0b3151;font:600 16px/1.4 system-ui}
.bob-guide>img{aspect-ratio:600/582;width:clamp(110px,12vw,156px);flex:none;position:relative;z-index:1}
.bob-guide .bob-bubble{flex:1;position:relative;background:white;border:2px solid #11669c;padding:12px 16px;border-radius:18px;box-shadow:0 4px 0 #0c3c6417}
.bob-guide .bob-bubble:before{content:"";position:absolute;left:-9px;top:43%;width:14px;height:14px;background:white;border:solid #11669c;border-width:0 0 2px 2px;transform:rotate(45deg)}
:is(#student-todays-activities,.guided-page) .bob-guide strong{display:block;color:#064b86;font:800 19px/1.3 system-ui}
.bob-guide .bob-actions{display:flex;flex-wrap:wrap;gap:6px;margin-top:7px}
:is(#student-todays-activities,.guided-page) .bob-guide button{padding:6px 12px;background:#e3f2ff;color:#093b61;border:1px solid #87bedd;border-radius:12px;font:700 14px system-ui;cursor:pointer}
:is(#student-todays-activities,.guided-page) .bob-guide button[data-find]{background:#0066cd!important;color:white!important;overflow-wrap:anywhere;min-width:0;border-color:#0054bb}
:is(#student-todays-activities,.guided-page) .bob-guide button[data-find=extra]{background:#007439!important;border-color:#006734}
:is(#student-todays-activities,.guided-page) .bob-guide button:disabled{opacity:.55;cursor:default}
#student-todays-activities [data-bob-glow]{--light:#058aff;--aura:#00acff99;outline:4px solid var(--light);outline-offset:0;box-shadow:0 0 10px 4px var(--aura),0 0 21px 4px var(--aura);border-radius:16px;scroll-margin:90px}
#student-todays-activities [data-bob-glow][data-found]{position:relative}
#student-todays-activities [data-bob-glow][data-found]::after{content:attr(data-found);position:absolute;top:6px;left:50%;transform:translateX(-50%);padding:6px 12px;background:#ffdf50;color:#092743;border:2px solid #092743;border-radius:18px;font-weight:900;white-space:nowrap;pointer-events:none;z-index:2}
#student-todays-activities [data-bob-glow=extra]{--light:#00e457;--aura:#04ed7099}
@media(prefers-reduced-motion:no-preference){
 #student-todays-activities [data-bob-glow]{animation:bobLight 1.3s ease-in-out 3}
 #student-todays-activities [data-plan-step][data-current]{animation:stepBreathe 2.6s ease-in-out infinite}
 @keyframes stepBreathe{0%,100%{background:#ffefb4;transform:scale(1)}50%{background:#ffd35d;transform:scale(1.017);box-shadow:0 0 8px #ffbf4477}}
 @keyframes bobLight{50%{outline-width:6px;box-shadow:0 0 15px 7px var(--aura),0 0 26px 6px var(--aura)}}
}
@media(max-width:540px){
 :is(#student-todays-activities,.guided-page) .bob-guide{align-items:flex-start;gap:1px;font-size:15px}
 .bob-guide>img{width:82px;margin-left:-9px}
 .bob-guide .bob-bubble{padding:10px}
 .bob-guide .bob-bubble:before{top:26px}
 :is(#student-todays-activities,.guided-page) .bob-guide strong{font-size:17px}
}
.bob-guide [data-fold]{display:none}
.bob-guide [role=status]{overflow-wrap:anywhere}
.bob-guide .bob-actions{align-items:center}
:is(#student-todays-activities,.guided-page) .bob-guide button[aria-pressed=false]{background:#ffe7b5;color:#653408;border-color:#c4913c}
@media(min-width:960px){
 .guided-page:has(>.bob-guide){grid-auto-rows:min-content;align-content:start;align-items:start}
 .guided-page:has(>.bob-guide)>.bob-guide{grid-row:1/span 12!important}
 .guided-page:has(>.bob-guide)>:not(.bob-guide,.ev-banner,.op-banner){margin-top:15px!important}
 .guided-page .platform-evidence-workspace{container-type:inline-size}
 .guided-page :is(.op-banner,.ev-banner) img{max-width:56px}

 :is(#student-todays-activities.iw,.guided-page):has(>.bob-guide){
  --spread:min(96vw,1460px);
  width:var(--spread)!important;max-width:none!important;margin-inline:calc(50% - var(--spread)/2)!important;
  grid-template-columns:clamp(245px,23vw,350px) minmax(0,1fr);
  gap:0 clamp(16px,1.8vw,28px);padding:clamp(14px,1.25vw,20px);overflow:visible;
 }
 :is(#student-todays-activities.iw,.guided-page):has(>.bob-guide)>:not(.bob-guide){grid-column:2;min-width:0}
 :is(#student-todays-activities.iw,.guided-page):has(>.bob-guide)>.iw-group{margin-top:15px}
 :is(#student-todays-activities.iw,.guided-page):has(>.bob-guide) .iw-head{padding:6px 15px;gap:10px}
 :is(#student-todays-activities.iw,.guided-page):has(>.bob-guide) .iw-head img{width:52px}
 :is(#student-todays-activities.iw,.guided-page) .bob-guide{
  grid-column:1;grid-row:1/span 5;align-self:start;position:sticky;top:84px;
  flex-direction:column-reverse;gap:14px;min-width:0;max-height:calc(100dvh - 122px)
 }
 .bob-guide>img{width:min(100%,36dvh);height:auto;max-height:36dvh;object-fit:contain;filter:drop-shadow(0 8px 5px #0a35562b)}
 .bob-guide .bob-bubble{width:100%;box-sizing:border-box;min-height:0;display:flex;flex-direction:column;gap:12px;padding:16px}
 .bob-guide .bob-bubble:before{top:auto;bottom:-9px;left:48%;transform:rotate(-45deg)}
 .bob-guide [role=status]{overflow:auto;min-height:0}
 :is(#student-todays-activities,.guided-page) .bob-guide strong{margin-bottom:7px;font-size:clamp(18px,1.5vw,22px)}
 .bob-guide .bob-actions{margin:0;display:grid;grid-template-columns:1fr 1fr;flex:none}
 :is(#student-todays-activities,.guided-page) .bob-guide button{min-height:38px;padding:6px}
 .bob-guide button[data-find]{grid-column:1/-1}
 @media(max-height:800px){
  .bob-guide>img{max-height:34dvh;width:min(100%,35dvh)}
  :is(#student-todays-activities.iw,.guided-page) .bob-guide{font-size:15px;line-height:1.3}
  .bob-guide .bob-bubble{padding:12px}
 }
 @media(max-height:650px){
  :is(#student-todays-activities.iw,.guided-page) .bob-guide{gap:8px;font-size:14px;line-height:1.26}
  .bob-guide>img{width:min(100%,28dvh);max-height:27dvh}
  .bob-guide .bob-bubble{padding:10px;gap:7px}
  :is(#student-todays-activities,.guided-page) .bob-guide button{min-height:32px}
 }
 @media(max-height:500px){
  :is(#student-todays-activities.iw,.guided-page) .bob-guide{position:static;max-height:none}
 }
}
@media(max-width:959px){
 :is(#student-todays-activities.iw,.guided-page) .bob-guide{gap:4px;align-items:center}
 .bob-guide>img{width:clamp(100px,22vw,175px)}
 .bob-guide [data-fold]{display:inline-block}
 .bob-guide:has([data-fold][aria-expanded=false]) [role=status] span,
 .bob-guide:has([data-fold][aria-expanded=false]) [data-find]{display:none}
 .bob-guide .bob-bubble{min-width:0}
 :is(#student-todays-activities,.guided-page) .bob-guide button{min-height:34px;padding:5px 9px}
}
</style>`;

export function activityProp(title,task=''){
 const choose=text=>{
   if(/sketch|draw|illustrat|invent an idea/i.test(text))return 'sketch';
   if(/measure|length|ruler|plan|dimension/i.test(text))return 'plan';
   if(/model|construct|assemble|build/i.test(text))return 'hat';
   if(/improve|redesign|repair|fix/i.test(text))return 'improve';
   if(/test|investigate|observ|inspect|experiment|compare/i.test(text))return 'test';
   if(/photo|picture|video|screenshot|record|film/i.test(text))return 'capture';
 };
 return choose(title)||choose(task)||'reflect';
}

export function directions(work,extras,options,gated,completed){
 const required=work.filter(row=>row.must&&!row.done);
 const [first,second]=required;
 const blue=first?[first]:work;
 const green=options.flatMap((o,i)=>!o.locked&&o.status!=='Ask my teacher'?[extras[i]]:[]);
 const lights=new Map();
 if(gated)return {lights,title:'Start with Looksee.',detail:'Finish your reflection first. Then come back here.'};
 for(const item of blue)lights.set(item.el,'work');
 for(const card of green)lights.set(card,'extra');
 const praise=completed==='saved'?'Saved to your Vault and notebook! ':completed?'Nice work! ':'';
 if(first){
   const number=work.indexOf(first)+1;
   const title=praise+(number===1?'Start with ':'Next up, ')+first.title+'.';
   const body=first.el.querySelector('.iw-body');
   const task=(body?.querySelector('details p')||body?.querySelector('p'))?.textContent.trim();
   const instruction=task&&task.length<=185?task:'Open the glowing blue card and follow its directions.';
   const after=second?'Next, look for “'+second.title+'.”':
     work.length>1?'Then you can choose any blue activity.':'Then you can revisit your work.';
   const opening=options.filter(o=>o.unlocks);
   const extra=opening.length===1?' You’ll also unlock '+opening[0].label+' in green.':
     opening.length?' You’ll also unlock green Tinkerings.':green.length?' You can also choose a green Tinkering.':'';
   return {lights,title,prop:activityProp(first.title,task),detail:instruction+' When you’re done, select “I finished step '+number+'.” '+after+extra};
 }
 if(!lights.size)return {lights,title:praise+'No activities are open yet.',detail:options.some(o=>o.status==='Ask my teacher')?'You can ask your teacher for Thinkery Time.':'Check with your teacher for the next step.'};
 const both=blue.length&&green.length;
 const title=praise+(lights.size>1?'You choose!':'Start with '+(blue[0]?.title||options[extras.indexOf(green[0])].label)+'.');
 const detail=both?'Pick any glowing blue Thinkering or try a green Tinkering for fun.':
   blue.length?'Choose a glowing blue Thinkering.':'Choose a glowing green Tinkering.';
 return {lights,title,detail:detail+(options.some(o=>o.status==='Ask my teacher')?' Ask your teacher first for cards marked “Ask My Teacher.”':'')};
}

export function walkBob(bob,prop){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 bob.getAnimations().forEach(a=>a.cancel());
 bob.style.visibility='hidden';
 bob.onerror=()=>{bob.onerror=null;bob.onload=null;bob.style.visibility='';bob.src='./assets/images/whiteboard-bob.webp?v=clear1'};
 bob.onload=()=>{
   bob.style.visibility='';
   if(!reduced&&bob.offsetWidth)bob.animate([{transform:'translateX(-'+Math.max(bob.width,bob.getBoundingClientRect().right)+'px)'},{transform:'translateX(0)'}],{duration:3000,easing:'linear'});
 };
 bob.src='./assets/images/thinkery-bob.svg?visit='+Date.now()+'#'+prop;
}
export function thinkeryGuide(signal,api){
 let panel,box,bob,sync,replay,utterance,timer,visible=false,latest,previous='',praise=false;
 function stop(){
   clearTimeout(timer);
   if(utterance){utterance=null;window.speechSynthesis?.cancel()}
 }
 function speak(retry=true){
   const synth=window.speechSynthesis;
   if(!visible||document.hidden||bobMuted()||!synth||!window.SpeechSynthesisUtterance)return;
   const selected=chromVoice4(synth.getVoices());
   if(!selected&&retry){timer=setTimeout(()=>speak(false),600);return}
   const line=new SpeechSynthesisUtterance(latest.title+' '+latest.detail);
   line.lang=selected?.lang||'en-US';line.pitch=1.04;
   if(selected)line.voice=selected;
   line.onend=line.onerror=()=>{if(utterance===line)utterance=null};
   utterance=line;synth.speak(line);
 }
 function play(){
   stop();
   if(!visible||!latest)return;
   walkBob(bob,latest.prop||'reflect');
   speak();
 }
 function attach(){
   box=document.createElement('aside');box.className='bob-guide';box.setAttribute('aria-label','Bob’s directions');
   box.innerHTML=style+'<img src="./assets/images/whiteboard-bob.webp?v=clear1" alt="Bob"><div class="bob-bubble"><div role="status" aria-atomic="true"><strong></strong><span></span></div><div class="bob-actions"><button type="button">↻ Replay</button><button type="button" title="Chrom Voice 4"></button><button type="button" data-fold aria-expanded="false">Directions</button></div></div>';
   panel.querySelector('.iw-head,.op-banner,.ev-banner').after(box);
   bob=box.querySelector('img');
   replay=box.querySelector('button');
   sync=audioControls(box,play,stop,signal);
   const fold=box.querySelector('[data-fold]');
   fold.onclick=()=>{
     const expanded=fold.getAttribute('aria-expanded')!=='true';
     fold.setAttribute('aria-expanded',String(expanded));
     fold.textContent=expanded?'Hide directions':'Directions';
   };
   if(bobMuted()||replay.hidden)fold.click();
 }
 function leave(){
   visible=false;stop();previous='';praise=false;
   if(panel?.classList.contains('guided-page')){panel.classList.remove('guided-page');box?.remove()}
   panel?.querySelectorAll('[data-bob-glow]').forEach(el=>delete el.dataset.bobGlow);
 }
 signal.addEventListener('abort',leave,{once:true});
 return {
   stop,
   visit(on){
     if(!on){leave();return}
     if(!visible){previous='';visible=true;sync?.()}
   },
   update(target,work,extras,options,gated,event,message){
     if(!visible||!target)return;
     if(message)target.classList.add('guided-page');
     if(target!==panel||!box?.isConnected){
       panel=target;
       if(!box)attach();
       else panel.querySelector('.iw-head,.op-banner,.ev-banner').after(box);
       previous='';
     }
     if(event)praise=event==='undo'?false:event;
     latest=message?{...message,lights:new Map()}:directions(work,extras,options,gated,praise);
     const {lights,title,detail}=latest;
     for(const el of panel.querySelectorAll('[data-bob-glow]'))if(!lights.has(el))delete el.dataset.bobGlow;
     lights.forEach((color,el)=>{if(el.dataset.bobGlow!==color)el.dataset.bobGlow=color});
     const text=title+detail+Array.from(lights.values()).join();
     if(previous===text&&!event)return;
     const announce=!previous||event;
     if(!announce&&utterance&&latest.title!==box.querySelector('strong').textContent)stop();
     previous=text;
     const actions=box.querySelector('.bob-actions');
     actions.querySelectorAll('[data-find],[data-bob-open]').forEach(b=>b.remove());
     const ids=messageTargets(title+' '+detail);
     if(gated||title==='Start with Looksee.')ids.push('captains-log');
     if(panel.querySelector('details.platform-student-reflection-form'))ids.push('captains-log');
     actionButtons(actions,api,ids,replay);
     if(message&&panel.querySelector('[data-camera-example]:not([hidden])'))shortcut(actions,'Camera',()=>{
       const control=panel.querySelector('[data-camera-example]:not([hidden]) [data-action="evidence-camera-open"]');
       if(control&&!control.disabled)control.click()
     },replay);
     for(const color of ['work','extra']){
       const count=Array.from(lights.values()).filter(value=>value===color).length;
       if(!count)continue;
       const jump=document.createElement('button');
       jump.type='button';jump.dataset.find=color;
       const target=Array.from(lights.keys()).find(el=>lights.get(el)===color);
       const name=color==='work'?work.find(row=>row.el===target)?.title:options[extras.indexOf(target)]?.label;
       if(count===1&&name){
         const before=actions.childElementCount;
         cardButtons(actions,target,name,api,replay);
         if(actions.childElementCount>before)continue
       }
       jump.textContent='Find '+(count===1&&name&&name.length<=36?name:color==='work'?'blue activities':'green activities');
       jump.onclick=()=>{
         const first=panel.querySelector('[data-bob-glow='+color+']');
         if(!first)return;
         panel.querySelectorAll('[data-found]').forEach(el=>delete el.dataset.found);
         for(const card of panel.querySelectorAll('[data-bob-glow='+color+']')){
           card.dataset.found=count===1?'↓ Start here':'↓ Your choice';
           clearTimeout(card.bobFindTimer);
           card.bobFindTimer=setTimeout(()=>delete card.dataset.found,3500);
         }
         first.tabIndex=-1;first.focus({preventScroll:true});first.scrollIntoView({block:'center'});
       };
       actions.insertBefore(jump,replay);
     }
     box.querySelector('strong').textContent=title;
     box.querySelector('span').textContent=detail;
     if(announce){box.querySelector('[role=status]').scrollTop=0;sync();play()}
     if(event&&!message){box.tabIndex=-1;box.focus({preventScroll:true});box.scrollIntoView({block:'start'})}
   }
 };
}
