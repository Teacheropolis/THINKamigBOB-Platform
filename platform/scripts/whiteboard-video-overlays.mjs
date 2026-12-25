// Keep live players separate from canvas redraws. Replacing an iframe interrupts
// playback, including when a student adds a single letter or pen stroke.
const videoPlayerStates = new WeakMap();
const validVideoId = (id) => /^[A-Za-z0-9_-]{11}$/.test(String(id ?? ''));

export function clearWhiteboardVideoPlayers(canvas) {
  const state = canvas && videoPlayerStates.get(canvas);
  if (!state) return;
  state.observer?.disconnect();
  for (const record of state.players.values()) record.overlay.remove();
  videoPlayerStates.delete(canvas);
}

function positionVideoPlayer(canvas, record) {
  const sx = canvas.clientWidth / canvas.width, sy = canvas.clientHeight / canvas.height;
  const o = record.object;
  Object.assign(record.overlay.style, {
    left: `${(canvas.offsetLeft || 0) + o.x * sx}px`,
    top: `${(canvas.offsetTop || 0) + o.y * sy}px`,
    width: `${o.width * sx}px`, height: `${o.height * sy}px`,
  });
}

function createVideoPlayer(canvas, object, options) {
  const doc = canvas.ownerDocument;
  const overlay = doc.createElement('section');
  overlay.className = 'platform-whiteboard-youtube-overlay';
  overlay.dataset.whiteboardYoutubeOverlay = object.id;
  overlay.setAttribute('aria-label', 'Video player inside organizer');
  Object.assign(overlay.style, {position:'absolute',zIndex:'24',display:'grid',gridTemplateRows:'24px minmax(0, 1fr)',overflow:'hidden',boxSizing:'border-box',background:'#111820',border:'2px solid #234d43',borderRadius:'7px',pointerEvents:'auto'});
  const header = doc.createElement('header');
  header.dataset.youtubeDrag = '';
  header.textContent = 'Video · drag to move';
  Object.assign(header.style,{background:'#234d43',color:'#fff',font:'600 12px system-ui,sans-serif',padding:'2px 7px',cursor:'move',touchAction:'none'});
  const iframe = doc.createElement('iframe');
  iframe.title = 'Teacher-selected YouTube video';
  iframe.src = `https://www.youtube-nocookie.com/embed/${object.videoId}?playsinline=1&rel=0`;
  iframe.allow = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen';
  iframe.referrerPolicy = 'strict-origin-when-cross-origin';
  iframe.allowFullscreen = true;
  Object.assign(iframe.style,{display:'block',width:'100%',height:'100%',border:'0'});
  const resize = doc.createElement('button');
  resize.type = 'button'; resize.dataset.youtubeResize = '';
  resize.setAttribute('aria-label','Resize video');
  Object.assign(resize.style,{position:'absolute',bottom:'0',right:'0',width:'15px',height:'15px',minHeight:'0',padding:'0',border:'0',borderRadius:'0',background:'linear-gradient(135deg, transparent 45%, #fff 46% 58%, #234d43 59%)',cursor:'nwse-resize',touchAction:'none'});
  overlay.append(header,iframe,resize);
  const record = {overlay,header,iframe,resize,object,options,videoId:object.videoId};
  const begin = (event, mode) => {
    const current = record.object, opts = record.options;
    if (!opts.editable || current.locked || current.groupId || (event.button !== undefined && event.button !== 0)) return;
    event.preventDefault(); event.stopPropagation();
    const sx = canvas.clientWidth / canvas.width, sy = canvas.clientHeight / canvas.height;
    if (!sx || !sy) return;
    const start = {x:event.clientX,y:event.clientY,ox:current.x,oy:current.y,w:current.width,h:current.height};
    const target = event.currentTarget;
    target.setPointerCapture?.(event.pointerId);
    opts.onEditStart?.(current);
    const move = (e) => {
      const dx=(e.clientX-start.x)/sx,dy=(e.clientY-start.y)/sy;
      if(mode==='move'){current.x=Math.max(0,Math.min(canvas.width-current.width,start.ox+dx));current.y=Math.max(0,Math.min(canvas.height-current.height,start.oy+dy));}
      else{current.width=Math.max(Math.min(240,canvas.width-current.x),Math.min(canvas.width-current.x,start.w+dx));current.height=Math.max(Math.min(170,canvas.height-current.y),Math.min(canvas.height-current.y,start.h+dy));}
      positionVideoPlayer(canvas,record);
    };
    const end = () => {
      target.removeEventListener('pointermove',move);
      target.removeEventListener('pointerup',end);
      target.removeEventListener('pointercancel',end);
      opts.onEditEnd?.(current);
    };
    target.addEventListener('pointermove',move);
    target.addEventListener('pointerup',end);
    target.addEventListener('pointercancel',end);
  };
  header.addEventListener('pointerdown',e=>begin(e,'move'));
  resize.addEventListener('pointerdown',e=>begin(e,'resize'));
  return record;
}

// pageKey is the stable page object, not its serialized objects (which may be
// replaced by undo, save, or redraw). A different page must stop the old video.
export function syncWhiteboardVideoPlayers(canvas, objects, options = {}) {
  const surface = canvas?.parentElement;
  if (!surface) return;
  let state = videoPlayerStates.get(canvas);
  if (state && state.pageKey !== options.pageKey) { clearWhiteboardVideoPlayers(canvas); state = null; }
  const videos = new Map(objects.filter(o=>o.type==='youtube' && o.id && validVideoId(o.videoId)).map(o=>[o.id,o]));
  if (!videos.size) { clearWhiteboardVideoPlayers(canvas); return; }
  if (!state) {
    state = {pageKey:options.pageKey,players:new Map()};
    videoPlayerStates.set(canvas,state);
    if (typeof ResizeObserver === 'function') {
      state.observer = new ResizeObserver(()=>{for(const record of state.players.values())positionVideoPlayer(canvas,record);});
      state.observer.observe(canvas);
    }
  }
  for (const [id,record] of state.players) {
    if (!videos.has(id) || videos.get(id).videoId !== record.videoId || record.overlay.parentElement!==surface) {
      record.overlay.remove();state.players.delete(id);
    }
  }
  for (const [id,object] of videos) {
    let record=state.players.get(id);
    if (!record) {
      record=createVideoPlayer(canvas,object,options);
      state.players.set(id,record);
      surface.append(record.overlay); // never reparent a live iframe
    }
    record.object=object;record.options=options;
    const editable=Boolean(options.editable&&!object.locked&&!object.groupId);
    record.header.hidden=!editable;record.header.style.display=editable?'block':'none';
    record.resize.hidden=!editable;record.resize.style.display=editable?'block':'none';
    record.overlay.style.gridTemplateRows=editable?'24px minmax(0, 1fr)':'minmax(0, 1fr)';
    positionVideoPlayer(canvas,record);
  }
}
