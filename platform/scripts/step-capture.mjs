import {audioControls,bobMuted} from './bob-audio.mjs';
import {chromVoice4,walkBob} from './thinkery-guide.mjs';
import {captureActivityScreenshot} from './activity-player.mjs';

export function suggestedCapture(text,digital=false){
  if(/screen[ -]?(?:shot|grab|capture)|capture (?:your|the) screen/i.test(text))return 'Screenshot';
  if(/\b(video|film|record(?: a clip| yourself| a message| your voice)?|movement|motion|moves?|moving|animat(?:e|ion)|speech|speak(?:ing)?|talk(?:ing)?|narrat\w*|explain aloud|(?:many|multiple|several|all the) (?:moving )?parts|in action|demonstrate|dance|sound)\b/i.test(text))return 'Video';
  if(/\b(photo|photograph|picture|still image)\b/i.test(text))return 'Photo';
  return digital?'Screenshot':'Photo';
}

export function stepCapture(root,show,signal){
  let pending;
  const vault=()=>root.querySelector('[data-evidence-foundation]:not([aria-disabled="true"])');
  function end(){
    if(!pending)return;
    const {region,control,observer,previous}=pending;
    pending.stopVoice?.();
    pending=null;
    control.abort();observer.disconnect();
    delete region.dataset.stepTitle;
    region.querySelector('[data-capture-banner]')?.remove();
    region.querySelector('[data-skip-step]')?.remove();
    const context=region.querySelector('.platform-evidence-context strong');
    if(context)context.textContent=previous;
    const save=region.querySelector('[data-action="evidence-save"]');
    if(save){save.textContent='Save Evidence';save.hidden=false}
    const button=region.querySelector('[data-action="evidence-camera-capture"]');
    if(button?.textContent==='Take photo & save')button.textContent='Take Photo';
  }
  signal.addEventListener('abort',end,{once:true});
  function finish(saved){
    if(!pending)return;
    const {done,card}=pending;
    end();
    if(card.isConnected)done(saved);else show('inventors-workshop');
  }
  root.addEventListener('capture-saved',e=>{
    if(e.target===pending?.region&&['Photo','Video','Screenshot'].includes(e.detail))finish(true);
  },{signal});
  function begin(card,title,done){
    const region=vault();
    const text=title+' '+(card.querySelector('.iw-body details p')||card.querySelector('.iw-body p'))?.textContent;
    const type=suggestedCapture(text,!!card.querySelector('[data-activity-launch]'));
    const start=region?.querySelector('[data-evidence-type="'+type+'"]');
    if(!start){done(false);return}
    const existing=!!region.querySelector('.platform-evidence-capture');
    show('evidence-vault');
    if(existing){
      region.querySelector('#evidence-capture-title')?.focus();
      const notice=region.querySelector('.platform-evidence-notice');
      if(notice)notice.textContent='Save or cancel your open draft first. Then return to your step.';
      return;
    }
    const control=new AbortController();
    function decorate(){
      const workspace=region.querySelector('.platform-evidence-workspace');
      if(!workspace||!pending||workspace.querySelector('[data-capture-banner]'))return;
      pending.stopVoice?.();
      const banner=document.createElement('section');
      banner.dataset.captureBanner='';
      banner.innerHTML=`<style>
      [data-capture-banner]{background:#e7f6ff;color:#123552;border:2px solid #1372a4;border-radius:14px;padding:14px;font:600 16px/1.4 system-ui;scroll-margin-top:110px}
      [data-capture-banner]{display:flow-root}
      [data-capture-banner] img{float:left;width:clamp(70px,10vw,110px);margin-right:10px}
      [data-step-title] [data-evidence-preview]:not(:has(img,video)){display:none}
      [data-capture-banner] b{font-size:19px;display:block}
      [data-capture-banner] button{margin:8px 8px 0 0;border:1px solid #126696;background:#fff;color:#125076;border-radius:10px;padding:8px 12px;font:700 15px system-ui}
      [data-step-title] :is(.platform-evidence-drop,.platform-evidence-workspace>.ev-line:first-of-type,.platform-evidence-context,[data-action="evidence-save"][hidden]){display:none!important}
      [data-step-title] .platform-evidence-capture{gap:7px;padding:10px}
      [data-step-title] [data-evidence-camera-preview]:not([hidden]){max-height:32dvh;width:100%;object-fit:contain}
      [data-step-title] [data-evidence-camera]{order:-2;text-align:center}
      [data-step-title] .platform-evidence-capture h4{display:none}
      [data-step-title] [data-action="evidence-camera-capture"]:not([hidden]){background:#006452;color:white;border:0;padding:12px 22px;border-radius:12px;font:800 18px system-ui}
      [data-step-title] .platform-evidence-actions{display:flex;flex-wrap:wrap}
      [data-step-title] .platform-evidence-actions button{flex:1;justify-content:center}
      [data-step-title] [data-skip-step]{background:white;border:0;color:#405364;font:600 14px system-ui;text-decoration:underline;padding:9px}
      [data-capture-banner] button:first-of-type{background:#075974;color:white}
      [data-step-title] [data-evidence-type]:not(:is([data-evidence-type="Photo"],[data-evidence-type="Video"],[data-evidence-type="Screenshot"])){display:none!important}
      </style><b></b><span></span><div></div><small role="status"></small>`;
      workspace.prepend(banner);
      const bob=document.createElement('img');bob.alt='Bob with a camera';bob.width=95;bob.height=92;
      banner.prepend(bob);walkBob(bob,'capture');
      banner.querySelector('b').textContent='Show your work · '+title;
      const selected=workspace.querySelector('[data-evidence-type][aria-pressed=true]')?.dataset.evidenceType||type;
      const ready=workspace.querySelector('[data-evidence-preview] :is(img,video)');
      if(ready)bob.remove();
      const context=workspace.querySelector('.platform-evidence-context strong');
      if(context)context.textContent=title;
      const message=selected==='Screenshot'?'Take a screenshot of your design. Choose just the activity tab or window, paste an image, or select a file.':
        selected==='Video'?'Show the parts, movement or explanation in a short video. Start when you’re ready.':'Point the camera at your work. Choose Video if you need to show several parts, movement or speech.';
      banner.querySelector('span').textContent=(ready?'Review your work before saving.':message)+' Save once to add it to your Evidence Vault and notebook.';
      const label=workspace.querySelector('[data-evidence-label-input]');
      if(label)label.value=title.slice(0,150);
      const save=workspace.querySelector('[data-action="evidence-save"]');
      if(save){save.textContent='Save to both & finish';save.hidden=!ready}
      const camera=workspace.querySelector('[data-action="evidence-camera-capture"]');
      if(camera&&selected==='Photo')camera.textContent='Take photo & save';
      const buttons=banner.querySelector('div');
      function add(name,action){
        const b=document.createElement('button');b.type='button';b.textContent=name;b.onclick=()=>action(b);buttons.append(b);
      }
      if(selected==='Screenshot'&&!ready&&navigator.mediaDevices?.getDisplayMedia)add('Capture tab or window',async b=>{
        b.disabled=true;
        try{
          const file=await captureActivityScreenshot({mode:'external',title,signal:control.signal});
          if(control.signal.aborted||!banner.isConnected)return;
          const input=workspace.querySelector('.platform-evidence-capture [data-evidence-file]');
          const transfer=new DataTransfer();transfer.items.add(file);input.files=transfer.files;
          input.dispatchEvent(new Event('change',{bubbles:true}));
        }catch{banner.querySelector('small').textContent='No screenshot taken. Try again, paste an image or choose a file.'}
        finally{b.disabled=false}
      });
      if(selected==='Screenshot'&&!ready){
        const audio=document.createElement('span');
        audio.innerHTML='<button type="button">↻ Replay</button><button type="button"></button>';
        buttons.append(audio);
        let current;
        const voiceEvents=new AbortController();
        function stop(){
          if(current){current=null;window.speechSynthesis?.cancel()}
        }
        pending.stopVoice=()=>{voiceEvents.abort();stop()};
        function play(){
          stop();
          if(bobMuted()||!window.speechSynthesis||!window.SpeechSynthesisUtterance)return;
          const line=new SpeechSynthesisUtterance('Remember your screenshot! Choose the tab or window showing your work, or paste a screenshot here.');
          line.lang='en-US';const voice=chromVoice4(speechSynthesis.getVoices());if(voice)line.voice=voice;
          line.onend=line.onerror=()=>{if(current===line)current=null};
          current=line;speechSynthesis.speak(line);
        }
        audioControls(audio,play,stop,voiceEvents.signal);
        play();
      }
      add('Finish without a capture',()=>{
        if(region.dataset.saving)return;
        const cancel=workspace.querySelector('[data-action="evidence-cancel"]');
        if(!cancel)return;
        pending.skipping=true;
        cancel.click();finish(false);
      });
      const skip=buttons.lastElementChild;skip.dataset.skipStep='';
      workspace.querySelector('.platform-evidence-capture')?.append(skip);
      banner.scrollIntoView({block:'start'});
    }
    const observer=new MutationObserver(decorate);
    observer.observe(region,{subtree:true,childList:true});
    pending={done,card,region,control,observer,previous:region.querySelector('.platform-evidence-context strong')?.textContent||''};
    region.dataset.stepTitle=title;
    region.addEventListener('click',e=>{
      if(e.target.closest('[data-action="evidence-cancel"]')&&!pending?.skipping&&!region.dataset.saving){
        queueMicrotask(()=>{if(!control.signal.aborted){end();show('inventors-workshop')}});
      }
    },{signal:control.signal});
    start.click();decorate();
  }
  return {begin,visit(id){if(id!=='evidence-vault')end()}};
}

export function cameraSave(region){
  if(region?.dataset.stepTitle)queueMicrotask(()=>{
    if(region.dataset.stepTitle)region.querySelector('[data-action="evidence-save"]')?.click();
  });
}
export function savedCapture(region,type){
  region?.dispatchEvent(new CustomEvent('capture-saved',{bubbles:true,detail:type}));
}
