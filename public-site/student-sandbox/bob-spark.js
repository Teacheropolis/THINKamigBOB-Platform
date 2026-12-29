/* A Spark activity link is a teacher choice first, with a conservative title
   match for older Spark lessons. Never infer from a shared single topic word. */
(() => {
 const norm=text=>String(text||"").toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g," ").trim();
 const phrase=(text,part)=>(" "+text+" ").includes(" "+part+" ");
 const titlePhrase=t=>norm(t).replace(/^(the|a|an) /,"").replace(/ (challenge|activity|project|assignment)$/,"");
 function target(lesson,cards){
  const choice=lesson.sparkActivity??"auto";
  if(choice==="")return null;
  if(choice!=="auto")return cards.find(c=>c.id===choice)||null;
  const words=norm([lesson.start,lesson.goal].join(" "));
  const scores=cards.map(card=>{const exact=norm(card.title),short=titlePhrase(card.title);let score=0;
   if(exact&&exact.split(" ").length>=2&&phrase(words,exact))score=100+exact.length;
   else if(short&&short.split(" ").length>=2&&phrase(words,short))score=50+short.length;
   return {card,score}
  }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score);
  return scores.length&&(!scores[1]||scores[0].score>scores[1].score)?scores[0].card:null;
 }
 window.BobSpark={target,titlePhrase};
})();
