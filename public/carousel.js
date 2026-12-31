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

// The caller supplies public posts newest first. Keep date order within each
// group and never select a moment or a post without a usable cover.
export function leadPosts(posts){
 const covered=posts.filter(p=>p.type==='post'&&!p.draft&&p.cover)
 return [...covered.filter(p=>p.pinned),...covered.filter(p=>!p.pinned)].slice(0,4)
}
