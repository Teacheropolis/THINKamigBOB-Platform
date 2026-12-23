// Keep the countdown outside the stream so it never appears in the saved clip.
export function countdown(button,status,ready,start,video=null){
 const doc=button.ownerDocument;
 const original=button.textContent, message=status.textContent;
 const number=doc.createElement('span');
 number.setAttribute('aria-hidden','true');
 number.style.cssText='display:grid;place-items:center;border-radius:50%;background:#102f45ee;color:#ffdb65;border:4px solid white;font:bold 2rem system-ui;width:1.6em;height:1.6em;pointer-events:none';
 if(video){
  number.style.cssText+=';position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);font-size:clamp(2rem,10vw,5rem)';
  video.after(number);
 }else status.before(number);
 let timer,remaining=3,done=false;
 const events=new AbortController();
 const listen={signal:events.signal};
 function finish(){
  if(done)return;
  done=true;
  clearTimeout(timer);events.abort();number.remove();
  button.textContent=original;status.textContent=message;
 }
 function tick(){
  if(done)return;
  if(!button.isConnected||doc.hidden||button.closest('[inert], [hidden], .hub-away, [aria-disabled="true"]')||!ready()){
   finish();return;
  }
  if(!remaining){finish();start();return}
  number.textContent=String(remaining);
  status.textContent=(video?'Recording':'Listening')+' starts in '+remaining+'…';
  remaining--;timer=setTimeout(tick,1000);
 }
 button.textContent='Cancel countdown';
 button.addEventListener('click',event=>{event.preventDefault();event.stopImmediatePropagation();finish()}, {capture:true,...listen});
 doc.addEventListener('visibilitychange',finish,listen);
 doc.defaultView.addEventListener('pagehide',finish,listen);
 tick();
 return finish;
}
