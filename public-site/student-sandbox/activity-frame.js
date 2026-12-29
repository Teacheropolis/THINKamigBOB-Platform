/* In-class activity launch policy. Do not bypass a website's frame or permission policies. */
(() => {
  const ownedPages = new Set([
    "thinkamigbob-builder-voxel-world.pages.dev",
    "thinkamigbob-classroom-test.pages.dev",
    "thinkamigbob-platform.pages.dev"
  ]);
  function firstParty(url) {
    const host=new URL(url).hostname.toLowerCase();
    return host==="thinkamigbob.com"||host.endsWith(".thinkamigbob.com")||ownedPages.has(host);
  }
  function framePolicy(url,base) {
    try {
      if(typeof url!=="string"||!url.trim())return null;
      const target=new URL(url,base),parent=new URL(base);
      if(target.protocol!=="https:"||target.username||target.password)return null;
      const trusted=firstParty(target.href),sameOrigin=target.origin===parent.origin;
      const sandbox=["allow-scripts","allow-forms","allow-downloads"];
      // A same-origin frame with both allow-scripts and allow-same-origin can escape its sandbox.
      if(!sameOrigin)sandbox.push("allow-same-origin");
      if(trusted)sandbox.push("allow-pointer-lock","allow-modals");
      return {url:target.href,trusted,sandbox:sandbox.join(" "),allow:trusted?"camera 'src'; microphone 'src'; fullscreen 'src'":"fullscreen 'src'"};
    }catch{return null}
  }
  function apply(frame,policy) {
    frame.setAttribute("sandbox",policy.sandbox);
    frame.setAttribute("allow",policy.allow);
    frame.referrerPolicy="no-referrer";
    frame.allowFullscreen=true;
    frame.src=policy.url;
  }
  window.BobActivityFrame={framePolicy,firstParty,apply};
})();
