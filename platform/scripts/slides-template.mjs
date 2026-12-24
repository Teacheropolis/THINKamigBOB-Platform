// Preview configuration stays in the launch link, outside shared classroom records.
export function slideTemplate(hash){
 const match=/^#slides=([A-Za-z0-9_-]{15,150})\.(h[\w-]{1,100})$/.exec(hash);
 if(!match)return null;
 const slide='id.'+match[2];
 return {id:match[1],url:'https://docs.google.com/presentation/d/'+match[1]+'/copy?slide='+slide+'#slide='+slide}
}
export const template=slideTemplate(globalThis.location?.hash||'');
export function templateLink(value,active=template){
 if(!active)return false;
 try{
  const u=new URL(value);
  if(u.hostname!=='docs.google.com'&&u.hostname!=='drive.google.com')return false;
  const path=decodeURIComponent(u.pathname);
  const file=path.match(/^\/presentation\/(?:u\/\d+\/)?d\/([\w-]+)(?:\/([^/]*))?/);
  return file?.[1]===active.id||file?.[2]==='copy'||path.split('/').includes(active.id)||u.searchParams.get('id')===active.id
 }catch{return false}
}
export const templateError='That link starts a copy or opens the blank template. In your own slides, choose Share, then Copy link. Paste that link here.';
export function slidesCard(){
 return `<section data-slide-guide style="background:#f1f8f5;border-radius:16px;padding:16px;color:#13374b;border:1px solid #8bb7af">
 <h4 style="font-size:1.18rem;margin:0 0 12px">My Google Slides</h4>
 <a data-blank-deck href="${template.url}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background:#076650;color:white;font-weight:800;text-decoration:none;padding:12px 17px;border-radius:12px">Make a copy of Blank Google Slides ↗</a>
 <ol style="line-height:1.6;padding-left:22px"><li>Use your school account. Choose <strong>Make a copy</strong> and name your slides.</li>
 <li>Choose <strong>Share</strong>. Add your teacher’s school email. Choose <strong>Viewer</strong> and send. Keep general access <strong>Restricted</strong>.</li>
 <li>Choose <strong>Copy link</strong> in your copy. Come back here, paste it below and select <strong>Save Evidence</strong>.</li></ol>
 <small>Already have a copy? Use that one. If you see “Request access,” ask your teacher for help.</small></section>`
}
