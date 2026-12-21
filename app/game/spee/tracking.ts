import type { SpeeState } from './simulation';
import { hash, ledge, type TerrainModel } from './terrainModel.ts';
import { weather } from './weather.ts';

export type Clue = Readonly<{x:number; y:number; z:number; name:string; detail:string}>;

const habitat = {
  forest: ['l’humus', 'Fougères couchées'],
  wetland: ['la vase', 'Roseaux ployés'],
  grass: ['la terre', 'Herbes couchées'],
  mountain: ['la poussière', 'Touffe arrachée'],
  desert: ['le sable', 'Brins secs cassés'],
  ice: ['la neige', 'Tiges sèches brisées'],
};
const cache = new WeakMap<TerrainModel, readonly Clue[]>();
const empty: readonly Clue[] = Object.freeze([]);

// Reconstruct the grazer's approach before its grazing loop. Integrate
// backwards from its initial position and heading, keeping west of the log
// and the shelter. Each contact must have support on the collision surface.
function approach(m:TerrainModel,clearance:number):readonly Clue[] {
  let {x,z} = m.animal(0);
  const next = m.animal(.05);
  let heading = Math.atan2(next.x-x,next.z-z);
  const lane = ledge.x-ledge.width/2-clearance-.25*hash(0,0,m.seed);
  const [soil,plant] = habitat[m.site.biome];
  const signs = [
    ['Piste fraîche', 'Les bords sont encore nets. Le passage semble récent. Cherche un mouvement dans la clairière.'],
    [plant, 'Les fibres sont pliées dans le même sens. Un animal a probablement continué vers le sud.'],
    ['Empreinte', 'Trois doigts se dessinent dans '+soil+'. La marque est érodée. Suis le bord ouest du tronc.'],
  ];
  const points: Clue[] = [];
  for (let stride=1; stride<=60; stride++) {
    const length = .54 + .08*hash(stride,1,m.seed);
    const side = lane + .32*Math.max(0,ledge.z+8-z);
    const target = Math.atan2(x-side,3.8) + .28*(hash(stride,2,m.seed)-.5);
    heading += (target-heading)*.24;
    x -= Math.sin(heading)*length;
    z -= Math.cos(heading)*length;
    const y = m.height(x,z);
    if (y < m.seaLevel || m.blocked(x,z,y) || m.floor(x,z)!==y) return empty;
    if (stride%20===0) {
      const [name,detail] = signs[points.length];
      points.unshift(Object.freeze({x,y,z,name,detail}));
    }
  }
  return Object.freeze(points);
}

export function trail(m:TerrainModel):readonly Clue[] {
  if (m.osm || m.offworld) return empty;
  const cached = cache.get(m);
  if (cached) return cached;
  // A wide arc keeps the direct return to the ramp clear of the log. On
  // crowded terrain, retry closer to the centre of the clearing.
  let points = approach(m,4.45);
  if (!points.length) points = approach(m,3);
  cache.set(m,points);
  return points;
}

// Both sensor passes use the eyes of the scout, even with a third-person
// camera. Recognition needs a closer, steadier look than the visual cue.
export function visibleClue(s:SpeeState,m:TerrainModel,reading=false):Clue|undefined {
  if (s.phase!=='foot'||!s.tracker||!s.mask||s.thermal||s.observed||!s.charge||!s.supply) return;
  const clue=trail(m)[s.traces];
  if (!clue) return;
  const {x,y,z}=s.player;
  const dx=clue.x-x, dz=clue.z-z, dy=clue.y+.07-y-1.86;
  const distance=Math.hypot(dx,dy,dz);
  if (distance>=(reading?7:19)) return;
  const yaw=Math.atan2(dx,-dz)-s.yaw;
  if (Math.cos(yaw)<Math.cos(reading?.55:1.15)
    || Math.abs(Math.atan2(dy,Math.hypot(dx,dz))-s.pitch)>(reading?.42:1.05)) return;
  // Weaker contrast only affects distant cues. Already deposited traces
  // remain readable in every weather condition, including after a reload.
  if (distance>=13) {
    const w=weather(m.site,s.epoch+s.physical/86400);
    const wear=(2-s.traces)*.5+Math.min(1,s.time/240);
    if (distance>=19-wear-4*Math.max(w.precipitation,w.dust)) return;
  }
  if (m.visiblePoint({x,y:y+1.86,z},{...clue,y:clue.y+.07})) return clue;
}

export function readableClue(s:SpeeState,m:TerrainModel):boolean {
  return !s.vertical && !!visibleClue(s,m,true);
}
