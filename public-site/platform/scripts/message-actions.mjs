// Resolve only known student destinations. Never turn free text into a URL.
export const destinations={
 'captains-log':'Looksee','inventors-workshop':'The Thinkery','evidence-vault':'Evidence Vault',
 'mission-briefing':'Today’s Spark',choices:'Tinkerings',lookbook:'My Lookbook',home:'Castle',
 notebook:'Notebook',feedback:'My feedback',writing:'Writing Prompts',messages:'Messages',tutorial:'Tutorial',directions:'Directions'
};
const names=[
 ['captains-log',/\blooksee\b/i],['evidence-vault',/\b(?:evidence\s+)?vault\b/i],
 ['inventors-workshop',/\bthinker(?:y|ings?)\b/i],['choices',/\btinkerings?\b/i],
 ['mission-briefing',/\bspark\b/i],['lookbook',/\blookbook\b/i],['home',/\b(?:castle|bobiscool)\b/i],
 ['notebook',/\bnotebook\b/i],['feedback',/\bfeedback\b/i],['writing',/\bwriting prompts?\b/i],
 ['messages',/\bmessages\b/i],['tutorial',/\btutorial\b/i],['directions',/\bdirections\b/i]
];
export function messageTargets(text){
 const out=new Set();
 for(const line of String(text).split(/[.!?\n;]/)){
  const go=line.match(/\b(?:open|go to|head to|return to|start with|finish|complete|check|visit|switch to|find|review|see)\s+(.+)/i);
  if(!go||/\b(?:not|never|don’t|don't|cannot|can't|can’t)\s+$/i.test(line.slice(0,go.index)))continue;
  for(const [id,re] of names)if(re.test(go[1]))out.add(id)
 }
 return [...out]
}
export function shortcut(host,title,run,before=null){
 const b=host.ownerDocument.createElement('button');
 b.type='button';b.setAttribute('data-bob-open','');b.textContent='Open '+title;
 b.setAttribute('style','display:block;grid-column:1/-1;max-width:100%;margin:6px 0;padding:9px 14px;border-radius:12px;border:2px solid #075444;background:#086751!important;color:white!important;font:750 16px/1.25 system-ui;cursor:pointer;overflow-wrap:anywhere');
 b.onclick=e=>{e.preventDefault();e.stopPropagation();if(b.isConnected)run(b)};
 if(before)host.insertBefore(b,before);else host.append(b);
 return b
}
const blocked='[hidden],[inert],[aria-disabled=true],[data-class-app-locked],.is-captains-log-locked';
function free(el){return !!el?.isConnected&&!el.disabled&&!el.closest(blocked)}
function reveal(el){
 if(!el)return;
 for(let p=el;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;
 if(!el.matches('button,a,input,textarea,select,summary'))el.tabIndex=-1;
 el.focus({preventScroll:true});el.scrollIntoView({block:'center'})
}
export function connectMessages(root,show,signal){
 const route=id=>id==='choices'?'inventors-workshop':id;
 function available(id){
  if(!Object.hasOwn(destinations,id))return false;
  const key=route(id);
  if(key==='home')return true;
  if(root.feedbackOpen&&['notebook','feedback','writing','messages'].includes(id))return true;
  if(key==='lookbook'&&root.querySelector('.platform-student-later'))return true;
  const link=root.querySelector('.platform-student-quest-map [data-mission-stop="'+key+'"]');
  if(link)return link.dataset.promptLocked!=='true'&&link.getAttribute('aria-disabled')!=='true'&&!link.hidden;
  return !!root.querySelector('[data-screen="'+key+'"]')
 }
 function open(id){
  if(signal.aborted||!available(id))return false;
  if(root.feedbackOpen&&['notebook','feedback','writing','messages'].includes(id)){root.feedbackOpen(id);return true}
  show(route(id));
  if(id==='captains-log')reveal(root.querySelector('details.platform-student-reflection-form, .op-log form'));
  if(id==='choices')reveal(root.querySelector('.iw-choices:not([hidden])'));
  return true
 }
 const api={available,open};
 root.bobActions=api;
 signal.addEventListener('abort',()=>{if(root.bobActions===api)delete root.bobActions},{once:true});
 return api
}
export function actionButtons(host,api,ids,before){
 if(!api)return;
 for(const id of new Set(ids)){
  if(!api.available(id))continue;
  shortcut(host,destinations[id],b=>{if(!api.open(id)){b.disabled=true;b.textContent='Check your class plan'}},before)
 }
}
export function cardButtons(host,card,title,api,before){
 if(!free(card)||card.querySelector('.iw-foot[inert]'))return;
 const controls=[...card.querySelectorAll('[data-activity-launch], [data-open-google-assignment], a.iw-go, summary.iw-go, .iw-foot a[href], [data-student-side-path-activity] > summary, [data-side-path-activity] > summary, [data-student-whiteboard-launch]')].filter(free);
 if(card.matches('[data-student-whiteboard-launch]'))controls.push(card);
 for(const el of controls){
  const vault=el.getAttribute('href')==='#evidence-connections-title';
  if(vault&&(!api?.available('evidence-vault')||[...host.querySelectorAll('[data-bob-open]')].some(b=>b.textContent==='Open Evidence Vault')))continue;
  const name=vault?'Evidence Vault':controls.length>1?(el.dataset.activityTitle||el.textContent.trim()):title.replace(/^★\s*/,'');
  shortcut(host,name,b=>{
   if(!free(el)||!free(card)||(!card.contains(el))||card.querySelector('.iw-foot[inert]')){b.disabled=true;b.textContent='Check your class plan';return}
   if(vault){api.open('evidence-vault');return}
   if(el.matches('summary')){reveal(el.parentElement);return}
   el.click()
  },before)
 }
 if(!controls.length&&!card.querySelector('[disabled],[data-class-app-locked],[aria-disabled=true],.tt-ask'))shortcut(host,title+' directions',()=>{if(free(card))reveal(card.querySelector('details')||card)},before)
}
export function answerButtons(out,panel,question,plan,selected){
 const api=panel.bobActions||panel.closest('[data-demo-student-dashboard],.platform-student-home')?.bobActions;
 const ids=messageTargets(out.textContent);
 if(question==='free-choice'&&!plan.choiceLocked&&panel.querySelector('.iw-choices:not([hidden])'))ids.push('choices');
 actionButtons(out,api,ids);
 if(question==='free-choice')return;
 const key=question==='directions'?selected:plan.first[0]?.id;
 if(!key)return;
 const el=[...panel.querySelectorAll('[data-ask-activity]')].find(item=>JSON.parse(item.dataset.askActivity).id===key&&free(item));
 if(el){cardButtons(out,el,JSON.parse(el.dataset.askActivity).title,api);return}
 for(const summary of panel.querySelectorAll('[data-side-path-activity]>summary'))if('side-path:'+summary.textContent.trim()===key&&free(summary))shortcut(out,summary.textContent.trim(),()=>{if(free(summary))reveal(summary.parentElement)})
}

