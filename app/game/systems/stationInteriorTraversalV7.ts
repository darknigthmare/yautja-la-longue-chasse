import type { StationRoomV6, StationRoomSpecV6 } from "./spaceStationPortV6";

/**
 * Room-local walking in a station, separate from the saved V159 room graph.
 * Positions never authorize ownership, purchases or access to another station.
 * The authoritative room transition still goes through station-move in V159.
 *
 * World coordinates are pixels in a 720×400 floor plane (2.5D projection).
 */
export const STATION_INTERIOR_BOUNDS_V7 = Object.freeze({
  left: 42, right: 678, back: 152, front: 368,
  speed: 190, avatarRadius: 17, doorRadius: 58,
});
export interface StationWalkPointV7 { x: number; y: number }
export interface StationDoorV7 {
  target: StationRoomV6;
  label: string;
  x: number;
  y: number;
  side: "left" | "right" | "back" | "front";
}
export interface StationObstacleV7 {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  type: "console" | "crate" | "seat" | "reactor" | "trophy" | "medbay";
}
export const stationWalkSpawnV7 = (): StationWalkPointV7 => ({ x: 360, y: 331 });

const slots: readonly Pick<StationDoorV7, "side" | "x" | "y">[] = [
  { side: "left", x: 53, y: 264 },
  { side: "right", x: 666, y: 264 },
  { side: "back", x: 360, y: 168 },
  { side: "front", x: 360, y: 355 },
];
export function stationRoomDoorsV7(
  room: StationRoomSpecV6,
  all: readonly StationRoomSpecV6[],
): StationDoorV7[] {
  return room.links.slice(0, 4).flatMap((target, i) => {
    const other = all.find(item => item.id === target);
    return other ? [{ ...slots[i], target, label: other.label }] : [];
  });
}
export function stationRoomObstaclesV7(roomId: StationRoomV6): StationObstacleV7[] {
  const common = [
    { id: "left-rack", x: 115, y: 218, width: 76, height: 45, type: "crate" as const },
    { id: "right-rack", x: 534, y: 221, width: 74, height: 43, type: "crate" as const },
  ];
  switch (roomId) {
    case "market":
      return [...common, { id: "vendor-desk", x: 292, y: 187, width: 138, height: 54, type: "console" }];
    case "archive":
      return [...common, { id: "archive-console", x: 309, y: 190, width: 105, height: 45, type: "console" }];
    case "engineering":
      return [...common, { id: "reactor", x: 306, y: 195, width: 108, height: 62, type: "reactor" }];
    case "sanctuary":
      return [...common, { id: "viewing-platform", x: 294, y: 195, width: 140, height: 48, type: "trophy" }];
    case "observatory":
      return [...common, { id: "optics", x: 311, y: 191, width: 103, height: 45, type: "console" }];
    case "beacon":
      return [...common, { id: "signal-transmitter", x: 300, y: 191, width: 120, height: 57, type: "reactor" }];
    default: return common;
  }
}
const clamp=(n:number,a:number,b:number)=>Math.min(b,Math.max(a,n));
export function stationWalkNearV7(a: StationWalkPointV7, b: StationWalkPointV7, radius: number = STATION_INTERIOR_BOUNDS_V7.doorRadius) {
  return Number.isFinite(a.x) && Number.isFinite(a.y) && Number.isFinite(b.x) && Number.isFinite(b.y) &&
    Math.hypot(a.x-b.x,(a.y-b.y)*1.13) <= radius;
}
function freeAtV7(point:StationWalkPointV7, obstacles:readonly StationObstacleV7[]):boolean {
  const r=STATION_INTERIOR_BOUNDS_V7.avatarRadius;
  return obstacles.every(obstacle =>
    point.x+r<=obstacle.x || point.x-r>=obstacle.x+obstacle.width ||
    point.y+r<=obstacle.y || point.y-r>=obstacle.y+obstacle.height);
}
/**
 * Collision-aware assisted walking, never instantaneous room travel. The
 * returned grid waypoints are walked through the same stationWalkStepV7
 * collision solver as keyboard/touch movement. Every exit still requires a
 * separate station-move action after reaching its doorway.
 */
export function stationWalkRouteV7(
  origin:StationWalkPointV7,
  destination:StationWalkPointV7,
  obstacles:readonly StationObstacleV7[],
):StationWalkPointV7[] {
  const b=STATION_INTERIOR_BOUNDS_V7;
  if(!Number.isFinite(origin.x)||!Number.isFinite(origin.y)||
      !Number.isFinite(destination.x)||!Number.isFinite(destination.y))
    return [];
  const pitch=18;
  const nx=Math.floor((b.right-b.left)/pitch)+1;
  const ny=Math.floor((b.front-b.back)/pitch)+1;
  const at=(i:number,j:number):StationWalkPointV7=>({
    x:Math.min(b.right,b.left+i*pitch),
    y:Math.min(b.front,b.back+j*pitch),
  });
  const id=(i:number,j:number)=>j*nx+i;
  const grid:({point:StationWalkPointV7;i:number;j:number})[]=[];
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const point=at(i,j);
    if(freeAtV7(point,obstacles))grid.push({point,i,j});
  }
  grid.sort((a,b)=>
    Math.hypot(a.point.x-origin.x,a.point.y-origin.y)-
    Math.hypot(b.point.x-origin.x,b.point.y-origin.y));
  const initial=grid[0];
  if(!initial)return [];
  const cells=new Map<number,{point:StationWalkPointV7;i:number;j:number}>(
    grid.map(cell=>[id(cell.i,cell.j),cell] as const),
  );
  const first=id(initial.i,initial.j);
  const queue=[first];
  const previous=new Map<number,number|null>([[first,null]]);
  const directions=[[1,0],[-1,0],[0,1],[0,-1]];
  let exit:number|null=null;
  for(let cursor=0;cursor<queue.length&&cursor<nx*ny;cursor++){
    const key=queue[cursor];
    const cell=cells.get(key);
    if(!cell)continue;
    if(stationWalkNearV7(cell.point,destination,42)){
      exit=key;break;
    }
    for(const [di,dj] of directions){
      const i=cell.i+di,j=cell.j+dj;
      if(i<0||i>=nx||j<0||j>=ny)continue;
      const next=id(i,j);
      if(previous.has(next)||!cells.has(next))continue;
      previous.set(next,key);
      queue.push(next);
    }
  }
  if(exit===null)return [];
  const path:StationWalkPointV7[]=[];
  let node:number|null=exit;
  while(node!==null){
    const cell=cells.get(node);
    if(!cell)return [];
    path.push(cell.point);
    node=previous.get(node)??null;
  }
  path.reverse();
  // Avoid oscillating towards a nearly identical first grid cell.
  if(path.length&&Math.hypot(path[0].x-origin.x,path[0].y-origin.y)<8)path.shift();
  return path;
}

export function stationWalkStepV7(
  point:StationWalkPointV7, direction:StationWalkPointV7,
  seconds:number, obstacles:readonly StationObstacleV7[],
):StationWalkPointV7 {
  const bounds=STATION_INTERIOR_BOUNDS_V7;
  if(!Number.isFinite(point.x)||!Number.isFinite(point.y)||
      !Number.isFinite(direction.x)||!Number.isFinite(direction.y)||
      !Number.isFinite(seconds)||seconds<0)return stationWalkSpawnV7();
  const len=Math.hypot(direction.x,direction.y);
  if(len<0.0001||seconds===0)return {...point};
  const distance=bounds.speed*Math.min(0.08,seconds);
  const vx=(direction.x/Math.max(1,len))*distance;
  const vy=(direction.y/Math.max(1,len))*distance;
  const x=clamp(point.x+vx,bounds.left,bounds.right);
  const y=clamp(point.y+vy,bounds.back,bounds.front);
  const diagonal={x,y};
  if(freeAtV7(diagonal,obstacles))return diagonal;
  const xOnly={x,y:point.y};
  if(freeAtV7(xOnly,obstacles))return xOnly;
  const yOnly={x:point.x,y};
  if(freeAtV7(yOnly,obstacles))return yOnly;
  return {...point};
}
export function stationWalkCanEnterV7(room:StationRoomSpecV6, target:StationRoomV6,
  point:StationWalkPointV7, all:readonly StationRoomSpecV6[]):boolean {
  if(!room.links.includes(target))return false;
  const door=stationRoomDoorsV7(room,all).find(candidate=>candidate.target===target);
  return !!door && stationWalkNearV7(point,door);
}
