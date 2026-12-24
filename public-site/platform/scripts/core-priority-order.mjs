// Use the existing classroom lessonOrder field; no new authorization or storage schema.
export function corePriorityOrder(cards, order = []) {
  const ids = new Set(cards.map(card => card.id));
  const positions = new Map(order.filter(id => ids.has(id)).map((id, index) => [id,index]));
  return [...cards].sort((a,b)=>(positions.get(a.id)??Infinity)-(positions.get(b.id)??Infinity));
}
export function replaceCorePriority(order, cards, orderedIds) {
  const ids = new Set(cards.map(card => card.id));
  const next = [...new Set(orderedIds)].filter(id=>ids.has(id));
  // Preserve ordering for other, inactive or separately managed lesson steps.
  return [...new Set([...next,...order.filter(id=>!ids.has(id))])].slice(0,100);
}
export function moveCorePriority(order, cards, id, index) {
  const arranged = corePriorityOrder(cards,order).map(card=>card.id);
  if(!arranged.includes(id)||!Number.isInteger(index)||index<0||index>=arranged.length)return order;
  arranged.splice(arranged.indexOf(id),1);
  arranged.splice(index,0,id);
  return replaceCorePriority(order,cards,arranged);
}
