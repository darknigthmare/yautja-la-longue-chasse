import {shouldFadeHomeworldBuilding,type HomeworldBuildingModule,type HomeworldVec2} from './homeworldCity';
import {HOMEWORLD_GEOMETRY_V64} from './homeworldGeometryV64';
import {homeworldLevelV77,type HomeworldLevelV77,type HomeworldTransitV77} from './homeworldWorldV77';

/** Test the native facade against the actor's current physical projection.
 * A passenger between floors has no single facade plane: express that same
 * projected foot in each painted building's own coordinates before applying
 * the existing depth and native-alpha predicate. Floors and collision stay
 * untouched. Ordinary walking retains its original same-level behavior. */
export function homeworldBuildingOccludesActorV82(
 building:HomeworldBuildingModule&{readonly levelId:HomeworldLevelV77},
 actor:HomeworldVec2,levelId:HomeworldLevelV77,elevation:number,transit:HomeworldTransitV77|null,
):boolean{
 if(!transit)return building.levelId===levelId&&shouldFadeHomeworldBuilding(building,actor);
 if(!Number.isFinite(elevation))return false;
 const virtualActor={
  x:actor.x,
  y:actor.y+(homeworldLevelV77(building.levelId).elevation-elevation)/HOMEWORLD_GEOMETRY_V64.depthScale,
 };
 return shouldFadeHomeworldBuilding(building,virtualActor);
}
