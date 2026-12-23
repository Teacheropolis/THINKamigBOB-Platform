// Render in the authenticated platform, never send student media to the castle.
export function notebookCaptures(read,signal){
  if(document.querySelector('[data-notebook-captures]'))return;
  const dialog=document.createElement('dialog');
  dialog.dataset.notebookCaptures='';
  dialog.setAttribute('aria-label','Engineering Notebook · My captures');
  dialog.innerHTML=`<style>
  [data-notebook-captures]{width:min(920px,89vw);max-height:85dvh;padding:0;color:#133451;border:3px solid #daa43f;border-radius:18px;background:#fffaf0;font:600 16px/1.4 system-ui}
  [data-notebook-captures]::backdrop{background:#031c38ba}
  [data-notebook-captures] header{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px;background:#0c3656;color:white;position:sticky;top:0;z-index:1}
  [data-notebook-captures] header b{display:block;font:700 24px Georgia;color:#ffe5a3}
  [data-notebook-captures] button{padding:9px 14px;background:#ffda78;color:#102e4c;font:700 16px system-ui;border-radius:12px;border:1px solid #945f10}
  [data-notebook-captures] p{margin:14px}
  [data-notebook-captures] section{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr));gap:14px;padding:14px}
  [data-notebook-captures] article{display:grid;gap:6px;min-width:0;padding:10px;background:white;border:1px solid #dfc691;border-radius:12px;overflow-wrap:anywhere}
  [data-notebook-captures] :is(video,img){width:100%;max-height:46vh;object-fit:contain;background:#edf5fa;border-radius:9px}
  </style><header><div>Bob’s Engineering Notebook<b>My captures</b></div><button type="button">Back to book</button></header>
  <p>Photos, videos and screenshots from your Evidence Vault. These stay in the Vault when you download your book.</p>
  <section></section><p role="status">Finding your captures…</p><button hidden type="button" style="margin:14px">Load earlier work</button>`;
  const [back,more]=dialog.querySelectorAll('button');
  const status=dialog.querySelector('[role=status]'),list=dialog.querySelector('section');
  const close=()=>dialog.remove();
  signal.addEventListener('abort',close,{once:true});
  dialog.onclose=()=>{signal.removeEventListener('abort',close);close()};
  back.onclick=()=>dialog.close();
  document.body.append(dialog);dialog.showModal();
  async function load(earlier){
    more.disabled=true;
    try{
      const result=await read(earlier);
      if(!dialog.isConnected)return;
      const items=result.items.filter(item=>item.src&&['Photo','Screenshot','Video'].includes(item.type));
      list.replaceChildren();
      for(const item of items){
        const card=document.createElement('article'),title=document.createElement('strong'),date=document.createElement('small');
        title.textContent=item.title||item.activity||item.type;
        date.textContent=item.type+' · '+new Date(item.savedAt).toLocaleDateString();
        const media=document.createElement(item.type==='Video'?'video':'img');
        if(item.type==='Video'){media.controls=true;media.preload='metadata';media.playsInline=true}
        else{media.alt=title.textContent;media.loading='lazy'}
        media.onerror=()=>media.replaceWith(document.createTextNode('Preview unavailable. Check your Evidence Vault.'));
        media.src=item.src;
        card.append(title,date,media);list.append(card);
      }
      status.textContent=result.error?'Couldn’t refresh your Vault. Close and try again.':items.length?'':'No captures here yet. Save a photo, video or screenshot to add it here.';
      more.hidden=!result.next;
    }catch{status.textContent='Couldn’t open your captures. Please try again.'}
    finally{more.disabled=false}
  }
  more.onclick=()=>load(true);
  load(false);
}
