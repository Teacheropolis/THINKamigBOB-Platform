// Every Day's a BOBsday: local calendar and original classroom activities.
// Sources establish observance dates/history, not the original challenge or writing prompt.
export const labels = Object.freeze({celebrate:"🎉 Celebrate It!",fact:"💡 Did You Know?",think:"🧠 Think About It!",make:"⚙️ Make It!",write:"✏️ Write About It!"});
export const keys = Object.freeze(Object.keys(labels));
export const tagline = "Every day is a reason to wonder, discover, create and celebrate!";
const un="https://www.un.org/en/observances/international-days-and-weeks", unesco="https://www.unesco.org/en/days/list", nd="https://nationaldaycalendar.com/celebrations/";
const records = [
 ["01-14","World Logic Day","🌐","Logic helps us use clues and rules to decide what follows.","Which clues would you need to identify a mystery object?","No supplies","Invent a three-clue mystery. Test it on a partner; revise any clue that could fit two answers.","Explain how you solved a puzzle.","UNESCO",unesco],
 ["01-19","National Popcorn Day","🍿","Water inside a popcorn kernel turns to steam as it heats. Pressure builds until the kernel bursts.","Why does one kernel pop while another may not?","No supplies","Design a pretend popcorn container that stays upright but can be carried in one hand. Explain two features.","Invent a popcorn stand and describe its design.","Popcorn Board","https://www.popcorn.org/Newsroom/National-Popcorn-Day-Jan-19"],
 ["01-last-mon","National Bubble Wrap Day","🫧","Small trapped pockets of air can cushion an object when it is bumped.","Which shapes might keep a fragile object safe?","One scrap of paper","Fold a paper sleeve to protect an imaginary glass cube. Compare two designs and choose the safer one.","Explain one way to reuse protective packaging.","National Day Calendar",nd+"bubble-wrap-appreciation-day-last-monday-of-january/"],
 ["01-29","National Puzzle Day","🧩","Puzzles can be solved by finding patterns, testing guesses and ruling out impossible choices.","How can you tell when a puzzle has more than one answer?","Paper and pencil","Draw a 3-by-3 grid. Make a picture puzzle with four clues for a partner to solve. Improve unclear clues.","Write directions for solving your puzzle.","National Day Calendar",nd+"national-puzzle-day-january-29"],
 ["02-09","National Pizza Day","🍕","A circular pizza can be divided into equal sectors. Six equal slices each have an angle of 60 degrees at the center.","How would you share two pizzas fairly among five people?","Paper and pencil","Sketch two ways to divide a pretend pizza into equal shares. Compare your designs.","Describe your ideal pizza, then explain how you would share it.","National Day Calendar",nd+"national-pizza-day-february-9"],
 ["02-11","International Day of Women and Girls in Science","🔬","Science benefits when people with different experiences ask questions, test ideas and share evidence.","What question would you want to investigate as a scientist?","No supplies","Propose a fair test for a classroom question. Name what you change, observe and keep the same.","Write a note encouraging someone to try science.","United Nations",un],
 ["02-13","World Radio Day","📻","Radio carries information by electromagnetic waves. Receivers turn signals into sound.","How could people send a message if there were no internet?","No supplies","Design a simple code for a three-word message. Ask a partner to decode it; improve the code.","Write a 30-second science radio announcement.","UNESCO",unesco],
 ["03-04","World Engineering Day","⚙️","Engineers design solutions by balancing constraints such as cost, safety and materials.","Which classroom problem could an engineer solve?","Paper and pencil","Sketch two solutions for carrying three school supplies. Choose one based on ease of use.","Explain why your design meets the constraints.","UNESCO",unesco],
 ["03-14","Pi Day","🥧","Pi compares a circle's circumference with its diameter. It is about 3.14; March 14 is written 3/14 in the U.S.","What changes if a circle gets twice as wide?","Paper and pencil","Sketch three circles and compare their diameters and the lengths around them. Find a pattern.","Explain where circles and pi appear in everyday life.","Exploratorium","https://www.exploratorium.edu/pi/guide-celebrating-pi-day"],
 ["03-21","World Poetry Day","📝","Poems can use rhythm, sound and repeated patterns to make words memorable.","How can a poem help someone remember a science idea?","No supplies","Create a four-line poem or rhythm about a cycle in nature. Test if a partner can name the cycle.","Write a poem about a tiny object with a big job.","UNESCO",unesco],
 ["03-22","World Water Day","💧","Water cycles between the air, land and oceans as it evaporates, condenses and falls as precipitation.","Where might a raindrop travel after it reaches the ground?","Paper and pencil","Draw a water-saving device for your classroom or home. Mark where water enters and leaves.","Describe a raindrop's journey through the water cycle.","UNESCO",unesco],
 ["04-15","World Art Day","🎨","Patterns, symmetry and color contrast help artists make designs easy to notice and understand.","How can an image communicate without words?","Paper and pencil","Create a symbol for a classroom tool using only three shapes. Test whether a partner recognizes it.","Describe how your design communicates an idea.","UNESCO",unesco],
 ["04-22","Earth Day","🌎","The first Earth Day took place on April 22, 1970, bringing people together to care for the environment.","Which small change in school could help reduce waste?","One scrap of paper","Give the paper a second job by folding it into a useful tool. Test and improve your design.","Explain one action your class can take to help Earth.","EarthDay.org","https://www.earthday.org/history/"],
 ["04-23","World Book Day","📚","Books preserve ideas using symbols that people can read long after the author writes them.","How would you help someone understand a book without reading every page?","Paper and pencil","Design a bookmark that helps readers track their place and remember one important idea.","Invent a title and short summary for a science adventure.","UNESCO",unesco],
 ["05-16","International Day of Light","💡","Light can be reflected, absorbed or transmitted by different materials.","Why do some objects make dark shadows and others faint ones?","No supplies","Sketch a design for lighting a reading desk without shining into someone's eyes. Compare two lamp positions.","Explain how light helps people observe the world.","UNESCO",unesco],
 ["05-20","World Bee Day","🐝","Bees and other pollinators move pollen between flowers, helping many plants make seeds and fruit.","What might change if a garden had fewer pollinators?","Paper and pencil","Draw a pollinator-friendly garden with three different flower shapes, water and shelter. Explain your choices.","Write a short guide for protecting pollinators.","United Nations","https://www.un.org/en/events/beeday/"],
 ["05-26","National Paper Airplane Day","✈️","Wings help moving air exert forces on a glider. Changing a fold can change how it flies.","What should stay the same when comparing two paper glider designs?","One sheet of paper","With teacher permission, fold a glider and test in a clear space. Change one wing fold and compare.","Explain the fairest way to test two glider designs.","National Day Calendar",nd+"national-paper-airplane-day-may-26"],
 ["06-first-fri","National Donut Day","🍩","In 1938 the Salvation Army began a Donut Day fundraiser in Chicago. The tradition honors volunteers who served donuts during World War I.","Why might some donuts have a hole in the middle?","Paper and pencil","Sketch a box for six equal pretend donuts. Compare two layouts that keep them from sliding, then choose the one using less space.","Invent a donut flavor and persuade someone to try it.","Salvation Army","https://www.salvationarmyusa.org/stories/celebrate-donut-day-with-salvation-army/"],
 ["06-08","World Oceans Day","🌊","Tiny ocean organisms such as phytoplankton produce oxygen through photosynthesis.","How can people explore parts of the ocean they cannot safely visit?","Paper and pencil","Design an underwater robot that can see in darkness and record discoveries. Label three useful features.","Describe a discovery your ocean robot might make.","United Nations","https://www.un.org/en/observances/oceans-day"],
 ["06-18","Sustainable Gastronomy Day","🍽️","Food systems involve growing, transporting, preparing and using food. Each step needs resources.","How can a school reduce food waste without wasting anyone's food choices?","No supplies","Plan a pretend lunch system that lets people choose portions and sorts leftovers. Explain how you could measure change.","Write a plan to reduce waste at a school meal.","United Nations",un],
 ["07-20","International Moon Day","🌕","The Moon reflects sunlight. Its orbit around Earth changes which lit parts we can see.","Why does the Moon seem to change shape?","Paper and pencil","Sketch a device for collecting samples on the Moon without losing them. Label how it works.","Write a postcard from a fictional Moon explorer.","United Nations",un],
 ["08-04","National Chocolate Chip Cookie Day","🍪","Cookies are mixtures; heat changes the dough as it bakes and melted chocolate can cool and become solid again.","How could you compare two pretend cookie recipes fairly?","Paper and pencil","Sketch two layouts for placing twelve pretend cookies on a tray. Leave equal gaps and explain which fits best.","Invent a cookie and describe how you'd test its design.","National Day Calendar",nd+"national-chocolate-chip-day-august-4"],
 ["09-08","International Literacy Day","📖","Literacy helps people share ideas, follow directions and communicate through reading and writing.","Why do clear directions matter to an inventor?","No supplies","Give a partner three precise verbal directions to draw a shape in the air. Revise confusing steps.","Write instructions for a classroom task so a new student can follow them.","UNESCO",unesco],
 ["09-16","International Day for the Preservation of the Ozone Layer","🌤️","Ozone high in the atmosphere absorbs much of the Sun's harmful ultraviolet radiation.","How could a protective layer change what reaches an object underneath?","Paper and pencil","Sketch two protective coverings for an imaginary outdoor sensor. Compare shade and access.","Explain why protective layers are useful.","United Nations",un],
 ["10-09","World Post Day","✉️","Postal systems use addresses and sorting to move messages between people.","How would you sort a hundred letters quickly and accurately?","Paper and pencil","Design a simple sorting code for three pretend neighborhoods. Test with five sample addresses.","Write a letter to a future inventor.","United Nations",un],
 ["10-16","World Food Day","🌱","Plants need energy, water and other resources to grow. Farms and gardens connect people with food.","How might gardens use limited space efficiently?","Paper and pencil","Sketch a small garden with paths, planting areas and a way to collect water.","Explain how your design uses space wisely.","United Nations",un],
 ["11-10","World Science Day for Peace and Development","🔍","Scientific evidence can help communities compare solutions to shared problems.","What evidence would tell you whether a school improvement worked?","No supplies","Choose a classroom problem. Suggest a hypothesis, a fair test and a way to record results.","Explain how science can help your community.","UNESCO",unesco],
 ["11-20","World Children's Day","🤝","Designs that consider different people's needs can make classrooms and playgrounds more accessible.","How can an activity welcome people with different abilities?","Paper and pencil","Sketch an accessible playground or study space. Label three features that invite more people to participate.","Describe how someone might use your design.","United Nations",un],
 ["12-05","World Soil Day","🪱","Soil contains minerals, organic matter, water, air and living organisms. Different soils hold water differently.","Which soil characteristics might help plants grow?","Paper and pencil","Design a plant container with drainage and a way to check moisture without touching the soil.","Write a description of an imaginary underground ecosystem.","United Nations",un],
 ["12-10","Human Rights Day","🤝","Human rights help protect people's dignity, equality and freedom.","What makes a classroom rule fair and respectful?","No supplies","Design a classroom communication system that gives everyone a chance to share an idea. Test it with a partner.","Suggest a way to make school more welcoming.","United Nations",un]
];
const discoveries = [
 ["Amazing Shadows","🔦","Shadows form when an object blocks light.","How can you change the length of a shadow?","Sketch a shadow clock with three positions and explain how it would work."],
 ["Bridge Builders","🌉","A triangle can help a frame keep its shape under load.","Why do some bridges have triangle-shaped supports?","Sketch two bridges across the same gap. Choose one and point to its supports."],
 ["Secret Codes","🔐","A code uses agreed rules to represent information.","How could you make a code easy for a friend and hard for a stranger?","Write a three-symbol code and ask someone to decode a message."],
 ["Fabulous Folds","📄","Folding paper changes its shape and how it resists bending.","How does a fold change what paper can do?","Sketch or fold two paper columns. Predict which would hold more weight."],
 ["Tiny Tools","🔧","A lever can help move a load using a force farther from its pivot.","Where have you seen a lever?","Draw a tool that uses a lever to solve a classroom problem."],
 ["Patterns Everywhere","🔷","Patterns repeat according to a rule.","How could you make a pattern that changes each time it repeats?","Draw a pattern and challenge a partner to predict the next two parts."],
 ["Amazing Magnets","🧲","Magnets attract some materials and can push or pull other magnets.","Why might a magnet attract one metal object but not another?","Design an imaginary sorting machine that uses magnets to separate objects."],
 ["Time Travelers","⏱️","Clocks measure time using repeated, regular changes.","How could you measure ten seconds without a clock?","Estimate ten seconds, compare with a timer or partner, then improve."],
 ["Sound Detectives","🎵","Sound begins when something vibrates.","How can we change the sound a vibrating object makes?","Sketch an instrument made from imaginary recycled materials; label the vibrating part."],
 ["Shape Shifters","🔺","A 3D object can look different when viewed from different sides.","How could two people see different shapes on the same object?","Draw the front, side and top views of a simple imaginary object."],
 ["Creature Features","🦎","Organisms have structures that help them survive in their environments.","Which features would help an animal live in a dry place?","Design a fictional animal suited to a dry habitat; label three useful features."],
 ["Fantastic Flight","🪽","Moving air can exert forces on a wing.","What changes when a wing is wider?","Sketch two wing designs for a glider and predict how each might behave."],
 ["Weather Watch","☁️","Clouds are made of tiny water droplets or ice crystals.","What could clouds tell you about changing weather?","Design a weather observation chart with three useful measurements."],
 ["Roll With It","⚙️","Wheels can reduce friction compared with sliding a load.","Why do carts use wheels of different sizes?","Design a four-wheel cart for crossing a bumpy path."],
 ["Balance BOB","⚖️","An object balances when forces and turning effects are in balance.","How could you balance unequal objects on a seesaw?","Draw two seesaw designs with different weight positions and predict which will balance."],
 ["Pixel Power","🟦","Digital images can be made from tiny picture elements called pixels.","How does using more pixels change what a picture can show?","Draw a simple 5-by-5 pixel picture, then redesign it using more detail."],
 ["Robot Instructions","🤖","Algorithms are ordered instructions for solving a problem.","What happens if a robot is given an unclear step?","Give a partner exact instructions to draw a shape without naming it; revise your steps."],
 ["Fantastic Friction","👟","Friction resists motion between touching surfaces.","When is friction helpful and when is it a problem?","Sketch two shoe soles, one for a slippery surface and one for smooth movement."],
 ["Water Works","💧","Water flows downhill under gravity unless another force moves it.","How could you guide water where you want it to go?","Draw a rainwater collection system with a safe overflow path."],
 ["Space Systems","🪐","Orbiting objects move forward while gravity pulls them toward another object.","What tools would help an astronaut work without things floating away?","Sketch a space workstation with ways to secure three tools."],
 ["Inventor's Workshop","🛠️","Inventors often improve designs after testing an early version.","Why is a first design not always the best one?","Choose a school tool and sketch an improved version with two labeled changes."],
 ["Map Makers","🗺️","Maps use symbols and scale to show relationships between places.","What information makes a map useful to someone new?","Draw a classroom map with three landmarks and an easy-to-read key."],
 ["Excellent Acoustics","📣","Hard surfaces can reflect sound; some soft materials absorb sound energy.","Why might one room sound louder than another?","Sketch an imaginary quiet reading corner that reduces reflected sound."],
 ["Gears in Motion","⚙️","Meshing gears transfer turning motion; gears of different sizes can change speed.","How can gears be used to change the speed of a machine?","Draw a pretend machine with two differently sized gears and explain what it does."],
 ["Packaging Challenge","📦","Strong packaging protects a product while using as little material as practical.","How can a package stop an object from moving?","Sketch two packages for a fragile pretend object; compare material use."],
 ["Nature's Engineers","🕸️","Structures in nature can inspire human designs.","What could an engineer learn from a spider web or leaf?","Draw a useful tool inspired by a structure in nature."],
 ["Measure Up","📏","Measurements let people compare results using agreed units.","Why do standard units make it easier to share measurements?","Choose a classroom object. Design a fair way to estimate and then measure its length."],
 ["Rebuild and Reuse","♻️","Reusing materials can keep useful resources out of waste streams.","How could one object be used for a completely different purpose?","Sketch a second use for an empty box or scrap of paper."],
 ["Earth Explorers","🪨","Weathering breaks rocks into smaller pieces over time.","How might moving water change a rock or landscape?","Sketch a model of a stream and label where sediment might collect."],
 ["Light and Color","🌈","White light contains different colors that can be separated.","Why do objects look different under different colored light?","Design a three-color symbol that remains readable even without color."],
 ["Design for Everyone","🤝","People use tools in different ways, so multiple ways to access them can help.","How can you make a tool easier to use with one hand?","Sketch an inclusive classroom tool and test your idea by explaining it to a partner."]
];
const byKey = new Map(records.map(r=>[r[0],r]));
export function localDate(now=new Date()){return [now.getFullYear(),String(now.getMonth()+1).padStart(2,"0"),String(now.getDate()).padStart(2,"0")].join("-");}
export function validDate(value){return typeof value==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(new Date(value+"T12:00:00").getTime())&&localDate(new Date(value+"T12:00:00"))===value;}
export function normalize(raw={}){
 const obj=raw&&typeof raw==="object"?raw:{};
 return {enabled:obj.enabled===true, grade:["3–4","5–6"].includes(obj.grade)?obj.grade:"3–4", present:["students","display","both","private"].includes(obj.present)?obj.present:"private", components:Array.isArray(obj.components)?keys.filter(k=>obj.components.includes(k)):[...keys], date:validDate(obj.date)?obj.date:"", teachingMode:["teacher","student","hybrid"].includes(obj.teachingMode)?obj.teachingMode:"student", active:keys.includes(obj.active)?obj.active:"", paceDate:validDate(obj.paceDate)?obj.paceDate:"", released:obj.released===true};
}
export function dayFor(date=localDate(), grade="3–4"){
 if(!validDate(date))date=localDate();
 const d=new Date(date+"T12:00:00"),m=d.getMonth()+1,day=d.getDate(),weekday=d.getDay();
 const matches=[byKey.get(date.slice(5))];
 if(m===6&&day<=7&&weekday===5)matches.unshift(byKey.get("06-first-fri"));
 if(m===1&&day+7>31&&weekday===1)matches.unshift(byKey.get("01-last-mon"));
 const r=matches.find(Boolean); let item;
 if(r){
  const [,title,emoji,fact,think,supplies,make,write,source,url]=r;
  item={title,emoji,fact,think,supplies,make,write,source,url,kind:"Observance"};
 }else{
  // Use weekday/month to vary discoveries across adjacent months. Never imply an invented holiday is official.
  const [title,emoji,fact,think,make]=discoveries[(day-1+(m-1)*7)%discoveries.length];
  item={title: title+" Day",emoji,fact,think,supplies:"No supplies or scrap paper and pencil",make,write:"Describe your idea. Explain one thing you would change after getting feedback.",kind:"BOB’s original discovery day"};
 }
 if(grade==="5–6"){item.think+=" What evidence would support your answer?";item.make+=" Identify one constraint and describe a fair way to compare two designs.";item.write+=" Support your response with a reason or example."}
 return {...item,date,celebrate:item.title};
}
const modes={teacher:"Teacher directed",student:"Student directed",hybrid:"Hybrid"};
export function pacing(raw,fallback=localDate()){
 const s=normalize(raw),date=s.date||fallback, same=s.paceDate===date;
 const active=same&&s.components.includes(s.active)?s.active:s.components[0]||"";
 const released=s.teachingMode==="hybrid"&&same&&s.released;
 return {...s,paceDate:date,active,released};
}
export function sharedKeys(raw,audience,fallback=localDate()){
 const s=pacing(raw,fallback);
 return audience==="teacher"||s.teachingMode==="student"||s.released?s.components:s.active?[s.active]:[];
}
export function paceAction(raw,action,fallback=localDate()){
 const s=pacing(raw,fallback),i=s.components.indexOf(s.active);
 if(action==="next"||action==="back"){s.active=s.components[Math.max(0,Math.min(s.components.length-1,i+(action==="next"?1:-1)))]||"";s.released=false;}
 if(action==="release"&&s.teachingMode==="hybrid")s.released=true;
 if(action==="regroup")s.released=false;
 return normalize(s);
}
export function paceMarkup(raw,fallback=localDate()){
 const s=pacing(raw,fallback),i=s.components.indexOf(s.active);
 return '<div class="bobsday-pace" aria-label="BOBsday pacing"><p><strong>'+modes[s.teachingMode]+'</strong> · '+(s.teachingMode==="student"||s.released?"All selected cards available":s.active?labels[s.active]+" · "+(i+1)+" of "+s.components.length:"No cards selected")+'</p>'+
 (s.teachingMode!=="student"?'<div class="bobsday-actions"><button type="button" data-bobsday-pace="back" '+(i<=0?"disabled":"")+'>Previous card</button><button type="button" data-bobsday-pace="next" '+(i>=s.components.length-1?"disabled":"")+'>Next card</button>'+(s.teachingMode==="hybrid"?'<button type="button" data-bobsday-pace="'+(s.released?"regroup":"release")+'">'+(s.released?"Bring class back together":"Release selected cards")+'</button>':"")+'</div>':"")+'</div>';
}
export function visible(raw,audience){const s=normalize(raw);return s.enabled&&s.components.length>0&&(audience==="teacher"||s.present==="both"||s.present===audience);}
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
export function content(raw,audience="teacher",fallback=localDate()){
 const s=normalize(raw);if(!visible(s,audience))return "";
 const item=dayFor(s.date||fallback,s.grade),date=new Date(item.date+"T12:00:00").toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric"});
 return '<section class="bobsday-card" aria-label="Every Day’s a BOBsday!"><header><span aria-hidden="true">'+esc(item.emoji)+'</span><div><h3>Every Day’s a BOBsday!</h3><p>'+esc(date)+' · '+esc(item.kind)+'</p></div></header><p class="bobsday-tagline">'+tagline+'</p><p class="bobsday-note">'+modes[s.teachingMode]+(s.teachingMode==="hybrid"?(pacing(s,fallback).released?" · Independent exploration":" · Follow your teacher"):"")+'</p><div class="bobsday-grid">'+sharedKeys(s,audience,fallback).map(k=>'<div class="bobsday-part"><h4>'+labels[k]+'</h4>'+(k==="make"?'<small>5–10 minutes · '+esc(item.supplies)+'</small>':"")+'<p>'+esc(item[k])+'</p>'+(k==="fact"&&item.url&&audience==="teacher"?'<a href="'+esc(item.url)+'" target="_blank" rel="noopener noreferrer">Source: '+esc(item.source)+'</a>':"")+'</div>').join("")+'</div></section>';
}
export function spoken(raw,fallback=localDate()){
 const s=normalize(raw);if(!visible(s,"students"))return "";
 const item=dayFor(s.date||fallback,s.grade);
 return "Every Day’s a BOBsday! "+sharedKeys(s,"students",fallback).map(k=>labels[k].replace(/^\S+\s/,"")+" "+item[k]).join(" ");
}
export function settingsMarkup(raw,fallback=localDate()){
 const s=pacing(raw,fallback);
 return '<section class="bobsday-editor" data-bobsday-editor><h3>Every Day’s a BOBsday!</h3><p>'+tagline+'</p><label class="bobsday-check"><input type="checkbox" name="bobsday-enabled" '+(s.enabled?"checked":"")+'> Use BOBsday for this class</label><div class="bobsday-options"><label>Teaching mode<select name="bobsday-mode">'+Object.entries(modes).map(([k,label])=>'<option value="'+k+'" '+(s.teachingMode===k?"selected":"")+'>'+label+'</option>').join("")+'</select></label><input type="hidden" name="bobsday-active" value="'+esc(s.active)+'"><input type="hidden" name="bobsday-pace-date" value="'+esc(s.paceDate)+'"><input type="hidden" name="bobsday-released" value="'+String(s.released)+'"><label>Grade level<select name="bobsday-grade"><option '+(s.grade==="3–4"?"selected":"")+'>3–4</option><option '+(s.grade==="5–6"?"selected":"")+'>5–6</option></select></label><label>Present on<select name="bobsday-present">'+[["private","Private"],["students","Student Screens"],["display","Class Display"],["both","Both"]].map(([v,t])=>'<option value="'+v+'" '+(s.present===v?"selected":"")+'>'+t+'</option>').join("")+'</select></label><label>Choose a date (empty = today)<input type="date" name="bobsday-date" value="'+esc(s.date)+'"></label></div><fieldset><legend>Show these cards</legend><div class="bobsday-options">'+keys.map(k=>'<label class="bobsday-check"><input type="checkbox" name="bobsday-component" value="'+k+'" '+(s.components.includes(k)?"checked":"")+'>'+labels[k]+'</label>').join("")+'</div></fieldset><p class="bobsday-note">A blank date updates automatically each day. Choose Private to prepare. Teacher directed shows one card at a time; Student directed shows all selected cards; Hybrid starts together and releases independent exploration.</p><div data-bobsday-pacing>'+paceMarkup(s,fallback)+'</div><div data-bobsday-preview>'+content({...s,enabled:true},"teacher",fallback)+'</div><div class="bobsday-actions"><button type="button" data-bobsday-save>Save BOBsday</button><button type="button" data-bobsday-assign="core">Assign Make It! as ThinkerBOB</button><button type="button" data-bobsday-assign="extra">Assign as WhirliBOB</button></div><p role="status" data-bobsday-status></p></section>';
}
export function editorValue(el,fallback=localDate()){return pacing({teachingMode:el.querySelector('[name="bobsday-mode"]').value,active:el.querySelector('[name="bobsday-active"]').value,paceDate:el.querySelector('[name="bobsday-pace-date"]').value,released:el.querySelector('[name="bobsday-released"]').value==="true",enabled:el.querySelector('[name="bobsday-enabled"]').checked,grade:el.querySelector('[name="bobsday-grade"]').value,present:el.querySelector('[name="bobsday-present"]').value,date:el.querySelector('[name="bobsday-date"]').value,components:[...el.querySelectorAll('[name="bobsday-component"]:checked')].map(x=>x.value)},fallback);}
export function updateEditor(el,raw,fallback=localDate()){
 const s=pacing(raw,fallback);
 for(const [name,value] of [["active",s.active],["pace-date",s.paceDate],["released",String(s.released)]])el.querySelector('[name="bobsday-'+name+'"]').value=value;
 el.querySelector("[data-bobsday-pacing]").innerHTML=paceMarkup(s,fallback);
 el.querySelector("[data-bobsday-preview]").innerHTML=content({...s,enabled:true},"teacher",fallback);
}
export function assignment(raw,fallback=localDate()){
 const s=normalize(raw),item=dayFor(s.date||fallback,s.grade);
 return {title:("BOBsday: "+item.title).slice(0,100),directions:"5–10 minute STEM challenge. Supplies: "+item.supplies+". "+item.make,resources:[]};
}
export const bobsdayCss = `
.bobsday-card,.bobsday-editor{margin:1rem 0;padding:clamp(12px,2vw,20px);border:2px solid #bf9050;border-radius:16px;background:#fffaf0;color:#173a47;text-align:left;min-width:0}
.bobsday-card header{display:flex;align-items:center;gap:12px;background:#164f50;color:#fff8e5;padding:12px;border-radius:12px;border-bottom:4px solid #d6ad57}
.bobsday-card header>span{font-size:2.3rem;line-height:1}.bobsday-card header h3{font:800 clamp(1.3rem,2.8vw,1.9rem)/1.2 Georgia,serif;color:#fff8e5;margin:0;border:0;padding:0}.bobsday-card header p{color:#fff5d6;margin:4px 0 0;font-size:.95rem}
.bobsday-tagline{font-style:italic;font-weight:600;color:#356167;margin:10px 0}.bobsday-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:10px}
.bobsday-part{background:white;border:1px solid #b7d2cc;border-left:5px solid #20706e;border-radius:10px;padding:12px;overflow-wrap:anywhere}.bobsday-part h4{font-size:1.05rem;margin:0 0 5px;color:#154b50}.bobsday-part p{margin:4px 0;line-height:1.5;font-size:1rem}.bobsday-part small{display:block;color:#4c6269;font-weight:650}.bobsday-part a{color:#125e83;font-size:.9rem}
.bobsday-editor h3{margin:0;color:#174c50}.bobsday-editor fieldset{border:1px solid #baae91;border-radius:10px;padding:10px;margin:10px 0;min-width:0}.bobsday-options,.bobsday-actions{display:flex;align-items:center;flex-wrap:wrap;gap:12px}.bobsday-options>label{flex:1 1 180px;min-width:0}.bobsday-editor .bobsday-check{display:flex!important;align-items:center;gap:8px;color:#183a45;font-size:1rem}.bobsday-check input{width:20px!important;height:20px!important;accent-color:#14705e;flex:none}.bobsday-editor select,.bobsday-editor input[type=date]{max-width:100%;min-height:40px;font:inherit}.bobsday-editor button{min-height:44px;color:#153b4a;border:1px solid #47747a;background:#fff;border-radius:9px;padding:8px 12px;font-size:1rem;font-weight:700;cursor:pointer}.bobsday-editor button[data-bobsday-save]{background:#116650;color:white;border-color:#116650}.bobsday-note{font-size:.92rem;color:#466069}.bobsday-editor [data-bobsday-status]{font-weight:650;color:#154b50}.bobsday-editor button:focus-visible,.bobsday-editor input:focus-visible,.bobsday-editor select:focus-visible{outline:3px solid #1678b2;outline-offset:2px}
`;

// Extras store curriculum keys, not student data or untrusted directions.
export function normalizeExtras(raw){
 if(!Array.isArray(raw))return [];
 const seen=new Set(),result=[];
 for(const item of raw){
  if(!item||!validDate(item.date)||!["3–4","5–6"].includes(item.grade))continue;
  const id=item.date+"-"+item.grade;
  if(seen.has(id))continue;
  seen.add(id);result.push({date:item.date,grade:item.grade});
  if(result.length===30)break;
 }
 return result;
}
export function extraItems(raw){return normalizeExtras(raw).map(item=>({...item,id:"bobsday-"+item.date+"-"+(item.grade==="5–6"?"56":"34"),...assignment(item)}));}
