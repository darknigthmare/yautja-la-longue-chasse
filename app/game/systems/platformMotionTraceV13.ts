/** Transient path of one collision solve. Times are fractions of the caller's
 * frame, not distances: stopped bodies still occupy the remaining interval.
 * This data is consumed with the current frame and never belongs in a save.
 */
export interface PlatformMotionTraceSegmentV13 {
  from: { x:number; y:number };
  to: { x:number; y:number };
  startTime:number;
  endTime:number;
}
export type PlatformMotionTraceV13 = readonly PlatformMotionTraceSegmentV13[];

/** Compose a real sub-step into its original frame without changing its path. */
export function appendPlatformMotionTraceV13(
  destination:PlatformMotionTraceSegmentV13[],
  trace:PlatformMotionTraceV13,
  startTime=0,
  timeScale=1,
):void {
  for(const segment of trace)destination.push({
    from:segment.from,to:segment.to,
    startTime:startTime+segment.startTime*timeScale,
    endTime:startTime+segment.endTime*timeScale,
  });
}

/** Apply an existing axis clamp to the path, retaining its contact time and
 * slide along the other axis. Used for world limits and witnessed route
 * blockers that already constrain the final body outside the native solver.
 */
export function clampPlatformMotionTraceV13(
  trace:PlatformMotionTraceV13,
  bounds:{ minX?:number; maxX?:number; minY?:number; maxY?:number },
):PlatformMotionTraceSegmentV13[] {
  const {minX=-Infinity,maxX=Infinity,minY=-Infinity,maxY=Infinity}=bounds;
  const result:PlatformMotionTraceSegmentV13[]=[];
  for(const segment of trace){
    const dx=segment.to.x-segment.from.x,dy=segment.to.y-segment.from.y;
    const cuts=[0,1];
    for(const [from,delta,bound] of [
      [segment.from.x,dx,minX],[segment.from.x,dx,maxX],
      [segment.from.y,dy,minY],[segment.from.y,dy,maxY],
    ]){
      if(delta===0||!Number.isFinite(bound))continue;
      const time=(bound-from)/delta;
      if(time>0&&time<1)cuts.push(time);
    }
    const ordered=[...new Set(cuts)].sort((a,b)=>a-b);
    const position=(time:number)=>({
      x:Math.max(minX,Math.min(maxX,segment.from.x+dx*time)),
      y:Math.max(minY,Math.min(maxY,segment.from.y+dy*time)),
    });
    const duration=segment.endTime-segment.startTime;
    for(let i=1;i<ordered.length;i++)result.push({
      from:position(ordered[i-1]),to:position(ordered[i]),
      startTime:segment.startTime+duration*ordered[i-1],
      endTime:segment.startTime+duration*ordered[i],
    });
  }
  return result;
}
