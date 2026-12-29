/* One visual profile per student. Transform the existing layered rig and the
   24 original walk frames; do not substitute a flat shield portrait. */
(() => {
 const art=window.BobOutfitArt;
 const metal={Original:null,Platinum:[190,210,232],Gold:[244,166,32],Copper:[211,102,49],"Rose gold":[236,145,144],Titanium:[73,89,113],Cobalt:[42,104,214],Emerald:[11,158,108],Amethyst:[141,76,210]};
 const shimmer={Lime:"#9ff65b",Aqua:"#5deaff",Rose:"#fa85bc",Gold:"#ffcf58",Violet:"#caa0ff"};
 const shield={sea:"#037e83",dusk:"#a43669",aura:"#193c8b",berry:"#bb2452",forest:"#13734d",violet:"#612caa",ice:"#2079ae"};
 const BASE={rig:"companion-bob.svg?v=39",atlas:"bob-walk-atlas.webp",avatar:"helper-bob.svg",custom:false};
 const allowed=new Set([...Object.keys(art.art),...Object.keys(shield)]);
 const group=(look,name)=>art.groups[name].filter(id=>look.gear.includes(id)).map(id=>art.art[id]).join("");
 const own=(x,k)=>Object.hasOwn(x,k);
 function normalize(raw){
  raw=raw||{};return {body:own(metal,raw.body)?raw.body:"Original",trim:own(metal,raw.trim)?raw.trim:"Original",gear:[...new Set((Array.isArray(raw.gear)?raw.gear:[]).filter(k=>allowed.has(k)))].sort(),glitter:own(shimmer,raw.glitter)?raw.glitter:"Off",mood:Number.isInteger(raw.mood)&&raw.mood>=-1&&raw.mood<=4?raw.mood:0};
 }
 function hasCustom(look){return look.body!=="Original"||look.trim!=="Original"||look.gear.length>0||look.glitter!=="Off"}
 function tintPixel(p,i,body,trim){
  const r=p[i],g=p[i+1],b=p[i+2];if(p[i+3]<15)return;
  const lum=(r*.29+g*.57+b*.14)/255;
  // Keep the signature cobalt eyes, chest lens and shadow tones intact.
  if(lum<.12||b>r+17||Math.max(r,g,b)-Math.min(r,g,b)>100&&b>=g)return;
  const gold=r-b>38&&r-g>9&&g>b+8,target=gold?trim:body;
  if(!target)return;
  for(let j=0;j<3;j++){const v=lum<.68?target[j]*lum/.68:target[j]+(255-target[j])*(lum-.68)/.32;p[i+j]=.08*p[i+j]+.92*v}
 }
 function tintImage(ctx,w,h,look){
  const body=metal[look.body],trim=metal[look.trim];if(!body&&!trim)return;
  const pixels=ctx.getImageData(0,0,w,h);for(let i=0;i<pixels.data.length;i+=4)tintPixel(pixels.data,i,body,trim);ctx.putImageData(pixels,0,0);
 }
 function load(src){return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error("BOB artwork could not load"));im.src=src})}
 function canvas(w,h){const c=document.createElement("canvas");c.width=w;c.height=h;return c}
 function stars(look){
  const color=shimmer[look.glitter];if(!color)return "";
  return [[132,82],[262,88],[116,215],[271,215],[163,280],[234,306],[128,460],[268,461]].map(([x,y],i)=>`<g class="look-sparkle" opacity=".85" transform="translate(${x} ${y})"><path d="M0 -7L1.5 -1.5L7 0L1.5 1.5L0 7L-1.5 1.5L-7 0L-1.5 -1.5Z" fill="${color}" stroke="#fff" stroke-width=".7"/></g>`).join("");
 }
 function halo(look){const color=look.gear.map(k=>shield[k]).find(Boolean);return color?`<ellipse cx="196" cy="553" rx="126" ry="15" fill="${color}" opacity=".32"/>`:""}
 function headArt(look){return group(look,"head")+group(look,"eyes")}
 function mountMarkup(doc,parent,markup,before=null){
  if(!markup)return;const ns="http://www.w3.org/2000/svg",el=new DOMParser().parseFromString('<svg xmlns="'+ns+'">'+markup+'</svg>',"image/svg+xml").documentElement;
  for(const child of [...el.children])parent.insertBefore(doc.importNode(child,true),before);
 }
 function transformMetalGradients(doc,look){
  for(const id of ["silver","chromeRight","steel","brass"]){
   const target=metal[id==="brass"?look.trim:look.body];if(!target)continue;
   doc.getElementById(id)?.querySelectorAll("stop").forEach(stop=>{
    const v=stop.getAttribute("stop-color");if(!/^#[0-9a-f]{6}$/i.test(v||""))return;
    const p=new Uint8ClampedArray([parseInt(v.slice(1,3),16),parseInt(v.slice(3,5),16),parseInt(v.slice(5,7),16),255]);
    const l=(p[0]*.29+p[1]*.57+p[2]*.14)/255;if(l<.12)return;for(let j=0;j<3;j++)p[j]=.08*p[j]+.92*(l<.68?target[j]*l/.68:target[j]+(255-target[j])*(l-.68)/.32);
    stop.setAttribute("stop-color","rgb("+[...p].slice(0,3).join(",")+")");
   });
  }
 }
 let sourcePromise,atlasPromise;
 async function rig(look){
  sourcePromise??=fetch(BASE.rig).then(r=>{if(!r.ok)throw Error("Cannot load rig");return r.text()});
  const doc=new DOMParser().parseFromString(await sourcePromise,"image/svg+xml"),body=doc.getElementById("body"),head=doc.getElementById("head"),root=doc.getElementById("rig");
  mountMarkup(doc,root,'<defs>'+art.defs+'</defs>',root.firstChild);
  if(metal[look.body]||metal[look.trim]){
   await Promise.all([...doc.querySelectorAll("image.layer")].map(async layer=>{
    if(["eyes","mouth"].includes(layer.id))return;
    const im=await load(layer.getAttribute("href")),c=canvas(im.naturalWidth,im.naturalHeight),ctx=c.getContext("2d",{willReadFrequently:true});
    ctx.drawImage(im,0,0);tintImage(ctx,c.width,c.height,look);layer.setAttribute("href",c.toDataURL("image/webp",.94));
   }));
   transformMetalGradients(doc,look);
  }
  // Head attachments live inside the rotating head; neckwear is anchored to
  // the chest and follows the torso instead of sitting over the speech tools.
  mountMarkup(doc,head,`<g id="look-head-gear" transform="translate(196 125) scale(1.85) translate(-183 -71)">${headArt(look)}</g>`);
  mountMarkup(doc,body,`<g id="look-neck-gear" transform="translate(196 197) scale(1.62) translate(-183 -110)">${group(look,"neck")}</g>`,head);
  const ant=doc.getElementById("antenna");
  if(ant)mountMarkup(doc,ant,`<g id="look-topper" transform="translate(198 35) scale(1.1) translate(-183 -14)">${group(look,"topper")}</g>`);
  const effects=group(look,"effect");if(effects)mountMarkup(doc,root,`<g opacity=".78" transform="translate(1 -4) scale(1.15 1.60)">${effects}</g>`,root.firstChild);
  mountMarkup(doc,root,halo(look),root.firstChild);mountMarkup(doc,root,stars(look));
  return URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(doc)],{type:"image/svg+xml"}))
 }
 function svgURL(markup,width,height){return "data:image/svg+xml;charset=utf-8,"+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><defs>${art.defs}</defs>${markup}</svg>`)}
 async function walk(look){
  atlasPromise??=load(BASE.atlas);const original=await atlasPromise,w=original.naturalWidth,h=original.naturalHeight,fw=w/6,fh=h/4;
  const c=canvas(w,h),ctx=c.getContext("2d",{willReadFrequently:true});ctx.drawImage(original,0,0);tintImage(ctx,w,h,look);
  // The turn atlas has a three-quarter front and a left profile. Compress
  // accessories with that turn; the position of each frame remains unchanged.
  const head=headArt(look),neck=group(look,"neck"),top=group(look,"topper"),effect=group(look,"effect");
  const view=[1,.86,.65,.42,.23];
  let markup="";
  for(let frame=0;frame<24;frame++){const col=frame%6,row=Math.floor(frame/6),angle=view[Math.min(frame,4)],cx=128-(1-angle)*29;
   markup+=`<g transform="translate(${col*fw} ${row*fh})">
    <g transform="translate(${cx} 97) scale(${angle*1.12} 1.12) translate(-183 -71)">${head}</g>
    <g transform="translate(${128-(1-angle)*14} 139) scale(${angle*.94} .94) translate(-183 -110)">${neck}</g>
    <g transform="translate(128 20) scale(.75) translate(-183 -14)">${top}</g>
    <g transform="scale(.64 .64)">${halo(look)}${stars(look)}</g>
    <g opacity=".55" transform="translate(18 0) scale(.69 1)">${effect}</g></g>`;
  }
  if(markup){const overlay=await load(svgURL(markup,w,h));ctx.drawImage(overlay,0,0)}
  const a=canvas(256,216),ac=a.getContext("2d");ac.drawImage(c,0,0,fw,216,0,0,256,216);
  const blob=await new Promise(resolve=>c.toBlob(resolve,"image/webp",.93));
  return {atlas:blob?URL.createObjectURL(blob):c.toDataURL("image/webp",.93),avatar:a.toDataURL("image/webp",.94)}
 }
 const cache=new Map();let current=BASE,key="",pending=Promise.resolve(BASE);
 const emit=()=>window.dispatchEvent(new Event("bob-look-changed"));
 function setLook(raw){
  const look=normalize(raw),next=hasCustom(look)?JSON.stringify(look):"";
  if(next===key)return pending;key=next;current=BASE;emit();
  if(!next){pending=Promise.resolve(BASE);return pending}
  if(!cache.has(next)){const build=Promise.all([rig(look),walk(look)]).then(([rigURL,walking])=>({rig:rigURL,...walking,custom:true}));cache.set(next,build);build.catch(()=>cache.delete(next))}
  pending=cache.get(next).then(value=>{if(key===next){current=value;emit()}return value},()=>{if(key===next)current=BASE;return BASE});
  return pending;
 }
 window.BobLooks={normalize,hasCustom,tintPixel,setLook,get:()=>current,ready:()=>pending,base:BASE};
})();
