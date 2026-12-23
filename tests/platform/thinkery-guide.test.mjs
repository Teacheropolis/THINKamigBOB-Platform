import test from 'node:test';
import assert from 'node:assert/strict';
import {directions} from '../../platform/scripts/thinkery-guide.mjs';

const card=(title,must=true,done=false)=>({title,must,done,el:{querySelector:()=>null}});
const choices=[{label:'Dance',status:'Ask my teacher'},{label:'Zap',locked:true},{label:'Studio',locked:true}];
const extras=['dance','zap','studio'];

test('Bob shows only the next required card and previews the following step',()=>{
 const list=[card('Build'),card('Test'),card('Try again',false)];
 const start=directions(list,extras,choices);
 assert.match(start.title,/Build/);
 assert.match(start.detail,/Test/);
 assert.deepEqual([...start.lights],[[list[0].el,'work']]);
 list[0].done=true;
 const next=directions(list,extras,choices.map(o=>({...o,unlocks:o.label==='Zap'})),false,true);
 assert.deepEqual([...next.lights],[[list[1].el,'work']]);
 assert.match(next.detail,/unlock Zap/);
 assert.match(next.title,/Test/);
});
test('Free choice lights every available card and excludes unapproved and unavailable apps',()=>{
 const list=[card('Build',true,true),card('Explore',false)];
 const result=directions(list,extras,choices.map(o=>({...o,locked:o.label==='Studio'})));
 assert.match(result.title,/choose/);
 assert.deepEqual([...result.lights],[[list[0].el,'work'],[list[1].el,'work'],['zap','extra']]);
});
test('Looksee gate takes priority over all cards',()=>{
 const result=directions([card('Build')],extras,choices,true);
 assert.equal(result.lights.size,0);
 assert.match(result.title,/Looksee/);
});
