import test from 'node:test';
import assert from 'node:assert/strict';
import {pageDirections} from '../../platform/scripts/page-directions.mjs';

const page=(elements={},goals=[])=>({
  querySelector:q=>elements[q],querySelectorAll:()=>goals.map(textContent=>({textContent})),
  getAttribute:()=>null,dataset:{}
});

test('Spark reads the actual goals and respects a Looksee prerequisite',()=>{
 const panel=page({'[data-captains-log-obligation="due"]':{}},['Sketch a ramp','Test your ramp']);
 const result=pageDirections(panel,'mission-briefing');
 assert.match(result.detail,/Sketch a ramp\. Test your ramp\. Finish Looksee/);
 assert.equal(result.prop,'test');
});
test('Looksee reads the chosen prompt or acknowledges that nothing is due',()=>{
 const panel=page({form:{},'select[name=promptId]':{value:'p',selectedOptions:[{textContent:'Which test surprised you?'}]}});
 assert.match(pageDirections(panel,'captains-log').detail,/Which test surprised you/);
 assert.match(pageDirections(page(),'captains-log').detail,/no Looksee question/);
});
test('Vault gives the correct capture and review instructions',()=>{
 const type={dataset:{evidenceType:'Video'}};
 const items={'[data-evidence-type][aria-pressed=true]':type};
 const panel=page(items);panel.dataset.stepTitle='My model';
 const vault=()=>pageDirections(panel,'evidence-vault');
 assert.match(vault().detail,/countdown/);
 type.dataset.evidenceType='Screenshot';
 assert.match(vault().detail,/Paste your screenshot/);
 items['[data-evidence-preview] :is(img,video)']={};
 assert.match(vault().detail,/Retake/);
 assert.equal(vault().prop,'capture');
});
