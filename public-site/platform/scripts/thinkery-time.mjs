import {bobMuted,muteBob} from './bob-audio.mjs';
const minutes=[5,10,15,20];
const esc=s=>String(s).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");
const options=minutes.map(n=>'<option value="'+n+'">'+n+' minutes</option>').join('');
const duration='<select aria-label="ThinkTank Time duration">'+options+'</select>';
const styles=`<style>
.tt-panel{color:#113557;background:#fff;border:2px solid #c4dcd8;border-radius:16px;padding:16px;margin:12px 0}
.tt-panel h3,.tt-panel p{margin:4px 0 10px}.tt-panel select,.tt-ask select{background:white;color:#13365a;border:1px solid #73969d;border-radius:9px;padding:9px;max-width:100%}
.tt-line{display:flex;align-items:center;gap:9px;flex-wrap:wrap;padding:10px 0;border-top:1px solid #cfe4df}
.tt-line strong{margin-right:auto}.tt-line label{display:flex;align-items:center;gap:6px}
.tt-line input[type=checkbox]{width:20px;height:20px}.tt-panel button{border:none;border-radius:10px;background:#08664f;color:white;padding:10px 14px;cursor:pointer}
.tt-panel button[data-later]{background:#e5eef4;color:#123556}.tt-panel button:disabled{opacity:.55}
.tt-ask{display:grid;gap:6px}.tt-ask strong{color:#13365a;background:#fff1c7;border-radius:10px;padding:12px;text-align:center}
#student-todays-activities .tt-ask button.iw-go{background:#16598c}
#student-todays-activities .iw-choices button.iw-go{color:#fff!important}
#student-todays-activities .iw-foot [hidden]{display:none!important}
</style>`;

function connect(room,student,render,fail){
  const abort=new AbortController();
  let pending=false,queued;
  async function send(body){
    if(abort.signal.aborted)return;
    if(pending){
      if(body)queued=body;
      return;
    }
    pending=true;
    const headers={};
    if(student)headers['X-Bob-Viewer']=encodeURIComponent(JSON.stringify([room,student]));
    if(body)headers['Content-Type']='application/json';
    try{
      const response=await fetch('/api/thinkery-time?classId='+encodeURIComponent(room),{
        cache:'no-store',signal:AbortSignal.any([abort.signal,AbortSignal.timeout(10000)]),headers,method:body?'POST':'GET',body:body&&JSON.stringify(body)
      });
      if(!response.ok){
        if([409,429].includes(response.status)){
          fail(response.status===429?'You already have a request or a timer.':'The class list changed. Check it and try again.');
          if(body)setTimeout(()=>send(),200);
        }else fail('ThinkTank Time is unavailable. Please try again.');
        return;
      }
      const data=await response.json();
      if(!abort.signal.aborted)render(data,body);
    }catch{if(!abort.signal.aborted)fail('Couldn’t connect to ThinkTank Time. Retrying…')}
    finally{
      pending=false;
      if(queued){const next=queued;queued=null;send(next)}
    }
  }
  const refresh=()=>{if(!document.hidden)send()};
  document.addEventListener('visibilitychange',refresh,{signal:abort.signal});
  const poll=setInterval(refresh,12000);
  send();
  return {send,stop(){clearInterval(poll);abort.abort()}};
}

export function teacherTime(host,room,apps,tab){
  host.innerHTML=styles+'<section class="tt-panel"><h3>ThinkTank Time</h3><p>Choose access for the apps you share below. Timers start when you approve. Students get a two-minute warning.</p><p role="status"></p><div data-tt-body></div></section>';
  const body=host.querySelector('[data-tt-body]'),status=host.querySelector('[role=status]');
  const title=key=>esc(apps.find(a=>a.theme===key)?.name||key);
  let last='',revision;
  const report=text=>status.textContent=text;
  const service=connect(room,null,(data,sent)=>{
    const {entries,roster,modes}=data;
    revision=data.revision;
    const waiting=entries.filter(e=>e.status==='waiting');
    if(tab)tab.textContent='WhirliBOBs (Enrichment)'+(waiting.length?' · '+waiting.length+' waiting':'');
    const key=JSON.stringify([revision,entries,roster]);
    if(sent)report(sent.action==='grant'?'ThinkTank Time started.':sent.action==='decline'?'Student notified.':'Access updated.');
    if(key===last)return;
    last=key;
    const groupWasOpen=body.querySelector('[data-group]')?.open;
    const selected=Array.from(body.querySelectorAll('[data-person]:checked'),el=>el.value);
    const activity=body.querySelector('[data-reward]')?.value;
    const period=body.querySelector('[data-group] [aria-label="ThinkTank Time duration"]')?.value;
    const grants=apps.filter(a=>modes[a.theme]==='ask');
    const rows=waiting.map(e=>`<div class="tt-line" data-token="${e.token}" data-app="${e.app}" data-id="${esc(e.id)}">
      <strong>${esc(roster.find(s=>s.id===e.id)?.name)} · ${title(e.app)} · ${e.reason}</strong>
      ${duration}<button type="button" data-approve>Approve</button><button type="button" data-later>Not now</button></div>`).join('');
    body.innerHTML=`<h4>Requests (${waiting.length})</h4>${rows||'<p>No requests waiting.</p>'}
      <details open><summary>App access</summary>${apps.map(a=>`<label class="tt-line"><strong>${title(a.theme)}</strong>
        <select data-mode="${a.theme}">${[['rule','Follow class rule'],['ask','Ask My Teacher'],['soon','Coming Soon']].map(([v,label])=>`<option value="${v}" ${modes[a.theme]===v?'selected':''}>${label}</option>`).join('')}</select></label>`).join('')}</details>
      ${grants.length?`<details data-group><summary>Give time to students or the whole class</summary>
        <div class="tt-line"><select aria-label="Activity" data-reward>${grants.map(a=>`<option value="${a.theme}">${title(a.theme)}</option>`).join('')}</select>${duration}
        <label><input type="checkbox" data-all>Whole class</label><button type="button" data-grant>Give time</button></div>
        <div class="tt-line">${roster.map(s=>`<label><input type="checkbox" data-person value="${esc(s.id)}">${esc(s.name)}</label>`).join('')}</div></details>`:'<p>Choose Ask My Teacher to offer timed access.</p>'}
      ${entries.filter(e=>e.status==='playing').map(e=>`<p>${esc(roster.find(s=>s.id===e.id).name)} · ${title(e.app)} until ${new Date(e.until).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})}</p>`).join('')}`;
    const group=body.querySelector('[data-group]');
    if(group&&groupWasOpen&&!sent){
      group.open=true;
      for(const box of group.querySelectorAll('[data-person]'))box.checked=selected.includes(box.value);
      if(grants.some(a=>a.theme===activity))group.querySelector('[data-reward]').value=activity;
      group.querySelector('[aria-label="ThinkTank Time duration"]').value=period;
    }
  },text=>{
    report(text);
    last='';
  });
  body.onchange=({target:t})=>{
    if(t.matches('[data-mode]'))service.send({action:'set',app:t.dataset.mode,mode:t.value,revision});
    if(t.matches('[data-all]'))for(const box of body.querySelectorAll('[data-person]'))box.checked=t.checked;
    if(t.matches('[data-person]'))body.querySelector('[data-all]').checked=false;
  };
  body.onclick=({target:t})=>{
    if(!t.matches('button'))return;
    const row=t.closest('.tt-line'),{token,app,id}=row.dataset;
    const ids=id?[id]:Array.from(body.querySelectorAll('[data-person]:checked'),el=>el.value);
    if(!ids.length)return report('Choose one or more students.');
    service.send({action:t.hasAttribute('data-later')?'decline':'grant',ids,app:app||row.querySelector('[data-reward]').value,
      minutes:Number(row.querySelector('[aria-label="ThinkTank Time duration"]').value),token,revision});
  };
  return service.stop;
}

function bobNotice(){
  const box=document.createElement('aside');
  box.setAttribute('role','status');
  box.setAttribute('popover','manual');
  box.style.cssText='position:fixed;inset:auto 14px 14px auto;z-index:2147483647;margin:0;padding:15px;max-width:min(340px,83vw);border-radius:18px;border:3px solid #ffcc60;background:#102d49;color:white;font:700 17px/1.45 system-ui;box-shadow:0 6px 24px #00122566';
  box.innerHTML='<img src="./assets/images/thinkery-bob.svg?v=travel1#idle" alt="Bob" style="background:transparent;border:0;box-shadow:none;float:left;width:64px;height:70px;object-fit:contain;margin-right:10px"><span></span><br><button type="button" style="margin:7px 4px 0 0;padding:6px 12px;border-radius:14px;background:#ffd272;color:#09243e">Open ThinkTank</button><button type="button" style="padding:6px;border-radius:12px">Mute</button>';
  let hide,spoken,muted=false;
  const [go,mute]=box.querySelectorAll('button');
  function sync(){muted=bobMuted();mute.textContent=muted?'Unmute':'Mute'}
  mute.onclick=()=>{
    muteBob(!bobMuted());
  };
  return {
    hide(){window.removeEventListener('bob-voice-change',sync);clearTimeout(hide);if(spoken){window.speechSynthesis?.cancel();spoken=null}box.remove()},
    say(text,open){
      this.hide();
      window.addEventListener('bob-voice-change',sync);sync();
      box.querySelector('span').textContent=text;
      go.hidden=!open;go.onclick=()=>{this.hide();open?.()};
      mute.textContent=muted?'Unmute':'Mute';
      document.body.append(box);
      box.showPopover?.();
      hide=setTimeout(()=>this.hide(),15000);
      if(!muted&&window.speechSynthesis){
        const voices=speechSynthesis.getVoices().filter(v=>/^en[-_]US/i.test(v.lang));
        const voice=voices[3]||voices.find(v=>/voice 0?4/i.test(v.name))||voices[0];
        spoken=new SpeechSynthesisUtterance(text);
        spoken.lang='en-US';
        if(voice)spoken.voice=voice;
        const line=spoken;line.onend=line.onerror=()=>{if(spoken===line)spoken=null};
        speechSynthesis.speak(spoken);
      }
    }
  };
}

export function studentTime(panel,state,player,open,connection=connect){
  const notice=bobNotice();
  const key=JSON.stringify([state.classId,state.studentId]);
  const status=document.createElement('div');
  status.innerHTML=styles+'<div role="status"></div>';
  panel.querySelector('.iw-head').after(status);
  const report=text=>status.lastChild.textContent=text;
  let snapshot,deadline=0;
  function announceOnce(entry,phase,text,action){
    const marker=JSON.stringify(['thinkery',key,phase]);
    try{
      if(sessionStorage.getItem(marker)===entry.token)return;
      sessionStorage.setItem(marker,entry.token);
    }catch{}
    notice.say(text,action);
  }
  function draw(){
    const entry=snapshot?.entry;
    for(const card of panel.querySelectorAll('[data-tt-app]')){
      const app=card.dataset.ttApp;
      const group=card.closest('[data-tk-rule]');
      const action=card.querySelector('[data-activity-launch]');
      if(!group||!action)continue;
      const mode=snapshot?.modes[app]||'rule';
      const locked=!group.querySelector('.tk-lock').hidden;
      const playing=mode==='ask'&&entry?.app===app&&entry.status==='playing'&&deadline>Date.now();
      const allowed=snapshot&&(playing||(mode==='rule'&&!locked));
      if(action.hidden!==!allowed)action.hidden=!allowed;
      if(action.disabled!==!allowed)action.disabled=!allowed;
      if(playing)action.dataset.thinkeryTicket=entry.token;
      else delete action.dataset.thinkeryTicket;
      if(allowed){
        const label=playing?'Play Now · '+Math.ceil((deadline-Date.now())/60000)+' min left':'Play Now';
        if(action.textContent!==label)action.textContent=label;
        action.setAttribute('aria-label',label+' · '+card.querySelector('h4').textContent);
      }
      let ui=card.querySelector('.tt-ask');
      if(!ui){
        ui=document.createElement('div');ui.className='tt-ask';
        action.after(ui);
      }
      if(ui.hidden!==!!allowed)ui.hidden=!!allowed;
      if(allowed)continue;
      const message=!snapshot?'Checking access…':mode==='soon'?'🔒 Coming Soon':
        mode==='rule'?group.querySelector('.tk-lock').textContent:
        entry?.status==='later'?'Not now · Ask again in a few minutes':
        entry?.status==='waiting'?(entry.app===app?'Request sent ✓':'Another request is waiting'):
        entry?'ThinkTank Time in progress':'';
      if(ui.dataset.message===message)continue;
      ui.dataset.message=message;
      if(message)ui.innerHTML='<strong>'+esc(message)+'</strong>';
      else{
        ui.innerHTML='<select aria-label="Why would you like time?"><option>Brain break</option><option>Reward</option></select><button type="button" class="iw-go">Ask My Teacher</button>';
        ui.querySelector('button').onclick=()=>service.send({action:'ask',app,reason:ui.querySelector('select').value});
      }
    }
  }
  panel.drawRewards=draw;
  draw();
  function tick(){
    const e=snapshot?.entry;
    if(!e)return;
    if(Date.now()>=deadline){
      snapshot.entry=null;
      if(e.status==='playing'){
        const ended=player.endThinkery(e.token);
        if(ended)open();
        notice.say('ThinkTank Time is over. Return to your assigned work.');
      }
      draw();
    }else if(e.status==='playing'){
      if(deadline-Date.now()<=120000)announceOnce(e,'warning','Two minutes left in ThinkTank Time. Save your work.');
      draw();
    }
  }
  const service=connection(state.classId,state.studentId,data=>{
    tick();
    const old=snapshot?.entry;
    const e=data.entry;
    if(old?.status==='playing'&&old.token!==e?.token)player.endThinkery(old.token);
    snapshot=data;
    report('');
    deadline=e?Date.now()+e.until-data.now:0;
    draw();
    if(e?.status==='playing'){
      player.setThinkery(e.token,deadline);
      if(deadline-Date.now()>120000)announceOnce(e,'start','Great job! You’ve earned '+e.minutes+' minutes of ThinkTank Time!',()=>{
        open();
        panel.querySelector('[data-thinkery-ticket]')?.scrollIntoView({block:'center'});
      });
      tick();
    }
    if(e?.status==='later')announceOnce(e,'later','Your teacher said not now. Keep working on your ThinkerBOBs.');
  },report);
  const timer=setInterval(tick,1000);
  return ()=>{clearInterval(timer);service.stop();notice.hide();delete panel.drawRewards};
}
