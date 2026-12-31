// The preview is a view of the existing camera stream, not another capture.
// Losing tracking for a short, continuous period brings the video back.
export function cameraAssist(state,now,{ready=false,force=false,initial=false}={}){
 if(force||initial){
  state.stableSince=null;state.lostSince=null;state.phase='guide';return state.phase;
 }
 if(!ready){
  state.lostSince??=now;
  if(now-state.lostSince>=180||state.phase===undefined){
   state.stableSince=null;state.phase='guide';
  }
  return state.phase??'guide';
 }
 if(state.lostSince!==null&&state.lostSince!==undefined){
  // A brief missed frame doesn't restart the whole fade sequence.
  if(now-state.lostSince>=180)state.stableSince=null;
  state.lostSince=null;
 }
 state.stableSince??=now;
 const elapsed=now-state.stableSince;
 return state.phase=elapsed<2800?'guide':elapsed<6000?'dim':elapsed<7500?'fade':'hidden';
}
