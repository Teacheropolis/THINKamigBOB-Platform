/* Keep only the active Drag BOB with the student. A following character takes no layout space.
   The cursor selects a side after a short dwell. Pointing and prop poses remain anchored. */
(() => {
  const cursorDwellMs=600;
  const propScenes=new Set(["spark","think","vault","look","book","write","notebook"]);
  function anchorReason(scene,pose,restPose="idle",waveWithProp=false){
    if(pose==="point")return "point";
    if(pose==="relax-point")return "gesture";
    if(propScenes.has(scene)&&(["arrive","talk","thinking"].includes(pose)||pose==="wave"&&waveWithProp))return "prop";
    return "";
  }
  const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,Math.max(lo,hi)));
  function oppositeSide(x,rect){
    const ratio=(x-rect.left)/Math.max(1,rect.right-rect.left);
    return ratio<.41?"right":ratio>.59?"left":null;
  }
  function placement(side,view,w,h){
    const inset=10,loX=view.left+inset,hiX=view.right-w-inset,loY=view.top+inset,hiY=view.bottom-h-inset;
    return {x:clamp(side==="left"?loX:hiX,loX,hiX),y:clamp(view.top+(view.bottom-view.top-h)*.46,loY,hiY)};
  }
  const overlaps=(a,b,pad=8)=>a.left<b.right+pad&&a.right>b.left-pad&&a.top<b.bottom+pad&&a.bottom>b.top-pad;
  function safePlacement(side,view,w,h,obstacles=[],desired){
    const loX=view.left+10,hiX=view.right-w-10,loY=view.top+10,hiY=view.bottom-h-10;
    if(hiX<loX||hiY<loY)return null;
    const ideal=desired||placement(side,view,w,h);
    const xs=new Set([loX,hiX,clamp(ideal.x,loX,hiX)]),ys=new Set([loY,hiY,clamp(ideal.y,loY,hiY)]);
    for(const b of obstacles){
      xs.add(clamp(b.left-w-9,loX,hiX));xs.add(clamp(b.right+9,loX,hiX));
      ys.add(clamp(b.top-h-9,loY,hiY));ys.add(clamp(b.bottom+9,loY,hiY));
    }
    let best=null,score=Infinity;
    for(const x of xs)for(const y of ys){
      const rect={left:x,right:x+w,top:y,bottom:y+h};
      if(obstacles.some(b=>overlaps(rect,b)))continue;
      const cost=Math.abs(x-ideal.x)+Math.abs(y-ideal.y)*.8+Math.min(x-loX,hiX-x)*.35;
      if(cost<score){score=cost;best={x,y}}
    }
    return best;
  }
  function protectedControls(panel,bob,view){
    return [...panel.querySelectorAll('button,a[href],input,textarea,select,summary,label,[role="button"],[contenteditable="true"],.bob-narration-options,.bob-playback-actions,.bob-speech-dock,.compact-bob-tool,[data-bob-toolbox-host],.bob-current-voice')]
      .filter(el=>!bob.contains(el)&&el.closest("dialog")===panel&&!el.closest("[hidden]")&&el.getClientRects().length)
      .map(el=>el.getBoundingClientRect())
      .filter(r=>r.width>0&&r.height>0&&r.right>view.left&&r.left<view.right&&r.bottom>view.top&&r.top<view.bottom);
  }
  // Walk to the nearest actual screen edge, remain out of view very briefly,
  // then appear at the opposite edge. Vertical movement happens only offscreen.
  function edgeWalk(previous,final,screen){
    const center=(previous.left+previous.right)/2,exit=center<(screen.left+screen.right)/2?"left":"right";
    const outsideLeft=screen.left-final.width-16,outsideRight=screen.right+16;
    const out=exit==="left"?outsideLeft:outsideRight,entry=exit==="left"?outsideRight:outsideLeft;
    const x=previous.left-final.left,y=previous.top-final.top,leave=out-final.left,enter=entry-final.left;
    const at=(dx,dy,opacity,offset)=>({transform:"translate("+dx+"px,"+dy+"px)",opacity,offset});
    return {exit,frames:[
      at(x,y,1,0),at(x,y,1,.10),at(leave,y,1,.39),
      at(leave,y,0,.40),at(enter,0,0,.57),at(enter,0,1,.58),
      at(0,0,1,.90),at(0,0,1,1)
    ],duration:1900};
  }
  function walkingFrames(){
    const at=(frame,offset)=>({backgroundPosition:(frame%6)*20+"% "+Math.floor(frame/6)*100/3+"%",offset,easing:"steps(1,end)"});
    const result=[at(0,0),at(1,.025),at(2,.05),at(3,.075),at(4,.10)];
    for(let i=0;i<8;i++)result.push(at(5+i,.12+i*.04));
    result.push(at(13,.44),at(14,.58));
    for(let i=0;i<7;i++)result.push(at(15+i,.60+i*.041));
    result.push(at(4,.89),at(3,.92),at(2,.95),at(1,.975),at(0,1));
    return result;
  }
  function visibleAmount(rect,view){
    return Math.max(0,Math.min(rect.bottom,view.bottom)-Math.max(rect.top,view.top));
  }
  // A physical demonstration is anchored while its reference is visible. When
  // a student scrolls away, BOB briefly puts the prop down and travels with them.
  function shouldTravelReference(rect,view){return visibleAmount(rect,view)<Math.min(90,Math.max(30,rect.height*.5))}
  function install(root,studentDialog,signal){
    let active=null,surface=null,side=null,pendingSide=null,dwell=0,raf=0,manualTimer=0,lastPointer=null;
    const win=root.ownerDocument.defaultView||window;
    function currentSurface(){
      const overlay=[...root.querySelectorAll("dialog.completion-coach[open],dialog.bob-evidence-dialog[open],dialog.a3-panel[open]")].filter(el=>el.getClientRects().length&&!el.closest("[hidden]")).at(-1);
      return overlay||(studentDialog.open&&!studentDialog.classList.contains("practice-castle-screen")?studentDialog:null);
    }
    function viewFor(panel){
      const r=panel.getBoundingClientRect();let left=Math.max(0,r.left),right=Math.min(win.innerWidth,r.right),bottom=Math.min(win.innerHeight,r.bottom);
      let top=Math.max(0,r.top);
      const nav=panel.querySelector(":scope > .bar");
      if(panel===studentDialog&&nav){const n=nav.getBoundingClientRect();if(n.bottom>top&&n.top<top+34)top=Math.min(bottom-30,n.bottom+4)}
      const toolbox=panel.querySelector("[data-bob-toolbox-host]");
      if(toolbox?.getClientRects().length){const t=toolbox.getBoundingClientRect();if(t.bottom>top&&t.top<bottom){if(t.left>(left+right)/2&&t.left-left>210)right=Math.min(right,t.left-9);else if(t.right<(left+right)/2&&right-t.right>210)left=Math.max(left,t.right+9)}}
      return {left,right,top,bottom};
    }
    const candidates=panel=>[...panel.querySelectorAll(".bob-companion")].filter(b=>b.bobFollow&&b.closest("dialog")===panel&&!b.closest("[hidden]")&&(b.bobFollow.isFloating()?b.getClientRects().length:b.bobFollow.slot.getClientRects().length));
    function release(b){if(b?.bobFollow){b.bobFollow.setTravelAway(false);if(b.bobFollow.isFloating())b.bobFollow.returnToPage(false)}}
    function change(b){if(b===active)return;release(active);active=b}
    function clearDwell(){win.clearTimeout(dwell);dwell=0;pendingSide=null}
    function reset(panel){release(active);active=null;surface=panel;side=null;lastPointer=null;clearDwell();win.clearTimeout(manualTimer);manualTimer=0}
    function refresh(){
      raf=0;if(signal?.aborted)return;
      if(studentDialog.dataset.bobAnimations==="off"){reset(null);return}
      const panel=currentSurface();if(panel!==surface)reset(panel);if(!panel)return;
      const all=candidates(panel);if(!all.length){change(null);return}
      const view=viewFor(panel);if(view.right-view.left<150||view.bottom-view.top<120)return;
      if(!all.includes(active))change(null);
      // Modal content already provides its own character and controls. Never
      // float a second character across a confirmation or help dialog.
      if(panel!==studentDialog){for(const b of all)release(b);change(null);return}

      const metrics=b=>{const r=b.bobFollow.anchorRect();return {r,amount:visibleAmount(r,view),distance:Math.abs((r.top+r.bottom)/2-(view.top+view.bottom)/2)}};
      const speaking=all.find(b=>b.dataset.pose==="talk"||b.dataset.pose==="celebrate");
      const pointed=all.find(b=>b.bobFollow.isPointing()&&!shouldTravelReference(metrics(b).r,view));
      const nearby=all.filter(b=>!b.bobFollow.isFloating()&&metrics(b).amount>=Math.min(70,metrics(b).r.height*.5)).sort((a,b)=>metrics(a).distance-metrics(b).distance)[0];
      // Safety outranks an intentional pause/manual placement: never cover a control.
      if(active?.bobFollow.isFloating()&&!active.bobFollow.locked()){
        const br=active.getBoundingClientRect(),obstacles=protectedControls(panel,active,view);
        if(obstacles.some(b=>overlaps(br,b))&&!active.bobFollow.enabled()){active.bobFollow.returnToPage(false);return}
      }
      // Deliberately paused/docked characters stay put until the student resumes them or changes pages.
      if(active&&!active.bobFollow.enabled())return;
      if(!active)change(speaking||pointed||nearby||all.sort((a,b)=>metrics(a).distance-metrics(b).distance)[0]);
      else if(!active.bobFollow.locked()){
        if(pointed&&pointed!==active)change(pointed);
        else if(speaking&&speaking!==active&&metrics(speaking).amount>40)change(speaking);
        else if(nearby&&nearby!==active&&!active.bobFollow.isFloating()&&metrics(active).amount<20)change(nearby);
      }
      if(!active||!active.bobFollow.enabled()||active.bobFollow.locked())return;
      const api=active.bobFollow;
      const r=api.anchorRect(),anchorSide=api.anchorSide(view);
      const away=!!api.referenceCause()&&shouldTravelReference(r,view);
      api.setTravelAway(away);
      if(api.isAnchored()){if(api.isFloating())api.returnToPage(false);return}

      const fullyVisible=r.top>=view.top-8&&r.bottom<=view.bottom+8&&r.height>0;
      const want=side||active.dataset.followSide||anchorSide;
      // Once following, remain floating until an intentional dock, a new scene, or a reference pose.
      // Re-entering the inline slot on each cursor move would repeatedly reflow the student's work.
      const shouldFloat=away||api.isFloating()||!fullyVisible&&visibleAmount(r,view)<35||!!side&&want!==anchorSide;
      const rect=active.getBoundingClientRect(),obstacles=protectedControls(panel,active,view);
      const blocked=api.isFloating()&&obstacles.some(b=>overlaps(rect,b));
      if(api.manualRecent()&&!blocked){if(!manualTimer)manualTimer=win.setTimeout(()=>{manualTimer=0;schedule()},1250);return}
      if(api.isManual()&&!side&&!blocked)return;
      if(!shouldFloat)return;
      // The inline character is larger than its floating form. Let followTo
      // measure the actual floating silhouette before the final safety decision.
      const position=api.isFloating()?safePlacement(want,view,rect.width,rect.height,obstacles,blocked?{x:rect.left,y:rect.top}:undefined):placement(want,view,rect.width,rect.height);
      if(!position){api.returnToPage(false);return}
      api.followTo(position.x,position.y,view,want,()=>protectedControls(panel,active,view),blocked);
    }
    function schedule(){if(!raf&&!signal?.aborted)raf=win.requestAnimationFrame(refresh)}
    function onPointer(e){
      if(studentDialog.dataset.bobAnimations==="off"||e.pointerType==="touch"||e.buttons||signal?.aborted)return;
      const panel=currentSurface();
      if(!panel||!panel.contains(e.target)||e.target.closest(".bob-companion,.bob-speech-dock,.compact-bob-tool")||e.target.closest("dialog")!==panel){clearDwell();return}
      if(panel!==surface)reset(panel);
      const view=viewFor(panel);if(e.clientY<view.top||e.clientY>view.bottom||e.clientX<view.left||e.clientX>view.right){clearDwell();return}
      if(lastPointer&&Math.hypot(e.clientX-lastPointer.x,e.clientY-lastPointer.y)<3)return;
      lastPointer={x:e.clientX,y:e.clientY};
      // Idle BOB stays where he is. A cursor merely passing across the page
      // no longer sends him walking. Move only to clear an actual control
      // which he is overlapping; scrolling and manual drag still work.
      const control=e.target.closest("button,a[href],input,textarea,select,summary");
      if(!active||!active.bobFollow.isFloating()||!control){clearDwell();return}
      const br=active.getBoundingClientRect(),cr=control.getBoundingClientRect();
      if(cr.right<=br.left||cr.left>=br.right||cr.bottom<=br.top||cr.top>=br.bottom){clearDwell();return}
      const next=oppositeSide(e.clientX,view);
      if(!next){clearDwell();return}
      if(next===side){clearDwell();return}
      // Rearm the short dwell while the cursor is still moving across the
      // opposite side; BOB stays visible on his current side during the wait.
      clearDwell();pendingSide=next;
      dwell=win.setTimeout(()=>{dwell=0;pendingSide=null;side=next;schedule()},cursorDwellMs);
    }
    // Recheck when responsive layout or narration controls change.
    const observer=new win.ResizeObserver(schedule);observer.observe(studentDialog);
    const mutations=new win.MutationObserver(records=>{if(records.some(r=>!r.target.closest?.(".bob-companion")))schedule()});
    mutations.observe(studentDialog,{childList:true,subtree:true,attributes:true,attributeFilter:["hidden","open"]});
    root.addEventListener("scroll",schedule,{capture:true,passive:true,signal});
    win.addEventListener("resize",schedule,{passive:true,signal});
    root.addEventListener("pointermove",onPointer,{capture:true,passive:true,signal});
    root.addEventListener("pointerleave",clearDwell,{passive:true,signal});
    root.addEventListener("bob-follow-change",e=>{
      const b=e.target.closest(".bob-companion"),panel=currentSurface();
      if(!b||!panel||b.closest("dialog")!==panel)return;
      if(panel!==surface)reset(panel);
      if(e.detail?.refreshOnly){schedule();return}
      change(b);clearDwell();
      if(e.detail?.manual){side=null}
      schedule();
    },{signal});
    signal?.addEventListener("abort",()=>{clearDwell();win.clearTimeout(manualTimer);if(raf)win.cancelAnimationFrame(raf);release(active);observer.disconnect();mutations.disconnect()},{once:true});
    schedule();return {refresh:schedule};
  }
  window.BobFollow={anchorReason,oppositeSide,placement,safePlacement,overlaps,edgeWalk,walkingFrames,visibleAmount,shouldTravelReference,cursorDwellMs,install};
})();
