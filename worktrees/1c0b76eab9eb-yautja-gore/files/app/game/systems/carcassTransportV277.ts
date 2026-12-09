export interface CarcassTransportPointV277 { x:number; y:number; }

/** A turn changes the wanted grip side, not the real corpse's position.
 * Six pixels per 60 Hz tick keeps a 76 px side transfer continuous, while
 * remaining faster than the hunter's ordinary walk with a carcass. */
export const CARCASS_TRANSPORT_SPEED_V277=360;

/** Move the real actor toward its carried anchor without overshoot or a second
 * simulation clock. The caller owns collision checks and passes time only on
 * the first transport synchronization of a simulation tick. Menu/repaint and
 * post-rite synchronization use zero, preserving the current physical anchor. */
export function stepCarcassTransportV277(body:CarcassTransportPointV277,
  target:CarcassTransportPointV277,delta:number):CarcassTransportPointV277 {
  const current={x:body.x,y:body.y};
  if(!Number.isFinite(delta)||delta<=0||![body.x,body.y,target.x,target.y].every(Number.isFinite))return current;
  const dx=target.x-body.x,dy=target.y-body.y,distance=Math.hypot(dx,dy);
  if(!Number.isFinite(distance)||distance===0)return current;
  const fraction=Math.min(1,CARCASS_TRANSPORT_SPEED_V277*Math.min(.1,delta)/distance);
  return {x:body.x+dx*fraction,y:body.y+dy*fraction};
}
