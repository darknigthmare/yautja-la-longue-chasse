import test from 'node:test';
import assert from 'node:assert/strict';
import { homeworldSceneSsrV78 } from './helpers/homeworld-scene-ssr-v78.mjs';
const loader = homeworldSceneSsrV78();
const I = loader.load('app/game/systems/homeworldInstancesV241.ts');
const N = loader.load('app/game/systems/homeworldInstanceNavigationV241.ts');

test('V241 every authored portal and feature is reachable from its level spawn through actual collision geometry', () => {
  let checked = 0;
  for (const meta of I.instanceZoneMetadataV241()) {
    const zone = I.instanceZoneV241(meta.id);
    for (const target of [...zone.portals, ...zone.features]) {
      const route = N.planInstanceRouteV241(zone.id, zone.spawn, target);
      assert.notEqual(route.status, 'blocked', zone.id + ': ' + target.id);
      assert.ok(route.distance > 0);
      assert.deepEqual(route.points[0], zone.spawn);
      assert.deepEqual(route.points.at(-1), { x: target.x, y: target.y });
      for (let i = 1; i < route.points.length; i++) {
        assert.equal(I.instanceCollisionV241(zone, route.points[i], 12, route.points[i - 1]), false, 'route cannot cross a wall, gap or solid prop');
      }
      const back = N.planInstanceRouteV241(zone.id, target, { ...zone.spawn, label: 'Retour au seuil' });
      assert.notEqual(back.status, 'blocked', 'return path exists: ' + zone.id);
      checked++;
    }
  }
  assert.equal(checked, 114);
});

test('V241 the ravine route crosses the authored bridge, not the void or a diagonal through the wall', () => {
  const meta = I.instanceZoneMetadataV241().find(meta => I.instanceZoneV241(meta.id).layout === 'ravine');
  const zone = I.instanceZoneV241(meta.id), target = zone.features.find(feature => feature.kind === 'record');
  assert.equal(I.instanceCollisionV241(zone, target, 12, zone.spawn), true, 'straight line is physically obstructed');
  const route = N.planInstanceRouteV241(zone.id, zone.spawn, target);
  assert.equal(route.status, 'ready'); assert.ok(route.points.length > 2);
  assert.ok(route.distance > Math.hypot(target.x-zone.spawn.x,target.y-zone.spawn.y));
  const bridge = zone.floors.find(floor => floor.kind === 'bridge');
  let crossed = false;
  for (let i=1;i<route.points.length;i++) {
    const a=route.points[i-1],b=route.points[i],steps=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/20);
    for(let n=0;n<=steps;n++) {
      const p={x:a.x+(b.x-a.x)*n/steps,y:a.y+(b.y-a.y)*n/steps};
      if(p.x>bridge.x+100&&p.x<bridge.x+bridge.width-100&&p.y>bridge.y&&p.y<bridge.y+bridge.height)crossed=true;
    }
  }
  assert.equal(crossed,true);
});

test('V241 local intent rejects void, nonfinite and alien levels; a floor change cannot reuse its route', () => {
  const zone=I.instanceZoneV241(I.instanceZoneMetadataV241()[0].id),target=zone.portals[0];
  const original={zoneId:zone.id,target:{x:target.x,y:target.y,label:target.label}};
  const clone=N.cloneInstanceNavigationIntentV241(original);
  assert.deepEqual(clone,original);clone.target.label='Mutated';assert.notEqual(original.target.label,clone.target.label);
  for(const value of [null,{}, {zoneId:'unknown',target:original.target},{zoneId:zone.id,target:{x:0,y:0,label:'Vide'}},
    {zoneId:zone.id,target:{x:NaN,y:100,label:'Invalide'}},{zoneId:zone.id,target:{x:target.x,y:target.y,label:''}}])
    assert.equal(N.cloneInstanceNavigationIntentV241(value),null);
  const route=N.planInstanceRouteV241(zone.id,zone.spawn,target);
  assert.equal(N.advanceInstanceRouteV241(route,zone.spawn,'different-level').status,'blocked');
  assert.equal(N.planInstanceRouteV241(zone.id,zone.spawn,{x:0,y:0,label:'Vide'}).status,'blocked');
  assert.equal(N.planInstanceRouteV241('unknown',zone.spawn,target).status,'blocked');
});
