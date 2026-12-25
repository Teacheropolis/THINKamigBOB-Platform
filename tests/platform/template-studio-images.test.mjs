import assert from 'node:assert/strict';
import {test} from 'node:test';
import {STUDIO_IMAGE_LIMIT,STUDIO_IMAGE_DATA_LIMIT,studioClipboardImages,studioImageFrame,normalizeStudioImages,moveStudioImage,resizeStudioImage} from '../../platform/scripts/template-studio-images.mjs';
import {makeThinkingBoard,THINKING_TEMPLATES} from '../../platform/scripts/thinking-template-studio.mjs';
const src='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLttAAAAABJRU5ErkJggg==';
const sample={id:'studio-image-test',src,name:'Picture',x:100,y:110,width:240,height:120};
test('clipboard accepts actual image files, not text or HTML; item and file routes do not double import',()=>{
  const img={type:'image/png',name:'screenshot.png'};
  const text={kind:'string',type:'text/plain'};
  const html={kind:'string',type:'text/html'};
  assert.deepEqual(studioClipboardImages({items:[text,html]}),[]);
  assert.deepEqual(studioClipboardImages({items:[text,{kind:'file',type:'image/png',getAsFile:()=>img}],files:[img]}),[img]);
  assert.deepEqual(studioClipboardImages({items:[text],files:[img,{type:'application/pdf'}]}),[img]);
  assert.deepEqual(studioClipboardImages(null),[]);
});
test('every organizer makes pasted images native, editable objects, including video layouts',()=>{
  for(const t of THINKING_TEMPLATES){
    const options={templateId:t.id,images:[sample],...(t.layout==='video'?{videoUrl:'https://youtu.be/nYcHi9EgUHs'}:{})};
    const board=makeThinkingBoard(options),image=board.pages[0].objects.filter(o=>o.type==='image');
    assert.equal(image.length,1,t.id);
    assert.equal(image[0].src,src,t.id);
    assert.equal(image[0].id,sample.id,t.id);
    assert.equal(image[0].width,240,t.id);
    assert.equal(image[0].locked,undefined,t.id);
    assert.ok(!makeThinkingBoard({templateId:t.id}).pages[0].objects.some(o=>o.type==='image'),t.id);
    if(t.layout==='video')assert.ok(board.pages[0].objects.some(o=>o.type==='youtube'));
  }
});
test('stored template image configs round-trip without mutating the source; bounds and aspect ratio retained',()=>{
  const a=normalizeStudioImages(JSON.parse(JSON.stringify([sample])))[0];
  assert.deepEqual(a,sample);
  const moved=moveStudioImage(a,999,-300);
  assert.equal(moved.x,900-a.width);assert.equal(moved.y,0);
  assert.equal(a.x,100);
  const resized=resizeStudioImage(a,10);
  assert.equal(resized.width/resized.height,2);
  assert.ok(resized.x+resized.width<=900&&resized.y+resized.height<=520);
  const small=resizeStudioImage(a,.00001);assert.equal(small.width/small.height,2);
  assert.ok(small.width>=24);
  const f=studioImageFrame(2000,1000,895,515);assert.equal(f.width/f.height,2);assert.ok(f.x+f.width<=900&&f.y+f.height<=520);
});
test('image sanitization rejects remote or active sources, excessive size, invalid frames and duplicate IDs',()=>{
  const invalid=[{...sample,src:'https://example.com/image.png'},{...sample,src:'data:image/svg+xml;base64,abc='},{...sample,src:'data:image/png;base64,'+'a'.repeat(STUDIO_IMAGE_DATA_LIMIT)},{...sample,width:NaN}];
  assert.deepEqual(normalizeStudioImages(invalid),[]);
  const bounded=normalizeStudioImages([{...sample,x:-40,y:999,width:1800,height:900}])[0];
  assert.ok(bounded.x>=0&&bounded.x+bounded.width<=900&&bounded.y+bounded.height<=520);
  const many=normalizeStudioImages(Array.from({length:10},()=>sample));
  assert.equal(many.length,STUDIO_IMAGE_LIMIT);
  assert.equal(new Set(many.map(x=>x.id)).size,many.length);
});
