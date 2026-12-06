import test from "node:test";
import assert from "node:assert/strict";
import { OWNER, SHIP, okavangoAdmissionV171, qa } from "./helpers/earth-okavango-fixture-v171.mjs";

const earth = qa.load("app/game/systems/earthOkavangoV171.ts");
const river = qa.load("app/game/systems/earthSundarbans.ts");
const { save } = okavangoAdmissionV171();
const base = earth.earthOkavangoAccessV171(save, SHIP);
const riverMove = direction => ({ kind: "sundarbans-move", direction });
const wait = { kind: "sundarbans-wait" };
const disable = { kind: "sundarbans-disable-camera" };
const landing = [{kind:"sundarbans-prepare"},{kind:"sundarbans-land"}];
const fromThree = [riverMove("east"),wait,riverMove("east"),riverMove("east")];

function traverse(orders, era = "E1", previous = null) {
  let state = previous;
  let view;
  const access = {...base,fieldAdmission:{era,rank:era==="E4"?"elder":"blooded"}};
  for (const order of orders) {
    const next = earth.commitEarthOkavangoV171(state, order, access);
    assert.ok(next.accepted, JSON.stringify(order) + " " + next.reason);
    assert.ok(earth.earthOkavangoSuccessorV171(state, next.state, access.fieldAdmission));
    state = JSON.parse(JSON.stringify(next.state));
    view = earth.inspectEarthOkavangoV171(state, OWNER).view;
  }
  return {state,view};
}

test("La rencontre physique lance l’envoi, la fuite reste visible et l’appareil est neutralisable à portée", () => {
  const atBank = traverse([...landing,...fromThree]);
  assert.equal(atBank.view.sundarbans.camera.state,"uploading");
  assert.equal(atBank.view.sundarbans.camera.origin,3);
  assert.equal(atBank.view.field.indice,0);
  const broken = traverse([disable],"E1",atBank.state).view.sundarbans;
  assert.equal(broken.camera.state,"interrupted");
  assert.equal(river.sundarbansWitnessCost(atBank.view.sundarbans,broken),-3);
  assert.equal(river.sundarbansCanDisableCamera(broken),false);
  const above = traverse([riverMove("north")],"E1",atBank.state);
  assert.equal(river.sundarbansCanDisableCamera(above.view.sundarbans),false);
  assert.equal(earth.commitEarthOkavangoV171(above.state,disable,base).accepted,false);
  const remote = traverse(Array.from({length:7},()=>wait),"E1",above.state);
  assert.equal(remote.view.sundarbans.camera.state,"sent");
  assert.equal(remote.view.field.indice,8);
  assert.equal(traverse([wait],"E1",remote.state).view.field.indice,8);
});

test("La fuite en bout de berge sans envoi fait +4, le réseau tardif émet immédiatement et une canopée intacte évite le témoin", () => {
  const escape=traverse([...landing,...Array.from({length:6},()=>riverMove("east"))]);
  assert.equal(escape.view.sundarbans.camera.state,"escaped");
  assert.equal(escape.view.field.indice,4);
  const late=traverse([...landing,riverMove("east"),riverMove("east")],"E4");
  assert.equal(late.view.sundarbans.camera.state,"sent");
  assert.equal(late.view.field.indice,8);
  const hidden=traverse([...landing,riverMove("north"),...Array.from({length:6},()=>riverMove("east"))]);
  assert.equal(hidden.view.sundarbans.witnessed,false);
  assert.equal(hidden.view.sundarbans.camera.state,"waiting");
});

test("Le rejeu d’une ancienne sortie ne crée aucune diffusion rétroactive", () => {
  const live = traverse([...landing,...fromThree]);
  const old = {...live.state,orders:live.state.orders.map(({witnessLink,...order})=>order)};
  const prior = earth.inspectEarthOkavangoV171(old,OWNER);
  assert.equal(prior.status,"valid");
  assert.equal(prior.view.sundarbans.camera,undefined);
  assert.equal(prior.view.field.indice,0);
  const resumed=traverse([riverMove("east")],"E1",old);
  assert.equal(resumed.state.orders.at(-1).witnessLink,"local");
});
