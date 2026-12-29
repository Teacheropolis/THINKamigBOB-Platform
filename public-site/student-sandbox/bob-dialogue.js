/* BOB's short, age-appropriate phrases are shuffled within personality and purpose.
   A fresh bag starts only after the previous bag has been used; no consecutive repeats. */
(() => {
  const lines={
    friendly:{
      welcome:["Ready to make a discovery?","Good to see you, THINKer!","Here’s your next small adventure.","What will you find out today?","Let’s see what your brain can do.","Ready when you are!"],
      help:["One step at a time.","Here’s an idea to try.","Let’s look a little closer.","Try this small step.","Take a moment to think.","I’m listening, THINKer.","What can we find out?",""],
      feedback:["Your ideas matter.","Look at your idea with fresh eyes.","A small change can help a lot.","Think about what you want your reader to know.","Here’s something to consider.","Keep your own ideas in charge.","Time for a thinking check.",""],
      celebrate:["Look at your progress!","That effort is worth celebrating!","You kept your brain working!","Give yourself a little cheer!","Every try helps you grow.","You’re building your skills!"],
      reflection:["Pause and notice what changed.","Think back to what you tried.","What surprised you?","Time to look back with your curious eyes.","Remember what you discovered.","What would you try next?"]
    },
    scientist:{
      welcome:["Curiosity mode is on!","Ready to investigate?","A new question is waiting for you.","Time to put on our scientist goggles!","What might we discover?","Let’s collect some clues."],
      help:["Look for a clue.","Start with what you observe.","What can we test?","Think about the evidence.","Try one idea and notice what happens.","Scientists ask questions when they get stuck.",""],
      feedback:["Look carefully at the evidence.","Check whether your explanation fits what you observed.","Consider another possibility.","Tell us what supports your idea.","Try making that thought more specific.","Let’s examine one clue.",""],
      celebrate:["Curiosity in action!","Your investigation is growing!","A good thinker keeps testing ideas.","You’ve been working like a scientist!","That’s thoughtful effort!","Look how far your investigation has come."],
      reflection:["What did the test reveal?","Think like an investigator.","Look back at your results.","What clue would you remember?","What new question formed?","Notice what changed."]
    },
    cheer:{
      welcome:["High five, THINKer!","Your brain is ready to rock!","Today is a new chance to grow!","Ready, set, think!","Here comes a new challenge!","Let’s get your ideas moving!"],
      help:["One little win at a time!","You can try one small move.","Keep going at your own pace.","Mistakes are part of learning.","Let’s find your next move!","You don’t have to get it perfect.",""],
      feedback:["A new try is a chance to grow.","Try one improvement!","Let your ideas shine.","Your effort matters!","Choose a small change you can try.","You can give this another look.",""],
      celebrate:["Woohoo, look at that effort!","High five for sticking with it!","That’s a brain-growing moment!","Celebrate your progress!","Way to keep trying!","You earned a moment to feel proud!"],
      reflection:["Look at what you tackled today!","What was your little win?","Celebrate something you learned.","Think about your next adventure.","What did you figure out?","Look how much you tried!"]
    },
    calm:{
      welcome:["Good to see you. There’s no rush.","We can take this at your pace.","Find a comfortable place to begin.","Start with one small thought.","I’m here when you need me.","Take a quiet moment before you begin."],
      help:["Take your time.","Start with just one step.","It’s okay to need a little help.","Try looking at one part.","A pause can help you think.","There’s no need to rush.",""],
      feedback:["Read it slowly and see what you notice.","One small change is enough to try.","Consider what you really mean.","It’s okay if you’re still figuring it out.","You can revisit just one idea.","Give yourself time to think.",""],
      celebrate:["Notice the effort you put in.","You kept going at your own pace.","You made another step forward.","That’s something to feel good about.","Take a moment to enjoy your progress.","Your patience is paying off."],
      reflection:["Take a quiet moment to look back.","What do you remember?","Notice something that feels different now.","Think of one thing you learned.","What helped you today?","Let your thoughts settle."]
    },
    inventor:{
      welcome:["Gears are ready!","Idea engine, start!","Welcome to the invention lab!","Crank up those thinking gears!","Your next brain build awaits.","Let’s spark a clever idea!"],
      help:["Time to turn one thinking gear.","Try a tiny tweak.","Which piece of the puzzle is next?","Let’s see which idea clicks.","Even inventors get stuck.","Test a different approach.",""],
      feedback:["Put that idea on your workbench.","Could you tweak one part?","Let’s polish one thought.","Try a detail that makes the idea click.","Your explanation is a design you can improve.","Check how the pieces fit.",""],
      celebrate:["Your thinking gears are spinning!","That’s an inventive effort!","A new idea is taking shape!","You kept tinkering with your thinking!","Excellent brain-building!","You gave your idea a real workout!"],
      reflection:["Check your invention log.","Which idea clicked today?","What part would you redesign?","Look back at your brain build.","What was your best discovery?","Which gear turned differently today?"]
    }
  };
  const history=new Map(),all=new Set(Object.values(lines).flatMap(p=>Object.values(p).flat()).filter(Boolean));
  function pick(style="friendly",context="help",speaker="default",random=Math.random){
    const selected=lines[style]||lines.friendly,pool=selected[context]||selected.help,key=style+":"+context+":"+speaker;
    let state=history.get(key)||{bag:[],last:null};
    if(!state.bag.length){
      state.bag=pool.slice();
      for(let i=state.bag.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[state.bag[i],state.bag[j]]=[state.bag[j],state.bag[i]]}
      if(state.bag.length>1&&state.bag[state.bag.length-1]===state.last)[state.bag[0],state.bag[state.bag.length-1]]=[state.bag[state.bag.length-1],state.bag[0]];
    }
    const next=state.bag.pop();state.last=next;history.set(key,state);return next;
  }
  function contextFor(text){
    if(/^(welcome to (?:my lookbook|looksee)|think back|reflect)/i.test(text))return "reflection";
    if(/^(welcome to|let’s work on|let's work on)/i.test(text))return "welcome";
    if(/^(you completed|great revising|nice work|you made progress|you earned|double brain)/i.test(text))return "celebrate";
    return "help";
  }
  function decorate(text,style,speaker,context){
    const value=String(text||"").trim();if(!value)return value;
    // Keep required spoken welcomes first and don't pile a second greeting onto text already decorated.
    const welcome=value.match(/^(Welcome to [^.!?]+[.!?])\s*/i);
    const rest=welcome?value.slice(welcome[0].length):value;
    if([...all].some(x=>rest===x||rest.startsWith(x+" ")))return value;
    const phrase=pick(style,context||contextFor(value),speaker);
    if(!phrase)return value;
    return welcome?welcome[1]+" "+phrase+(rest?" "+rest:""):phrase+" "+value;
  }
  window.BobDialogue={lines,pick,decorate,contextFor};
})();
