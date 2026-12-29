import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';

/** Use the current game and catalogue. Only the first ground sample of
 * a geometry probe may be placed by a fixture. */
const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../../app/game/spee/',import.meta.url)),contents:`
    export * from './earthLedger';
    export * from './earthScenery';
    export * from './earthCast';
    export * from './earthShallows';
    export * from './EarthKit';
    export * from './EarthPursuit';
    export {EarthCamp} from './EarthCamp';
    export * from './earthDutySession';
    export * from './earthTraverse';
    export * from './earthPath';
    export * from './earthContact';
    export * from './earthRecon';
    export * from './earthRegister';
    export * from './earthOrders';
    export {floodFor} from './earthFlood';
    export {stepFlight,flightAction,newFlight,flightFrame,isPlanetFlight} from './planetFlight';
    export {surfacePoint} from './planetSurface';
    export {inverseGeo,advanceGeo} from './planetGeodesy';
    export * from '../systems/earthFieldContracts';
    export * from '../systems/earthFieldHunts';
    export {earthPackRecall,earthPackInteraction,earthPackAtHome} from '../systems/earthPackOuting';
    export {earthTargetReading} from '../systems/earthTargetMarks';
    export {earthArgosRemainingGear} from '../systems/earthArgosEscape';
    export {createSpeeState,pilotSpace,step,isSpeeState,missionJD,neutral} from './simulation';
    export {starTarget,starCommand,zenithJump,starLanding} from './starflight';
    export {departSystem,navigate} from './navigation';
    export {exoCommand,exoLook,validExo,stepExo} from './exoSurface';
    export {makeTerrain} from './exoTerrain';
    export {migrateSpeeState,createSpeeStore} from './storage';
    export {fieldAtlas,fieldX} from './fieldAtlas';
    export {grasp,validPerch,findGrip,letGo} from './fieldTraversal';
    export {deckBelow,courseX,shoreHeight} from './fieldLanes';
    export {ExoLeapSession} from './exoLeapSession';
    export {enlist,activeTrail,trailCue,trailBerth,trailGesture,standDown} from './trailHost';
    export {trailPlan,trailWorlds,intersectsDeck} from './trailPlan';
    export {deployed,stage} from './trailState';
    export {trailAim,trailHand,trailTurn} from './trailSession';
    export {trailWeather,hazardBand} from './trailGround';
    export {breach} from './trailBreach';
    export {advance} from './trailFight';
    export {distance,towards} from './fieldActors';
    export {trailTotals,trailStanding} from './trailRewards';
    export {ArsenalSession} from './exoArsenal';
    export {ExoHuntSession} from './exoHuntSession';
    export {apron} from './trailExtract';
    export {MISSION_BY_ID} from '../data';
    export {skimmerProof,validMotors,resolveMotor,SKIMMER,SLED} from './motorLedger';
    export {travelBook,clanMarks} from './regionalTravels';
    export {exchanges,departures} from './forgeFleet';
    export {motorDesk} from './convoy';
    export {createMobilityLedger} from '../systems/mobility/garageLedger';
    export {mobilityCourseLayout,mobilityCoursePassed,createMobilityCourse,stepMobilityCourse} from '../systems/mobility/course';
    export {rangeTo,wrap} from './bodyFrame';
    export {PLANETARY_DESTINATIONS_V1,planetaryDestinationV1} from '../systems/planetaryDestinationsV1';
  `},bundle:true,format:'esm',platform:'node',write:false,footer:{js:'//# sourceURL=spee-missions.mjs'},
});
export const game=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
const {createSpeeState,pilotSpace,step,isSpeeState,missionJD,neutral,starTarget,starCommand,zenithJump,starLanding,
  departSystem,navigate,exoCommand,fieldAtlas,wrap,rangeTo,makeTerrain,PLANETARY_DESTINATIONS_V1,planetaryDestinationV1}=game;
export const idle=neutral(),copy=v=>JSON.parse(JSON.stringify(v));
export const missions=PLANETARY_DESTINATIONS_V1.filter(d=>d.missionId);
export function orbit(body){
  const d=planetaryDestinationV1(body),s=createSpeeState();
  assert.ok(pilotSpace(s,'carrier',{lat:23,lon:123}));
  const l=s.space;
  assert.ok(departSystem(l,d.systemId,missionJD(s),s.physical));
  const f=l.interstellar;
  navigate(l,idle,f.leg.duration,missionJD(s));
  if(f.target!==d.bodyId){
    assert.ok(starTarget(f,d.bodyId));assert.ok(starCommand(f,'jump'),f.warning);
    navigate(l,idle,f.leg.duration,missionJD(s));
  }
  assert.ok(isSpeeState(copy(s)));return s;
}
export function approach(s){
  const l=s.space,f=l.interstellar,b=starLanding(f),site=fieldAtlas(b).sites[0],parking=site.parking();
  assert.ok(zenithJump(f,parking,parking.heading),f.warning);
  navigate(l,idle,f.leg.duration+.3,missionJD(s));
  assert.ok(isSpeeState(copy(s)));
  assert.ok(exoCommand(l,'land'));
  const e=l.exo;
  assert.ok(rangeTo(e,parking,site.radius).distance<.001);
  for(let i=0;i<1000&&e.phase==='approach';i++)step(s,idle);
  assert.ok(exoCommand(l,'interact'),f.warning);
  assert.ok(exoCommand(l,'interact'));
  const terrain=makeTerrain(b,l.exoDigs,f.systemId,l.exoGalleries);
  function at(x,z,face=0){
    delete e.perch;
    Object.assign(e,site.point(x,z));e.floor=terrain.footing(e);e.heading=wrap(site.origin.heading+face);
    e.pitch=0;e.motion=0;
  }
  return {s,l,f,b,site,e,at,terrain,loc:()=>site.local(e)};
}
