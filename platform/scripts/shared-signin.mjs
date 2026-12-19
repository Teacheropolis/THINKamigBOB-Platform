const allowed = new Set([
  "https://bobiscool.thinkamigbob.com",
  "https://bobs-challenge-test.jennifer-willi486100.chatgpt.site",
  "https://thinkamigbob-sphero-mini-croquet.jennifer-willi486100.chatgpt.site",
  "https://change-the-world-arcade.jennifer-willi486100.chatgpt.site",
  "https://builder.thinkamigbob.com",
  "https://thinkamigbob-morning-meetings.jennifer-willi486100.chatgpt.site",
  "https://bob-3d-pen-coach.almond-knoll-9343.chatgpt.site",
  "https://zap.thinkamigbob.com",
  "https://dance.thinkamigbob.com",
  "https://clipstudio-classroom.jennifer-willi486100.chatgpt.site",
  "https://earth.thinkamigbob.com",
  "https://games.thinkamigbob.com",
  "https://thinkamigbob-classroom-test.pages.dev",
  "https://thinkamigbob-builder-voxel-world.pages.dev"
]);
const home = 'https://bobiscool.thinkamigbob.com/';
const help = 'https://docs.google.com/document/d/1_ukTaJ9y5k_fUz5TT1-wrFj_KfFh71dec84N9o05pzw/edit?tab=t.ifysvu9e4nn3';
const app = new URL(location.href).searchParams.get('app');
const launched = allowed.has(app);
function notify(event) {
  if (launched && window.opener && !window.opener.closed) {
    window.opener.postMessage({type:'thinkamigbob:'+event},app);
  }
}
let stopWatching = () => {};
export function studentExit(){ stopWatching(); notify('exit'); }
function watchBobiscool(identity, student) {
  if (app !== 'https://bobiscool.thinkamigbob.com' || !window.opener || !identity || !student?.id) return;
  let active = true, busy = false;
  const same = (session) => session.ok && !session.value.teacher &&
    session.value.student?.id === student.id && session.value.student?.classId === student.classId;
  async function check() {
    if (!active || busy) return;
    if (!window.opener || window.opener.closed) return stopWatching();
    busy = true;
    try {
      const result = await identity.session();
      if (active && !same(result)) studentExit();
    } finally { busy = false; }
  }
  const timer = setInterval(check, 60000);
  stopWatching = () => {
    active = false;
    clearInterval(timer);
    window.removeEventListener('focus', check);
    window.removeEventListener('pagehide', studentExit);
  };
  window.addEventListener('focus', check);
  window.addEventListener('pagehide', studentExit);
  void (async () => {
    const profile = await identity.studentBobNameOptions();
    const alias = profile.ok && profile.value.profile?.bobName;
    if (!active || typeof alias !== 'string' || !alias.trim()) return;
    const session = await identity.session();
    if (!active) return;
    if (!same(session)) return studentExit();
    window.opener?.postMessage({type:'thinkamigbob:profile',bobName:alias.trim().slice(0,40)},app);
  })();
}
export function studentRedirect(redirect){
  const url = new URL(redirect, location.href);
  if (url.origin !== location.origin) return;
  if (launched) url.searchParams.set('app',app);
  url.searchParams.set('signedIn','1');
  location.replace(url.href);
}
function popup(container,title,content) {
  const dialog=document.createElement('dialog');
  dialog.setAttribute('aria-label',title);
  dialog.style.cssText='margin:auto;inset:0;width:min(94vw,640px);max-height:90dvh;overflow:auto;background:white;color:#132e47;border:none;border-radius:18px;padding:0;box-shadow:0 20px 80px #00193466';
  dialog.innerHTML='<style>dialog[aria-label]::backdrop{background:#071f35bf}.bob-options{display:flex;gap:12px;flex-wrap:wrap}.bob-options button{flex:auto;min-height:48px;border:2px solid #11334d;border-radius:12px;background:#ffd064;color:#11334d;font:bold 17px system-ui;cursor:pointer}.bob-options button:first-child{background:#0c5070;color:white}</style><h2 style="background:#102f45;color:white;padding:18px 22px;margin:0;border-bottom:4px solid #e3ac28;font:bold 25px system-ui">'+title+'</h2><div style="padding:20px">'+content+'</div>';
  container.append(dialog);
  return dialog;
}
export function showEntry(root){
  const form=root.querySelector('[data-production-student-signin]');
  if(!form)return;
  const footer=document.createElement('div');
  footer.innerHTML='<a target="_blank" rel="noopener noreferrer" href="'+help+'" style="display:flex;align-items:center;justify-content:flex-end;gap:10px;color:#11334d;margin:18px 0 3px;font:bold 16px system-ui">need help signing in? <span aria-hidden="true" style="display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:linear-gradient(#ffe67d,#ffb800);border:2px solid #173554;box-shadow:0 2px 0 #173554;font:900 26px system-ui">?</span></a>';
  if(!launched){form.after(footer);return}
  const dialog=popup(root,'Student Entry','');
  const slot=dialog.lastElementChild;
  const parent=form.parentElement;
  slot.append(form,footer);
  dialog.onclose=()=>{if(parent.isConnected)parent.prepend(form,footer);dialog.remove()};
  dialog.showModal();
  notify('entry');
}
export function destination(identity,student){
  const url=new URL(location.href);
  if(!launched && url.searchParams.get('signedIn')!=='1')return;
  url.searchParams.delete('app');
  url.searchParams.delete('signedIn');
  history.replaceState(history.state,'',url);
  const dialog=popup(document.body,'Where do you want to go?',`<p style="font:18px/1.5 system-ui;margin:0 0 20px">Your THINKamigBOB student dashboard will open in a new tab so you can add today's evidence.</p><div class="bob-options"><button type="button">Stay here</button><button type="button">Go to Bobiscool</button></div>`);
  const [stay,bob]=dialog.querySelectorAll('button');
  notify('ready');
  watchBobiscool(identity, student);
  dialog.onclose=()=>dialog.remove();
  stay.onclick=()=>{
    dialog.close();
    if(launched)window.opener?.focus();
    else window.open(url.href,'_blank','noopener');
  };
  bob.onclick=()=>{
    if(launched && window.opener && !window.opener.closed){
      notify('home');window.opener.focus();
    }else if(window.open(url.href,'_blank'))location.assign(home);
    else {window.alert('Allow a new tab so your dashboard can stay open.');return}
    dialog.close();
  };
  dialog.showModal();
}
