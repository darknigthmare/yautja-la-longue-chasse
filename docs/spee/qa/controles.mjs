// Contrôles de préparation hors jeu. Exécuter depuis la racine du dépôt historique.
import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {registerHooks} from 'node:module'

const moduleURL = name => pathToFileURL('app/game/' + name + '.ts').href
const json = name => JSON.parse(readFileSync('app/game/data/' + name + '.json', 'utf8'))
const atlas = json('islesArchipelagoV1')
const living = json('islesLivingWorldV1')
const rules = json('islesSouterrainsV2')
const S = await import(moduleURL('isles/islesSouterrainsV2'))
const G = await import(moduleURL('isles/islesTerrainGeologyV1'))
const W = await import(moduleURL('isles/islesWeatherV1'))
const C = await import(moduleURL('systems/planetaryClockV1'))
const B = await import(moduleURL('systems/shipBoardingContinuityV12'))
const K = await import(moduleURL('systems/shipEscapeCloakV14'))
// Le jeu omet l’extension de cette dépendance. Pour Node, résoudre ce seul import vers le module déjà chargé.
const orbitURL = moduleURL('systems/planetaryOrbitV1')
const hook = registerHooks({
  resolve(specifier, context, next) {
    if (context.parentURL === orbitURL && specifier === './planetaryClockV1') {
      return next(moduleURL('systems/planetaryClockV1'), context)
    }
    return next(specifier, context)
  }
})
const O = await import(orbitURL)
hook.deregister()

const zones = [...atlas.islands,atlas.chain,...atlas.islets].flatMap(land=>land.zones ?? [])
const centre = S.islesSouterrainZoneCentresV2(atlas)
const nets = S.islesSouterrainsBuildV2(rules,atlas)
const near = (x,y) => assert.ok(Math.abs(x-y) < 1e-8, x + ' ≠ ' + y)

test('Échelle et centres des 102 zones, îlots compris', () => {
  assert.equal(atlas.scale,4)
  assert.equal(atlas.tileMeters,2)
  assert.deepEqual(atlas.sizeKm.map(km=>Math.round(km*atlas.scale*1000/atlas.tileMeters)),[24000,24600])
  assert.equal(zones.length,102)
  assert.equal(new Set(zones.map(z=>z.id)).size,102)
  for(const z of zones){
    const c = centre(z.id)
    near(c.x,4000*z.at[0])
    near(c.z,4000*z.at[1])
    assert.ok(c.x>=0 && c.x<=48000 && c.z>=0 && c.z<=49200)
  }
  near(centre('9.1').x,32052)
  near(centre('9.1').z,43216)
})
test('Les polygones principaux gardent leur échelle et leurs deux axes', () => {
  const lands=G.islesTerrainLandsV1(atlas)
  assert.equal(lands.length,22)
  for(const src of atlas.islands){
    const land=lands.find(l=>l.id===src.id)
    assert.equal(land.polygons[0].length,src.outline.length)
    src.outline.forEach(([x,z],i)=>{
      near(land.polygons[0][i][0],x*4000)
      near(land.polygons[0][i][1],z*4000)
    })
  }
})
test('La graine 20261128 reproduit 33 réseaux souterrains de 8 types', () => {
  assert.equal(atlas.seed,20261128)
  assert.deepEqual(nets,S.islesSouterrainsBuildV2(rules,atlas,20261128))
  assert.equal(nets.length,33)
  assert.equal(new Set(nets.map(n=>n.id)).size,33)
  assert.equal(new Set(nets.map(n=>n.kind)).size,8)
  assert.equal(nets.flatMap(n=>n.nodes).length,297)
  assert.equal(nets.flatMap(n=>n.edges).length,269)
  assert.deepEqual(['verdant','calder','shallows','ember'].map(i=>nets.filter(n=>n.island===i).length),[1,7,0,1])
  const v=nets.find(n=>n.id==='verdant-karst-1')
  assert.deepEqual([v.nodes.length,v.edges.length],[11,10])
})
test('Chaque réseau est connexe à sec et les accès restent hors de l’eau', () => {
  for(const n of nets){
    const ids = new Set(n.nodes.map(node=>node.id))
    assert.equal(ids.size,n.nodes.length)
    assert.deepEqual(S.islesSouterrainReachV2(n,n.nodes[0].id),ids)
    for(const edge of n.edges) assert.ok(ids.has(edge.from)&&ids.has(edge.to)&&edge.meters>0)
    for(const weather of Object.keys(living.weatherTypes)){
      const flood=S.islesSouterrainFloodV2(rules,n,weather)
      for(const node of n.nodes.filter(x=>x.role==='acces')) assert.equal(flood.water[node.id],0)
      for(const id of flood.blocked) assert.ok(ids.has(id)&&!flood.swim.includes(id))
    }
  }
})
test('Les prévisions concordent avec 24 blocs de trois heures pour chacun des 12 climats', () => {
  const climates=Object.keys(living.weatherRules.climates)
  assert.equal(climates.length,12)
  assert.equal(living.weatherRules.blockHours,3)
  for(const climate of climates){
    const serie=W.islesWeatherForecastV1(living,climate,0,atlas.seed,24)
    assert.equal(serie.length,24)
    serie.forEach(({type,startHours},i)=>{
      assert.equal(startHours,(i+1)*3)
      const now=W.islesWeatherAtV1(living,climate,startHours,atlas.seed)
      assert.equal(now.type,type)
      assert.equal(now.nextChangeHours,startHours+3)
      assert.deepEqual(now,W.islesWeatherAtV1(living,climate,startHours,atlas.seed))
      for(const key of W.ISLES_WEATHER_EFFECTS_V1) assert.ok(Number.isFinite(now[key]))
    })
  }
})
test('Horloge active, perte de visibilité, interruption et lecture par le bon propriétaire', () => {
  const owner='fixture-A'
  let run=C.createPlanetaryClockRunnerV1(C.createPlanetaryClockV1(owner))
  const tick=(t,visible=true)=>{run=C.stepPlanetaryClockV1(run,t,{active:true,paused:false,visible})}
  tick(0)
  tick(250)
  tick(500,false)
  tick(1000)
  tick(9000)
  tick(9250)
  assert.equal(run.clock.elapsedGameMs,500)
  const saved=JSON.parse(JSON.stringify(run.clock))
  assert.equal(C.readPlanetaryClockV1(saved,'fixture-B'),null)
  assert.deepEqual(C.readPlanetaryClockV1(saved,owner),run.clock)
  assert.equal(C.readPlanetaryClockV1({...saved,elapsedGameMs:-1},owner),null)
})
test('Orbites en unités de carte, satellite avant le parent et projection absolue', () => {
  const planet={id:'p',orbit:{radius:0.5,angleDegrees:0,inclinationDegrees:0},orbitalMotion:{
    periodGameMs:1000,dayLengthGameMs:100,direction:1,dayPhaseDegrees:0,seasonPhaseDegrees:0,axialTiltDegrees:23}}
  const moon={...planet,id:'s',orbitalMotion:{...planet.orbitalMotion,periodGameMs:125,parentBodyId:'p',satelliteRadius:0.1}}
  const raw=[moon,planet]
  const at=O.projectPlanetarySystemV1(raw,250)
  near(at[1].position.x,40)
  near(at[1].position.y,65.5)
  assert.deepEqual(at[0].orbitCenter,at[1].position)
  assert.equal(at[0].seasonPhase,at[1].seasonPhase)
  assert.deepEqual(O.projectPlanetarySystemV1(at,750),O.projectPlanetarySystemV1(raw,750))
  assert.throws(()=>O.projectPlanetarySystemV1([moon]),RangeError)
  assert.throws(()=>O.projectPlanetarySystemV1([planet,planet]),RangeError)
  assert.throws(()=>O.projectPlanetarySystemV1([moon,{...moon,id:'p'}]),RangeError)
})
test('Retour de mission, portes filtrées, état du chasseur et refus des champs étrangers', () => {
  const plan={doorways:Array.from({length:5},()=>({locked:true}))}
  const terrain=[0,4].map(i=>({id:'sh5-sealed-'+i,kind:'sealed-door'}))
  const snapshot=B.snapshotBoardingTerrainV12({'sh5-sealed-0':1,'sh5-sealed-4':6,'sh5-sealed-3':3,unknown:1},
    {healthRatio:.8,staminaRatio:.5,energyRatio:.2,cloaked:true})
  const read=(mode,value=snapshot)=>B.boardingTerrainContinuityV12(plan,terrain,mode,value)
  const back=read('intact')
  assert.deepEqual(back.openedGateIds,['escape-gate-0','escape-gate-4'])
  assert.deepEqual([back.hunterHealthPercent,back.hunterStaminaPercent,back.hunterEnergyPercent,back.hunterCloaked],[80,50,20,true])
  assert.deepEqual(read('sabotage').openedGateIds,['escape-gate-0'])
  assert.deepEqual(read('intact',{...snapshot,reward:1}).openedGateIds,[])
})
test('Camouflage de l’évacuation, pression maintenue et décharge en sprint', () => {
  const step=K.stepShipEscapeCloakV14
  const on=step(K.createShipEscapeCloakV14(10),true,.05,false)
  assert.equal(on.event,'activated')
  const hold=step(on.state,true,.05,true)
  assert.equal(hold.event,null)
  near(hold.state.cloakChargeV14,8.2)
  let state=hold.state
  for(const i of Array.from({length:8}).keys()) state=step(state,true,.05,true).state
  assert.equal(state.cloakedV14,false)
  assert.equal(state.cloakChargeV14,0)
  near(step(state,false,.05,false).state.cloakChargeV14,.45)
})
