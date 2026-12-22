import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceGeo, inverseGeo } from '../app/game/spee/planetGeodesy.ts';
import { surfacePoint } from '../app/game/spee/planetSurface.ts';
import { surveyPad } from '../app/game/spee/planetSurvey.ts';
import {
  flightAction, flightInfo, isPlanetFlight, landingPad, newFlight, setFlightTarget, stepFlight,
} from '../app/game/spee/planetFlight.ts';

const idle={forward:0,right:0,lift:0,yaw:0,pitch:0,sprint:false};
const delta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
function approach(origin,heading) {
  const s=newFlight(origin,2460800);
  s.heading=heading;
  s.fast=3;
  const before=structuredClone(s);
  const fix=surveyPad(s,heading);
  assert.deepEqual(s,before);
  assert.deepEqual(fix,surveyPad(origin,heading));
  assert.ok(fix&&fix.distance>0&&fix.distance<=250000);
  const surface=surfacePoint(fix.lat,fix.lon);
  assert.ok(!surface.wet&&surface.shore>=85);
  assert.deepEqual(fix.pad,landingPad(fix));
  assert.equal(fix.pad.block,null);
  const path=inverseGeo(origin,fix);
  assert.ok(Math.abs(path.metres-fix.distance)<.001);
  const arrival=advanceGeo(origin,path.heading,path.metres);
  assert.ok(Math.abs(delta(arrival.heading,fix.heading))<1e-8);

  // Follow the same WGS84 guidance and gradual yaw as the player, with no
  // snap to the proposed position or assumption of a completed turn.
  setFlightTarget(s,fix);
  assert.equal(s.lat,origin.lat);
  assert.equal(s.lon,origin.lon);
  for(let i=0;i<1800&&s.auto;i++) stepFlight(s,idle,1/60);
  assert.ok(!s.auto&&isPlanetFlight(s));
  assert.ok(inverseGeo(s,fix).metres<.001);
  assert.ok(flightInfo(s).enabled);
  const nose=s.heading;
  flightAction(s,'interact');
  for(let i=0;i<2400&&!s.onFoot;i++) stepFlight(s,idle,1/60);
  assert.ok(s.onFoot&&isPlanetFlight(s));
  assert.ok(inverseGeo(s.ship,fix).metres<.001);
  return {fix,nose,shore:surface.shore};
}

for(const [name,lat,lon] of [['Léman',46.45,6.53],['Seine',48.8585,2.34893],['Titicaca',-15.85,-69.35]]) {
  test(name+' · recherche de rive, approche au guidage et débarquement',()=>{
    const origin={lat,lon};
    assert.ok(surfacePoint(lat,lon).wet);
    const {fix,shore,nose}=approach(origin,0);
    assert.ok(shore>=100&&shore<=300);
    if(name==='Seine') {
      assert.ok(fix.distance<350);
      assert.ok(Math.abs(delta(nose,fix.heading))>.1);
    }
  });
}

test('La recherche quitte une pente trop forte et conserve une aire déjà sûre',()=>{
  const mountain={lat:27.68,lon:87.04};
  assert.equal(landingPad({...mountain,heading:0}).block,'Pente trop forte');
  const {fix}=approach(mountain,Math.PI);
  assert.ok(fix.distance<2000);
  const same=surveyPad(fix,fix.heading);
  assert.deepEqual(same,{...fix,distance:0});
});

test('La recherche traverse l’antiméridien et le cap proposé est celui de l’arrivée',()=>{
  const ocean={lat:50,lon:179.95};
  const {fix}=approach(ocean,0);
  assert.ok(fix.lon<0&&fix.distance>200000);
  assert.ok(Math.abs(delta(fix.heading,inverseGeo(ocean,fix).heading))>.01);
});

test('Le rayon reste limité dans l’Atlantique et au point Nemo',()=>{
  for(const origin of [{lat:0,lon:-30},{lat:-48.8767,lon:-123.3933}]) {
    assert.ok(surfacePoint(origin.lat,origin.lon).wet);
    assert.equal(surveyPad(origin,0),null);
    assert.equal(surveyPad(origin,2.07),null);
  }
  assert.throws(()=>surveyPad({lat:90.1,lon:0},0),RangeError);
  assert.throws(()=>surveyPad({lat:0,lon:0},NaN),RangeError);
});
