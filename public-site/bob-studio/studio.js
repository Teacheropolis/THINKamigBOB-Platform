
const $=s=>document.querySelector(s),grades=['Grade 3','Grade 4','Grade 5','Grade 6']
const previous=[
 ['Star sparks','#b97a12','✦','stars'],['Ocean shield','#037e83','≈','sea','color'],['Bow tie','#b72150','⋈','bow','neck'],
 ['Sunset shield','#a43669','☀','dusk','color'],['Lab goggles','#187ccb','◉','gear2','eyes'],['Music notes','#815795','♫','beats'],
 ['Midnight shield','#193c8b','☾','aura','color'],['Headset','#0a717f','♬','gear3','ears'],['Fire scarf','#bd411e','≋','scarf','neck'],
 ['Tech visor','#233960','◆','gear4','eyes'],['Lightning','#97620b','ϟ','bolts'],['Orbit ring','#236999','◎','orbit','topper']]
const additions=[
 ['Berry shield','#bb2452','◉','berry','color'],['Hearts','#b72253','♥','hearts'],['Crown','#a8750e','♛','crown','head'],
 ['Forest shield','#13734d','◉','forest','color'],['Leaf sprigs','#659530','❧','leaves'],['Striped tie','#0a5195','◆','tie','neck'],
 ['Violet shield','#612caa','◉','violet','color'],['Comets','#cf6227','★','comet'],['Round glasses','#654377','∞','glasses','eyes'],
 ['Ice shield','#2079ae','◉','ice','color'],['Circuit trails','#097e86','⌘','circuits'],['Gem chain','#1359a0','◇','chain','neck']]
const packs=[
 [['Mood brows','brows','face','⌒'],['Ball cap','cap','head','B'],['Berry puffs','puffs','head','✿'],['Star tip','topstar','topper','★'],['Bandana','bandana','neck','◆'],['Shades','shades','eyes','◒']],
 [['Wizard hat','wizard','head','✦'],['Violet curls','curls','head','✿'],['Heart tip','love','topper','♥'],['Ice scarf','winter','neck','❄'],['Beanie','beanie','head','♨']],
 [['Cowboy hat','cowboy','head','★'],['Fire spikes','spikes','head','ϟ'],['Gem tip','gem','topper','♦'],['Gold chains','rope','neck','∞'],['Aviators','pilot','eyes','◉']],
 [['Fedora','fedora','head','✧'],['Aqua wave','wave','head','≈'],['Jade tip','topball','topper','●'],['BOB bling','bling','neck','B']]]
const items=grades.flatMap((_,i)=>previous.slice(i*3,i*3+3).concat(additions.slice(i*3,i*3+3),packs[i].map(([name,id,group,icon],j)=>[name,['#914eb6','#1379a2','#ba3651','#ad7617','#317656','#3f569a'][j],icon,id,group])).map(x=>[...x.slice(0,4),x[4]||'effect',i]))
const tabs=['New','Hats & hair','Face','Neck','Toppers','Shields','Effects','Wearing']
let tab=7
const replies=[
[['Saved. Take a moment to enjoy what you made.','Your work is safe in your Lookbook.'],['One small change is enough. What would you try?','It’s okay to pause and come back.'],['I’m glad you’re here.','Let’s start when you’re ready.']],
[['Nice work! Your Lookbook has a new page.','Saved! What part makes you proud?'],['Let’s try one thing differently.','What worked the first time? Let’s keep that.'],['Welcome back! What shall we make?','Ready for a fresh start?']],
[['Saved! That deserves a round of app-lause.','Another page for the books. Literally.'],['We just found one way it doesn’t work.','Ready for a re-boot? I’ve got two.'],['My circuits are buzzing. Let’s go!','Good to see you! I saved you a byte.']],
[['I’d high-five you, but I’m stuck in a shield.','Saved! Future you owes you a snack.'],['Plan A had a good run. What’s our next move?','Let’s try again. I’ll supervise from my shiny office.'],['You’re back! I was just polishing my B.','You bring the ideas. I’ll bring the dramatic lighting.']],
[['Saved. I’d do a victory dance, but the shield is a tight fit.','Into the Lookbook. Very casual. Very impressive.'],['So much for Plan A. Good thing the alphabet has range.','One plot twist down. Time for our comeback.'],['You made it. I’ve been standing here looking expensive.','Let’s get to work. My calendar is suspiciously open.']]]
const moods=['Calm','Curious','Proud','Determined','Playful'],attitudes=['Gentle','Friendly','Witty','Cheeky','Extra']
const starts=['','Hmm… ','Yes! ','Challenge accepted! ','Ta-da! ']
const mouths=['','M175 89 Q183 93 192 86 Q183 93 175 89Z','M172 86 Q183 94 194 86 Q183 101 172 86Z','M173 89 Q184 92 193 86 Q184 93 173 89Z','M173 89 Q183 95 194 85 Q183 100 173 89Z']
let grade=3,selected=new Set(items.map((x,i)=>['gear2','bling','topstar','aura','brows'].includes(x[3])?i:-1).filter(i=>i>=0)),line=0,paused=false,auto=2
const defaults=[1,2,3,4],saved=[...defaults]
const metals={Original:null,Platinum:[190,210,232],Gold:[244,166,32],Copper:[211,102,49],'Rose gold':[236,145,144],Titanium:[73,89,113],Cobalt:[42,104,214],Emerald:[11,158,108],Amethyst:[141,76,210]}
for(const id of ['bodyColor','trimColor'])$('#'+id).innerHTML=Object.keys(metals).map(k=>'<option>'+k+'</option>').join('')
const sheet=$('#danceSheet'),sourceURL=sheet.getAttribute('href'),src=new Image(),surface=document.createElement('canvas')
surface.width=320;surface.height=195
const ctx=surface.getContext('2d',{willReadFrequently:true})
let pixels
src.onload=()=>{ctx.drawImage(src,0,0);pixels=ctx.getImageData(0,0,320,195);paint()}
src.src=sourceURL
function paint(){
 const body=metals[$('#bodyColor').value],trim=metals[$('#trimColor').value]
 if(!pixels)return
 if(!body&&!trim){sheet.setAttribute('href',sourceURL);sheet.setAttribute('width',1448);sheet.setAttribute('height',1086);return}
 const frame=ctx.createImageData(320,195),p=frame.data;p.set(pixels.data)
 for(let i=0;i<p.length;i+=4){
 const x=i/4%320,y=Math.floor(i/1280),r=p[i],g=p[i+1],b=p[i+2]
 if(p[i+3]<50||y<26||b>r+17||Math.hypot(x-183,y-134)<16||y>57&&y<84&&Math.min(Math.hypot(x-164,y-71),Math.hypot(x-202,y-71))<12.5)continue
 const gold=r-b>38&&r-g>9&&g>b+8||Math.abs(Math.hypot(x-183,y-134)-19)<2.5
 const target=gold?trim:body
 if(!target)continue
 const lum=(r*.29+g*.57+b*.14)/255
 if(lum<.12)continue
 for(let j=0;j<3;j++){
 const v=lum<.68?target[j]*lum/.68:target[j]+(255-target[j])*(lum-.68)/.32
 p[i+j]=.08*p[i+j]+.92*v
 }
 }
 ctx.putImageData(frame,0,0)
 sheet.setAttribute('width',320);sheet.setAttribute('height',195);sheet.setAttribute('href',surface.toDataURL())
}
function browMood(m){
 const shapes=[['M152 53Q164 47 175 52','M191 52Q202 47 214 53'],['M152 50Q163 41 175 49','M191 54Q202 50 214 54'],['M152 50Q163 43 175 51','M191 51Q203 43 214 50'],['M153 48Q165 49 175 54','M191 54Q201 49 213 48'],['M152 53Q164 51 175 54','M191 49Q203 40 214 49']]
 $('#browL').setAttribute('d',shapes[m][0]);$('#browR').setAttribute('d',shapes[m][1])
}
const shine=document.createElement('canvas'),pen=shine.getContext('2d')
shine.width=shine.height=64
let phase=0,seed=537
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const dust=Array.from({length:840},()=>[rand()*64,rand()*64,rand(),rand(),rand()])
function glitter(){
 const color=$('#glitter').value
 if(color==='Off')return
 pen.clearRect(0,0,64,64)
 const hues={Lime:125,Aqua:180,Rose:332,Gold:46,Violet:275}
 for(const [x,y,size,offset,h] of dust){
 const pulse=Math.pow(Math.max(0,Math.cos(phase*.31+offset*6.28)),6)
 pen.fillStyle='hsla('+(hues[color]+h*28-14)+',95%,'+(17+size*44+pulse*48)+'%,'+(.24+size*.48+pulse*.25)+')'
 pen.fillRect(x,y,1+size*2,1+size*2)
 if(size>.985&&pulse>.6){pen.fillStyle='rgba(255,255,255,'+pulse+')';pen.fillRect(x-3,y,9,1.4);pen.fillRect(x+1,y-4,1.4,9)}
 }
 $('#specks').setAttribute('href',shine.toDataURL())
}
const reduce=matchMedia('(prefers-reduced-motion:reduce)')
setInterval(()=>{if(!paused&&!reduce.matches&&!document.hidden&&$('#glitter').value!=='Off'){phase++;glitter()}},110)
$('#glitter').onchange=()=>{glitter();draw()}
$('#bodyColor').onchange=$('#trimColor').onchange=paint

function speak(){
 const a=+$('#wit').value,m=+$('#mood').value<0?auto:+$('#mood').value,e=$('#events').selectedIndex
 $('#voice').textContent=$('#mood').value==='-1'?moods[m]:''
 browMood(m)
 $('#level').textContent=attitudes[a]
 $('#wit').setAttribute('aria-valuetext',attitudes[a])
 $('#expression').setAttribute('opacity',m?1:0)
 if(m)$('#smile').setAttribute('d',mouths[m])
 const prefix=e===1?['','Hmm… ','You kept going! ','We’ve got this. ','Take two! '][m]:starts[m]
 const determined=[
 ['I stuck with it.','Let’s try one step at a time.','Ready to get started?'],
 ['We did it!','We’ve got this.','Let’s get moving!'],
 ['Mission accomplished!','One more try!','Systems ready!'],
 ['Nailed it!','I’m in.','Game face on!'],
 ['Victory!','Challenge accepted!','Let’s make some history.']]
 $('blockquote').textContent='“'+(m===3?determined[a][e]+' ':prefix)+replies[a][e][line]+'”'
}
function draw(){
 $('nav').innerHTML=grades.map((g,i)=>'<button data-grade="'+i+'" aria-pressed="'+(i===grade)+'">'+g+'</button>').join('')
 $('#info').textContent=items.filter(x=>x[5]<=grade).length+' choices unlocked · '+items.filter(x=>x[5]===grade).length+' new this year'
 $('#tabs').innerHTML=tabs.map((label,i)=>'<button data-tab="'+i+'" aria-pressed="'+(tab===i)+'">'+label+'</button>').join('')
 $('#worn').textContent=selected.size?[...selected].map(i=>items[i][0]).join(' · '):'Original Bob'
 $('#options').innerHTML=items.map(([name,c,s,id,group],i)=>{
 const year=items[i][5]
 if(year>grade||![year===grade,group==='head',['eyes','ears','face'].includes(group),group==='neck',group==='topper',group==='color',group==='effect',selected.has(i)][tab])return ''
 return '<button data-item="'+i+'" aria-pressed="'+selected.has(i)+'"><i style="background:'+c+'">'+s+'</i><span>'+name+'<small>'+(selected.has(i)?'Wearing':year===grade?'New this year':'Grade '+(year+3))+'</small></span></button>'}).join('')||'<p class="empty">Bob is wearing his original look. Choose an accessory or try Surprise me.</p>'
 $('#tone').setAttribute('fill','none')
 items.forEach((entry,i)=>{const id=entry[3];if(entry[4]==='color'){if(selected.has(i))$('#tone').setAttribute('fill','url(#'+id+')')}else $('#'+id).setAttribute('display',selected.has(i)?'inline':'none')})
 $('#glitterLayer').setAttribute('display',$('#glitter').value==='Off'?'none':'inline')
 $('#wit').value=saved[grade];speak()
}
$('nav').onclick=e=>{const b=e.target.closest('button');if(!b)return;grade=+b.dataset.grade;tab=0;line=0;selected=new Set([...selected].filter(i=>items[i][5]<=grade));draw();$('nav button[aria-pressed=true]').focus({preventScroll:true})}
$('#options').onclick=e=>{const b=e.target.closest('button');if(!b)return;const n=+b.dataset.item;if(selected.has(n))selected.delete(n);else{const group=items[n][4];if(group!=='effect')items.forEach((x,i)=>{if(x[4]===group)selected.delete(i)});selected.add(n)}draw();($('[data-item="'+n+'"]')||$('#tabs [aria-pressed=true]')).focus({preventScroll:true})}
$('#tabs').onclick=e=>{if(e.target.dataset.tab!=null){tab=+e.target.dataset.tab;draw();$('#tabs [aria-pressed=true]').focus({preventScroll:true})}}
$('#mix').onclick=()=>{
 const pool=items.filter(x=>x[5]<=grade)
 const next=new Set()
 for(const key of ['color','effect','head','neck','eyes','topper','face']){
  const choices=pool.map((x,i)=>x[4]===key?i:-1).filter(i=>i>=0)
  next.add(choices[Math.floor(Math.random()*choices.length)])
 }
 selected=next;tab=7;draw()
}
$('#reset').onclick=()=>{selected.clear();$('#glitter').value='Off';$('#bodyColor').value=$('#trimColor').value='Original';paint();draw()}
$('#wit').oninput=()=>{saved[grade]=+$('#wit').value;speak()}
$('#again').onclick=()=>{line=1-line;speak()}
$('#mood').onchange=speak
$('#events').onchange=()=>{line=0;auto=[2,3,4][$('#events').selectedIndex];speak()}
setInterval(()=>{if(!document.hidden&&!paused&&$('#mood').value==='-1'){auto=[1,4,0,2,3][auto];speak()}},60000)
function aim(e){const r=$('#portrait').getBoundingClientRect(),x=e?e.clientX-r.left-r.width/2:0,y=e?e.clientY-r.top-r.height*.45:0,k=Math.hypot(x,y,r.width*.52);$('#lookHead').setAttribute('transform','translate('+5*x/k+' '+2*y/k+') rotate('+4*x/k+' 183 101)');$('#lookEyes').setAttribute('transform','translate('+3*x/k+' '+3*y/k+')')}
window.onpointermove=e=>{if(!paused&&!matchMedia('(prefers-reduced-motion:reduce)').matches)aim(e)}
document.documentElement.onpointerleave=()=>aim()
$('#motion').onclick=()=>{paused=!paused;aim();$('#motion').textContent=paused?'Resume motion':'Pause motion'}
$('#glitter').value='Lime';glitter();draw()
const mini=['?badge','?castle'].includes(location.search)
const parentOrigin=['?castle','?castle-edit'].includes(location.search)?'https://bobiscool.thinkamigbob.com':location.origin
document.body.classList.toggle('mini',mini)
const send=data=>parent.postMessage(data,parentOrigin)
function restore(p){
 grade=p.grade-3
 selected=new Set(items.flatMap((x,i)=>p.gear.includes(x[3])?[i]:[]))
 saved[grade]=p.attitude
 $('#mood').value=p.mood
 $('#bodyColor').value=p.body
 $('#trimColor').value=p.trim
 $('#glitter').value=p.glitter
 paused=p.paused
 $('#motion').textContent=paused?'Resume motion':'Pause motion'
 tab=selected.size?7:0
 paint();glitter();draw();$('main').hidden=false
}
window.addEventListener('message',e=>{
 if(e.source!==parent||e.origin!==parentOrigin)return
 const d=e.data
 if(d?.type==='look')restore(d.look)
 if(d?.type==='aim'&&!paused&&!reduce.matches)aim(d)
 if(d?.type==='error'){$('#msg').textContent=d.message;$('#saveLook').disabled=false;$('main').inert=false}
})
$('#saveLook').onclick=()=>{
 $('#saveLook').disabled=true;$('main').inert=true;$('#msg').textContent='Saving…'
 send({type:'save',look:{grade:grade+3,gear:[...selected].map(i=>items[i][3]),body:$('#bodyColor').value,trim:$('#trimColor').value,glitter:$('#glitter').value,mood:+$('#mood').value,attitude:saved[grade],paused}})
}
if(parent!==window)send({type:'ready'})
else $('#msg').textContent='Open Bob Studio from your student dashboard.'
