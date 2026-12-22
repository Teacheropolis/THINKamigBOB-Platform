// Only student-authored entries are eligible. Files are read locally.
export function notesFromBook(book){
 if(!Array.isArray(book?.pages))throw Error();
 return book.pages.flatMap(page=>Array.isArray(page?.entries)
   ? page.entries.map(entry=>({...entry,project:page.title})):[]);
}
const clues={
 Imagine:/idea|imagin|problem|brainstorm/i, Plan:/plan|material|design|sketch/i,
 Build:/build|built|assembl|connect|made/i, Test:/test|tried|measur|result|fail|work(ed)?\b/i,
 Improve:/improv|change|again|better|next time|fix/i, Reflect:/learn|reflect|discover|proud|surpris/i
};
export function suggestions(rows,activity,prompt){
 const clean=s=>s.trim().toLowerCase();
 const score=r=>(activity&&clean(activity)===clean(r.project)?4:0)+(clues[r.title].test(prompt)?2:0);
 return rows.filter(r=>typeof r?.title==='string'&&Object.hasOwn(clues,r.title)&&
  typeof r.project==='string'&&typeof r.text==='string'&&r.text.trim()&&Number.isFinite(r.at))
  .sort((a,b)=>score(b)-score(a)||b.at-a.at);
}
export function showNotebook(form,rows,signal){
 const answer=form.querySelector('#weekly-reflection-response');
 if(!answer||signal.aborted)return;
 let box=form.querySelector('[data-notebook]');
 if(box){box.updateRows(rows);return}
 box=document.createElement('section');
 box.dataset.notebook='';
 box.style.cssText='padding:14px;background:#effaf9;color:#11344b;border:2px solid #168781;border-radius:14px;margin:12px 0;display:grid;gap:8px;min-width:0';
 box.innerHTML=`<strong>Bob’s Engineering Notebook</strong>
 <label>My saved entries<select aria-label="My saved entries" style="width:100%;min-width:0"></select></label>
 <textarea rows="3" aria-label="Notebook excerpt" style="width:100%;box-sizing:border-box"></textarea>
 <button type="button">Add to my answer</button>
 <small role="status"></small>
 <label>Open a downloaded notebook<input type="file" accept=".json,application/json" style="max-width:100%"></label>`;
 form.querySelector('label[for="weekly-reflection-response"]').before(box);
 const pick=box.querySelector('select'),excerpt=box.querySelector('textarea'),add=box.querySelector('button'),status=box.querySelector('small');
 const field=name=>form.elements.namedItem(name);
 let imported=[],list=[];
 function check(){
  const space=answer.maxLength-answer.value.length-(answer.value?1:0);
  const text=excerpt.value.trim();
  add.disabled=!text||text.length>space||answer.value.includes(text);
  status.textContent=!list.length?'Use Add entry in your notebook or open a saved book here.':
    !text?'Choose words from your entry.':answer.value.includes(text)?'Already in your answer.':
    text.length>space?'Shorten this excerpt to '+Math.max(0,space)+' characters. Your original entry stays the same.':
    'Edit the excerpt to fit your prompt. Review your answer before you submit.';
 }
 function preview(){excerpt.value=list[pick.selectedIndex]?.text||'';check()}
 function refresh(){
  const activity=field('activityChoice')?.value;
  const prompt=field('promptId')?.selectedOptions?.[0]?.textContent||form.querySelector('.platform-captains-log-prompt')?.textContent||'';
  list=suggestions([...rows,...imported],activity==='__other__'?field('activityOther')?.value:activity,prompt);
  pick.replaceChildren(...list.map((r,i)=>new Option(r.project.slice(0,80)+' · '+r.title+' · '+new Date(r.at).toLocaleDateString()+' · '+r.text.slice(0,45),i)));
  for(const node of [pick.parentElement,excerpt,add])node.hidden=!list.length;
  preview();
 }
 box.updateRows=next=>{
  if(JSON.stringify(rows)===JSON.stringify(next))return;
  rows=next;refresh()
 };
 form.addEventListener('change',e=>{if(['activityChoice','activityOther','promptId'].includes(e.target.name))refresh()});
 pick.onchange=preview;excerpt.oninput=check;answer.addEventListener('input',check);
 add.onclick=()=>{
  check();if(add.disabled||signal.aborted)return;
  answer.value+=(answer.value?'\n':'')+excerpt.value.trim();
  answer.dispatchEvent(new Event('input',{bubbles:true}));answer.focus();
 };
 box.querySelector('input').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  try{
   if(file.size>128000000)throw Error();
   const notes=notesFromBook(JSON.parse(await file.text()));
   if(signal.aborted||!box.isConnected)return;
   imported=suggestions(notes,'','');refresh();
   if(!imported.length)status.textContent='No saved written entries in that book.';
  }catch{status.textContent='Choose a notebook JSON file up to 128 MB.'}
 };
 signal.addEventListener('abort',()=>box.remove(),{once:true});
 refresh();
}
