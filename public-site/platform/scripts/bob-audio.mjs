const key='thinkamigbob.screenshotVoice';
let off=false;
export function bobMuted(){
  try{off=localStorage.getItem(key)==='off'}catch{}
  return off;
}
export function muteBob(value){
  off=value;
  try{localStorage.setItem(key,off?'off':'on')}catch{}
  if(off)window.speechSynthesis?.cancel();
  window.dispatchEvent(new CustomEvent('bob-voice-change',{detail:off}));
}
export function audioControls(container,play,stop,signal){
  const [replay,voice]=container.querySelectorAll('button');
  function sync(){
    const muted=bobMuted();
    if(muted)stop();
    replay.disabled=muted;
    voice.textContent=muted?'Voice off':'Voice on';
    voice.setAttribute('aria-pressed',String(!muted));
    voice.title=muted?'Turn Bob’s voice on':'Mute Bob';
  }
  replay.onclick=play;
  voice.onclick=()=>{
    muteBob(!bobMuted());
    if(!bobMuted())play();
  };
  replay.hidden=voice.hidden=!window.speechSynthesis||!window.SpeechSynthesisUtterance;
  window.addEventListener('bob-voice-change',sync,{signal});
  window.addEventListener('storage',sync,{signal});
  sync();
  return sync;
}
