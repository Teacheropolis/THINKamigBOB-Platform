import test from 'node:test';
import assert from 'node:assert/strict';
import {collectStudentHubTasks,resolveStudentHubTask,castleTaskList,studentHubMenuTasks,focusStudentHubTool} from '../../platform/scripts/student-hub-tools.mjs';
function node({hidden=false,locked=false,tagName='SECTION',parentElement=null}={}){
 return {tagName,parentElement,dataset:{},open:false,closest(selector){return selector==='[hidden]'?(hidden||parentElement?.closest(selector)?this:null):(locked||parentElement?.closest(selector)?this:null)},querySelector(){return null}};
}
function fixture(){
 const items=new Map(),root={querySelector:selector=>items.get(selector)||null};
 for(const [id,selector] of [['mission-briefing','#current-goal-title'],['inventors-workshop','#student-todays-activities'],['evidence-vault','#evidence-connections-title'],['captains-log','#reflection-check-title']]){
  items.set('.platform-student-quest-map a[data-mission-stop="'+id+'"]',node());
  items.set(selector,node());
 }
 for(const selector of ['.platform-student-later','.platform-student-calendar','.platform-stem-work','[data-skill-passport]','[data-student-bob-name]','[data-student-recovery-setup]','.platform-student-nameplate-customizer','student-bob-studio'])items.set(selector,node());
 return {items,root};
}
test('home lists current routes and established personal tools, omitting unassigned extras',()=>{
 const {root,items}=fixture();
 items.set('[data-student-whiteboard-launch]',node({hidden:true}));
 items.set('[data-student-pomodoro-status]',node({hidden:true}));
 items.set('[data-student-google-assignments]',node({hidden:true}));
 const tasks=collectStudentHubTasks(root);
 assert.deepEqual([...tasks.values()].filter(t=>t.primary).map(t=>t.id),['mission-briefing','inventors-workshop','evidence-vault','captains-log']);
 for(const id of ['lookbook','calendar','stem-work','skill-passport','nameplate','bob-name','recovery','bob-studio'])assert.ok(tasks.has(id),id);
 for(const id of ['board','timer','google-files','machines','side-paths','research','backup'])assert.ok(!tasks.has(id),id);
 items.set('[data-student-whiteboard-launch]',node());
 items.set('[data-student-pomodoro-status]',node());
 items.set('[data-student-google-assignments]',node());
 const updated=collectStudentHubTasks(root);
 assert.ok(updated.has('board')&&updated.has('timer')&&updated.has('google-files'));
});
test('teacher configuration and reflection gates prevent shortcut bypass',()=>{
 const {root,items}=fixture();
 const route=items.get('.platform-student-quest-map a[data-mission-stop="inventors-workshop"]');
 route.dataset.promptLocked='true';
 items.set('[aria-labelledby="assigned-research-student-title"]',node());
 items.delete('.platform-student-quest-map a[data-mission-stop="mission-briefing"]');
 const tasks=collectStudentHubTasks(root);
 assert.equal(resolveStudentHubTask(tasks,'inventors-workshop').id,'captains-log');
 assert.equal(resolveStudentHubTask(tasks,'research').id,'captains-log');
 assert.equal(resolveStudentHubTask(tasks,'mission-briefing'),null);
 assert.equal(resolveStudentHubTask(tasks,'not-a-real-task'),null);
 tasks.delete('captains-log');
 assert.equal(resolveStudentHubTask(tasks,'research'),null);
});
test('castle bridge metadata excludes targets, labels, URLs, and new internal shortcuts',()=>{
 const {root}=fixture();
 const list=castleTaskList(collectStudentHubTasks(root));
 assert.ok(list.some(t=>t.id==='more'));assert.ok(list.some(t=>t.id==='lookbook'));
 assert.ok(!list.some(t=>t.id==='recovery'));
 assert.ok(list.every(t=>Object.keys(t).sort().join(',')==='id,locked'));
});
test('focusing nested tools keeps only their section and opens its details',()=>{
 const root={};
 const home={children:[]};
 root.querySelector=()=>home;
 const target=node({tagName:'DIV'});
 function section(focus,keep=false){
  const flags=new Map();
  return {tagName:'DETAILS',open:false,parentElement:home,flags,contains:()=>focus,matches:()=>keep,classList:{toggle:(key,value)=>flags.set(key,value)}};
 }
 const active=section(true),other=section(false),dialog=section(false,true);
 target.parentElement=active;home.children=[active,other,dialog];
 focusStudentHubTool(root,target,{hiddenClass:'away',focusClass:'focus',keepSelector:'dialog'});
 assert.equal(active.open,true);assert.equal(active.flags.get('focus'),true);
 assert.equal(other.flags.get('away'),true);assert.equal(dialog.flags.get('away'),false);
});

test('compact navigation consolidates related tools and only shows assigned classroom extras',()=>{
 const {root,items}=fixture();
 items.set('[data-student-pomodoro-status]',node());
 items.set('[data-student-whiteboard-launch]',node());
 items.set('[data-student-backup]',node());
 items.set('[data-student-google-assignments]',node());
 const tasks=collectStudentHubTasks(root);
 const menu=studentHubMenuTasks(tasks);
 assert.deepEqual(menu.filter(t=>t.primary).map(t=>t.id),[
  'mission-briefing','inventors-workshop','evidence-vault','captains-log','board','backup'
 ]);
 assert.deepEqual(menu.filter(t=>!t.primary).map(t=>t.id),['lookbook','skill-passport','timer','my-bob']);
 for(const id of ['calendar','stem-work','google-files','nameplate','bob-studio','bob-name','recovery'])assert.ok(tasks.has(id),id);
 const group=tasks.get('my-bob');
 assert.deepEqual(group.targets,[
  items.get('.platform-student-nameplate-customizer'),items.get('student-bob-studio'),
  items.get('[data-student-bob-name]'),items.get('[data-student-recovery-setup]')
 ]);
});
test('grouped Bob settings preserves all of the existing sections without showing unrelated sections',()=>{
 const root={};const home={children:[]};root.querySelector=()=>home;
 const first=node({tagName:'DETAILS'}),second=node({tagName:'DETAILS'});
 function section(target){
  const flags=new Map();
  const parent={tagName:'SECTION',parentElement:home,flags,contains:el=>el===target,matches:()=>false,classList:{toggle:(key,value)=>flags.set(key,value)}};
  target.parentElement=parent;return parent;
 }
 const a=section(first),b=section(second),c=section(node());
 home.children=[a,b,c];
 focusStudentHubTool(root,[first,second],{hiddenClass:'away',focusClass:'focus',keepSelector:'dialog'});
 assert.equal(first.open,true);assert.equal(second.open,true);
 assert.equal(a.flags.get('focus'),true);assert.equal(b.flags.get('focus'),true);assert.equal(c.flags.get('away'),true);
});
