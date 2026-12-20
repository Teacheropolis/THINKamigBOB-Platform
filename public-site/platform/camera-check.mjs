
const byId=id=>document.getElementById(id);
const start=byId("start"),stop=byId("stop"),video=byId("live"),still=byId("still"),photo=byId("photo"),retake=byId("retake"),status=byId("status"),canvas=byId("canvas"),devices=byId("devices"),choose=byId("choose");
let stream,token=0,url;
const say=(text,error=false)=>{status.textContent=text;status.dataset.state=error?"error":"normal"};
function release({clearPhoto=true}={}){
 ++token;stream?.getTracks().forEach(track=>track.stop());stream=null;
 video.pause();video.srcObject=null;video.hidden=true;
 start.disabled=false;stop.disabled=true;photo.disabled=true;choose.hidden=true;
 if(clearPhoto){if(url)URL.revokeObjectURL(url);url=null;still.removeAttribute("src");still.hidden=true;retake.hidden=true}
}
const hasFrame=()=>video.readyState>=2&&video.videoWidth>0&&video.videoHeight>0;
async function showCameras(expected){
 const all=await navigator.mediaDevices.enumerateDevices();if(expected!==token)return;
 const cameras=all.filter(d=>d.kind==="videoinput");
 if(cameras.length>1){const selected=stream.getVideoTracks()[0]?.getSettings().deviceId;devices.replaceChildren(...cameras.map((d,index)=>{const option=document.createElement("option");option.value=d.deviceId;option.textContent=d.label||"Camera "+(index+1);option.selected=d.deviceId===selected;return option}));choose.hidden=false}
}
async function open(deviceId){
 release();const current=++token;start.disabled=true;say("Requesting camera access…");
 try{
  if(!navigator.mediaDevices?.getUserMedia)throw new Error("This browser cannot access your camera.");
  const next=await navigator.mediaDevices.getUserMedia({video:deviceId?{deviceId:{exact:deviceId}}:true,audio:false});
  if(current!==token){next.getTracks().forEach(t=>t.stop());return}
  stream=next;video.srcObject=stream;video.hidden=false;
  let timer;
  try{await Promise.race([video.play(),new Promise((_,reject)=>timer=setTimeout(()=>reject(new Error("Camera playback did not start.")),7000))])}finally{clearTimeout(timer)}
  if(current!==token)return;
  const mark=performance.now();
  while(!hasFrame()&&current===token&&performance.now()-mark<7000)await new Promise(r=>setTimeout(r,100));
  if(current!==token)return;
  if(!hasFrame())throw new Error("Camera access was granted but no usable video frame arrived.");
  stop.disabled=false;photo.disabled=false;
  say("Camera connected. Can you see a live image? If so, select Take Test Photo.");
  void showCameras(current).catch(()=>{});
 }catch(error){
  if(current!==token)return;
  release();
  say(error.name==="NotAllowedError"?"Camera permission was denied. Allow camera access in your browser and try again.":error.name==="NotFoundError"?"No camera was found on this device.":error.message||"The camera could not start.",true);
 }
}
start.addEventListener("click",()=>open());stop.addEventListener("click",()=>{release();say("Camera off.")});
devices.addEventListener("change",()=>open(devices.value));retake.addEventListener("click",()=>open());
photo.addEventListener("click",()=>{
 if(!hasFrame()){say("No usable camera frame. Try turning the camera off and on.",true);return}
 const current=token;photo.disabled=true;canvas.width=video.videoWidth;canvas.height=video.videoHeight;
 try{const ctx=canvas.getContext("2d");ctx.drawImage(video,0,0);canvas.toBlob(blob=>{
  if(current!==token)return;
  if(!blob?.size){photo.disabled=false;say("No photo was captured.",true);return}
  url=URL.createObjectURL(blob);still.src=url;still.hidden=false;release({clearPhoto:false});retake.hidden=false;
  say("Test photo captured. This image stays in this tab and is never uploaded or saved.");
 },"image/jpeg",.9)}catch{photo.disabled=false;say("The camera image could not be captured.",true)}
});
document.addEventListener("visibilitychange",()=>{if(document.hidden&&stream){release();say("Camera turned off when you left this tab.")}});
window.addEventListener("pagehide",()=>release());

start.disabled=false;
say("Camera check ready. Select Turn On Camera and allow access when asked.");
