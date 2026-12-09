import test from 'node:test';
import assert from 'node:assert/strict';
import {homeworldSceneSsrV78} from './helpers/homeworld-scene-ssr-v78.mjs';
import {createSpaceRescueCampaignFixtureR1E} from './helpers/space-rescue-intervention-fixture-r1ef.mjs';

const qa = homeworldSceneSsrV78();
const engine = qa.load('app/game/systems/spaceRescueInterventionR1EF.ts');
const geometry = qa.load('app/game/systems/shipInterior25d.ts');
const sorties = qa.load('app/game/systems/spaceRescueSortieR1EB.ts');
const routes = qa.load('app/game/systems/spaceRoutesV159.ts');
const saves = qa.load('app/game/save.ts');
const prerequisite = createSpaceRescueCampaignFixtureR1E(qa, {stage:'reserved'});
const origin = prerequisite.interventionOrigin;
const proof = prerequisite.proof;
const threshold = engine.RESCUE_INTERVENTION_THRESHOLD_R1EF;
const span = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const command = kind => ({kind:'intervention-'+kind});

function pureFixture() {
  let state = engine.initialRescueInterventionR1EF(origin, proof);
  assert.ok(state);
  const history = [];
  return {
    get state() { return state; },
    get history() { return history; },
    attempt(order, returning = false) {
      const before = structuredClone(state);
      const next = engine.stepRescueInterventionR1EF(state, order, returning);
      assert.deepEqual(state, before, 'a command never mutates its prior state');
      return next;
    },
    act(order, returning = false) {
      const next = this.attempt(order, returning);
      assert.ok(next, `Rejected ${JSON.stringify(order)} at ${JSON.stringify(state)}`);
      assert.equal(next.steps, state.steps+1);
      state = next;
      history.push({order:structuredClone(order), returning});
      return state;
    },
    reload() {
      let replay = engine.initialRescueInterventionR1EF(origin, proof);
      for (const {order,returning} of JSON.parse(JSON.stringify(history))) {
        replay = engine.stepRescueInterventionR1EF(replay, order, returning);
        assert.ok(replay, 'the same saved order history remains executable');
      }
      assert.deepEqual(replay, state);
      state = replay;
    },
  };
}

function assertActorsWalkable(state) {
  for (const actor of [state.player,state.rescuer]) {
    if (actor.kind === 'source') {
      assert.equal(geometry.isShipInterior25dWalkable(actor.roomId, actor.actor), true);
    }
  }
}

/** Use the existing visibility graph, then issue only short physical segments.
 * Neither fixture assigns an actor position or manufactures a room transition. */
function walk(f, target) {
  for (let count = 0; count < 100; count++) {
    const leader = f.state.rescuer;
    assert.equal(leader.kind, 'source');
    if (span(leader.actor,target) <= 1e-6) return;
    const path = geometry.planShipInterior25dPath(leader.roomId,leader.actor,target);
    assert.ok(path, `No path in ${leader.roomId} to ${JSON.stringify(target)}`);
    const waypoint = path.points.find(point => span(point,leader.actor) > 1e-6);
    assert.ok(waypoint);
    const length = span(waypoint,leader.actor);
    const step = Math.min(engine.RESCUE_INTERVENTION_MOVE_LIMIT_R1EF,length);
    const order = {kind:'intervention-move',
      x:leader.actor.x+(waypoint.x-leader.actor.x)*step/length,
      y:leader.actor.y+(waypoint.y-leader.actor.y)*step/length};
    const before = structuredClone(f.state);
    f.act(order);
    assert.equal(f.state.rescuer.roomId,before.rescuer.roomId);
    assert.ok(span(f.state.rescuer.actor,before.rescuer.actor) <= 160+1e-6);
    assert.equal(geometry.isShipInterior25dSegmentWalkable(leader.roomId,
      before.rescuer.actor,f.state.rescuer.actor), true);
    if (before.escorting) {
      const followerPath = geometry.planShipInterior25dPath(before.player.roomId,
        before.player.actor,f.state.player.actor);
      assert.ok(followerPath && followerPath.distance <= 160+1e-5,
        'the follower walks at most one command budget; it cannot snap to the leader');
    } else assert.deepEqual(f.state.player,before.player,'an unassisted player does not move');
    assertActorsWalkable(f.state);
  }
  assert.fail('bounded movement did not reach its target');
}

function room(f, targetRoomId, afterDoor = () => {}) {
  for (let crossings = 0; f.state.rescuer.roomId !== targetRoomId; crossings++) {
    assert.ok(crossings < 8);
    const leader = f.state.rescuer;
    const route = geometry.shipInterior25dRoomRoute(leader.roomId,targetRoomId);
    assert.ok(route.length > 1);
    const door = geometry.SHIP_INTERIOR_25D_ROOMS[leader.roomId].doors
      .find(item => item.targetRoomId === route[1]);
    walk(f,door);
    if (f.state.escorting) {
      for (let wait = 0; !geometry.canShipInterior25dTransition(leader.roomId,
        door.targetRoomId,f.state.player.actor); wait++) {
        assert.ok(wait < 20,'follower must reach the same door without teleporting');
        f.act({kind:'intervention-move',x:door.x,y:door.y});
      }
    }
    const before = structuredClone(f.state);
    f.act({kind:'intervention-door',doorId:door.id});
    assert.equal(f.state.rescuer.roomId,door.targetRoomId);
    if (before.escorting) assert.equal(f.state.player.roomId,door.targetRoomId);
    else assert.deepEqual(f.state.player,before.player);
    assertActorsWalkable(f.state);
    afterDoor(f.state,before);
  }
}

function meet(f, afterDoor) {
  assert.equal(f.state.player.kind,'source');
  room(f,f.state.player.roomId,afterDoor);
  walk(f,f.state.player.actor);
  f.act(command('assist'));
  assert.equal(f.state.escorting,true);
}

function reachAirlock(f, afterDoor) {
  room(f,'launch-airlock',afterDoor);
  walk(f,threshold);
  if (f.state.escorting) {
    for (let count = 0; span(f.state.player.actor,threshold) > 64; count++) {
      assert.ok(count < 20);
      f.act({kind:'intervention-move',x:threshold.x,y:threshold.y});
    }
  }
}

function withdraw(f) {
  const expected = engine.rescueInterventionReturnBudgetR1EF(f.state);
  assert.notEqual(expected,null,'the full remaining withdrawal must be proved');
  assert.ok(expected <= 128);
  const used = [];
  while (f.state.rescuer.kind !== 'cutter' || f.state.player.kind !== 'source') {
    assert.ok(used.length < 128);
    const order = engine.nextRescueInterventionReturnR1EF(f.state);
    assert.ok(order);
    assert.notEqual(order.kind,'intervention-board','withdrawal cannot silently evacuate the player');
    assert.notEqual(order.kind,'intervention-assist','withdrawal cannot manufacture consent');
    const before = structuredClone(f.state);
    f.act(order,true);
    if (before.player.kind === 'source' && !before.escorting) {
      assert.deepEqual(f.state.player,before.player,'unassisted hunter stays aboard their own hull');
    }
    assertActorsWalkable(f.state);
    assert.equal(engine.rescueInterventionReturnBudgetR1EF(f.state),expected-used.length-1);
    used.push(order.kind);
  }
  assert.equal(used.length,expected);
  assert.deepEqual(engine.rescueInterventionManifestR1EF(f.state),[]);
  f.reload();
  return used;
}

test('intervention identifies the original hunter and recruited medic without any passenger or healing grant', () => {
  const f = pureFixture();
  assert.equal(f.state.playerId,'rescue-player-r1ef:'+origin.ownerCreatedAt);
  assert.equal(f.state.rescuerId,'black-suture');
  assert.equal(f.state.rescuer.roomId,'launch-airlock');
  assert.equal(f.state.player.roomId,'galaxy-map');
  assert.deepEqual(f.state.player.actor,geometry.shipInterior25dSpawn('galaxy-map'));
  assert.equal(f.state.escorting,false);
  assert.deepEqual(engine.rescueInterventionManifestR1EF(f.state),[]);
  assert.equal(f.attempt(command('start')),null,'reopening UI cannot restart actor positions');
  for (const badProof of [{...proof,ownerCreatedAt:'foreign'},
    {...proof,crewIds:['star-watch','fake-medic','threshold-guard']}]) {
    assert.equal(engine.initialRescueInterventionR1EF(origin,badProof),null);
  }
  for (const patch of [{ownerCreatedAt:'foreign'},{tripId:'voyage-v159-0'},
    {hullInstanceId:''},{craftInstanceId:'unpaid-cutter'}]) {
    assert.equal(engine.initialRescueInterventionR1EF({...origin,...patch},proof),null);
  }
});

test('commands cannot supply actor checkpoints, time jumps, room teleports or passenger claims', () => {
  const f = pureFixture();
  for (const bad of [null,[],{kind:'intervention-board',playerId:f.state.playerId},
    {kind:'intervention-move',x:600,y:710,elapsedSeconds:60},
    {kind:'intervention-move',x:600,y:710,roomId:'galaxy-map'},
    {kind:'intervention-move',x:NaN,y:710},{kind:'intervention-move',x:600,y:Infinity},
    {kind:'intervention-move',x:-1,y:710},{kind:'intervention-door',doorId:'',actor:{x:0,y:0}},
    {kind:'intervention-move',x:600,y:710,survivors:['new-companion']}]) {
    assert.equal(engine.parseRescueInterventionOrderR1EF(bad),null,JSON.stringify(bad));
  }
  for (const order of [{kind:'intervention-move',x:800,y:710},
    {kind:'intervention-move',x:600,y:710},
    {kind:'intervention-move',x:0,y:710},
    {kind:'intervention-door',doorId:'launch-airlock:west'},
    command('assist'),command('board'),command('release'),command('leave-player')]) {
    assert.equal(f.attempt(order),null,JSON.stringify(order));
  }
});

test('walking respects the source furniture and never changes rooms or moves an unassisted hunter', () => {
  const f = pureFixture();
  const hunter = structuredClone(f.state.player);
  walk(f,{x:850,y:395});
  assert.equal(f.attempt({kind:'intervention-move',x:850,y:340}),null,
    'the navigation console footprint cannot be entered despite being within 160 units');
  assert.equal(f.attempt({kind:'intervention-door',doorId:'galaxy-map:east'}),null);
  room(f,'galaxy-map',()=>f.reload());
  assert.deepEqual(f.state.player,hunter);
  assert.equal(f.state.rescuer.roomId,'galaxy-map');
  assert.equal(f.attempt(command('assist')),null,'being in the bridge alone does not establish proximity');
  walk(f,hunter.actor);
  f.act(command('assist'));
  assert.equal(f.state.escorting,true);
  assert.equal(f.attempt(command('assist')),null,'consent is not a repeatable reward');
});

test('escort crosses actual paired doors together and local boarding creates one reversible manifest entry', () => {
  const f = pureFixture();
  meet(f,()=>f.reload());
  assert.equal(f.attempt(command('board')),null,'assistance at the bridge is not boarding at the airlock');
  assert.equal(f.attempt({kind:'intervention-door',doorId:'galaxy-map:east'}),null);
  let crossed = 0;
  reachAirlock(f,()=>{crossed++;f.reload();});
  assert.ok(crossed >= 4,'the two-deck interior is really traversed');
  f.act(command('board'));
  assert.equal(f.state.player.kind,'cutter');
  assert.equal(f.state.rescuer.kind,'cutter');
  assert.deepEqual(engine.rescueInterventionManifestR1EF(f.state),[f.state.playerId]);
  assert.equal(f.attempt(command('board')),null);
  f.reload();
  f.act(command('leave-player'));
  assert.equal(f.state.player.kind,'source');
  assert.equal(f.state.player.roomId,'launch-airlock');
  assert.equal(f.state.rescuer.roomId,'launch-airlock');
  assert.equal(f.state.escorting,false);
  assert.deepEqual(engine.rescueInterventionManifestR1EF(f.state),[]);
  assert.equal(f.attempt(command('leave-player')),null);
});

test('withdrawal returns the medic from every compartment while the unassisted hunter stays on the bridge', () => {
  for (const roomId of geometry.SHIP_INTERIOR_25D_ROOM_ORDER) {
    const f = pureFixture();
    room(f,roomId);
    walk(f,geometry.SHIP_INTERIOR_25D_ROOMS[roomId].station.approach);
    const hunter = structuredClone(f.state.player);
    withdraw(f);
    assert.deepEqual(f.state.player,hunter,roomId);
  }
});

test('withdrawal from every escorted compartment brings the pair to the source airlock and releases the hunter there', () => {
  for (const roomId of geometry.SHIP_INTERIOR_25D_ROOM_ORDER) {
    const f = pureFixture();
    meet(f);
    room(f,roomId);
    walk(f,geometry.SHIP_INTERIOR_25D_ROOMS[roomId].station.approach);
    const used = withdraw(f);
    assert.ok(used.includes('intervention-release'),roomId);
    assert.equal(used.at(-1),'intervention-return-rescuer');
    assert.equal(f.state.player.roomId,'launch-airlock');
    assert.equal(f.state.escorting,false);
  }
});

test('a previously boarded hunter crosses back before the medic can leave or the real airlock can close', () => {
  const f = pureFixture();
  meet(f); reachAirlock(f); f.act(command('board'));
  assert.equal(engine.nextRescueInterventionReturnR1EF(f.state).kind,'intervention-leave-player');
  const used = withdraw(f);
  assert.deepEqual(used,['intervention-leave-player','intervention-return-rescuer']);
  assert.equal(f.state.player.kind,'source');
  assert.equal(f.state.player.roomId,'launch-airlock');
});

test('320 manual interior orders retain a bounded withdrawal reserve and cannot spend it on arbitrary commands', () => {
  const f = pureFixture();
  while (f.state.steps < 320) f.act({kind:'intervention-move',
    x:f.state.rescuer.actor.x === 600 ? 760 : 600,y:710});
  assert.equal(f.attempt({kind:'intervention-move',x:600,y:710}),null);
  const expected = engine.nextRescueInterventionReturnR1EF(f.state);
  const wrong = expected.kind === 'intervention-move'
    ? command('return-rescuer') : {kind:'intervention-move',x:760,y:710};
  assert.equal(f.attempt(wrong,true),null,'the reserve accepts only the derived physical withdrawal');
  const hunter = structuredClone(f.state.player);
  withdraw(f);
  assert.ok(f.state.steps > 320 && f.state.steps <= 448);
  assert.deepEqual(f.state.player,hunter);
});

test('the route refuses intervention before the paid cutter reaches a fully open airlock', () => {
  for (const stage of ['reserved','on-station']) {
    const f = createSpaceRescueCampaignFixtureR1E(qa,{stage});
    assert.equal(f.attemptRoute({kind:'rescue-sortie',command:'intervention-start'}).accepted,false,stage);
    assert.equal(f.readout.intervention,undefined);
  }
});

test('a historical open airlock at an obsolete SOS position cannot start an intervention', () => {
  const f = createSpaceRescueCampaignFixtureR1E(qa);
  const moved = structuredClone(f.campaign.spaceRoutesV159);
  moved.trip.legsDone = 1;
  assert.equal(routes.inspectSpaceRoutesV159(moved,f.campaign.createdAt).status,'valid',
    'legacy shifted-hull records remain readable for their safe return');
  const context = {ownerCreatedAt:f.campaign.createdAt,ship:f.ship,clanMarks:f.campaign.profile.clanMarks};
  const refused = routes.actSpaceRoutesV159(moved,
    {kind:'rescue-sortie',command:'intervention-start'},context);
  assert.equal(refused.accepted,false);
  assert.match(refused.message,/position du SOS/);
  const recovery = routes.actSpaceRoutesV159(moved,
    {kind:'rescue-sortie',command:'safe-return-step'},context);
  assert.equal(recovery.accepted,true,recovery.message);
  assert.deepEqual(recovery.state.trip,moved.trip,'returning the cutter cannot move the source hull');
});

function campaignController(f) {
  return {get state() { return f.readout.intervention; },
    act(order) { f.actSortie(order); return f.readout.intervention; },
    reload() { f.reload(); },
  };
}

test('campaign saves persist real actors through both decks and local boarding without healing or completing the voyage', () => {
  const f = createSpaceRescueCampaignFixtureR1E(qa);
  const untouched = structuredClone({...f.campaign,spaceRoutesV159:undefined});
  const trip = structuredClone(f.campaign.spaceRoutesV159.trip);
  const sourceHull = structuredClone(f.campaign.spaceRoutesV159.hullConditionsR1C);
  f.actSortie('intervention-start');
  const c = campaignController(f);
  const sourceHunter = structuredClone(c.state.player);
  for (const action of [
    {kind:'advance'}, {kind:'begin-return'}, {kind:'return-align'},
    {kind:'hull-diagnose'}, {kind:'hull-stabilize'}, {kind:'install-hull-kit'},
    {kind:'send-distress'}, {kind:'rescue-homing',command:'reset'},
  ]) {
    const result = f.attemptRoute(action);
    assert.equal(result.accepted,false,action.kind);
    assert.match(result.message,/intervention intérieure/,
      'the physical intervention owns the source ship until its retraction completes');
  }
  for (const action of ['dock-close','dock-depressurize','dock-unseal','recall']) {
    assert.equal(f.attemptRoute({kind:'rescue-sortie',command:action}).accepted,false,action);
  }
  assert.equal(f.attemptRoute({kind:'rescue-sortie',command:'intervention-start'}).accepted,false);
  meet(c,()=>f.reload());
  assert.deepEqual(c.state.player,sourceHunter,'meeting does not change player coordinates');
  reachAirlock(c,()=>f.reload());
  f.actSortie('intervention-board');
  assert.deepEqual(engine.rescueInterventionManifestR1EF(c.state),[c.state.playerId]);
  f.reload();
  assert.equal(f.attemptRoute({kind:'rescue-sortie',command:'dock-close'}).accepted,false,
    'a locally boarded hunter cannot be sent off without a campaign arrival contract');
  assert.deepEqual({...f.campaign,spaceRoutesV159:undefined},untouched);
  assert.deepEqual(f.campaign.spaceRoutesV159.trip,trip);
  assert.deepEqual(f.campaign.spaceRoutesV159.hullConditionsR1C,sourceHull);
  assert.deepEqual(f.campaign.spaceRoutesV159.arrivals,[]);
  const recordBefore = structuredClone(f.record);
  f.actSortie('safe-return-step');
  assert.equal(c.state.player.kind,'source','the first physical step disembarks the hunter back into their own hull');
  assert.equal(f.readout.docking.phase,'open','the real sas stays open until the medic comes back');
  f.reload();
  for (let steps = 1; f.readout.phase !== 'closed-no-extraction'; steps++) {
    assert.ok(steps < 160);
    f.actSortie('safe-return-step');
    f.reload();
  }
  assert.deepEqual(f.record.orders.slice(0,recordBefore.orders.length),recordBefore.orders);
  assert.equal(c.state.player.kind,'source');
  assert.equal(c.state.rescuer.kind,'cutter');
  assert.equal(f.readout.docking.phase,'clear');
  assert.equal(f.readout.fuelRemaining,0);
  assert.deepEqual(engine.rescueInterventionManifestR1EF(c.state),[]);
  assert.deepEqual({...f.campaign,spaceRoutesV159:undefined},untouched);
  assert.deepEqual(f.campaign.spaceRoutesV159.trip,trip);
  assert.deepEqual(f.campaign.spaceRoutesV159.hullConditionsR1C,sourceHull);
  assert.deepEqual(f.campaign.spaceRoutesV159.arrivals,[]);
});

test('interior saturation in a real sortie cannot consume its independent navigation and return reserve', () => {
  const f = createSpaceRescueCampaignFixtureR1E(qa);
  const navigationOrders = sorties.rescueSortieManualOrdersUsedR1EB(f.readout);
  f.actSortie('intervention-start');
  while (f.readout.interventionOrdersUsed < 320) {
    const actor = f.readout.intervention.rescuer.actor;
    f.actSortie({kind:'intervention-move',x:actor.x === 600 ? 760 : 600,y:710});
  }
  assert.equal(sorties.rescueSortieManualOrdersUsedR1EB(f.readout),navigationOrders);
  assert.equal(f.attemptRoute({kind:'rescue-sortie',command:'intervention-move',x:600,y:710}).accepted,false);
  const saturated = renderIntervention(f.readout);
  assert.ok(renderedButtons(saturated).every(button => button.disabled));
  assert.match(saturated,/role="status"/);
  assert.match(renderedText(saturated),/Le journal d'exploration est plein/);
  f.reload();
  const player = structuredClone(f.readout.intervention.player);
  const prefix = structuredClone(f.record.orders);
  for (let steps = 0; f.readout.phase !== 'closed-no-extraction'; steps++) {
    assert.ok(steps < 160);
    f.actSortie('safe-return-step');
  }
  f.reload();
  assert.deepEqual(f.record.orders.slice(0,prefix.length),prefix);
  assert.deepEqual(f.readout.intervention.player,player);
  assert.equal(f.readout.interventionOrdersUsed,320);
  assert.equal(f.readout.fuelRemaining,0);
  assert.ok(f.record.orders.length <= 576);
});

test('save import cannot substitute a medic, room checkpoint, passenger manifest or impossible movement journal', () => {
  const f = createSpaceRescueCampaignFixtureR1E(qa);
  f.actSortie('intervention-start');
  const base = structuredClone(f.campaign);
  for (const mutate of [
    record => { record.orders.push({kind:'intervention-board'}); },
    record => { record.orders.push({kind:'intervention-move',x:0,y:0}); },
    record => { record.orders.push({kind:'intervention-door',doorId:'galaxy-map:east'}); },
    record => { record.orders.push({kind:'intervention-start'}); },
    record => { record.orders.push({kind:'intervention-move',x:600,y:710,rescuerId:'replacement'}); },
    record => { record.intervention = {player:{kind:'cutter'},rescuer:{kind:'cutter'}}; },
    record => { record.passengers = ['a-free-survivor']; },
    record => { record.hullInstanceId = 'different-hull'; },
  ]) {
    const forged = structuredClone(base);
    mutate(forged.spaceRoutesV159.rescueSortieLogR1EB[0]);
    assert.equal(routes.inspectSpaceRoutesV159(forged.spaceRoutesV159,forged.createdAt).status,'invalid-save');
    assert.throws(()=>saves.exportSave(forged),/invalid campaign save/);
    assert.equal(saves.parseSaveImport(JSON.stringify(forged)).failure,'invalid-save');
  }
  assert.deepEqual(f.campaign,base);
});

// These inspect production React SSR, not the component's source text. They
// establish rendered semantics only: no browser click, layout or focus claim.
function renderIntervention(readout, disabled = false) {
  return qa.render('app/game/SpaceRescueInterventionPanelR1EF.tsx',
    {readout,disabled,send:()=>assert.fail('SSR must not send a command')});
}

function renderedText(html) {
  return html.replace(/<[^>]*>/g,' ').replace(/&#x27;|&#39;|&apos;/g,"'")
    .replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/\s+/g,' ').trim();
}

function renderedButtons(html) {
  return [...html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)]
    .map(([,attributes,body])=>({label:renderedText(body),
      disabled:/(?:^|\s)disabled(?:\s|=|$)/.test(attributes)}));
}

function assertButton(html, label, disabled) {
  const button = renderedButtons(html).find(item=>item.label===label);
  assert.ok(button,`Missing rendered button: ${label}`);
  assert.equal(button.disabled,disabled,label);
}

test('the real intervention panel renders actor positions, proximity gates and reversible boarding semantics', () => {
  const f = createSpaceRescueCampaignFixtureR1E(qa);
  let html = renderIntervention(f.readout);
  assertButton(html,'Faire entrer Suture Noire par le sas',false);
  assert.doesNotMatch(html,/<svg\b/);
  f.actSortie('intervention-start');
  const c = campaignController(f);
  html = renderIntervention(f.readout);
  assert.match(html,/data-intervention-room="launch-airlock"/);
  assert.match(html,/data-rescue-medic-position="600,710"/);
  assert.doesNotMatch(html,/data-rescue-player-position=/,
    'a hunter in another compartment is not rendered beside the medic');
  assert.match(html,/aria-label="Déplacement tactile de Suture Noire"/);
  assert.match(html,/aria-describedby="[^"]+"/);
  assert.match(html,/aria-disabled="false"/);
  assertButton(html,"Accepter l'accompagnement de Suture Noire",true);
  assertButton(html,'Embarquer ensemble — passage réversible',true);
  assert.ok(renderedButtons(renderIntervention(f.readout,true)).every(button=>button.disabled));

  room(c,c.state.player.roomId);
  walk(c,c.state.player.actor);
  html = renderIntervention(f.readout);
  assertButton(html,"Accepter l'accompagnement de Suture Noire",false);
  assert.ok(html.includes(`data-rescue-player-position="${c.state.player.actor.x},${c.state.player.actor.y}"`));
  c.act(command('assist'));
  reachAirlock(c);
  html = renderIntervention(f.readout);
  assertButton(html,'Embarquer ensemble — passage réversible',false);
  assertButton(html,"Terminer l'accompagnement au sas",false);
  c.act(command('board'));
  html = renderIntervention(f.readout);
  assert.match(renderedText(html),/1\/2 — aucun soin accordé/);
  assert.match(renderedText(html),/À bord du cotre — embarquement provisoire/);
  assertButton(html,'Regagner la coque avec Suture Noire',false);
  assert.doesNotMatch(html,/<svg\b/);
  const returned = qa.render('app/game/SpaceRescueSafeReturnPanelR1E.tsx',
    {readout:f.readout,disabled:false,send:()=>assert.fail('SSR must not send a command')});
  assert.match(renderedText(returned),/ramène le chasseur dans sa coque et Suture Noire dans le cotre/);
  assert.match(renderedText(returned),/Le cotre rentre sans passager/);
  f.actSortie('safe-return-step');
  html = renderIntervention(f.readout);
  assert.ok(renderedButtons(html).length > 0);
  assert.ok(renderedButtons(html).every(button=>button.disabled));
  assert.match(html,/aria-disabled="true"/);
  assert.match(html,/tabindex="-1"/i);
});

function campaignStorage(data = new Map()) {
  const key = saves.SAVE_STORAGE_KEY;
  return {data,fault:null,
    get length() { return data.size; },
    key(index) { return [...data.keys()][index] ?? null; },
    getItem(name) { return data.get(name) ?? null; },
    setItem(name,value) {
      if (name===key && this.fault==='throw') throw new Error('Storage quota reached');
      if (name===key && this.fault==='drop') return;
      data.set(name,value);
    },
    removeItem(name) { data.delete(name); },
  };
}

function nextSavedIntervention(save, order) {
  const {kind,...values} = order;
  const before = structuredClone(save);
  const result = routes.actSpaceRoutesV159(save.spaceRoutesV159,
    {kind:'rescue-sortie',command:kind,...values},
    {ownerCreatedAt:save.createdAt,ship:routes.spacePersonalShipV159(save),
      clanMarks:save.profile.clanMarks,rescueCrewProof:null});
  assert.equal(result.accepted,true,result.message);
  assert.deepEqual(save,before);
  return {...save,spaceRoutesV159:result.state};
}

test('the actual save writer refuses blocked or silently dropped intervention writes without advancing durable actors', () => {
  const f = createSpaceRescueCampaignFixtureR1E(qa);
  for (const fault of ['throw','drop']) {
    const storage = campaignStorage();
    const seeded = saves.writeSaveWithStatus(f.campaign,storage);
    assert.equal(seeded.persisted,true,seeded.failure);
    const current = saves.loadSaveWithStatus(storage).save;
    const candidate = nextSavedIntervention(current,command('start'));
    const original = structuredClone(current);
    const bytes = [...storage.data];
    storage.fault = fault;
    const blocked = saves.writeSaveWithStatus(candidate,storage);
    assert.equal(blocked.persisted,false);
    assert.equal(blocked.failure,'write-failed');
    assert.deepEqual([...storage.data],bytes,'the previous primary and backup remain recoverable');
    assert.deepEqual(current,original,'the writer does not mutate the acknowledged campaign');
    assert.deepEqual(saves.loadSaveWithStatus(storage).save.spaceRoutesV159,current.spaceRoutesV159);
    storage.fault = null;
    const retry = saves.writeSaveWithStatus(candidate,storage);
    assert.equal(retry.persisted,true,retry.failure);
    const loaded = saves.loadSaveWithStatus(storage).save;
    assert.deepEqual(loaded.spaceRoutesV159,candidate.spaceRoutesV159);
    assert.equal(loaded.spaceRoutesV159.rescueSortieLogR1EB[0].orders
      .filter(order=>order.kind==='intervention-start').length,1);
    assert.equal(loaded.profile.clanMarks,current.profile.clanMarks);
  }
});

test('two storage sessions cannot overwrite a confirmed medic movement with a stale independently valid journal', () => {
  const f = createSpaceRescueCampaignFixtureR1E(qa);
  f.actSortie('intervention-start');
  const first = campaignStorage();
  const second = campaignStorage(first.data);
  assert.equal(saves.writeSaveWithStatus(f.campaign,first).persisted,true);
  const sessionA = saves.loadSaveWithStatus(first).save;
  const sessionB = saves.loadSaveWithStatus(second).save;
  const moveA = {kind:'intervention-move',x:760,y:710};
  const moveB = {kind:'intervention-move',x:440,y:710};
  const candidateA = nextSavedIntervention(sessionA,moveA);
  const candidateB = nextSavedIntervention(sessionB,moveB);
  assert.equal(saves.writeSaveWithStatus(candidateA,first).persisted,true);
  const confirmedBytes = [...first.data];
  const stale = saves.writeSaveWithStatus(candidateB,second);
  assert.equal(stale.persisted,false);
  assert.equal(stale.failure,'save-conflict');
  assert.deepEqual([...first.data],confirmedBytes);
  const reloaded = saves.loadSaveWithStatus(second);
  assert.equal(reloaded.loaded,true,reloaded.failure);
  assert.deepEqual(reloaded.save.spaceRoutesV159,candidateA.spaceRoutesV159);
  assert.deepEqual(reloaded.save.spaceRoutesV159.rescueSortieLogR1EB[0].orders.at(-1),moveA);
  assert.equal(reloaded.save.profile.clanMarks,sessionA.profile.clanMarks);
});
