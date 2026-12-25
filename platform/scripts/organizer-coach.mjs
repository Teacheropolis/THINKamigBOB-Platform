// Organizer-specific scaffolds, generated without a network or AI evaluation.
// Coach plans are teacher-authored assignment metadata; student responses are never used to generate answers.
export const ORGANIZER_COACH_LEVELS = Object.freeze([
  {id:'brief',label:'Quick start',description:'Explain the goal and first step; repeat those or offer a short self-check when asked.'},
  {id:'guided',label:'Guided help',description:'Explain the goal and first step; offer thinking prompts and a self-check on request.'},
  {id:'stepwise',label:'Step-by-step',description:'Explain the goal and first step; offer one small thinking step at a time on request, plus a self-check.'},
  {id:'off',label:'Teacher-led — no BOB coaching',description:'Keep the organizer directions visible; do not open a coach or show its help button.'},
]);

// start, guided prompt, further step, self-check for each original organizer.
const C = {
  cer:['Read the question. Decide what you think the answer is, then state a claim in your own words.','What observation, measurement or fact supports your claim?','Explain why that evidence makes your claim more convincing.','Does your claim answer the question, and does your reasoning connect the evidence to it?'],
  race:['Find the words in the question that tell you what to explain. Restate the question as a sentence.','Answer the question directly. Find a relevant detail from the source.','Explain what the detail shows rather than repeating it.','Did you restate, answer, cite and explain?'],
  racer:['Read the question and turn it into the beginning of your response.','Answer clearly, then choose evidence that directly supports your answer.','Explain the evidence. Review the response and restate your main point if it helps.','Does your final response answer every part and explain your evidence?'],
  tag:['Look closely at the work. Find one specific thing the creator did well.','Ask a question that helps the creator think deeper.','Give one kind, specific suggestion the creator could actually try.','Is your feedback about the work, helpful, and respectful?'],
  oreo:['Decide what you believe about the topic and state your opinion.','Think of a reason someone might agree with you.','Add a real example or evidence and restate your opinion in a new way.','Did your example support your reason and your reason support your opinion?'],
  sandwich:['Decide the one main idea your paragraph will explain. Write a topic sentence.','Choose supporting details that belong with that idea.','End with a sentence that brings the details back to the main idea.','Do all the details belong with the topic sentence?'],
  peel:['Write the point you want your reader to understand.','Choose evidence that directly supports your point.','Explain how the evidence supports the point and link it to the bigger idea.','Can the reader see the connection between your point and evidence?'],
  pow:['Pick one idea that answers the prompt.','Organize notes that belong with that idea.','Write your response in your own words and add useful details.','Does your writing follow your plan and explain your idea?'],
  tree:['State your opinion or topic in a topic sentence.','List reasons that support what you think.','Explain each reason and plan a strong ending.','Do the reasons support the topic and does the ending fit?'],
  'main-tree':['Choose the most important idea and put it in the main-idea box.','Find details that tell more about that idea.','Ask whether each branch belongs to the same main idea.','Do all branches support the main idea rather than an unrelated fact?'],
  'main-house':['Put the main idea in the roof.','Find details that support it, like the walls of a house.','Use the foundation to bring your ideas together in a conclusion.','Would the details still support the main idea if someone read them alone?'],
  'main-web':['Put the main idea in the center of your web.','Choose a detail that connects to the center.','Add the other details and think about how each connects.','Can you explain every connection to the center?'],
  'main-pyramid':['Identify the topic at the top, then decide what the source says about it.','Choose the important details and evidence that support the main idea.','Use the information in the pyramid to write a short summary.','Does the summary include the important idea without unrelated details?'],
  'paragraph-1':['Decide your main idea and plan a topic sentence.','Choose details that explain or support that idea.','Plan a closing sentence, then use your own words to write the paragraph.','Does every sentence connect to the topic?'],
  'paragraph-4':['Decide what your entire response will explain. Plan your introduction.','Give each of your two body paragraphs a main idea and supporting details.','Plan a conclusion that brings both body ideas together.','Do the four paragraphs stay on the same topic and connect logically?'],
  'paragraph-5':['Decide your central idea and plan your introduction.','Choose three separate supporting ideas for the body paragraphs.','Plan the evidence for each idea and a conclusion that ties them together.','Does each body paragraph have its own focus and support your central idea?'],
  'video-general':['Before playing, read the note headings so you know what to listen and look for.','Pause when you notice something important. Record it in a few words or a sketch.','Choose the most useful discovery and record a question you still have.','Do your notes explain what you actually learned in the video?'],
  'video-science':['Look for the science topic or phenomenon. Watch carefully for what changes or happens.','Pause to record an observation or draw and label what you see.','Think about what the observations help you explain and what you still wonder.','Did you record observations, not just guesses, and use accurate labels?'],
  'video-social':['Watch for the people, places and events connected to the topic.','Record who or what the video is about and when or where it happened.','Think about why the event or idea matters.','Can someone use your notes to understand what happened and why it matters?'],
  'video-stem':['Look for a problem being solved or a design being made.','Record a tool, material or design feature and what it does.','Sketch an important feature or think about what you might improve or try.','Do your notes connect the design to the problem?'],
  'video-career':['Watch for the career name and what the person does.','Notice the tools, skills or school subjects that help with the job.','Think about how the job helps people and whether you would enjoy it.','Could you explain this career to someone who has never heard of it?'],
  '321':['Choose three important discoveries from what you learned.','Pick two facts that stood out to you.','Write one question that you are curious about.','Did you include three discoveries, two facts and one question?'],
  '21':['Choose two things that you learned.','Think of a question about something you still wonder.','Check that your notes are about today’s topic.','Did you include two discoveries and one question?'],
  'see-think-wonder':['Look carefully. Record only what you can actually see.','Think about what those observations might mean.','Ask a question you could investigate.','Did you separate your observations from your interpretations and questions?'],
  kwl:['Before learning, list what you already know.','Write a question or something you want to learn.','After learning, record new knowledge and revisit your question.','Can you tell the difference between what you knew and what you learned?'],
  'notice-wonder':['Look closely and record one detail you notice.','Turn your curiosity into a question.','Think about another observation that might help answer it.','Is your observation specific and your question connected to it?'],
  'sketch-notes':['Choose the most important idea and make a small sketch or write a keyword.','Add short labels and arrows where ideas connect.','Make the important ideas easy to find and understand.','Would your notes help you remember without the original source?'],
  cornell:['Read the topic. Capture the important words and ideas in the notes area.','Create short cue words or questions from those notes.','Use the notes and cues to write a summary in your own words.','Could you use the cues to explain the notes without looking?'],
  vocabulary:['Write the word you are learning.','Explain its meaning in your own words and add a picture.','Think of an example that really matches the word.','Could someone tell what the word means from your explanation and example?'],
  'five-w':['Find who or what the source is about.','Look for details about when, where and why.','Explain how it happened or how it works using the information you have.','Are your notes accurate, and do they answer the questions the source addresses?'],
  swbst:['Identify who the story or event is about.','Find what that person wanted and what got in the way.','Record how the person responded and what happened next.','Do the parts tell the story in the correct order?'],
  'fact-opinion':['Choose one statement. Ask whether it can be checked or expresses what someone thinks.','Place each statement in its matching group.','For a fact, ask what evidence would verify it. For an opinion, look for the viewpoint.','Can you explain why each statement belongs to its group?'],
  'big-idea':['Decide the most important thing the source tells you.','Select details that help explain that big idea.','Leave out interesting facts that do not support it.','Could somebody understand the big idea from your details?'],
  'used-think':['Think back to your original idea and record it honestly.','Identify what you know now and what changed your thinking.','Include a fact, test or observation that helped you learn.','Did you show how your understanding changed, not just that it changed?'],
  qae:['Read the question. Decide what it asks you to find or explain.','Write a direct answer in your own words.','Choose evidence that supports that answer and connect it to the question.','Does the evidence actually support the answer?'],
  'venn-2':['Label the two circles. Think of one characteristic of each idea.','Put details that belong to only one idea in that circle’s outside area.','Put details both ideas share in the overlap.','Are shared details in the middle and differences in the non-overlapping areas?'],
  'venn-3':['Label the three circles. Choose one characteristic to compare.','Place a detail where it belongs: one circle, an overlap of two, or all three.','Check every detail against all three ideas before placing it.','Are the overlaps accurate for all three ideas?'],
  frayer:['Write the word or topic in the center. Think about what it means.','Use one corner for its meaning and another for important characteristics.','Add an example and a non-example. Explain why each belongs.','Can you distinguish the examples from the non-examples using the characteristics?'],
  'cause-effect':['Identify the event or change you want to explain.','Ask what made it happen. That is the cause.','Ask what happened because of it. That is the effect. Use an arrow to show the connection.','Does your cause logically lead to your effect?'],
  'cause-multi':['Put the main event in the event box.','Think of events or conditions that helped cause it.','List effects that followed and connect them to the event.','Are causes before the event and effects after it?'],
  variables:['Read the test question. Identify the one thing you will change on purpose.','Choose what you will measure or observe as a result.','List the things you will keep the same to make the test fair.','Is there one changed variable, a measured result and fair controls?'],
  groups:['Identify the condition you want to test.','Plan a comparison group without the tested change and an experimental group with it.','List shared materials, procedures and conditions.','Are the groups alike except for the condition being tested?'],
  experiment:['Write a question you can test.','Predict what may happen and list the materials and steps you need.','Identify what changes, what you measure and what stays the same. Record actual results after testing.','Could another person follow your procedure and collect useful results?'],
  engineering:['Ask what problem you need to solve and what makes a successful solution.','Make a plan and build your idea; record what happens when you test it.','Improve based on your test results, then describe what you learned.','Can you explain your decisions and how testing helped you improve?'],
  'fair-test':['Choose the one thing you will change on purpose.','Decide what measurement or observation will tell you the result.','List the conditions you will keep the same.','Will differences in results come from the changed thing rather than another condition?'],
  observe:['Look closely and record what you actually observe.','Sketch an important feature, add labels and record measurements if available.','Ask a question about something you noticed.','Did you separate what you saw or measured from what you think might happen?'],
  prediction:['Read the question and predict what will happen before testing.','Explain what makes you think that.','After testing, record what actually happened and compare it to your prediction.','Did you keep the prediction and actual result separate?'],
  properties:['Choose a material and look closely at it.','Record properties you can observe or test.','Connect those properties to a useful purpose and record evidence.','Does the evidence show why the material fits the use?'],
  'design-compare':['Identify the challenge and what successful designs must do.','Sketch or describe both designs and record the test results.','Decide which features worked and what could improve.','Did you compare both designs using the same criteria?'],
  'parts-functions':['Choose an object or system. Sketch its important parts.','Add labels that point clearly to each part.','Explain what each part does and how it helps the whole.','Do your labels point to the correct parts, and did you explain their functions?'],
  'system-model':['Identify the system and what goes into it.','Show what happens inside the system.','Show what comes out and connect the inputs, processes and outputs.','Can someone follow the model from input to output?'],
  steps:['Think about the task and what happens first.','Add the next step in the correct order.','Use clear words, pictures or labels to explain each remaining step.','Could someone follow the steps without guessing what happens next?'],
  'before-after':['Record what something was like before the change.','Identify what changed.','Show the result after the change and explain the difference.','Does your comparison make the change clear?'],
  'draw-label':['Choose what you need to show and sketch the important parts.','Add a label that points to each important part.','Check whether a detail, arrow or word could make the drawing clearer.','Are the labels accurate and easy to match with the drawing?'],
  'draw-explain':['Sketch an important idea from the prompt.','Add details or labels to help someone understand the picture.','Explain the idea in your own words and connect it to your drawing.','Does the written explanation and drawing communicate the same idea?'],
  sort:['Look at the items and choose a characteristic to use for sorting.','Put each item in the group where it belongs.','Look for an item that is tricky to sort and explain your decision.','Does every group follow its sorting rule?'],
  'problem-solution':['Describe the problem and who or what it affects.','Brainstorm a possible solution.','Explain how that solution addresses the problem and what might make it better.','Does your solution actually address the problem?'],
  blank:['Read the prompt and decide what you want someone to understand.','Choose words, drawings or labels that communicate that idea.','Add an important detail or explanation that supports it.','Would your work help another person understand your thinking?'],
  'data-detective':['Look at the data. Decide what the graph should help people compare or understand.','Choose a graph type and plan the title, labels, numbers and key.','Show the data accurately and describe a pattern or comparison you notice.','Do the values, labels, key and description agree with the data?'],
  custom:['Read your teacher’s directions and look at the box headings.','Choose a section and think about what information belongs there.','Use the headings to organize your ideas and add useful details.','Does your work answer the directions and include the important information?'],
  'writing-draft':['Look back at your completed plan and decide how you want to begin your response.','Use the ideas and evidence in your plan to write in your own words.','Connect your sentences and paragraphs; revise anything unclear.','Does your response answer the prompt and use your planned ideas and evidence?'],
};
const clean=(v,max)=>typeof v==='string'?v.trim().slice(0,max):'';
const validLevel=(v)=>ORGANIZER_COACH_LEVELS.some(x=>x.id===v)?v:'guided';

export function buildOrganizerCoach({templateId='custom',level='guided',goal='',start='',directions='',fields=[],customized=false}={}) {
  const preset=C[templateId]||C.custom;
  const headings=Array.isArray(fields)?fields.slice(0,12).map(v=>clean(v,80)).filter(Boolean):[];
  const plan={level:validLevel(level),goal:clean(goal,280)||clean(directions,280)||'Show your thinking using the organizer.',start:clean(start,280)|| (customized?`Read the directions and choose a starting box${headings[0]?` such as “${headings[0]}”`:''}. Think about what information belongs there.`:preset[0]),hints:customized?[C.custom[1],C.custom[2]]:preset.slice(1,3),check:customized?C.custom[3]:preset[3]};
  if(templateId==='writing-draft')plan.goal=clean(goal,280)||'Use your plan to write a clear response in your own words.';
  return sanitizeOrganizerCoach(plan);
}

// Safe to use in the assignment backend. Only recognized properties, bounded strings and two hints.
export function sanitizeOrganizerCoach(value) {
  if(!value||typeof value!=='object'||Array.isArray(value)||!ORGANIZER_COACH_LEVELS.some(x=>x.id===value.level))return null;
  const goal=clean(value.goal,280),start=clean(value.start,280);
  if(!goal||!start)return null;
  return {level:value.level,goal,start,hints:Array.isArray(value.hints)?value.hints.map(v=>clean(v,280)).filter(Boolean).slice(0,2):[],check:clean(value.check,280)||'Does your work answer the directions?'};
}

export function coachResponse(plan,request='start',step=0) {
  const p=sanitizeOrganizerCoach(plan);if(!p||p.level==='off')return null;
  if(request==='check')return {heading:'Check my work',text:p.check};
  if(request==='hint'&&p.level!=='brief')return p.hints.length?{heading:'Try this thinking step',text:p.hints[0]}:null;
  if(request==='step'&&p.level==='stepwise'){
    const stages=[p.start,...p.hints,p.check],index=Math.max(0,Math.min(stages.length-1,Math.trunc(Number(step)||0)));
    return {heading:`Thinking step ${index+1} of ${stages.length}`,text:stages[index],index,count:stages.length};
  }
  return {heading:'How to get started',text:p.start};
}

const COACH_CSS=`
.bob-organizer-coach{box-sizing:border-box;border:2px solid #ac8a4d;border-radius:18px;background:#fbfaf2;color:#183e3c;width:min(540px,94vw);max-height:90vh;padding:0;box-shadow:0 20px 70px #132f4555;font:16px/1.5 system-ui,sans-serif;}
.bob-organizer-coach::backdrop{background:#12324577}.bob-organizer-coach *{box-sizing:border-box}.bob-organizer-coach header{display:flex;align-items:center;gap:12px;color:#fff;background:#244f44;padding:14px 18px;border-bottom:4px solid #bc9d63}.bob-organizer-coach header h2{margin:0;font-size:1.25rem;color:#fff}.bob-organizer-coach .bob-guide-mark{display:grid;place-items:center;flex:0 0 56px;height:56px;border:2px solid #d2b575;border-radius:50%;background:#15394a;color:#f7df98;font-weight:800;overflow:hidden}.bob-guide-mark img{width:100%;height:100%;object-fit:contain}.bob-organizer-coach .guide-body{display:grid;gap:12px;padding:18px}.bob-organizer-coach h3,.bob-organizer-coach p{margin:0}.bob-organizer-coach h3{font-size:1rem;color:#234b48}.bob-organizer-coach .guide-goal{background:#e3eef4;border-radius:10px;padding:12px}.bob-organizer-coach .guide-response{background:#e5ede5;border-radius:10px;padding:12px}.bob-organizer-coach button{border:1px solid #98aca5;padding:9px 12px;border-radius:9px;background:#fff;color:#244a43;font:inherit;font-weight:650;cursor:pointer;min-height:42px}.bob-organizer-coach button[aria-pressed=true]{background:#dbe8f4;border:2px solid #2f658b}.bob-organizer-coach button.guide-primary{background:#286b4c;color:#fff;border-color:#286b4c}.bob-organizer-coach button:disabled{opacity:.5;cursor:not-allowed}.bob-organizer-coach button:focus-visible{outline:3px solid #b47425;outline-offset:2px}.bob-organizer-coach .guide-actions{display:flex;gap:8px;flex-wrap:wrap}.bob-organizer-coach .guide-actions button{flex:1 1 auto}.bob-organizer-coach .guide-bottom{display:flex;flex-wrap:wrap;gap:9px;align-items:center;justify-content:space-between}.bob-organizer-coach .guide-read{display:flex;gap:8px}.bob-organizer-coach [hidden]{display:none!important}.bob-organizer-coach .guide-note{font-size:.86rem;color:#506961}.bob-organizer-coach .guide-status{font-size:.82rem;color:#506961}
`;

/** A modal coach never covers the board after the student returns to work. No speech without a click. */
export function showOrganizerCoach({plan,title='Your organizer',intro=false,host=globalThis.document?.body,bobImage='',onClose}={}){
  const p=sanitizeOrganizerCoach(plan);if(!p||p.level==='off'||!host||!globalThis.document)return null;
  const doc=host.ownerDocument||document;
  const prior=doc.querySelector('dialog.bob-organizer-coach[open]');if(prior)prior.close();
  const d=doc.createElement('dialog');d.className='bob-organizer-coach';d.setAttribute('aria-label','BOB’s organizer coach');
  d.innerHTML=`<style>${COACH_CSS}</style><header><div class="bob-guide-mark" aria-hidden="true">BOB</div><div><h2 data-coach-title></h2><p data-coach-organizer></p></div></header><div class="guide-body"><section class="guide-goal"><h3>Your outcome goal</h3><p data-coach-goal></p></section><section class="guide-response" aria-live="polite"><h3 data-coach-heading></h3><p data-coach-text></p><div class="guide-actions" data-coach-step-controls hidden><button type="button" data-coach-back>Previous step</button><button type="button" data-coach-next>Next thinking step</button></div></section><div data-coach-choices class="guide-actions" hidden><button type="button" data-coach-start>Help me start</button><button type="button" data-coach-hint>I'm stuck</button><button type="button" data-coach-check>Check my work</button></div><p class="guide-note">Use your own ideas. BOB can guide you, but he won’t fill in your organizer.</p><div class="guide-bottom"><div class="guide-read"><button type="button" data-coach-read>Read to me</button><button type="button" data-coach-stop hidden>Stop BOB</button></div><button type="button" class="guide-primary" data-coach-close></button></div><p class="guide-status" role="status" data-coach-status></p></div>`;
  const q=n=>d.querySelector(`[data-coach-${n}]`);
  if(bobImage){const img=doc.createElement('img');img.alt='';img.src=bobImage;img.addEventListener('error',()=>{img.remove();d.querySelector('.bob-guide-mark').textContent='BOB';},{once:true});d.querySelector('.bob-guide-mark').replaceChildren(img);}
  q('title').textContent=intro?'Let’s get started!':'I can help!';q('organizer').textContent=clean(title,100)||'Your organizer';q('goal').textContent=p.goal;
  q('close').textContent=intro?'I’m ready to start':'Back to my organizer';q('choices').hidden=intro;q('hint').hidden=p.level==='brief';
  let step=0,response,utterance=null;
  const synth=doc.defaultView?.speechSynthesis,Utterance=doc.defaultView?.SpeechSynthesisUtterance;
  const stop=()=>{if(utterance){utterance.onend=null;utterance.onerror=null;synth?.cancel();utterance=null;}q('stop').hidden=true;q('read').disabled=!synth||!Utterance;};
  function show(request){stop();response=coachResponse(p,request,step);if(!response)return;q('heading').textContent=response.heading;q('text').textContent=response.text;q('step-controls').hidden=response.index===undefined;q('back').disabled=response.index===0;q('next').disabled=response.index===response.count-1;q('status').textContent='';}
  q('start').addEventListener('click',()=>{step=0;show('start');});q('check').addEventListener('click',()=>show('check'));
  q('hint').addEventListener('click',()=>{step=1;show(p.level==='stepwise'?'step':'hint');});
  q('next').addEventListener('click',()=>{step=Math.min((response?.count||1)-1,step+1);show('step');});q('back').addEventListener('click',()=>{step=Math.max(0,step-1);show('step');});
  q('read').addEventListener('click',()=>{if(!synth||!Utterance)return;stop();synth.cancel();const u=new Utterance(`${p.goal} ${response.text}`);u.rate=.9;utterance=u;u.onend=u.onerror=()=>{if(utterance===u){utterance=null;q('stop').hidden=true;q('read').disabled=false;}};q('read').disabled=true;q('stop').hidden=false;try{synth.speak(u);}catch{stop();q('status').textContent='Reading is unavailable on this device.';}});
  q('stop').addEventListener('click',stop);q('close').addEventListener('click',()=>d.close());
  d.addEventListener('keydown',event=>event.stopPropagation());
  d.addEventListener('close',()=>{stop();d.remove();onClose?.();},{once:true});
  show('start');host.append(d);d.showModal();q('close').focus();return d;
}
