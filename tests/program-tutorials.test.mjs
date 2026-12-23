import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {programTutorial} from '../platform/scripts/program-tutorials.mjs';

test("The catalog and Thinkery app links have program guides",()=>{
  const js=readFileSync(new URL("../public-site/platform/scripts/platform-app.bundle.js",import.meta.url),"utf8");
  const catalog=js.split("var SIDE_PATH_CATALOG = [")[1].split("// platform/scripts/")[0];
  const apps=js.split("var STUDENT_WORKSHOP_TOOLS = [")[1].split("];")[0];
  const urls=[...new Set((catalog+apps).match(/https:\/\/[^"\s]+/g))];
  assert.ok(urls.length>=30);
  for(const url of urls){
    const lesson=programTutorial({url});
    assert.notEqual(lesson.key,"general",url);
    assert.ok(lesson.steps.length>=3);
    for(const [label,step] of lesson.steps)assert.ok(label&&step);
  }
});

test("Match the launched site, ignore unrelated URLs in titles and parameters",()=>{
  const tutorial=url=>programTutorial({title:"Pixilart",url}).key;
  assert.equal(tutorial("https://www.pixilart.com/draw?source=school"),"pixilart");
  assert.equal(tutorial("https://pixilart.com.example.org/?app=pixilart.com"),"general");
  assert.equal(tutorial("https://docs.google.com/presentation/d/1/edit"),"slides");
  assert.equal(tutorial("https://docs.google.com/document/d/1/edit"),"docs");
  assert.equal(tutorial("https://toytheater.com/tangram/"),"tangram");
  assert.equal(tutorial("https://toytheater.com/build/"),"blocks");
  assert.equal(tutorial("https://builder.thinkamigbob.com/"),"builder");
});

test("New programs have teacher-provided steps and general guidance",()=>{
  const guide=programTutorial({url:"https://example.org",title:"My app",directions:"Choose an object.\nMove the slider."});
  assert.equal(guide.name,"My app");
  assert.deepEqual(guide.steps.slice(0,2).map(s=>s[1]),["Choose an object.","Move the slider."]);
  assert.equal(programTutorial({}).steps.length,3);
});
