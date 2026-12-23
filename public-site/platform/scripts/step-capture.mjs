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
    offerCancel(region,card,existing);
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
      const banner=document.createElement('section');
      banner.dataset.captureBanner='';
      banner.innerHTML=`<style>
      [data-capture-banner]{background:#e7f6ff;color:#123552;border:2px solid #1372a4;border-radius:14px;padding:14px;font:600 16px/1.4 system-ui;scroll-margin-top:110px}
      .guided-page [data-capture-banner] :is(b,span){display:none}
      .guided-page [data-capture-banner]:not(:has(button)){display:none}
      .guided-page [data-capture-banner]{background:transparent;border:0;padding:0}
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
      banner.querySelector('b').textContent='Show your work · '+title;
      const selected=workspace.querySelector('[data-evidence-type][aria-pressed=true]')?.dataset.evidenceType||type;
      const ready=workspace.querySelector('[data-evidence-preview] :is(img,video)');

      const context=workspace.querySelector('.platform-evidence-context strong');
      if(context)context.textContent=title;
      const message=selected==='Screenshot'?'Take a screenshot of your design. Choose the Chrome tab showing your work, paste an image, or select a file.':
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
      if(selected==='Screenshot'&&!ready&&navigator.mediaDevices?.getDisplayMedia)add('Capture Chrome Tab',async b=>{
        b.disabled=true;
        try{
          const file=await captureActivityScreenshot({mode:'external',title,signal:control.signal});
          if(control.signal.aborted||!banner.isConnected)return;
          const input=workspace.querySelector('.platform-evidence-capture [data-evidence-file]');
          const transfer=new DataTransfer();transfer.items.add(file);input.files=transfer.files;
          input.dispatchEvent(new Event('change',{bubbles:true}));
        }catch{banner.querySelector('small').textContent='No screenshot taken. Choose Chrome Tab, select your work, then click Share.'}
        finally{b.disabled=false}
      });
      add('Finish without a capture',()=>{
        if(region.dataset.saving)return;
        const cancel=workspace.querySelector('[data-action="evidence-cancel"]');
        if(!cancel)return;
        pending.skipping=true;
        cancel.click();finish(false);
      });
      const skip=buttons.lastElementChild;skip.dataset.skipStep='';
      workspace.querySelector('.platform-evidence-capture')?.append(skip);
      region.scrollIntoView({block:'start'});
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
  let lastScreen, cancelButton;
  function clearCancel() {
    cancelButton?.remove();
    cancelButton = null;
  }
  signal.addEventListener("abort", clearCancel, {once:true});
  function offerCancel(region, card, preserveDraft = false) {
    const header = region?.querySelector(".ev-banner");
    if (!header) return;
    clearCancel();
    const button = header.ownerDocument.createElement("button");
    cancelButton = button;
    button.type = "button";
    button.textContent = "Cancel";
    button.title = "Back to The Thinkery without finishing this step";
    button.style.cssText = "margin-left:auto;flex:none;min-height:44px;padding:9px 15px;background:#ffdf91;color:#102e36;border:2px solid #fff4dc;border-radius:12px;font:800 17px system-ui;cursor:pointer";
    header.append(button);
    const original = preserveDraft && region.querySelector(".platform-evidence-capture");
    button.onclick = () => {
      if (region.dataset.saving || signal.aborted || button !== cancelButton) return;
      const draft = region.querySelector(".platform-evidence-capture");
      if (draft && draft !== original) {
        const discard = draft.querySelector('[data-action="evidence-cancel"]');
        if (!discard || discard.disabled) return;
        discard.click();
      }
      // End the capture session without invoking the card's completion callback.
      end();
      clearCancel();
      show("inventors-workshop");
      if (card?.isConnected) {
        card.scrollIntoView({block:"center"});
        card.querySelector(".iw-body button:not([disabled])")?.focus({preventScroll:true});
      }
    };
  }
  function visit(id) {
    if (id !== "evidence-vault") {
      end();
      clearCancel();
    } else if (lastScreen === "inventors-workshop" && !cancelButton) {
      offerCancel(vault());
    }
    lastScreen = id;
  }
  return {begin, visit};
}

export function cameraSave(region){
  if(region?.dataset.stepTitle)queueMicrotask(()=>{
    if(region.dataset.stepTitle)region.querySelector('[data-action="evidence-save"]')?.click();
  });
}
export function savedCapture(region,type){
  region?.dispatchEvent(new CustomEvent('capture-saved',{bubbles:true,detail:type}));
}
