// Spacing is measured along the trail so neither bank can randomly lose its trees.
export function forest(level,length,width,rand,plant){
 const spacing=[4.6,3.8,5][level]
 for(let bank of [-1,1]){
  for(let layer=0;layer<3;layer++){
   const gap=spacing*[1,1.28,1.6][layer]
   for(let at=-12;at<length+126;at+=gap){
    const s=at+gap*(.12+.56*rand())
    const d=[1.1,4.6,9][layer]+rand()*[1.25,2.8,6][layer]
    const height=[8.8,12,15][layer]+rand()*[4,6,8][layer]
    const red=rand()<[.55,.64,.36][level]
    plant({s,bank,layer,offset:bank*(width+d),rise:d*.067-.12,height,
      species:red?'maple':'birch',span:height*(red?.94:.71)*(.91+rand()*.22),
      yaw:bank*(.16+rand()*.47),tilt:bank*(.025+.085*rand())})
   }
  }
 }
}
