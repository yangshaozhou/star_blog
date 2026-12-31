// Coordinates must share a single origin. The rail has a gutter on both sides.
export function slideOffset(cards,index){
  return cards[index].offsetLeft - cards[0].offsetLeft
}
export function nearestSlide(cards,scrollLeft){
  let best=0
  for(let i=1;i<cards.length;i++){
    if(Math.abs(slideOffset(cards,i)-scrollLeft)<Math.abs(slideOffset(cards,best)-scrollLeft))best=i
  }
  return best
}
