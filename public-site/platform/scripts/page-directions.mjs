import {template} from './slides-template.mjs';
const selectors={
  'mission-briefing':'.op-panel:not(.op-log)',
  'evidence-vault':'[data-evidence-foundation]',
  'captains-log':'.op-panel.op-log'
};

export function pageDirections(panel,id){
  const find=q=>panel.querySelector(q);
  const text=q=>find(q)?.textContent.trim();
  if(id==='mission-briefing'){
    const goals=Array.from(panel.querySelectorAll('.op-card ul li'),el=>el.textContent.trim()).filter(Boolean);
    const due=find('[data-captains-log-obligation="due"]');
    const first=goals[0]||text('[data-pb002j-current-goal] p');
    const title=goals.length?'Here’s today’s challenge.':'Let’s check today’s goals.';
    const detail=first
      ? goals.length>1?goals.map(goal=>/[.!?]$/.test(goal)?goal:goal+'.').join(' '):first
      :'Your teacher hasn’t posted a goal yet. Check with your teacher before starting.';
    const next=due?' Finish Looksee before starting your activities.':goals.length&&panel.parentElement?.querySelector('.iw')?' Open Thinkerings when you’re ready to begin.':'';
    return {title,detail:detail+next,prop:'test'};
  }
  if(id==='captains-log'){
    const picker=find('select[name=promptId]');
    const prompt=picker?.value?picker.selectedOptions[0]?.textContent.trim():text('.platform-captains-log-prompt');
    const form=find('form');
    const question=prompt||(picker?'Choose a question to answer.':'Think about your work today.');
    const submit=text('[data-weekly-reflection-submit],form button[type=submit],form button.tour-btn');
    return {prop:'sketch',title:form?'Let’s reflect.':'You’re all caught up.',
      detail:form?[find('details.platform-student-reflection-form')?'Select Open Looksee.':'',question,find('#weekly-reflection-activity')?'Choose your activity and progress.':'',
        find('[data-action=reflection-dictate]')?'Type your answer or use Speak Answer.':'Write your answer.',
        submit?'Then select “'+submit+'.”':''].filter(Boolean).join(' '):'There’s no Looksee question to answer right now.'};
  }
  const type=find('[data-evidence-type][aria-pressed=true]')?.dataset.evidenceType;
  const step=panel.dataset.stepTitle;
  const prop='capture';
  if(panel.getAttribute('aria-disabled')==='true')return {title:'Start with Looksee.',detail:'Finish your reflection before adding evidence.',prop:'sketch'};
  const title=step?'Show your work · '+step:'Let’s save your work.';
  if(find('[data-evidence-preview] :is(img,video)')){
    return {title:'Check your capture.',detail:'Make sure it shows just the work you want to share. '+(step?'Select Save to both and finish, or Retake to try again.':'Select Save Evidence to keep it, or Retake to try again.'),prop};
  }
  const save=step?' I’ll add it to your Evidence Vault and notebook.':' Review it and select Save Evidence.';
  if(template&&type==='Google Slides')return {title:'Make your own slides.',prop:'reflect',detail:'Choose Make a copy. Share your copy with your teacher. Then paste your link here and save your evidence.'};
  const example=find('[data-camera-example]');
  if(example&&!example.hidden){
    return {title:'Ready for the camera?',prop,detail:'Select Open Camera. If Chrome asks to use your camera, choose Allow while visiting the site. It’s the first choice.'};
  }
  switch(type){
    case 'Photo':return {title,prop,detail:'Point the camera at your work. '+(step?'Select Take photo and save.':'Select Take Photo.')+save+' Choose Video to show moving parts or explain your design.'};
    case 'Video':return {title,prop,detail:'Show the parts, movement or explanation. Select Start Recording and wait for the countdown. You have up to 30 seconds. '+(step?'Select Stop and save video when you’re done.':'Stop when you’re done, then review and save.')};
    case 'Screenshot':return {title,prop,detail:'Remember your screenshot! '+(find('[data-capture-banner] button')?'Choose the Chrome tab showing your work, or paste an image.':'Paste your screenshot or choose an image file.')+' Check the image before saving.'};
    case 'Reflection':return {title:'Tell me what you noticed.',prop:'sketch',detail:'Write about something you tried or changed. Then select Save Evidence.'};
    case 'More Evidence':return {title:'Choose your file.',prop:'reflect',detail:'Check that it’s the right file, then select Save Evidence.'};
    default:
      if(find('[data-evidence-project-url]'))return {title:'Share your project.',prop:'reflect',detail:'Name your project, paste its link, and select Save Evidence.'};
      return {title,prop,detail:'Choose Photo for a still picture, Video for movement or speech, or Screenshot for work on your screen. Saved captures also appear in My captures in your notebook.'};
  }
}

export function pageGuide(root,guide,signal){
  let current,observed,previous;
  function update(){
    if(!current||signal.aborted)return;
    const panel=root.querySelector(selectors[current]);
    if(!panel||panel.hidden)return;
    const message=pageDirections(panel,current);
    const signature=JSON.stringify(message);
    if(panel===observed&&signature===previous&&panel.querySelector('.bob-guide'))return;
    previous=signature;observed=panel;
    guide.visit(true);
    guide.update(panel,[],[],[],false,'page',message);
  }
  const observer=new MutationObserver(update);
  const stop=event=>{
    if(current&&event.target.closest('[data-action="reflection-dictate"],[data-action="evidence-camera-capture"],[data-action="evidence-save"],[data-capture-banner] button'))guide.stop();
  };
  root.addEventListener('click',stop,{capture:true,signal});
  root.addEventListener('change',event=>{if(event.target.matches('select[name=promptId]'))update()},{signal});
  signal.addEventListener('abort',()=>observer.disconnect(),{once:true});
  return id=>{
    const next=Object.hasOwn(selectors,id)?id:null;
    if(current!==next){
      observer.disconnect();guide.visit(false);observed=null;previous=null;current=next;
      if(current)observer.observe(root,{subtree:true,childList:true,attributes:true,attributeFilter:['aria-pressed','data-step-title','hidden']});
    }
    // Step completion opens the Vault and selects its capture type in the same click.
    if(current)queueMicrotask(update);
  };
}
