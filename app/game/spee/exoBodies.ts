import type {BufferGeometry} from 'three';
import type {Lineage} from './exoLineages';
import {beastBody} from './exoBeasts';
import {peopleBody} from './exoPeoples';
import {plantBody} from './exoPlants';
import {snareBody} from './exoSnareBodies';

/** One mesh for one lineage. `detail` 1 near the eye, less further away. */
export function lineageBody(l: Lineage, detail = 1): BufferGeometry {
  switch (l.kingdom) {
    case 'beast': return beastBody(l, detail);
    case 'people': return peopleBody(l, detail);
    case 'plant': return plantBody(l, detail);
    default: return snareBody(l, detail);
  }
}
