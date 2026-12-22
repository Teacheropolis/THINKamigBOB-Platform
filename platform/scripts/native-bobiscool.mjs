import { renderStudentReplyInbox, unreadTeacherReplies } from "./student-reply-inbox.mjs";
// The castle is now a presentation inside the authenticated student page.
// Assets are the owner's original public castle layers. The little Bob renderer
// uses the local, same-origin Bob Studio and never needs the external castle.
export const defaultBobLook = Object.freeze({grade:3,gear:[],body:'Original',trim:'Original',glitter:'Off',mood:-1,attitude:1,paused:false});
export function studentNotePayload(view, action, data={}) {
  if(!view?.studentId||!view?.classId)throw Error('Sign in to your classroom first.');
  // Scope is always bound to the active student session, not form inputs.
  return {...data,action,staff:false,classroom:view.classId,expected:view.studentId};
}
function createNotes(root, {practice, state, signal}) {
  const dialog=document.createElement('dialog');
  dialog.className='bobiscool-notes';
  dialog.setAttribute('aria-labelledby','bobiscool-notes-title');
  dialog.innerHTML=`<form class="bobiscool-note-form"><header><h2 id="bobiscool-notes-title">Message my teacher</h2><button type="button" data-note-close aria-label="Close">Close</button></header>
    <label data-note-mood>How do you feel?<select name="mood"><option value="">Choose a feeling</option><option>Excited</option><option>Happy</option><option>Okay</option><option>Worried</option><option>Sad</option><option>Angry</option></select></label>
    <label>Message<textarea name="text" maxlength="400" rows="3" placeholder="Tell your teacher what you need or want to share"></textarea></label>
    <label class="bobiscool-note-check"><input type="checkbox" name="urgent"> I need help right now</label>
    <label class="bobiscool-note-check"><input type="checkbox" name="personal"> I would like a private reply</label>
    <button type="submit" data-note-send>Send to my teacher</button>
    <p data-note-status role="status"></p></form><section data-note-history aria-label="My messages"></section>`;
  root.append(dialog);
  const form=dialog.querySelector('form'),status=dialog.querySelector('[data-note-status]'),history=dialog.querySelector('[data-note-history]'),send=form.querySelector('[data-note-send]');
  let sample=[],viewer=null,openToken=0,busy=false,revision=0,renderKey='',polling=false;
  const request=async(action,data={})=>{
    if(practice) {
      if(action==='list')return {viewer:'sample',items:sample,now:Date.now()};
      if(action==='send'){sample.unshift({id:crypto.randomUUID(),at:Date.now(),mood:data.mood,text:data.text,replies:[]});return {ok:true}}
      return {ok:true};
    }
    const payload=studentNotePayload(state,action,data);
    const response=await fetch('/api/bob-notes',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal});
    if(!response.ok)throw Error(response.status===401||response.status===409?'Please sign in again.':'Messages are unavailable. Please try again.');
    return response.json();
  };
  const messageButton=root.querySelector('[data-bob-message]');
  const badge=document.createElement('span');
  badge.className='student-reply-badge';badge.hidden=true;
  messageButton.append(badge);
  const updateBadge=items=>{
    const count=items.reduce((sum,item)=>sum+unreadTeacherReplies(item).length,0);
    badge.hidden=!count;badge.textContent=count===1?'✉ New reply':'✉ '+count+' new replies';
  };
  const refresh=async token=>{
    const attempt=++revision;
    const result=await request('list');
    if(signal.aborted||token!==openToken||attempt!==revision||!root.isConnected||root.hidden)return;
    if(!practice&&result.viewer!==state.studentId)throw Error('Your sign-in changed. Reopen your messages.');
    const items=result.items||[];
    updateBadge(items);
    if(!dialog.open)return;
    viewer=result.viewer;
    const key=JSON.stringify(items);
    if(key===renderKey)return;
    renderKey=key;
    history.replaceChildren();
    const heading=document.createElement('h3');heading.textContent='My messages';history.append(heading);
    renderStudentReplyInbox(history,items,async(id,until)=>{
      if(signal.aborted||token!==openToken||!dialog.open||!viewer)return;
      await request('seen',{viewer,id,until});
      if(token===openToken&&dialog.open){renderKey='';await refresh(token)}
    });
  };
  // Refresh on a visible, authenticated student dashboard, and immediately
  // on return to the tab. Do not poll practice, hidden or disposed views.
  const poll=async()=>{
    if(practice||signal.aborted||root.hidden||!root.isConnected||document.hidden||polling||busy||!state?.studentId||!state?.classId)return;
    polling=true;
    try{await refresh(openToken)}catch{}finally{polling=false}
  };
  const timer=setInterval(poll,10000);
  signal.addEventListener('abort',()=>clearInterval(timer),{once:true});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)void poll()},{signal});
  queueMicrotask(poll);
  const close=()=>dialog.close();
  dialog.querySelector('[data-note-close]').addEventListener('click',close,{signal});
  dialog.addEventListener('close',()=>{openToken++;revision++;viewer=null;renderKey='';form.reset();status.textContent='';history.replaceChildren()},{signal});
  form.addEventListener('submit',async event=>{
    event.preventDefault();
    if(busy||!dialog.open)return;
    const token=openToken;
    const mood=form.elements.mood.value,text=form.elements.text.value.trim();
    if(!mood&&!text){status.textContent='Choose a feeling or write a message.';return}
    if(!viewer){status.textContent='Waiting to connect. Try again in a moment.';return}
    busy=true;send.disabled=true;status.textContent='Sending…';
    try{
      await request('send',{viewer,mood,text,urgent:form.elements.urgent.checked,personal:form.elements.personal.checked});
      if(signal.aborted||token!==openToken||!dialog.open)return;
      form.reset();status.textContent=practice?'Practice message saved here. Nothing was sent to a teacher.':'Sent to your teacher.';
      try{await refresh(token)}catch{status.textContent=practice?'Practice message saved.':'Message sent. Could not refresh your message list.'}
    }catch(error){if(!signal.aborted&&token===openToken)status.textContent=error.message||'Could not send. Please try again.'}
    finally{busy=false;send.disabled=false}
  },{signal});
  return {open(kind){
    if(dialog.open)return;
    const token=++openToken;viewer=null;renderKey='';form.reset();history.replaceChildren();
    dialog.querySelector('h2').textContent=kind==='checkin'?'Check in with Bob':'Message my teacher';
    dialog.querySelector('[data-note-mood]').hidden=kind!=='checkin';
    status.textContent=practice?'Practice only. No real messages are sent.':'Connecting…';
    send.textContent=practice?'Save practice message':'Send to my teacher';
    dialog.showModal();
    refresh(token).then(()=>{if(!signal.aborted&&token===openToken&&!practice)status.textContent=''}).catch(error=>{if(!signal.aborted&&token===openToken)status.textContent=error.message});
  },dispose(){clearInterval(timer);if(dialog.open)dialog.close();sample=[];dialog.remove()}};
}
export function installNativeBobiscool({mount,practice=false,state, getStudio, onSettings, onSignOut}) {
  const control=new AbortController(),{signal}=control;
  const home=document.createElement('section');
  home.className='bobiscool-native-home';
  home.setAttribute('aria-label','Bobiscool classroom home');
  const asset=(name)=>new URL('../assets/images/bobiscool-castle/'+name,import.meta.url).href;
  const layers=[['clouds-far.png','clouds-far'],['clouds-near.png','clouds-near'],['airship.webp','airship'],['banner-left.png','banner-left'],['banner-right.png','banner-right'],['flag-left.png','flag-left'],['flag-right.png','flag-right'],['flag-far.png','flag-far'],['lantern-left.png','lantern-left'],['lantern-right.png','lantern-right']];
  home.innerHTML=`<div class="bobiscool-native-hero">
    <div class="bobiscool-native-art" aria-hidden="true"><img class="bobiscool-layer base" src="${asset('castle-base.webp')}" alt="">
      ${layers.map(([file,style])=>`<img class="bobiscool-layer ${style}" alt="" src="${asset(file)}">`).join('')}
      <div class="bobiscool-emblem"><img class="bobiscool-default-emblem" src="${asset('gold-crest.png')}" alt="">
       <iframe title="My Bob emblem" hidden tabindex="-1" sandbox="allow-scripts allow-same-origin"></iframe></div>
      <div class="bobiscool-native-banner">THINKamigBOB</div>
    </div>
    <header class="bobiscool-native-header"><h1>bob<span>is</span>cool</h1><button type="button" data-bob-settings>My Bob</button>${onSignOut?`<button type="button" data-bob-exit>${practice?'Practice sign-in':'Sign out'}</button>`:''}</header>
  </div>
  <div class="bobiscool-native-panel">
    <div class="bobiscool-native-contact"><button type="button" data-bob-checkin><span aria-hidden="true">☺</span> Check in, how do you feel?</button>
      <button type="button" data-bob-message><span aria-hidden="true">✉</span> Message my teacher</button></div>
    <div data-native-class-tools></div>
    <div data-native-website-tools></div>
  </div>`;
  mount.append(home);
  const frame=home.querySelector('iframe'),fallback=home.querySelector('.bobiscool-default-emblem');
  let ready=false,lastLook;
  const look=()=>getStudio?.()?.currentLook||defaultBobLook;
  const updateLook=()=>{if(!ready)return;const current=look();if(current===lastLook)return;lastLook=current;frame.contentWindow?.postMessage({type:'look',look:current},location.origin)};
  window.addEventListener('message',event=>{
    if(event.origin!==location.origin||event.source!==frame.contentWindow||event.data?.type!=='ready')return;
    ready=true;lastLook=null;frame.hidden=false;fallback.hidden=true;updateLook();
  },{signal});
  window.addEventListener('bob-native-look-changed',updateLook,{signal});
  // The local renderer receives visual preferences only, never a session or
  // student identifier. A single same-origin iframe avoids the blocked nested
  // external castle and still isolates the portrait renderer's global styles.
  frame.src=new URL('../bob-studio/index.html?badge',location.href).href;
  home.querySelector('[data-bob-settings]').onclick=onSettings;
  if(onSignOut)home.querySelector('[data-bob-exit]').onclick=onSignOut;
  const notes=createNotes(home,{practice,state,signal});
  home.querySelector('[data-bob-checkin]').onclick=()=>notes.open('checkin');
  home.querySelector('[data-bob-message]').onclick=()=>notes.open('message');
  return {home,classTools:home.querySelector('[data-native-class-tools]'),websiteTools:home.querySelector('[data-native-website-tools]'),refresh(){updateLook()},show(visible){home.hidden=!visible;if(!visible)home.querySelector('dialog[open]')?.close()},focus(){home.querySelector('[data-bob-settings]').focus({preventScroll:true})},dispose(){control.abort();notes.dispose();home.remove()}};
}
