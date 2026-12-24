import {connectMessages} from './message-actions.mjs';
import {pageGuide} from './page-directions.mjs';
import {stepCapture} from './step-capture.mjs';
import {thinkeryGuide} from './thinkery-guide.mjs';
// Keep launch controls in the platform. The castle only receives labels and row numbers.
export function classPlan(root,send,show,signal,studentKey){
  const api=connectMessages(root,show,signal);
  const capture=stepCapture(root,show,signal);
  let returning;
  const guide=thinkeryGuide(signal,api);
  const showDirections=pageGuide(root,thinkeryGuide(signal,api),signal);
  const memory=new Set();
  let last='',rows=[],active=false,revision=0;
  function complete(key){
    try{return memory.has(key)||!!(studentKey&&sessionStorage.getItem(key))}catch{return memory.has(key)}
  }
  function refresh(force=false,event){
    if(!active||signal.aborted)return;
    const panel=root.querySelector('.iw');
    if(panel)panel.bobActions=api;
    const gated=!!panel?.classList.contains('is-captains-log-locked');
    const assigned=[...panel?.querySelectorAll('.iw-assigned :is(.iw-card,[data-student-google-assignments] li,[data-student-whiteboard-launch],.platform-assigned-research)')||[]]
      .filter(el=>!el.closest('.iw-assigned [hidden],.iw-assigned[hidden]'))
      .sort((a,b)=>Number(b.hasAttribute('data-must'))-Number(a.hasAttribute('data-must')));
    const day=new Date().toDateString();
    const work=assigned.map(el=>{
      const title=el.dataset.planTitle||el.querySelector('h4,h3,strong')?.textContent.trim()||'Class assignment';
      const key=JSON.stringify(['class-plan',studentKey,day,el.dataset.must,title]);
      const must=el.hasAttribute('data-must');
      return {el,title,key,must,done:must&&complete(key)};
    });
    const next=work.find(x=>x.must&&!x.done);

    const pending=work.filter(x=>x.must).length;
    const progress=pending?work.filter(x=>x.must&&x.done).length+'/'+pending:'';
    if(panel&&panel.planProgress!==progress){
      panel.planProgress=progress;
      panel.planDone=pending?{any:work.some(x=>x.done),all:!next}:null;
      panel.refreshTinkerings?.();
    }
    const labels=work.map(({el,title,must,key,done},i)=>{
      const locked=gated||!!next&&!done&&next.el!==el;
      const status=done?'✓ Done':locked?'🔒 '+(gated?'Looksee first':'Finish '+(work.indexOf(next)+1)+' first'):must?'Start here':'Open';
      const label=must?(i+1)+'. '+title:title;
      const body=el.querySelector('.iw-body');
      if(!body)el.inert=locked;
      if(body&&pending){
        let badge=body.querySelector('[data-plan-step]');
        if(!badge){
          badge=document.createElement('strong');badge.dataset.planStep='';
          body.prepend(badge);
        }
        badge.toggleAttribute('data-current',!!must&&!locked&&!done);
        const hint=must?'★ Must Do · Step '+(i+1)+' · '+status:status;
        if(badge.textContent!==hint)badge.textContent=hint;
        body.querySelector('.iw-foot').inert=locked;
        if(must){
          let finish=body.querySelector('[data-plan-done]');
          if(!finish){
            finish=document.createElement('button');finish.type='button';finish.dataset.planDone='';
            finish.className='iw-go';body.append(finish);
          }
          const caption=done?'Undo completion':'I finished step '+(i+1);
          if(finish.textContent!==caption)finish.textContent=caption;
          if(finish.hidden!==locked)finish.hidden=locked;
          const commit=saved=>{
            for(const item of work.slice(i).filter(x=>x.must)){
              const mark=!done&&item.key===key;
              if(mark)memory.add(item.key);else memory.delete(item.key);
              if(studentKey)try{if(mark)sessionStorage.setItem(item.key,'1');else sessionStorage.removeItem(item.key)}catch{}
            }
            if(!done)returning=saved?'saved':'complete';
            if(done)refresh(false,'undo');else show('inventors-workshop');
          };
          finish.onclick=()=>done?commit(false):capture.begin(el,title,commit);
        }
      }
      return {label,status,locked,app:el.dataset.art};
    });
    const extras=[...panel?.querySelectorAll('[data-tt-app]:not([hidden]),[data-student-side-paths]')||[]]
      .filter(el=>!el.closest('.iw-choices[hidden],[data-tk-rule][hidden]'));
    const options=extras.map(el=>{
      const group=el.closest('[data-tk-rule]'),ask=el.querySelector('.tt-ask:not([hidden])');
      const reason=group.querySelector('.tk-lock:not([hidden])')?.textContent;
      const play=el.querySelector('[data-activity-launch]:not([hidden]):not(:disabled)');
      const status=gated?'🔒 Looksee first':ask?ask.querySelector('strong')?.textContent||'Ask my teacher':
        reason&&!play?.dataset.thinkeryTicket?reason:play?.dataset.thinkeryTicket?play.textContent:'Available now';
      const rule=group.dataset.tkRule;
      const unlocks=!!reason&&(!ask||status===reason)&&(rule==='after-thinkering'||(rule==='after-starred'&&work.filter(x=>x.must&&!x.done).length===1));
      return {unlocks,app:el.dataset.ttApp,label:el.querySelector('h4')?.textContent||'Side quests',status,locked:gated||!!(reason&&!ask&&!play?.dataset.thinkeryTicket)||!!ask?.querySelector('strong')};
    });
    guide.update(panel,work,extras,options,gated,event);
    rows=[...assigned,...extras];
    const message=gated?'Finish Looksee first.':next?'Step '+(work.indexOf(next)+1)+' of '+pending+' · '+next.title:
      work.length?'You choose! Pick any Thinkering.':'';
    const plan={message,labels,options,free:!!work.length&&!gated&&!next};
    const json=JSON.stringify(plan);
    if(force||last!==json){last=json;send({type:'hub:plan',plan,revision:++revision})}
  }
  const observer=new MutationObserver(()=>refresh());
  observer.observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','disabled','data-prompt-locked']});
  signal.addEventListener('abort',()=>observer.disconnect(),{once:true});
  return {
    start(){active=true;refresh(true)},
    visit(id){
      capture.visit(id);
      const here=id==='inventors-workshop';
      guide.visit(here);
      showDirections(id);
      if(here){active=true;refresh(false,returning);returning=null}
    },
    open(data){
      refresh();
      if(data.revision!==revision||!Number.isInteger(data.index))return;
      const el=rows[data.index];
      if(!el||el.closest('.is-captains-log-locked')||el.inert||el.querySelector('.iw-foot[inert]'))return;
      show('inventors-workshop');
      requestAnimationFrame(()=>{
        el.tabIndex=-1;el.focus({preventScroll:true});el.scrollIntoView({block:'center'});
      });
    }
  };
}
