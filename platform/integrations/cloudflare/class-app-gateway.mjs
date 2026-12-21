import { CLASS_APPS } from "../../scripts/class-app-access.mjs";

const deny=(status,message,head)=>new Response(head?null:message,{status,headers:{"content-type":"text/plain; charset=utf-8","cache-control":"private, no-store","x-content-type-options":"nosniff","referrer-policy":"no-referrer"}});

/**
 * Deployment adapter for a dedicated private school-app origin. The caller
 * must authenticate the current school session server-side and consult the
 * authoritative app-access service for each request. The app's origin must
 * have no alternate public asset route. Do not use a frontend boolean or
 * an unverified browser-provided identity as authorize().
 *
 * Private assets are accessed only via a deployment-owned service binding;
 * never proxy a public or arbitrary URL. No cookies are forwarded to assets.
 */
export async function protectedSchoolAppResponse({request,appId,authorize,privateAssets}){
  const head=request.method==="HEAD";
  if(!["GET","HEAD"].includes(request.method))return deny(405,"Method not allowed.",head);
  if(!Object.hasOwn(CLASS_APPS,appId))return deny(404,"Unknown app.",head);
  if(typeof authorize!=="function"||typeof privateAssets?.fetch!=="function")return deny(503,"School app access is not configured.",head);
  let decision;
  try{decision=await authorize({request,appId});}catch{return deny(503,"Couldn't verify school app access.",head);}
  if(decision?.app!==appId||decision?.allowed!==true)return deny(403,"This app is not available for your current classroom session. Return to Bobiscool.",head);
  const resource=new URL(request.url);
  // Use a fixed internal service URL. Never forward identity cookies,
  // request query strings or authorization headers to app assets.
  const assetUrl=new URL("https://private-school-app.invalid");
  assetUrl.pathname=resource.pathname;
  try{
    const response=await privateAssets.fetch(new Request(assetUrl,{method:request.method,redirect:"manual"}));
    if(response.status>=300&&response.status<400)return deny(502,"Unexpected app asset redirect.",head);
    const headers=new Headers(response.headers);
    headers.delete("set-cookie");headers.delete("location");
    headers.set("cache-control","private, no-store");
    headers.set("referrer-policy","no-referrer");
    headers.set("x-content-type-options","nosniff");
    return new Response(head?null:response.body,{status:response.status,headers});
  }catch{return deny(503,"School app assets unavailable.",head);}
}
