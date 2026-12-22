import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import test from "node:test";
import {build} from "esbuild";
import {MeshLambertMaterial, MeshBasicMaterial, Vector3} from "three";

const result = await build({stdin:{contents:`
  export * from "./app/game/isles/islesBossV1";
  export * from "./app/game/isles/islesBossAppearanceV1";
  export * from "./app/game/isles/islesBossRigV1";
`,loader:"ts",resolveDir:process.cwd()},bundle:true,format:"esm",platform:"node",write:false});
const B = await import("data:text/javascript;base64," + Buffer.from(result.outputFiles[0].text).toString("base64"));
const rules = JSON.parse(await readFile("app/game/data/islesBossesV1.json","utf8"));
const home = {x: 41,y: 0,z: 59}, close = {...home,z: 57}, far = {...home,z: 34};
const movement = (x, z) => ({x, y:0, z});
const hit = (damage, target) => ({weapon:"blade", damage, target});

function fight(id) {
  const visual = B.createIslesBossObserverV1();
  let state = B.createIslesBossV1(rules,id,home,620);
  return {
    state: () => state,
    frame: () => visual.frame(rules,state),
    tick(dt, hits = [], hunter = close, lineOfSight = true) {
      const out = B.stepIslesBossV1(rules,state,{hunter,cloaked:false,moving:false,lineOfSight,hits},dt);
      const old = structuredClone(state), next = structuredClone(out);
      visual.observe(state,out,hunter);
      const pose = visual.frame(rules,out.state);
      assert.deepEqual(state,old); assert.deepEqual(out,next);
      state = out.state;
      return pose;
    },
  };
}

function rig(pose) {
  const result = B.createIslesBossRigV1(pose,new MeshLambertMaterial({vertexColors:true}),new MeshBasicMaterial({vertexColors:true}));
  result.update(pose,0,1,false);
  const object = name => result.root.getObjectByName(name);
  return {...result,object};
}

function checkBounds(root) {
  root.updateMatrixWorld(true);
  let min = Infinity, max = -Infinity, triangles = 0, calls = 0;
  const point = new Vector3();
  root.traverseVisible(mesh => {
    if (!mesh.isMesh) return;
    assert.ok(mesh.castShadow && mesh.receiveShadow && mesh.material.depthTest && mesh.material.depthWrite);
    assert.ok(mesh.matrixWorld.elements.every(Number.isFinite));
    const pos = mesh.geometry.getAttribute("position");
    assert.equal(mesh.geometry.getAttribute("color").count,pos.count);
    assert.equal(mesh.geometry.getAttribute("islesAlloy").count,pos.count);
    triangles += mesh.geometry.index.count / 3; calls++;
    for (let i=0;i<pos.count;i++) {
      point.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld);
      min = Math.min(min,point.y); max = Math.max(max,point.y);
    }
  });
  assert.ok(Math.abs(min)<.008,"floor contact within 8 mm, got "+min);
  assert.ok(calls<=16 && triangles<14000,"batched costume");
  return max;
}

test("Kost keeps the last visible heading, takes real steps and reacts only to native events", () => {
  const f = fight("kost");
  assert.equal(f.frame(),undefined);
  const initial = f.tick(0,[],far);
  assert.equal(initial.phase,"thermal"); assert.equal(initial.gesture,0,"a full initial cooldown is not an event");
  const fighter = rig(initial), r = fighter.object("boot-right"), l = fighter.object("boot-left");
  const before = r.position.clone(), boots = l.position.clone();
  const walking = f.tick(.12,[],far);
  assert.ok(walking.walking && walking.stride>0);
  fighter.update(walking,0,0,false);
  assert.notDeepEqual(r.position,before); assert.notDeepEqual(l.position,boots);
  assert.ok((r.position.z-before.z)*(l.position.z-boots.z)<0);
  const still = f.tick(.25,[],movement(18,45),false);
  assert.equal(still.heading,walking.heading); assert.equal(still.walking,false);
  const strike = f.tick(.85);
  assert.equal(strike.action,"fusil"); assert.equal(strike.gesture,1);
  const after = f.tick(.14);
  assert.ok(Math.abs(after.gesture-.5)<1e-8);
  const prop = fighter.object("prop-thermal"), hand = fighter.object("hand-right");
  fighter.update(after,0,0,false);
  const active = prop.quaternion.clone();
  assert.deepEqual(prop.position,hand.position);
  fighter.update(after,0,0,false); assert.ok(prop.quaternion.equals(active));
  fighter.update(after,0,0,true); assert.ok(!prop.quaternion.equals(active));
  const unhurt = f.tick(.5);
  assert.equal(unhurt.gesture,0); assert.equal(unhurt.flinch,0);
});

test("Kost changes costume on the gas and knife phases, then loses the illuminated sight on defeat", () => {
  const f=fight("kost");
  const initial=rig(f.tick(0));
  assert.ok(initial.object("thermal-visor")); assert.ok(initial.object("lenses").visible);
  assert.ok(checkBounds(initial.root)>1.65);
  const gas = f.tick(.1,[hit(200)]);
  assert.equal(gas.phase,"gas"); assert.ok(gas.gas); assert.equal(gas.gesture,0);
  const second=rig(gas); assert.ok(second.object("prop-gas")); assert.ok(!second.object("prop-thermal"));
  assert.ok(second.object("thermal-visor").geometry.index.count>initial.object("thermal-visor").geometry.index.count);
  const final=f.tick(.1,[hit(120)]);
  assert.equal(final.phase,"knife"); assert.equal(final.gas,false);
  const third=rig(final); assert.ok(third.object("prop-knife").visible);
  const defeated=f.tick(.1,[hit(110)]);
  assert.equal(defeated.fallen,true); assert.equal(defeated.gesture,0);
  third.update(defeated,Math.PI,1,false);
  assert.equal(third.object("prop-knife").visible,false); assert.equal(third.object("lenses").visible,false);
  assert.ok(checkBounds(third.root)<.8);
});

test("Hale follows the actual shoulder state, then loses both armor and mask while awaiting a choice", () => {
  const f=fight("hale");
  const hunter=f.tick(0);
  assert.equal(hunter.phase,"hunter"); assert.equal(hunter.shoulder,true);
  const intact=rig(hunter); assert.ok(intact.object("stolen-mask")); assert.ok(intact.object("prop-hunter").visible);
  assert.ok(checkBounds(intact.root)>1.65);
  const damaged=f.tick(.2,[hit(50,"shoulderGun")]);
  assert.ok(damaged.shoulder && damaged.flinch>0); assert.equal(damaged.gesture,0);
  const broken=f.tick(.1,[hit(100,"shoulderGun")]);
  assert.equal(broken.phase,"broken"); assert.equal(broken.shoulder,false);
  const second=rig(broken);
  assert.ok(second.object("stolen-mask")); assert.ok(!second.object("prop-hunter")); assert.ok(second.object("prop-broken"));
  const old=f.tick(.1,[hit(470)]), last=rig(old);
  assert.equal(old.phase,"old-man"); assert.equal(old.sees,false);
  assert.equal(f.state().status,"awaitingChoice"); assert.equal(old.gesture,0);
  assert.ok(!last.object("prop-broken") && !last.object("stolen-mask") && !last.object("lenses"));
  assert.ok(last.object("collector")); assert.ok(checkBounds(last.root)>1.6);
  last.update(f.tick(1),0,0,false);
  const kneeling = checkBounds(last.root); assert.ok(kneeling>1.1 && kneeling<1.46);
  assert.equal(f.tick(1,[],movement(180,30)),undefined);
  assert.equal(f.state().status,"resolved");
});

test("Missing or unrelated phase data leaves the scene free to use its ordinary human", () => {
  const f=fight("hale"); f.tick(0);
  const observer=B.createIslesBossObserverV1();
  for (const extra of [{boss:"siege"}, {phase:91}, {phase:2}, {status:"awaitingChoice"}, {status:"resolved"}]) {
    assert.equal(observer.frame(rules,{...f.state(),...extra}),undefined);
  }
  assert.equal(observer.frame({bosses:{}},f.state()),undefined);
});
