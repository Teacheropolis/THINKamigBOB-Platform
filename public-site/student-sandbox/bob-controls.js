(function(g){
  const keys=["reading","speech","animations","popups","floating","audio"];
  function normalize(value){return Object.fromEntries(keys.map(k=>[k,value?.[k]!==false]))}
  function canSpeak(value,auto=false){const p=normalize(value);return p.audio&&p.speech&&(!auto||p.reading)}
  function createHistory(){let entries=[],index=-1;return {
    push(route){if(!route||JSON.stringify(route)===JSON.stringify(entries[index]))return;entries=entries.slice(0,index+1);entries.push({...route});index=entries.length-1},
    move(delta){const next=index+(delta<0?-1:1);if(next<0||next>=entries.length)return null;index=next;return {...entries[index]}},
    canBack:()=>index>0,canForward:()=>index<entries.length-1,reset(){entries=[];index=-1}
  }}
  g.BobControls={normalize,canSpeak,createHistory,keys};
})(typeof window==="undefined"?globalThis:window);
