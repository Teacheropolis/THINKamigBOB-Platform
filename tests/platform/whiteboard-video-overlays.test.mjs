import assert from 'node:assert/strict';
import {test} from 'node:test';
import {syncWhiteboardVideoPlayers,clearWhiteboardVideoPlayers} from '../../platform/scripts/whiteboard-video-overlays.mjs';
import {makeThinkingBoard,THINKING_TEMPLATES} from '../../platform/scripts/thinking-template-studio.mjs';

class Element {
  constructor(tag,doc){this.tagName=tag;this.ownerDocument=doc;this.children=[];this.style={};this.dataset={};this.attrs={};this.events={};}
  append(...children){for(const child of children){child.remove();this.children.push(child);child.parentElement=this;}}
  remove(){if(this.parentElement){this.parentElement.children=this.parentElement.children.filter(x=>x!==this);this.parentElement=null;}}
  setAttribute(name,value){this.attrs[name]=value;}
  addEventListener(name,f){this.events[name]=f;}
  removeEventListener(name){delete this.events[name];}
}
function fixture(){
  const doc={createElement:tag=>new Element(tag,doc)},surface=doc.createElement('div'),canvas=doc.createElement('canvas');
  Object.assign(canvas,{width:900,height:520,clientWidth:900,clientHeight:520,offsetLeft:0,offsetTop:0});surface.append(canvas);
  return {canvas,surface};
}
const video={type:'youtube',id:'test-video',videoId:'abcdefghijk',x:24,y:84,width:420,height:236};
test('typing, drawing, save/undo object cloning, and zoom retain the exact iframe and URL',()=>{
  const {canvas,surface}=fixture(),pageKey={};const options={pageKey,editable:true};
  syncWhiteboardVideoPlayers(canvas,[video],options);
  const overlay=surface.children[1],iframe=overlay.children[1];
  assert.match(iframe.src,/youtube-nocookie\.com\/embed\/abcdefghijk\?playsinline=1/);
  iframe.simulatedPlaybackPosition=27;
  for(let i=0;i<20;i++){
    syncWhiteboardVideoPlayers(canvas,[{...video},{type:'text',id:'note',text:'New note '+i},{type:'path',id:'stroke'}],options);
    assert.strictEqual(surface.children[1],overlay);
    assert.strictEqual(overlay.children[1],iframe);
  }
  canvas.clientWidth=450;canvas.clientHeight=260;
  syncWhiteboardVideoPlayers(canvas,[video],options);
  assert.equal(overlay.style.width,'210px');assert.equal(iframe.simulatedPlaybackPosition,27);
  syncWhiteboardVideoPlayers(canvas,[{...video,locked:true}],options);
  assert.equal(overlay.children[0].hidden,true);assert.equal(overlay.style.pointerEvents,'auto');assert.strictEqual(overlay.children[1],iframe);
  clearWhiteboardVideoPlayers(canvas);assert.equal(surface.children.length,1);
});
test('new page, changed video, deleted object or close removes the previous player',()=>{
  const {canvas,surface}=fixture();let pageKey={};
  syncWhiteboardVideoPlayers(canvas,[video],{pageKey});const first=surface.children[1];
  syncWhiteboardVideoPlayers(canvas,[{...video,videoId:'ZYXWVUTSRQP'}],{pageKey});assert.notStrictEqual(surface.children[1],first);assert.equal(first.parentElement,null);
  const second=surface.children[1];pageKey={};
  syncWhiteboardVideoPlayers(canvas,[video],{pageKey});assert.notStrictEqual(surface.children[1],second);assert.equal(second.parentElement,null);
  syncWhiteboardVideoPlayers(canvas,[],{pageKey});assert.equal(surface.children.length,1);
  syncWhiteboardVideoPlayers(canvas,[{...video,videoId:'invalid'}],{pageKey});assert.equal(surface.children.length,1);
});
test('each video organizer keeps player and editable note headings in separate regions',()=>{
  for(const t of THINKING_TEMPLATES.filter(t=>t.layout==='video')){
    for(const simple of [false,true]){
      const {objects}=makeThinkingBoard({templateId:t.id,simple,videoUrl:'https://youtu.be/abcdefghijk'}).pages[0];
      const player=objects.find(o=>o.type==='youtube');
      assert.ok(player.width>=420&&player.height>=230,t.id);
      const notePanels=objects.filter(o=>o.type==='rectangle'&&(o.x!==player.x||o.y!==player.y));
      assert.ok(notePanels.length>=2,t.id);
      for(const p of notePanels)assert.ok(p.x>=player.x+player.width||p.y>=player.y+player.height,t.id);
    }
  }
});
