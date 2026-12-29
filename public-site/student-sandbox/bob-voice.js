/* Use the named Chrome voice when available; otherwise use the fourth US English voice.
   Browser voice enumeration is asynchronous, particularly at first sign-in. */
(() => {
  const key=v=>JSON.stringify([v.voiceURI||"",v.name,v.lang||""]);
  const us=v=>/^en[-_]US\b/i.test(v.lang||"");
  const english=v=>/^en\b/i.test(v.lang||"");
  const britishMale=voices=>voices.find(v=>/^en[-_]GB\b/i.test(v.lang||"")&&/\b(?:male|daniel|oliver|arthur|george|ryan|thomas|brian|alfie|christopher|gordon|james|harry|charles)\b/i.test(v.name||"")&&!/\b(?:female|woman)\b/i.test(v.name||""));
  function choose(voices,saved="",fallback=true){
    if(saved==="british-male"){
      const british=britishMale(voices);
      if(british||!fallback)return british;
      saved="";
    }
    const exact=saved&&voices.find(v=>key(v)===saved);
    const named=voices.find(v=>us(v)&&/\b(?:chrome(?:\s*os)?|chrom|google)\b/i.test(v.name||"")&&/\b(?:english|voice)\s*0?4\b/i.test(v.name||""))||
      voices.find(v=>us(v)&&/\b(?:english|voice)\s*0?4\b/i.test(v.name||""));
    if(exact||named)return exact||named;
    if(!fallback)return undefined;
    return voices.filter(us)[3]||voices.find(us)||voices.find(english)||voices[0];
  }
  function wait(synth,saved="",timeout=2200){
    const desired=()=>choose(synth.getVoices(),saved,false);
    const current=desired();if(current)return Promise.resolve(current);
    return new Promise(resolve=>{
      let timer,finished=false;
      const done=voice=>{if(finished)return;finished=true;clearTimeout(timer);synth.removeEventListener?.("voiceschanged",check);resolve(voice)};
      const check=()=>{const voice=desired();if(voice)done(voice)};
      synth.addEventListener?.("voiceschanged",check);
      timer=setTimeout(()=>done(choose(synth.getVoices(),saved)),timeout);
      check();
    });
  }
  // Chrome's slower voices can exaggerate comma pauses. Keep text length
  // unchanged so boundary offsets still align with the displayed sentence.
  const spokenText=(text,rate)=>rate<.9?String(text).replace(/,(?=\s)/g," "):String(text);
  // Keep punctuation and original character offsets for read-along. Change the
  // delivery per sentence, not per individual word, to preserve natural flow.
  function prosody(text,style={rate:.8,pitch:1}){
    text=String(text);const rate=style.rate??.8,pitch=style.pitch??1;
    const sentenceParts=typeof Intl.Segmenter==="function"?[...new Intl.Segmenter("en",{granularity:"sentence"}).segment(text)]:[...text.matchAll(/[^.!?]+(?:[.!?]+["'”’)]*\s*|$)|[.!?]+\s*/g)].map(m=>({segment:m[0],index:m.index}));
    const parts=[];
    for(const {segment,index} of sentenceParts){
      const ending=segment.trim().replace(/["'”’)\]]+$/,"");
      const kind=/[?][?!]*$/.test(ending)?"question":/!+$/.test(ending)?"exclamation":"statement";
      let offset=0;
      for(const raw of segment.match(/[\s\S]{1,200}(?:\s+|$)|[\s\S]{1,200}/g)||[]){
        if(raw.trim())parts.push({text:spokenText(raw,rate),start:index+offset,kind,rate:rate*(kind==="question"?.97:kind==="exclamation"?1.025:1),pitch:Math.min(1.65,pitch*(kind==="question"?1.13:kind==="exclamation"?1.18:1))});
        offset+=raw.length;
      }
    }
    return parts;
  }
  window.BobVoice={key,choose,wait,britishMale,spokenText,prosody};
})();
