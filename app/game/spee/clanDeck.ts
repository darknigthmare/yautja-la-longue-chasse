import {inVivarium,vivarium,vivariumObstacle} from './vivariumPlan';
import data from './data/clanDeck.json';

/** The clan ship aft of the hangar, in the metres of the hangar itself: bow towards -z, port towards -x.
 * One corridor leads to the round trophy room; the bridge opens to port, the great hall lies astern. */
export const clanDeck = data;
export type ClanRoom = 'vivarium' | 'spine' | 'trophies' | 'west' | 'bridge' | 'south' | 'hall' | 'passage' | 'forge' | 'hold' | 'quarters' | 'medical' | 'archives' | 'armory' | 'engine' | 'lock' | 'caisson';
const {gate, spine, trophies, west, bridge, south, service, plant, hall, body} = data;
const between = (v: number, a: number, b: number) => v >= a && v <= b;

/** Which space holds this point, walls included in none. */
export function clanRoom(x: number, z: number, r = 0): ClanRoom | null {
  if (inVivarium(x,z,r)) return 'vivarium';
  if (Math.hypot(x - trophies.x, z - trophies.z) <= trophies.radius - r ||
    between(x, trophies.alcove.from, trophies.alcove.to - r) && Math.abs(z - trophies.z) <= trophies.alcove.half - r) return 'trophies';
  if (Math.hypot(x - hall.x, z - hall.z) <= hall.radius - r) return 'hall';
  if (between(z, spine.from, spine.to) && Math.abs(x) <= (z < 21.4 ? gate.half : spine.half) - r) return 'spine';
  if (between(z, south.from, south.to) && Math.abs(x) <= south.half - r) return 'south';
  const side=Math.abs(x);
  const passage=Math.abs(z-service.z)<=service.half-r;
  if (side >= 1 && side <= service.entrance+r && passage) return 'passage';
  if (between(z,service.front,service.back)&&!passage&&Math.abs(side-service.end)<r+plant.seal)return null;
  if (side >= service.entrance+r && side <= service.end-r && between(z,service.front+r,service.back-r)) {
    if(Math.abs(side-service.partition)<r+.1&&!passage)return null;
    return side<service.partition?(x<0?'medical':'forge'):(x<0?'quarters':'hold');
  }
  if (side>service.end-r && side<=plant.end-r && between(z,service.front+r,service.back-r)){
    if(!passage&&[service.end,plant.divider,...(x>0?[plant.outer]:[])].some(a=>Math.abs(side-a)<r+plant.seal))return null;
    if(x<0)return side<plant.divider?'armory':'archives';
    return x<plant.divider?'engine':x<plant.outer?'lock':'caisson';
  }
  if (between(x, west.from, west.to) && Math.abs(z - west.z) <= west.half - r) return 'west';
  if (between(x, bridge.from + r, bridge.to) && Math.abs(z - bridge.z) <= bridge.half - r) return 'bridge';
  return null;
}
export const clanPillars = Array.from({length: trophies.pillars.count}, (_, i) => {
  const a = trophies.pillars.turn + i * 2 * Math.PI / trophies.pillars.count;
  return {x: trophies.x + trophies.pillars.ring * Math.sin(a), z: trophies.z + trophies.pillars.ring * Math.cos(a), r: trophies.pillars.radius};
});
const obstacles = [...clanPillars, {...bridge.table, r: bridge.table.radius},
  ...bridge.seats.map(([x, z]) => ({x, z, r: .62})), ...hall.bones.map(([x, z, r]) => ({x, z, r}))];

export const benches = [
  {room:'medical',x:-10.3,z:58.65,w:3.4,d:1.75},{room:'forge',x:10.3,z:58.65,w:3.4,d:1.75},
  {room:'hold',x:16.9,z:58.65,w:4.2,d:1.9},{room:'quarters',x:-16.9,z:58.65,w:4.2,d:1.9},
] as const;
export const fixtures=[
  {room:'armory',x:-23.9,z:58.7,w:4.7,d:1.55},{room:'archives',x:-32,z:58.8,w:5.4,d:2},
  {room:'engine',x:23.9,z:59,w:4.4,d:2.55},{room:'caisson',x:34.2,z:58.8,w:2.35,d:1.96},
] as const;
export const serviceNames = {vivarium:'Vivier',medical:'Infirmerie', forge:'Forge', hold:'Soute', quarters:'Quartiers',armory:'Armurerie',archives:'Archives',engine:'Machines',lock:'Sas',caisson:'Caisson extérieur'} as const;
export type Hatch={pressure:number;cycle:'vent'|'fill'|null};
export function openHatch(h:Hatch|undefined,outer:boolean){
  if(!h)return !outer;
  return !h.cycle&&h.pressure===(outer?0:1);
}
export function sealed(x:number,z:number,r:number,h?:Hatch,underway=false){
  if(underway&&z<gate.z+r+.25)return true;
  if(x<=service.end||z<service.front-r||z>service.back+r)return false;
  return Math.abs(x-plant.divider)<r+plant.seal&&!openHatch(h,false)||
    Math.abs(x-plant.outer)<r+plant.seal&&!openHatch(h,true);
}
const furniture=[...benches,...fixtures];
/** Aft of the hangar, everything that is not a room is hull. */
export function clanBlocked(x: number, z: number, r = body,h?:Hatch,underway=false) {
  const room=clanRoom(x,z,r);
  if(room==='vivarium')return vivariumObstacle(x,z,r);
  return !room||sealed(x,z,r,h,underway)||
    furniture.some(b=>Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r) || obstacles.some(o => Math.hypot(x - o.x, z - o.z) < o.r + r);
}
/** Height free above the deck, for the camera. */
export function clanRoof(x: number, z: number) {
  switch (clanRoom(x, z)) {
    case 'vivarium':return x<vivarium.left?3.5:vivarium.height-.5;
    case 'archives':case 'armory':case 'engine':case 'lock':case 'caisson':
    case 'medical': case 'forge': case 'hold': case 'quarters': return service.high-.4;
    case 'trophies': return trophies.high - 1.7;
    case 'hall': return hall.high - 3;
    case 'bridge': return bridge.high - 1.4;
    default: return z < 21.4 ? gate.high : spine.high - .3;
  }
}
/** The gate slides aside for whoever walks up to it. 0 shut, 1 open. */
export const gateOpening = (p: {x: number; z: number}) =>
  Math.min(1, Math.max(0, (gate.opens - Math.hypot(p.x, p.z - gate.z)) / 1.6));
/** At the navigation table, within reach of its light. */
export const atClanTable = (p: {x: number; z: number}) => Math.hypot(p.x - bridge.table.x, p.z - bridge.table.z) < bridge.table.reach;
/** The three doors of light at the far end of the great hall; the middle one leads to the war party. */
export const clanDoor = (p: {x: number; z: number}) => hall.doors.findIndex(a => Math.hypot(p.x - hall.x - (hall.radius - 1) * Math.sin(a), p.z - hall.z - (hall.radius - 1) * Math.cos(a)) < 5);
/** One side door of the great hall leads down to the reserves, the other to the arena. */
export const atReserveDoor = (p: {x: number; z: number}) => clanDoor(p) === 0;
export const atArenaDoor = (p: {x: number; z: number}) => clanDoor(p) === 2;
export const atWarDoor = (p: {x: number; z: number}) => clanDoor(p) === 1;
export function clanPlace(p: {x: number; z: number}) {
  const room = p.z > 21 ? clanRoom(p.x, p.z) : null;
  if (room && room in serviceNames) return serviceNames[room as keyof typeof serviceNames];
  return room === 'trophies' ? trophies.name : room === 'bridge' ? bridge.name : room === 'hall' ? hall.name : room ? 'Coursive' : null;
}
