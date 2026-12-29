import type {Lineage, People} from './exoLineages';
import type {ReserveHues} from './exoStone';
import type {ReserveWork} from './exoReserve';

/** Geometry only. Neither WebGL resources nor the saved expedition leave the
 * render thread. Terrain heights for stands are sampled on the parent chart. */
export type MeshDraft =
  | {kind:'work';work:ReserveWork;hues:ReserveHues;seed:number;path?:number[][];levels?:[number,number,number][]}
  | {kind:'tree';form:number;slim:number;hues:ReserveHues}
  | {kind:'crowd';form:number}
  | {kind:'home';people:People}
  | {kind:'life';lineage:Lineage};

export type MeshRequest={draft:MeshDraft;detail:number};
export type MeshBuffers={
  attributes:{name:string;data:Float32Array;stride:number}[];
  index:Uint16Array|Uint32Array;
};
