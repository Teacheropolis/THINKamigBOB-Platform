// Clipboard images become ordinary native whiteboard objects. No external
// image URLs are fetched; only the teacher's actual clipboard/file bytes.
export const STUDIO_IMAGE_LIMIT = 6;
export const STUDIO_IMAGE_DATA_LIMIT = 420_000;
const studioImageFileType = /^image\/(?:png|jpeg|webp|gif|bmp|avif)$/i;
const studioImageDataType = /^data:image\/(?:png|jpeg|webp);base64,[a-z0-9+/=]+$/i;
const studioClamp=(v,min,max)=>Math.min(max,Math.max(min,v));

export function studioClipboardImages(clipboard) {
  const items=Array.from(clipboard?.items||[]).filter(item=>item.kind==='file'&&/^image\//i.test(item.type));
  if(items.length)return items.map(item=>item.getAsFile()).filter(Boolean);
  return Array.from(clipboard?.files||[]).filter(file=>/^image\//i.test(file.type));
}
export function studioImageFrame(width,height,x=450,y=260) {
  const w=Number(width),h=Number(height);
  if(!(w>0&&h>0&&Number.isFinite(w)&&Number.isFinite(h)))throw new Error('The image dimensions are invalid.');
  const scale=Math.min(1,260/w,170/h);
  const frame={width:Math.max(1,Math.round(w*scale)),height:Math.max(1,Math.round(h*scale))};
  frame.x=studioClamp(x-frame.width/2,0,900-frame.width);
  frame.y=studioClamp(y-frame.height/2,0,520-frame.height);
  return frame;
}
export function normalizeStudioImages(images) {
  if(!Array.isArray(images))return [];
  const result=[],ids=new Set();
  for(const value of images.slice(0,STUDIO_IMAGE_LIMIT)){
    if(!value||typeof value.src!=='string'||value.src.length>STUDIO_IMAGE_DATA_LIMIT||!studioImageDataType.test(value.src))continue;
    const width=Number(value.width),height=Number(value.height),x=Number(value.x),y=Number(value.y);
    if(![width,height,x,y].every(Number.isFinite)||width<=0||height<=0)continue;
    const scale=Math.min(1,900/width,520/height);
    const w=Math.max(1,width*scale),h=Math.max(1,height*scale);
    const candidate=typeof value.id==='string'&&/^studio-image-[\w-]{1,100}$/.test(value.id)?value.id:'';
    const id=candidate&&!ids.has(candidate)?candidate:'studio-image-'+(globalThis.crypto?.randomUUID?.()||Math.random().toString(36).slice(2)+Date.now());
    ids.add(id);
    result.push({id,src:value.src,name:String(value.name||'Image').slice(0,60),x:studioClamp(x,0,900-w),y:studioClamp(y,0,520-h),width:w,height:h});
  }
  return result;
}
export function moveStudioImage(image,x,y){
  return {...image,x:studioClamp(x,0,900-image.width),y:studioClamp(y,0,520-image.height)};
}
export function resizeStudioImage(image,factor){
  if(!Number.isFinite(factor)||factor<=0)return {...image};
  const max=Math.min((900-image.x)/image.width,(520-image.y)/image.height);
  const min=Math.min(max,24/Math.max(image.width,image.height));
  const scale=studioClamp(factor,min,max);
  return {...image,width:image.width*scale,height:image.height*scale};
}
export async function readStudioImageFile(file,doc=globalThis.document){
  if(!file||!studioImageFileType.test(file.type)||!file.size)throw new Error('Copy or choose a PNG, JPG, WebP, GIF, BMP or AVIF image.');
  if(file.size>25_000_000)throw new Error('This image is too large. Choose an image under 25 MB.');
  const url=URL.createObjectURL(file);
  try{
    const image=doc.createElement('img');
    await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=()=>reject(new Error('Could not read this image. Try another one.'));image.src=url;});
    if(!image.naturalWidth||!image.naturalHeight||image.naturalWidth*image.naturalHeight>50_000_000)throw new Error('This image is too large to decode safely.');
    const canvas=doc.createElement('canvas');
    let scale=Math.min(1,1200/Math.max(image.naturalWidth,image.naturalHeight)),src='';
    for(let iteration=0;iteration<7;iteration++){
      canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
      canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
      src=canvas.toDataURL('image/png');
      if(src.length>STUDIO_IMAGE_DATA_LIMIT)src=canvas.toDataURL('image/webp',.8);
      if(src.length<=STUDIO_IMAGE_DATA_LIMIT&&studioImageDataType.test(src))break;
      scale*=.65;
    }
    if(src.length>STUDIO_IMAGE_DATA_LIMIT||!studioImageDataType.test(src))throw new Error('Could not fit this image. Try a smaller picture.');
    return {src,name:file.name||'Pasted image',width:image.naturalWidth,height:image.naturalHeight};
  }finally{URL.revokeObjectURL(url);}
}

const studioImageCache=new Map(),studioPreviewTokens=new WeakMap();
export function beginStudioPreview(canvas){const token={};studioPreviewTokens.set(canvas,token);return token;}
export function currentStudioPreview(canvas,token){return studioPreviewTokens.get(canvas)===token;}
export function studioPreviewImage(canvas,src){
  if(studioImageCache.has(src))return studioImageCache.get(src);
  const image=canvas.ownerDocument.createElement('img'),record={image,loaded:false,failed:false};
  record.ready=new Promise(resolve=>{image.onload=()=>{record.loaded=true;resolve();};image.onerror=()=>{record.failed=true;resolve();};});
  studioImageCache.set(src,record);
  if(studioImageCache.size>24)studioImageCache.delete(studioImageCache.keys().next().value);
  image.src=src;return record;
}
