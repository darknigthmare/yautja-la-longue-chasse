/* Badlands runtime extension, 2026-12-09.
 * Load after v0.2.0/src/core.js and before runtime/browser.js. The historical
 * engine and its data stay unchanged. All new balance values are game design,
 * not facts asserted about the film. Artwork remains subject to artistic review.
 *
 * The extension wraps G.create/action/attack/step/restore. State is plain JSON
 * under state.huntKit (schema 1); normal G.serialize includes it automatically.
 * G.step accepts input.paused and input.shield (optional held guard). Discrete
 * commands: sword-toggle, grapple, blade-strike, blade-throw, blade-detach,
 * blade-reload, blade-recover, shield-toggle, triangle-trap, scan,
 * crystal-strike, toy-start, toy-parry, rearm, skiff-toggle, grapple-swing,
 * sword-style, trap-disarm, trap-recover, greeting. Existing commands still work.
 * BADLANDS_HUNT_KIT.layout(state), capabilities(state), targets(state),
 * summary(state) are read-only presentation helpers. Coordinates are world x,
 * depth 0..3, and height z above the lane. Seconds are simulation seconds.
 */
(() => {
  'use strict';
  const G = globalThis.BADLANDS_V2;
  if (!G || globalThis.BADLANDS_HUNT_KIT) return;
  const base = {create: G.create, action: G.action, step: G.step, attack: G.attack, restore: G.restore};
  const cap = (v, min, max, fallback = min) => Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : fallback;
  const integer = (v, min, max, fallback = min) => Math.floor(cap(v, min, max, fallback));
  const playing = s => s && ['play', 'exit'].includes(s.phase);
  const fighting = s => s && s.phase === 'play';
  const copy = v => JSON.parse(JSON.stringify(v));
  const caveIds = new Set(['pred_crystal_cave', 'pred_trial_exit', 'bl_cave']);
  const toyIds = new Set(['bl_trial']);
  const skiffIds = new Set(['bl_coast']);
  const chapters = Object.fromEntries(G.data.campaigns.flatMap(c => c.scenes.map(s => [s.id, s.chapter])));
  function capabilities(s) {
    if (!s) return {};
    const spec = G.scene(s), yautja = ['predator', 'expedition'].includes(s.campaign);
    const tech = yautja && spec.environment !== 'SPACE' &&
      (s.campaign === 'expedition' || spec.chapter <= chapters.pred_vines || spec.chapter >= chapters.pred_return);
    return {yautja, tech, sword: yautja && s.gear.includes('plasma_sword'),
      scan: tech || s.gear.some(id => ['scanner_yautja', 'scanner'].includes(id)),
      cave: caveIds.has(s.scene), toy: toyIds.has(s.scene), skiff: s.campaign === 'expedition' && skiffIds.has(s.scene),
      greeting: yautja && ['bl_trial', 'bl_ship', 'bl_cockpit'].includes(s.scene),
      rearm: yautja && ['bl_ship', 'pred_gear_check', 'pred_trophy_room'].includes(s.scene)};
  }
  function layout(s) {
    const spec = G.scene(s), c = capabilities(s), width = spec.width;
    const interior = s.campaign === 'expedition' && ['bl_ship', 'bl_cockpit'].includes(s.scene);
    const anchors = c.tech && !interior ? [
      {id: 'anchor-1', x: Math.min(width - 150, 500), depth: 1, z: 0},
      {id: 'anchor-2', x: Math.min(width - 150, 1050), depth: 1, z: 0},
      {id: 'anchor-3', x: Math.min(width - 150, 1550), depth: 2, z: 0},
      {id: 'anchor-4', x: Math.min(width - 150, 2080), depth: 2, z: 0}
    ] : [];
    const coastalSlabs = c.skiff ? [
      {id: 'coastal-slab-1', x: 1250, width: 105, height: 90, depth: 1},
      {id: 'coastal-slab-2', x: 1850, width: 125, height: 90, depth: 2}
    ] : [];
    // Elevated attachment points are authored gameplay routes. The two grapple
    // commands remain separate so old traction routes and saves still work.
    const swingAnchors = anchors.map(a => ({...a, id: `${a.id}-swing`, z: 310}));
    return {anchors, swingAnchors, obstacles: c.cave ? [
      {id: 'pillar-1', x: 900, width: 75, height: 125, depth: 0},
      {id: 'pillar-2', x: 1710, width: 80, height: 145, depth: 1}
    ] : coastalSlabs, stalactites: c.cave ? [
      {id: 'crystal-1', x: 760, depth: 1, z: 220},
      {id: 'crystal-2', x: 1260, depth: 2, z: 250},
      {id: 'crystal-3', x: 1980, depth: 0, z: 230}
    ] : [], ecology: c.yautja && (s.scene === 'bl_fauna' || s.scene === 'bl_coast' ||
      (spec.environment === 'YAUTJA' && !c.cave && !c.toy)) ? {x: 840, depth: 2} : null,
    toy: c.toy ? {x: 660, depth: 1} : null,
    supply: c.rearm ? {x: 420, depth: 1} : null,
    skiff: c.skiff ? {x: 340, depth: 1, minX: 260, maxX: Math.min(width - 240, 2320),
      depths: [1, 2], radius: 128, obstacles: coastalSlabs} : null};
  }
  function initialEcology(s) {
    const at = layout(s).ecology;
    return {schema: 2, phase: 'idle', timer: 0, stage: 0, observed: [], observedKills: 0,
      actors: at ? [
        {id: 'beetle', kind: 'prime_beetle', x: at.x - 65, depth: at.depth, facing: 1, alive: true, action: 'idle', actionTime: 0},
        {id: 'scorpion', kind: 'prime_scorpion', x: at.x + 160, depth: at.depth, facing: -1, alive: true, action: 'idle', actionTime: 0},
        {id: 'lizard', kind: 'prime_lizard', x: at.x + 420, depth: at.depth, facing: -1, alive: true, action: 'idle', actionTime: 0}
      ] : []};
  }
  function initial(s) {
    const route = layout(s).skiff;
    return {schema: 1, energy: 100, sword: 'folded', swordTransition: null,
      swordStyle: 'sword', styleTransition: null, shield: false,
      blades: {loaded: 2, reserve: 4, reload: 0, stuck: null, dropped: []},
      trapCells: 2, traps: [], grapple: null, air: null, scan: {ttl: 0, targets: []},
      motion: {vx: 0, clothAngle: 0, clothVelocity: 0, dreadAngle: 0, dreadVelocity: 0}, gesture: null,
      crystals: layout(s).stalactites.map(v => ({id: v.id, hp: 2, phase: 'hanging', timer: 0, z: v.z})),
      ecology: initialEcology(s), toy: {phase: 'idle', timer: 0, attempts: 0, successes: 0},
      skiff: route ? {schema: 1, x: route.x, depth: route.depth, mounted: false, speed: 0, facing: 1} : null,
      nextId: 1, events: []};
  }
  function ensure(s) {return s.huntKit || (s.huntKit = initial(s));}
  function swordPose(s) {
    const h = s.huntKit || initial(s), v = h.swordTransition;
    if (!v) return h.sword === 'deployed' ? 1 : 0;
    const amount = cap(v.elapsed / v.duration, 0, 1);
    return v.to === 'deployed' ? amount : 1 - amount;
  }
  function tonfaPose(s) {
    const h = s.huntKit || initial(s), v = h.styleTransition;
    if (!v) return h.swordStyle === 'tonfa' ? 1 : 0;
    const amount = cap(v.elapsed / v.duration, 0, 1);
    return v.to === 'tonfa' ? amount : 1 - amount;
  }
  function setSword(s, to, immediate = false) {
    const h = ensure(s);
    if (immediate) {h.sword = to; h.swordTransition = null; h.styleTransition = null; return;}
    if (h.swordTransition || h.sword === to) return;
    h.swordTransition = {from: h.sword, to, elapsed: 0, duration: to === 'deployed' ? .55 : .4};
  }
  function event(s, kind, message, x = s.player.x, depth = s.player.depth) {
    const h = ensure(s);
    h.events.push({kind, x, depth, time: s.elapsed});
    if (h.events.length > 12) h.events.shift();
    if (message) s.message = message;
  }
  function skiffWall(route, from, to, depth) {
    const direction = to >= from ? 1 : -1;
    return route.obstacles.filter(o => o.depth === depth &&
      Math.max(from, to) + route.radius > o.x && Math.min(from, to) - route.radius < o.x + o.width)
      .sort((a, b) => direction * (a.x - b.x))[0] || null;
  }
  function constrainSkiff(route, from, to, depth) {
    let end = cap(to, route.minX, route.maxX, from);
    const wall = skiffWall(route, from, end, depth);
    if (wall) {
      if (from <= wall.x - route.radius) end = Math.min(end, wall.x - route.radius);
      else if (from >= wall.x + wall.width + route.radius) end = Math.max(end, wall.x + wall.width + route.radius);
      else end = from < wall.x + wall.width / 2 ? wall.x - route.radius : wall.x + wall.width + route.radius;
    }
    return cap(end, route.minX, route.maxX, from);
  }
  function toggleSkiff(s) {
    const h = ensure(s), v = h.skiff, route = layout(s).skiff, p = s.player;
    if (!v || !route || !playing(s)) return;
    if (v.mounted) {
      if (Math.abs(v.speed) > 70) {s.message = 'Relâcher la direction pour freiner avant de descendre.'; return;}
      const options = [v.depth, ...route.depths.filter(d => d !== v.depth)]
        .flatMap(depth => [-v.facing, v.facing].map(direction => ({x: v.x + direction * (route.radius + 20), depth})));
      const at = options.find(a => a.x >= 30 && a.x <= G.scene(s).width - 30 &&
        !firstWall(s, a.x, a.x, a.depth, 0));
      if (!at) {s.message = 'Aucun appui libre pour descendre. Repositionner le skiff.'; return;}
      v.mounted = false; v.speed = 0;
      p.x = at.x; p.depth = at.depth; p.z = 0; p.vz = 0;
      event(s, 'skiff-dismount', 'Skiff laissé à l’arrêt. Le passage se poursuit à pied.', v.x, v.depth);
      return;
    }
    if (p.depth !== v.depth || Math.abs(p.x - v.x) > 130 || p.z > 0 || h.grapple || h.blades.stuck || h.swordTransition) {
      s.message = 'Approcher le skiff à pied sur son plan, les mains libres.'; return;
    }
    v.mounted = true; v.speed = 0; v.facing = p.facing;
    h.shield = false; h.grapple = null; h.blades.reload = 0; setSword(s, 'folded', true);
    p.reload = 0; p.x = v.x; p.depth = v.depth; p.z = 0; p.vz = 0;
    event(s, 'skiff-mount', 'Skiff piloté : avancer, freiner et changer de plan pour contourner les strates.', v.x, v.depth);
  }
  function moveSkiff(s, dt, move) {
    const h = ensure(s), v = h.skiff, route = layout(s).skiff;
    if (!v?.mounted || !route) return false;
    const desired = move * 620, acceleration = move ? 780 : 1020;
    v.speed += cap(desired - v.speed, -acceleration * dt, acceleration * dt, 0);
    if (Math.abs(v.speed) < .001) v.speed = 0;
    if (Math.abs(v.speed) > 1) v.facing = Math.sign(v.speed);
    const intended = v.x + v.speed * dt, end = constrainSkiff(route, v.x, intended, v.depth);
    if (Math.abs(end - intended) > .001) {
      if (Math.abs(v.speed) > 1 && Math.abs(end - v.x) > .001) event(s, 'skiff-stop', 'Passage fermé : changer de plan ou descendre.', end, v.depth);
      v.speed = 0;
    }
    v.x = end; s.player.x = v.x; s.player.depth = v.depth; s.player.facing = v.facing;
    s.player.z = 0; s.player.vz = 0;
    return true;
  }
  const ecologyPhases = ['idle', 'stalk', 'scorpion-windup', 'scorpion-strike', 'feeding',
    'lizard-stalk', 'lizard-windup', 'lizard-strike', 'complete'];
  function ecologyActors(s) {return (s.huntKit || initial(s)).ecology.actors;}
  function ecologyVisible(s, actor) {
    return actor && Math.abs(actor.x - s.player.x) <= 520 && Math.abs(actor.depth - s.player.depth) <= 1 &&
      clearLine(s, s.player.x, actor.x, actor.depth, 0);
  }
  function observeEcology(s, actor, method) {
    const e = ensure(s).ecology;
    if (!actor || actor.alive || !ecologyVisible(s, actor) || e.observed.includes(actor.id)) return;
    e.observed.push(actor.id); e.observedKills = e.observed.length;
    event(s, 'ecology-observed', method === 'scan' ? 'Le masque relève les traces de prédation.' : 'Prédation observée depuis le rivage.', actor.x, actor.depth);
  }
  function ecologyAction(actor, action) {
    if (actor.action !== action) {actor.action = action; actor.actionTime = 0;}
  }
  function ecologyPhase(e, phase) {e.phase = phase; e.timer = 0;}
  function stepEcology(s, dt) {
    const e = ensure(s).ecology, [beetle, scorpion, lizard] = e.actors;
    if (!beetle || !fighting(s)) return;
    e.timer += dt;
    for (const actor of e.actors) actor.actionTime += dt;
    const seek = (actor, target, speed, distance) => {
      if (!target.alive || target.depth !== actor.depth || !clearLine(s, actor.x, target.x, actor.depth, 0)) return false;
      const dx = target.x - actor.x;
      actor.facing = dx >= 0 ? 1 : -1;
      if (Math.abs(dx) <= distance) {ecologyAction(actor, 'idle'); return true;}
      ecologyAction(actor, 'walk');
      actor.x += Math.sign(dx) * Math.min(Math.abs(dx) - distance, speed * dt);
      return false;
    };
    switch (e.phase) {
      case 'idle':
        // The encounter begins when it enters perception; it is not consumed
        // by the opening dialog or an off-screen timer at the spawn point.
        if (ecologyVisible(s, beetle)) ecologyPhase(e, 'stalk');
        break;
      case 'stalk':
        ecologyAction(beetle, 'walk'); beetle.x = Math.min(layout(s).ecology.x + 120, beetle.x + 14 * dt);
        if (Math.abs(scorpion.x - beetle.x) <= 300 && seek(scorpion, beetle, 78, 42)) {
          ecologyAction(beetle, 'idle'); ecologyAction(scorpion, 'windup'); ecologyPhase(e, 'scorpion-windup');
        }
        break;
      case 'scorpion-windup':
        if (e.timer >= .65) {ecologyAction(scorpion, 'strike'); ecologyPhase(e, 'scorpion-strike');}
        break;
      case 'scorpion-strike':
        if (e.timer >= .25) {
          if (beetle.alive && Math.abs(scorpion.x - beetle.x) <= 65 && clearLine(s, scorpion.x, beetle.x, beetle.depth)) {
            beetle.alive = false; ecologyAction(beetle, 'dead'); e.stage = 1;
            event(s, 'scorpion-hunts-beetle', null, beetle.x, beetle.depth); observeEcology(s, beetle, 'witness');
            ecologyAction(scorpion, 'feed'); ecologyPhase(e, 'feeding');
          } else ecologyPhase(e, 'stalk');
        }
        break;
      case 'feeding':
        if (e.timer >= 1.2) ecologyPhase(e, 'lizard-stalk');
        break;
      case 'lizard-stalk':
        if (Math.abs(lizard.x - scorpion.x) <= 520 && seek(lizard, scorpion, 115, 64)) {
          ecologyAction(lizard, 'windup'); ecologyPhase(e, 'lizard-windup');
        }
        break;
      case 'lizard-windup':
        if (e.timer >= .8) {ecologyAction(lizard, 'strike'); ecologyPhase(e, 'lizard-strike');}
        break;
      case 'lizard-strike':
        if (e.timer >= .3) {
          if (scorpion.alive && Math.abs(lizard.x - scorpion.x) <= 90 && clearLine(s, lizard.x, scorpion.x, scorpion.depth)) {
            scorpion.alive = false; ecologyAction(scorpion, 'dead'); e.stage = 2;
            event(s, 'lizard-hunts-scorpion', null, scorpion.x, scorpion.depth); observeEcology(s, scorpion, 'witness');
            ecologyAction(lizard, 'feed'); ecologyPhase(e, 'complete');
          } else ecologyPhase(e, 'lizard-stalk');
        }
        break;
      default: break;
    }
    if (s.scene === 'bl_fauna' && e.observedKills === 2 && s.player.x > G.scene(s).width * .55) {
      s.phase = 'outcome'; s.event = 'food-chain-observed';
      if (!s.done.includes(s.scene)) s.done.push(s.scene);
      s.message = G.scene(s).canonOutcome;
    }
  }
  function firstWall(s, x, end, depth, z = 0) {
    const dir = end >= x ? 1 : -1;
    return layout(s).obstacles.filter(o => o.depth === depth && z < o.height &&
      Math.max(x, end) + 16 > o.x && Math.min(x, end) - 16 < o.x + o.width)
      .sort((a, b) => dir * (a.x - b.x))[0] || null;
  }
  function clearLine(s, x, end, depth, z = 0) {return !firstWall(s, x, end, depth, z);}
  function forwardEnemy(s, range) {
    const p = s.player;
    return s.enemies.filter(e => e.hp > 0 && e.depth === p.depth &&
      (e.x - p.x) * p.facing >= -8 && Math.abs(e.x - p.x) <= range &&
      clearLine(s, p.x, e.x, p.depth, p.z))
      .sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
  }
  function finishDamage(s, target, amount) {
    if (!target || target.hp <= 0 || !fighting(s)) return;
    // The optional Kalisk exercise is observation and withdrawal. Apply its
    // regeneration at the damage boundary, including direct attacks and traps,
    // so it never spends a frame as a dead, invisible target.
    const hpFloor = s.campaign === 'expedition' && s.scene === 'bl_kalisk' && target.id === 'kalisk_boss' ? target.maxHp * .45 : 0;
    target.hp = Math.max(hpFloor, target.hp - amount);
    target.phase = target.hp <= target.maxHp / 3 ? 3 : target.hp <= target.maxHp * 2 / 3 ? 2 : 1;
    s.hits.push({x: target.x, depth: target.depth, ttl: .3});
    let outcome = null;
    if (s.scene === 'pred_den' && target.hp <= target.maxHp * .42) {
      target.hp = target.maxHp; outcome = 'kalisk-regenerated';
    } else if (['combat', 'boss'].includes(G.scene(s).objectiveType) && s.enemies.every(e => e.hp <= 0)) {
      outcome = s.scene === 'wy_capture' ? 'cryo-capture' : s.scene === 'pred_father' ? 'kwei-intervenes' :
        s.scene === 'pred_crystal_cave' ? 'training-ended' : 'encounter-ended';
    }
    if (outcome) {
      s.phase = 'outcome'; s.event = outcome;
      if (!s.done.includes(s.scene)) s.done.push(s.scene);
      s.message = G.scene(s).canonOutcome;
    }
  }
  function attack(s) {
    if (!capabilities(s).yautja) return base.attack(s);
    const h = ensure(s), p = s.player, id = s.gear[p.selected], w = G.weapon(s);
    if (!fighting(s) || p.cooldown > 0 || p.reload > 0 || h.grapple || h.blades.stuck || h.shield || h.swordTransition || h.styleTransition || h.skiff?.mounted ||
        !['melee', 'ranged'].includes(w.kind)) return false;
    if (id === 'plasma_sword' && (h.sword !== 'deployed' || h.energy < 2)) {
      s.message = h.energy < 2 ? 'Énergie insuffisante pour la lame à plasma.' : 'Déplier et activer l’épée avant de frapper.';
      return false;
    }
    if (w.kind === 'ranged') {
      const a = s.ammo[id];
      if (!a || a.loaded <= 0) {s.message = 'Chargeur vide : recharger ou changer d’arme.'; return false;}
      a.loaded--;
    }
    if (id === 'plasma_sword') h.energy -= 2;
    h.gesture = null;
    // The production concept supports a tonfa grip. Range/cadence/damage here
    // are explicit game balance, not measurements or a combo from the film.
    const tonfa = id === 'plasma_sword' && h.swordStyle === 'tonfa';
    const range = tonfa ? Math.min(88, w.range) : w.range;
    p.cooldown = w.cooldown * (tonfa ? .72 : 1);
    const target = forwardEnemy(s, range), wall = firstWall(s, p.x, p.x + p.facing * range, p.depth, p.z);
    const end = target ? target.x : wall ? (p.facing > 0 ? wall.x - 12 : wall.x + wall.width + 12) : p.x + p.facing * range;
    s.shots.push({x: p.x, end, depth: p.depth, ttl: .12, kind: id === 'plasma_sword' ? 'plasma' : 'weapon'});
    finishDamage(s, target, (w.damage || 14) * (tonfa ? .75 : 1));
    return true;
  }
  function dropBlade(s, x, depth) {
    const h = ensure(s);
    h.blades.dropped.push({id: `blade-${h.nextId++}`, x: cap(x, 30, G.scene(s).width - 30), depth});
  }
  function bladeStrike(s) {
    const h = ensure(s), p = s.player;
    if (!fighting(s) || !capabilities(s).tech || p.cooldown > 0 || h.blades.reload || h.blades.stuck || h.shield || h.grapple || h.blades.loaded < 1) return;
    p.cooldown = .55;
    const target = forwardEnemy(s, 112);
    if (target) {finishDamage(s, target, 26); event(s, 'blade-strike', null); return;}
    const wall = firstWall(s, p.x, p.x + p.facing * 112, p.depth, p.z);
    if (wall) {
      h.blades.stuck = {obstacleId: wall.id, x: p.facing > 0 ? wall.x : wall.x + wall.width, depth: p.depth};
      h.grapple = null;
      event(s, 'blade-stuck', 'Lame coincée : retirer la lame ou la détacher pour repartir.', h.blades.stuck.x);
    } else event(s, 'blade-strike', 'Les lames du gantelet frappent dans le vide.');
  }
  function throwBlade(s) {
    const h = ensure(s), p = s.player;
    if (!fighting(s) || !capabilities(s).tech || p.cooldown > 0 || h.blades.reload || h.blades.stuck || h.shield || h.grapple) return;
    if (h.blades.loaded <= 0) {s.message = 'Aucune lame chargée : recharger ou récupérer une lame.'; return;}
    h.blades.loaded--; p.cooldown = .65;
    const target = forwardEnemy(s, 480), wall = firstWall(s, p.x, p.x + p.facing * 480, p.depth, p.z);
    const end = target ? target.x : wall ? (p.facing > 0 ? wall.x - 16 : wall.x + wall.width + 16) : p.x + p.facing * 480;
    dropBlade(s, end, p.depth);
    s.shots.push({x: p.x, end, depth: p.depth, ttl: .2, kind: 'wristblade'});
    finishDamage(s, target, 32);
    event(s, 'blade-throw', s.phase === 'play' ? 'Lame lancée. Elle peut être récupérée au point d’impact.' : null, end);
  }
  function releaseGrapple(s, message = 'Grappin relâché.') {
    const h = ensure(s), p = s.player, g = h.grapple;
    if (!g) return;
    if (g.mode === 'swing' && p.z > 0) {
      p.vz = cap(g.vz, -700, 360, 0);
      h.air = {vx: cap(g.vx, -720, 720, 0), remaining: 3, z: p.z, vz: p.vz};
    }
    h.grapple = null; event(s, 'grapple-release', message);
  }
  function grapple(s, mode = 'reel') {
    const h = ensure(s), p = s.player;
    if (h.grapple) {releaseGrapple(s); return;}
    if (!capabilities(s).tech || h.blades.stuck || h.shield || h.energy < 12) return;
    const points = mode === 'swing' ? layout(s).swingAnchors : layout(s).anchors;
    const target = points.filter(a => a.depth === p.depth && (a.x - p.x) * p.facing > 32 &&
      Math.abs(a.x - p.x) <= 620 && clearLine(s, p.x, a.x, p.depth, 0))
      .sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
    if (!target) {s.message = 'Aucun ancrage dégagé à portée sur ce plan.'; return;}
    h.energy -= 12; h.grapple = {anchorId: target.id, x: target.x, depth: target.depth, mode};
    if (mode === 'swing') {
      const vertical = target.z - (p.z + 48), horizontal = p.x - target.x;
      const length=Math.hypot(horizontal,vertical);
      Object.assign(h.grapple, {z: target.z, length, restLength: Math.min(210,length),
        angle: Math.atan2(horizontal, vertical), omega: 0, phase: 'reel', vx: 0, vz: 0});
    } else p.z = 0;
    h.air = null; h.gesture = null; setSword(s, 'folded', true); p.vz = 0;
    event(s, 'grapple-start', mode === 'swing' ? 'Câble tendu : A/D entretient le balancier ; B ou 2 lâche avec l’élan.' :
      'Traction vers l’ancrage ; activer de nouveau pour lâcher.', target.x);
  }
  function targets(s) {
    const p = s.player, h = s.huntKit || initial(s), l = layout(s);
    const entries = [
      ...s.nodes.filter(n => !n.taken).map((n, i) => ({...n, id: `object-${i}`, kind: 'object', z: 40})),
      ...s.enemies.filter(e => e.hp > 0).map((e, i) => ({id: `prey-${i}`, kind: 'prey', x: e.x, depth: e.depth, z: 65})),
      ...l.anchors.map(a => ({...a, kind: 'anchor', z: 72})),
      ...l.swingAnchors.map(a => ({...a, kind: 'swing-anchor'})),
      ...l.stalactites.filter(a => h.crystals.find(c => c.id === a.id)?.phase === 'hanging').map(a => ({...a, kind: 'crystal'})),
      ...h.blades.dropped.map(a => ({...a, kind: 'blade', z: 10})),
      ...h.traps.map(a => ({...a, kind: ['spent','disarmed'].includes(a.phase) ? 'snare-recover' : 'snare', z: 20}))
    ];
    if (l.ecology) entries.push(...h.ecology.actors.map(a => ({id: `fauna-${a.id}`, kind: a.alive ? 'fauna' : 'fauna-trace', x: a.x, depth: a.depth, z: 28})));
    if (h.skiff) entries.push({id: 'coast-skiff', kind: 'vehicle', x: h.skiff.x, depth: h.skiff.depth, z: 45});
    return entries.filter(a => a.depth === p.depth && Math.abs(a.x - p.x) <= 700 && clearLine(s, p.x, a.x, p.depth, p.z))
      .map(({id, kind, x, depth, z}) => ({id, kind, x, depth, z}));
  }
  function command(s, name) {
    if (!playing(s)) return s;
    const h = ensure(s), p = s.player, c = capabilities(s), l = layout(s);
    if (h.gesture && !['greeting','scan'].includes(name)) h.gesture=null;
    if (name === 'skiff-toggle') {toggleSkiff(s); return s;}
    if (h.skiff?.mounted && name !== 'scan') {s.message = 'Descendre du skiff avant d’utiliser cet équipement.'; return s;}
    if (name === 'sword-toggle' && c.sword) {
      if (h.swordTransition || h.styleTransition) return s;
      if (h.sword === 'deployed') {setSword(s, 'folded'); event(s, 'sword-fold', 'Replier l’épée vers son attache de hanche.');}
      else if (h.energy >= 4 && !h.grapple && !h.blades.stuck && !h.shield) {
        p.selected = s.gear.indexOf('plasma_sword'); p.reload = 0;
        setSword(s, 'deployed'); event(s, 'sword-deploy', 'Déploiement de la charnière de l’épée.');
      }
    }
    if (name === 'sword-style' && c.sword && !h.swordTransition && !h.styleTransition && !h.grapple && !h.shield && !h.blades.stuck) {
      h.gesture = null;
      const to = h.swordStyle === 'tonfa' ? 'sword' : 'tonfa';
      if (h.sword === 'deployed') h.styleTransition = {from: h.swordStyle, to, elapsed: 0, duration: .32};
      else h.swordStyle = to;
      event(s, 'sword-style', to === 'tonfa' ? 'Prise tonfa : portée courte, enchaînement plus rapide.' : 'Prise épée : allonge complète.');
    }
    if (name === 'grapple' && c.tech) grapple(s);
    if (name === 'grapple-swing' && c.tech) grapple(s, 'swing');
    if (name === 'blade-strike') bladeStrike(s);
    if (name === 'blade-throw') throwBlade(s);
    if (name === 'blade-detach' && c.tech && h.blades.stuck) {
      const stuck = h.blades.stuck;
      h.blades.loaded = Math.max(0, h.blades.loaded - 1); dropBlade(s, stuck.x, stuck.depth);
      h.blades.stuck = null;
      event(s, 'blade-detach', 'Gantelet libéré ; une lame reste dans la roche.', stuck.x, stuck.depth);
    }
    if (name === 'blade-reload' && c.tech && !h.blades.stuck && !h.shield && h.blades.loaded < 2 && h.blades.reserve > 0 && !h.blades.reload) {
      h.blades.reload = 1.1; event(s, 'blade-reload', 'Rechargement du gantelet.');
    }
    if (name === 'blade-recover' && c.tech && !h.blades.reload) {
      if (h.blades.stuck && p.depth === h.blades.stuck.depth && Math.abs(p.x - h.blades.stuck.x) <= 130) {
        h.blades.stuck = null; p.cooldown = Math.max(p.cooldown, .35);
        event(s, 'blade-withdraw', 'Lame retirée sans perte.');
      } else {
        const index = h.blades.dropped.findIndex(b => b.depth === p.depth && Math.abs(b.x - p.x) <= 90);
        if (index >= 0 && (h.blades.loaded < 2 || h.blades.reserve < 4)) {
          h.blades.dropped.splice(index, 1);
          if (h.blades.loaded < 2) h.blades.loaded++; else h.blades.reserve++;
          event(s, 'blade-recover', 'Lame récupérée.');
        }
      }
    }
    if (name === 'shield-toggle' && c.tech) {
      h.shield = !h.shield && h.energy >= 8 && !h.grapple && !h.blades.stuck;
      if (h.shield) setSword(s, 'folded', true);
      event(s, 'shield', h.shield ? 'Bouclier frontal actif ; le dos reste exposé.' : 'Bouclier abaissé.');
    }
    if (name === 'triangle-trap' && c.tech && fighting(s) && h.trapCells > 0 && h.traps.length < 2 && p.cooldown <= 0 && !h.grapple && !h.blades.stuck) {
      const x = cap(p.x + p.facing * 125, 30, G.scene(s).width - 30);
      if (clearLine(s, p.x, x, p.depth, 0)) {
        h.trapCells--; h.traps.push({id: `trap-${h.nextId++}`, x, depth: p.depth, arm: .8, ttl: 15,
          phase: 'arming', targetIndex: null, targetId: null, hold: 0});
        h.gesture = null; p.cooldown = .5; event(s, 'trap-arm', 'Energy Snare en armement. Contention temporaire ; C désactive, U récupère.', x);
      }
    }
    if (['trap-disarm', 'trap-recover'].includes(name) && c.tech && !h.grapple && !h.blades.stuck) {
      const range = name === 'trap-recover' ? 140 : 420;
      const trap = h.traps.filter(t => t.depth === p.depth && Math.abs(t.x-p.x) <= range &&
        clearLine(s,p.x,t.x,p.depth,p.z) && (name === 'trap-disarm' ? !['spent','disarmed'].includes(t.phase) : ['spent','disarmed'].includes(t.phase)))
        .sort((a,b) => Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];
      if (trap && name === 'trap-disarm') {
        trap.phase = 'disarmed'; trap.arm = 0; trap.hold = 0; trap.targetIndex = null; trap.targetId = null;
        event(s, 'trap-disarm', 'Champ désactivé ; la cible est libérée. Approcher pour récupérer le dispositif.', trap.x, trap.depth);
      } else if (trap) {
        h.traps.splice(h.traps.indexOf(trap),1); h.trapCells = Math.min(2,h.trapCells+1);
        event(s, 'trap-recover', 'Energy Snare récupéré.', trap.x, trap.depth);
      } else s.message = name === 'trap-recover' ? 'Approcher un Snare désactivé sur le même plan.' : 'Aucun champ actif accessible sur ce plan.';
    }
    if (name === 'greeting' && c.greeting && !h.grapple && !h.blades.stuck && p.z===0 &&
      !s.enemies.some(e => e.hp>0 && Math.abs(e.x-p.x)<650)) {
      // One individual's observed gesture, interpreted for this optional scene.
      // No damage, reward, rank change or universal custom is inferred from it.
      h.gesture = {elapsed: 0, duration: 2.4}; h.shield = false; setSword(s,'folded',true);
      event(s,'greeting','Geste d’accueil de Dek — interprétation animée. Déplacement ou attaque pour interrompre.');
    }
    if (name === 'scan' && c.scan && h.energy >= 4) {
      h.energy -= 4; h.scan = {ttl: 4, targets: targets(s)};
      event(s, 'scan', `${h.scan.targets.length} signature(s) identifiée(s) sur ce plan.`);
      for (const actor of h.ecology.actors) if (actor.depth === p.depth) observeEcology(s, actor, 'scan');
    }
    if (name === 'crystal-strike' && c.cave && fighting(s) && p.cooldown <= 0 && !h.grapple && !h.blades.stuck) {
      const target = l.stalactites.filter(a => a.depth === p.depth && Math.abs(a.x - p.x) <= 500 &&
        (a.x - p.x) * p.facing >= 0 && clearLine(s, p.x, a.x, p.depth, p.z))
        .sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))
        .find(a => h.crystals.find(v => v.id === a.id)?.phase === 'hanging');
      if (target && h.energy >= 8) {
        h.energy -= 8; p.cooldown = .55;
        const crystal = h.crystals.find(v => v.id === target.id);
        crystal.hp--; s.shots.push({x: p.x, end: target.x, depth: p.depth, ttl: .2, kind: 'crystal'});
        if (crystal.hp <= 0) {crystal.phase = 'warning'; crystal.timer = 1.15; event(s, 'crystal-warning', 'Cristal fragilisé : quitter la zone au sol.', target.x);}
        else event(s, 'crystal-crack', 'Le cristal se fissure.', target.x);
      }
    }
    if (name === 'toy-start' && c.toy && fighting(s) && h.toy.phase === 'idle' && p.depth === l.toy.depth && Math.abs(p.x - l.toy.x) <= 180) {
      h.toy.phase = 'windup'; h.toy.timer = .85; h.toy.attempts++;
      event(s, 'toy-start', 'Épreuve : observer le signal, puis parer pendant l’ouverture.');
    }
    if (name === 'toy-parry' && c.toy && fighting(s) && ['windup', 'window'].includes(h.toy.phase)) {
      const success = h.toy.phase === 'window' && p.depth === l.toy.depth && Math.abs(p.x - l.toy.x) <= 180;
      if (success) h.toy.successes++;
      h.toy.phase = 'recovery'; h.toy.timer = 1;
      event(s, success ? 'toy-success' : 'toy-miss', success ? 'Parade réussie. Le mécanisme se referme.' : 'Trop tôt. Recommencer sans blessure ni perte de rang.');
      if (success && h.toy.successes >= 3 && G.scene(s).objectiveType === 'reflex') {
        s.phase = 'outcome'; s.event = 'reflex-trial-complete';
        if (!s.done.includes(s.scene)) s.done.push(s.scene);
        s.message = G.scene(s).canonOutcome;
      }
    }
    if (name === 'rearm' && c.rearm && l.supply.depth === p.depth && Math.abs(p.x - l.supply.x) <= 120 &&
      !s.enemies.some(e => e.hp > 0 && e.depth === p.depth && Math.abs(e.x - p.x) < 400)) {
      h.blades = {loaded: 2, reserve: 4, reload: 0, stuck: null, dropped: []}; h.trapCells = 2;
      h.energy = 100; h.shield = false; setSword(s, 'folded', true); h.grapple = null; h.traps = [];
      event(s, 'rearm', 'Arsenal réapprovisionné au râtelier.');
    }
    return s;
  }
  const commands = new Set(['sword-toggle', 'grapple', 'blade-strike', 'blade-throw', 'blade-detach',
    'blade-reload', 'blade-recover', 'shield-toggle', 'triangle-trap', 'scan', 'crystal-strike', 'toy-start', 'toy-parry', 'rearm', 'skiff-toggle',
    'sword-style', 'grapple-swing', 'trap-disarm', 'trap-recover', 'greeting']);
  function swingPlayer(s, dt, move) {
    const h=ensure(s),g=h.grapple,p=s.player;
    if (!g || g.mode!=='swing') return false;
    const beforeX=p.x,beforeZ=p.z;
    // Semi-implicit pendulum integration in small bounded substeps. A short
    // winch stage first lifts the rider into clearance above the terrain.
    const steps=Math.max(1,Math.ceil(dt/.0125)),sub=dt/steps;
    for(let i=0;i<steps;i++) {
      if(g.phase==='reel') {
        g.length=Math.max(g.restLength,g.length-520*sub);
        if(g.length<=g.restLength)g.phase='swing';
      } else {
        g.omega+=(-880/g.length*Math.sin(g.angle)+move*2.7*Math.cos(g.angle))*sub;
        g.omega=cap(g.omega*Math.exp(-.22*sub),-3.2,3.2,0);
        g.angle+=g.omega*sub;
        if(Math.abs(g.angle)>1.22){g.angle=cap(g.angle,-1.22,1.22);g.omega*=-.15;}
      }
      const x=g.x+g.length*Math.sin(g.angle),z=g.z-g.length*Math.cos(g.angle)-48;
      if(x<30 || x>G.scene(s).width-30 || firstWall(s,p.x,x,p.depth,Math.min(p.z,z))) {
        g.vx=0;g.vz=0;releaseGrapple(s,'Câble relâché devant un obstacle.');return true;
      }
      p.x=x;p.z=Math.max(0,z);p.vz=0;
    }
    g.vx=cap((p.x-beforeX)/dt,-720,720,0);g.vz=cap((p.z-beforeZ)/dt,-700,700,0);
    if(Math.abs(g.vx)>1)p.facing=Math.sign(g.vx);
    return true;
  }
  function movePlayer(s, dt, input) {
    const p = s.player, h = ensure(s), move = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (moveSkiff(s, dt, move)) return;
    if (move || input.fire) h.gesture=null;
    if (swingPlayer(s,dt,move)) return;
    if (move) p.facing = move;
    if (h.blades.stuck) return;
    let end = p.x + move * 245 * dt;
    if(h.air) {
      h.air.vx=cap(h.air.vx+move*100*dt,-720,720,0)*Math.exp(-.3*dt);
      h.air.remaining=Math.max(0,h.air.remaining-dt);
      end=p.x+h.air.vx*dt;
    }
    if (h.grapple) {
      if (h.grapple.depth !== p.depth || !clearLine(s, p.x, h.grapple.x, p.depth, 0)) {h.grapple = null; return;}
      const dx = h.grapple.x - p.x;
      end = p.x + Math.sign(dx) * Math.min(Math.abs(dx), 700 * dt);
      p.facing = dx >= 0 ? 1 : -1;
      if (Math.abs(end - h.grapple.x) < .001) {h.grapple = null; event(s, 'grapple-arrive', 'Ancrage rejoint.');}
    }
    const wall = firstWall(s, p.x, end, p.depth, p.z);
    if (wall) {
      if(h.air)h.air.vx=0;
      // Permit walking away from the contact face; never tunnel through a pillar.
      if (end > p.x && p.x <= wall.x) end = Math.min(end, wall.x - 16);
      else if (end < p.x && p.x >= wall.x + wall.width) end = Math.max(end, wall.x + wall.width + 16);
      else if (p.x > wall.x && p.x < wall.x + wall.width) end = p.x < wall.x + wall.width / 2 ? wall.x - 16 : wall.x + wall.width + 16;
    }
    p.x = cap(end, 30, G.scene(s).width - 30, p.x);
  }
  function interceptShield(s, dt) {
    const h = ensure(s), p = s.player;
    if (!h.shield || !capabilities(s).tech) return;
    for (const e of s.enemies) {
      if (e.hp <= 0 || !(e.windup > 0 && e.windup <= dt + 1e-10) || e.depth !== p.depth ||
        Math.abs(e.x - p.x) >= 105 || p.z >= 38 || (e.x - p.x) * p.facing < 0) continue;
      const cost = Math.max(8, (G.data.enemies[e.id]?.damage || 0) * (.65 + e.phase * .15));
      if (h.energy < cost) {h.shield = false; event(s, 'shield-break', 'Bouclier épuisé.'); break;}
      h.energy -= cost;
      // Resolve this telegraphed hit before the legacy engine reaches it. No HP
      // refund and no speculative damage is used; rear/air/other-lane hits pass.
      e.windup = 0; e.cooldown = Math.max(.65, 1.6 - e.phase * .2) + dt;
      event(s, 'shield-block', 'Impact frontal arrêté.', e.x, e.depth);
    }
  }
  function blockEnemyGeometry(s) {
    const p = s.player;
    for (const e of s.enemies) {
      if (e.hp > 0 && e.depth === p.depth && !clearLine(s, e.x, p.x, p.depth, p.z)) {
        e.windup = 0; e.cooldown = Math.max(e.cooldown, .2);
      }
    }
  }
  function constrainEnemies(s, previous) {
    for (let i = 0; i < s.enemies.length; ++i) {
      const e = s.enemies[i], start = previous[i];
      if (!Number.isFinite(start) || e.hp <= 0) continue;
      const wall = firstWall(s, start, e.x, e.depth, 0);
      if (!wall) continue;
      if (e.x > start && start <= wall.x) e.x = Math.min(e.x, wall.x - 16);
      else if (e.x < start && start >= wall.x + wall.width) e.x = Math.max(e.x, wall.x + wall.width + 16);
      else if (start > wall.x && start < wall.x + wall.width) e.x = start < wall.x + wall.width / 2 ? wall.x - 16 : wall.x + wall.width + 16;
    }
  }
  function stepWorld(s, dt) {
    const h = ensure(s), l = layout(s);
    for (const trap of h.traps) {
      if (['spent','disarmed'].includes(trap.phase)) continue;
      trap.ttl=Math.max(0,trap.ttl-dt);trap.arm=Math.max(0,trap.arm-dt);
      if(trap.phase==='holding') {
        const target=s.enemies[trap.targetIndex];
        trap.hold=Math.max(0,trap.hold-dt);
        if(!trap.hold || !target || target.id!==trap.targetId || target.hp<=0 || target.depth!==trap.depth) {
          trap.phase='spent';trap.hold=0;trap.targetIndex=null;trap.targetId=null;
          event(s,'trap-release','Le champ se dissipe. Le dispositif peut être récupéré.',trap.x,trap.depth);
        }
        continue;
      }
      if(!trap.ttl){trap.phase='spent';continue;}
      trap.phase=trap.arm>0?'arming':'armed';
      if(trap.arm>0 || !fighting(s))continue;
      const index=s.enemies.findIndex(e => e.hp>0 && e.depth===trap.depth && Math.abs(e.x-trap.x)<=68 &&
        !h.traps.some(t=>t!==trap && t.phase==='holding' && t.targetIndex===s.enemies.indexOf(e)));
      if(index>=0) {
        const target=s.enemies[index];
        trap.phase='holding';trap.targetIndex=index;trap.targetId=target.id;trap.hold=target.maxHp>=200?1.6:4;
        target.windup=0;target.cooldown=Math.max(target.cooldown,.4);
        event(s,'trap-trigger','Cible contenue temporairement. C libère le champ ; aucune mise à mort automatique.',trap.x,trap.depth);
      }
    }
    for (const crystal of h.crystals) {
      if (!fighting(s)) break;
      const position = l.stalactites.find(v => v.id === crystal.id);
      if (!position) continue;
      if (crystal.phase === 'warning') {
        crystal.timer = Math.max(0, crystal.timer - dt);
        if (crystal.timer === 0) crystal.phase = 'falling';
      } else if (crystal.phase === 'falling') {
        crystal.z = Math.max(0, crystal.z - 620 * dt);
        if (crystal.z === 0) {
          crystal.phase = 'spent'; event(s, 'crystal-impact', null, position.x, position.depth);
          // Both sides receive the same hazard; the long warning is the escape opportunity.
          if (s.player.depth === position.depth && Math.abs(s.player.x - position.x) <= 72 && s.player.z < 45) {
            s.player.hp = Math.max(0, s.player.hp - 24);
            if (s.player.hp === 0) {s.phase = 'dead'; s.message = 'Échec : recommencer ce point de contrôle.'; break;}
          }
          for (const e of s.enemies.filter(e => e.depth === position.depth && Math.abs(e.x - position.x) <= 72)) finishDamage(s, e, 56);
        }
      }
    }
    if (l.ecology) stepEcology(s, dt);
    if (h.toy.phase !== 'idle' && fighting(s)) {
      h.toy.timer = Math.max(0, h.toy.timer - dt);
      if (h.toy.timer === 0) {
        if (h.toy.phase === 'windup') {h.toy.phase = 'window'; h.toy.timer = .5; event(s, 'toy-window', 'Parer maintenant.');}
        else if (h.toy.phase === 'window') {h.toy.phase = 'recovery'; h.toy.timer = 1; event(s, 'toy-miss', 'Ouverture manquée. Recommencer sans blessure ni perte de rang.');}
        else h.toy.phase = 'idle';
      }
    }
  }
  function heldEnemies(s) {
    const records=[];
    for(const trap of ensure(s).traps) {
      if(trap.phase!=='holding' || !(trap.hold>0))continue;
      const e=s.enemies[trap.targetIndex];
      if(!e || e.id!==trap.targetId || e.hp<=0 || e.depth!==trap.depth)continue;
      records.push({e,depth:e.depth,x:e.x});
      // The legacy AI has no restraint hook. Make this target inactive during
      // that synchronous tick; always restore its authored plane afterwards.
      e.windup=0;e.cooldown=Math.max(e.cooldown,.4);e.depth=-1;
    }
    return records;
  }
  function stepMotion(s, dt, previousX) {
    const m=ensure(s).motion,vx=cap((s.player.x-previousX)/dt,-720,720,0);
    m.vx+= (vx-m.vx)*(1-Math.exp(-12*dt));
    const steps=Math.max(1,Math.ceil(dt/.0125)),sub=dt/steps;
    for(let i=0;i<steps;i++)for(const [part,factor] of [['cloth',.00055],['dread',.00035]]) {
      const angle=`${part}Angle`,velocity=`${part}Velocity`,target=cap(-m.vx*factor,-.27,.27,0);
      m[velocity]+=(90*(target-m[angle])-14*m[velocity])*sub;
      m[angle]=cap(m[angle]+m[velocity]*sub,-.35,.35,0);
      if(Math.abs(m[angle])<.00001 && Math.abs(m[velocity])<.00001){m[angle]=0;m[velocity]=0;}
    }
  }
  function step(s, elapsed, input = {}) {
    if (!playing(s) || input.paused) return s;
    const dt = cap(elapsed, 0, .05), h = ensure(s), c = capabilities(s);
    if (dt === 0) return s;
    if (!c.tech) {h.shield = false; h.grapple = null;}
    if (!c.sword) setSword(s, 'folded', true);
    else if (s.gear[s.player.selected] !== 'plasma_sword' && h.swordTransition?.to === 'deployed') setSword(s, 'folded', true);
    else if (s.gear[s.player.selected] !== 'plasma_sword') setSword(s, 'folded');
    if (typeof input.shield === 'boolean' && c.tech && !h.skiff?.mounted) {
      h.shield = input.shield && h.energy >= 8 && !h.grapple && !h.blades.stuck;
      if (h.shield) setSword(s, 'folded', true);
    }
    if (h.swordTransition) {
      h.swordTransition.elapsed = Math.min(h.swordTransition.duration, h.swordTransition.elapsed + dt);
      if (h.swordTransition.elapsed + 1e-10 >= h.swordTransition.duration) {
        h.sword = h.swordTransition.to; h.swordTransition = null;
        event(s, h.sword === 'deployed' ? 'sword-ready' : 'sword-holstered', h.sword === 'deployed' ? 'Épée déployée : lame prête.' : 'Épée repliée à la hanche.');
      }
    }
    if(h.styleTransition) {
      h.styleTransition.elapsed=Math.min(h.styleTransition.duration,h.styleTransition.elapsed+dt);
      if(h.styleTransition.elapsed+1e-10>=h.styleTransition.duration){h.swordStyle=h.styleTransition.to;h.styleTransition=null;}
    }
    if(h.gesture){h.gesture.elapsed+=dt;if(h.gesture.elapsed>=h.gesture.duration)h.gesture=null;}
    h.energy = cap(h.energy + (h.shield ? -14 : h.sword === 'deployed' ? -2.5 : 6) * dt, 0, 100);
    if (h.energy <= 0) {h.shield = false; setSword(s, 'folded', true);}
    if (h.blades.reload > 0) {
      h.blades.reload = Math.max(0, h.blades.reload - dt);
      if (!h.blades.reload) {const n = Math.min(2 - h.blades.loaded, h.blades.reserve); h.blades.loaded += n; h.blades.reserve -= n;}
    }
    h.scan.ttl = Math.max(0, h.scan.ttl - dt);
    if (!h.scan.ttl) h.scan.targets = [];
    const previousX=s.player.x;
    movePlayer(s, dt, input);
    if (input.fire) attack(s);
    if (!playing(s)) return s;
    if (fighting(s)) {blockEnemyGeometry(s); interceptShield(s, dt);}
    const enemyPositions = s.enemies.map(e => e.x);
    const held=heldEnemies(s),swingZ=h.grapple?.mode==='swing'?s.player.z:null;
    try {base.step(s, dt, {...input, left: false, right: false, fire: false});}
    finally {for(const record of held){record.e.depth=record.depth;record.e.x=record.x;}}
    if(swingZ!==null){s.player.z=swingZ;s.player.vz=0;}
    if(h.air) {
      h.air.z=s.player.z;h.air.vz=s.player.vz;
      if(!h.air.remaining || s.player.z===0)h.air=null;
    }
    if (fighting(s)) {constrainEnemies(s, enemyPositions); blockEnemyGeometry(s); stepWorld(s, dt);}
    stepMotion(s,dt,previousX);
    return s;
  }
  function normalizedEcology(s, raw) {
    const e = initialEcology(s);
    if (!raw || typeof raw !== 'object' || !e.actors.length) return e;
    if (raw.schema != null && raw.schema !== 2) throw new Error('Version de la faune Badlands non prise en charge.');
    if (raw.schema === 2) {
      e.phase = ecologyPhases.includes(raw.phase) ? raw.phase : 'idle';
      e.timer = cap(raw.timer, 0, 86400);
    } else {
      // Earlier saves stored only a visual stage clock. Keep the attained
      // scene state without inventing a witnessed event for the new objective.
      e.phase = raw.timer >= 8 ? 'complete' : raw.timer >= 4 ? 'feeding' : 'idle';
    }
    const at = layout(s).ecology, index = ecologyPhases.indexOf(e.phase);
    e.stage = index >= 8 ? 2 : index >= 4 ? 1 : 0;
    for (const actor of e.actors) {
      const old = Array.isArray(raw.actors) ? raw.actors.find(a => a?.id === actor.id) : null;
      actor.x = cap(old?.x, Math.max(30, at.x - 250), Math.min(G.scene(s).width - 30, at.x + 600), actor.x);
      actor.facing = old?.facing === 1 ? 1 : old?.facing === -1 ? -1 : actor.facing;
      actor.alive = actor.id === 'beetle' ? e.stage === 0 : actor.id === 'scorpion' ? e.stage < 2 : true;
      actor.action = !actor.alive ? 'dead' : 'idle';
      if (actor.id === 'beetle' && e.phase === 'stalk') actor.action = 'walk';
      if (actor.id === 'scorpion') {
        if (e.phase === 'stalk') actor.action = 'walk';
        else if (e.phase === 'scorpion-windup') actor.action = 'windup';
        else if (e.phase === 'scorpion-strike') actor.action = 'strike';
        else if (e.stage === 1) actor.action = 'feed';
      }
      if (actor.id === 'lizard') {
        if (e.phase === 'lizard-stalk') actor.action = 'walk';
        else if (e.phase === 'lizard-windup') actor.action = 'windup';
        else if (e.phase === 'lizard-strike') actor.action = 'strike';
        else if (e.phase === 'complete') actor.action = 'feed';
      }
      actor.actionTime = old?.action === actor.action ? cap(old.actionTime, 0, 86400) : 0;
    }
    // Keep imported positions inside the same local encounter and within
    // acquisition range. Corrupt coordinates must not strand the observation.
    const [beetle, scorpion, lizard] = e.actors;
    beetle.x = Math.min(at.x + 120, beetle.x);
    if (scorpion.x < beetle.x || scorpion.x > beetle.x + 280.01)
      scorpion.x = cap(scorpion.x, beetle.x + 42, beetle.x + 280);
    if (lizard.x < scorpion.x || lizard.x > scorpion.x + 500.01)
      lizard.x = cap(lizard.x, scorpion.x + 64, scorpion.x + 500);
    if (Array.isArray(raw.observed)) e.observed = [...new Set(raw.observed.filter(id =>
      e.actors.some(a => a.id === id && !a.alive)))].slice(0, 2);
    e.observedKills = e.observed.length;
    return e;
  }
  function normalized(s, raw) {
    const h = initial(s);
    if (!raw || typeof raw !== 'object') return h;
    if (raw.schema != null && raw.schema !== 1) throw new Error('Version de l’arsenal Badlands non prise en charge.');
    const c = capabilities(s), width = G.scene(s).width;
    h.energy = cap(raw.energy, 0, 100, 100);
    h.sword = c.sword && s.gear[s.player.selected] === 'plasma_sword' && raw.sword === 'deployed' && h.energy > 0 ? 'deployed' : 'folded';
    h.swordStyle = raw.swordStyle==='tonfa'?'tonfa':'sword';
    const transition = raw.swordTransition;
    if (c.sword && transition && ['folded', 'deployed'].includes(transition.from) &&
      ['folded', 'deployed'].includes(transition.to) && transition.to !== transition.from &&
      (transition.to === 'folded' || (h.energy > 0 && s.gear[s.player.selected] === 'plasma_sword'))) {
      const duration = transition.to === 'deployed' ? .55 : .4;
      h.sword = transition.from;
      h.swordTransition = {from: transition.from, to: transition.to, elapsed: cap(transition.elapsed, 0, duration), duration};
    }
    const style=raw.styleTransition;
    if(c.sword && h.sword==='deployed' && !h.swordTransition && style &&
      ['sword','tonfa'].includes(style.from) && ['sword','tonfa'].includes(style.to) && style.from!==style.to) {
      h.swordStyle=style.from;h.styleTransition={from:style.from,to:style.to,elapsed:cap(style.elapsed,0,.32),duration:.32};
    }
    h.shield = c.tech && raw.shield === true && h.energy >= 8;
    h.blades.loaded = integer(raw.blades?.loaded, 0, 2, 2); h.blades.reserve = integer(raw.blades?.reserve, 0, 4, 4);
    h.blades.reload = cap(raw.blades?.reload, 0, 1.1);
    const ids = new Set();
    if (Array.isArray(raw.blades?.dropped)) for (const v of raw.blades.dropped.slice(0, 6)) {
      if (!v || typeof v.id !== 'string' || !/^blade-[1-9]\d{0,8}$/.test(v.id) || ids.has(v.id) ||
        h.blades.dropped.length >= 6 - h.blades.loaded - h.blades.reserve || !Number.isFinite(v.x) || !Number.isInteger(v.depth) || v.depth < 0 || v.depth > 3) continue;
      ids.add(v.id); h.blades.dropped.push({id: v.id, x: cap(v.x, 30, width - 30), depth: v.depth});
    }
    const stuck = raw.blades?.stuck, obstacle = layout(s).obstacles.find(o => o.id === stuck?.obstacleId);
    if (c.tech && h.blades.loaded > 0 && obstacle && obstacle.depth === s.player.depth && Math.abs(s.player.x - cap(stuck.x, obstacle.x, obstacle.x + obstacle.width, obstacle.x)) <= 130) {
      h.blades.stuck = {obstacleId: obstacle.id, x: stuck.x <= obstacle.x + obstacle.width / 2 ? obstacle.x : obstacle.x + obstacle.width, depth: obstacle.depth};
    }
    h.trapCells = integer(raw.trapCells, 0, 2, 2);
    if (c.tech && Array.isArray(raw.traps)) for (const t of raw.traps.slice(0, 2)) {
      if (!t || !/^trap-[1-9]\d{0,8}$/.test(t.id) || ids.has(t.id) || !Number.isFinite(t.x) ||
        !Number.isInteger(t.depth) || t.depth < 0 || t.depth > 3 ||
        (!(t.ttl>0) && !['spent','disarmed'].includes(t.phase)) || h.traps.length >= 2 - h.trapCells) continue;
      const trap={id:t.id,x:cap(t.x,30,width-30),depth:t.depth,arm:cap(t.arm,0,.8),ttl:cap(t.ttl,0,15),
        phase:cap(t.arm,0,.8)>0?'arming':'armed',targetIndex:null,targetId:null,hold:0};
      if(['spent','disarmed'].includes(t.phase)){trap.phase=t.phase;trap.arm=0;}
      else if(t.phase==='holding') {
        const index=Number.isInteger(t.targetIndex)?t.targetIndex:-1,target=s.enemies[index];
        if(target && target.id===t.targetId && target.hp>0 && target.depth===trap.depth && Math.abs(target.x-trap.x)<=68 &&
          !h.traps.some(v=>v.targetIndex===index)) {
          trap.phase='holding';trap.arm=0;trap.targetIndex=index;trap.targetId=target.id;
          trap.hold=cap(t.hold,0,target.maxHp>=200?1.6:4);
          target.windup=0;
          if(!trap.hold){trap.phase='spent';trap.targetIndex=null;trap.targetId=null;}
        } else trap.phase='spent';
      }
      ids.add(t.id);h.traps.push(trap);
    }
    const swing=raw.grapple?.mode==='swing';
    const anchor = (swing?layout(s).swingAnchors:layout(s).anchors).find(a => a.id === raw.grapple?.anchorId);
    if (c.tech && anchor && !h.blades.stuck && anchor.depth === s.player.depth &&
      Math.abs(anchor.x - s.player.x) <= 620 && (swing || clearLine(s, s.player.x, anchor.x, anchor.depth, 0))) {
      h.grapple = {anchorId: anchor.id, x: anchor.x, depth: anchor.depth, mode:swing?'swing':'reel'};
      if(swing) {
        const g=h.grapple,old=raw.grapple;
        Object.assign(g,{z:anchor.z,length:cap(old.length,60,700,210),restLength:cap(old.restLength,60,210,210),
          angle:cap(old.angle,-1.45,1.45),omega:cap(old.omega,-3.2,3.2),phase:old.phase==='swing'?'swing':'reel',
          vx:cap(old.vx,-720,720),vz:cap(old.vz,-700,700)});
        g.restLength=Math.min(g.restLength,g.length);
        const x=g.x+g.length*Math.sin(g.angle),z=g.z-g.length*Math.cos(g.angle)-48;
        if(x<30-1e-8 || x>width-30+1e-8 || z< -1e-8 || z>400 || Math.abs(x-s.player.x)>2 || firstWall(s,x,x,g.depth,Math.max(0,z)))h.grapple=null;
        else{s.player.x=cap(x,30,width-30);s.player.z=Math.max(0,z);s.player.vz=0;}
      }
    }
    if(!h.grapple && c.tech && raw.air && raw.air.remaining>0) {
      const z=cap(raw.air.z,0,400),vz=cap(raw.air.vz,-900,360);
      if(z>0 && !firstWall(s,s.player.x,s.player.x,s.player.depth,z)) {
        h.air={vx:cap(raw.air.vx,-720,720),remaining:cap(raw.air.remaining,0,3),z,vz};
        s.player.z=z;s.player.vz=vz;
      }
    }
    for(const key of ['vx','clothAngle','clothVelocity','dreadAngle','dreadVelocity']) {
      const limit=key==='vx'?720:key.endsWith('Angle')?.35:10;
      h.motion[key]=cap(raw.motion?.[key],-limit,limit,0);
    }
    if(c.greeting && playing(s) && raw.gesture && raw.gesture.elapsed>=0 && raw.gesture.elapsed<2.4 &&
      !s.enemies.some(e=>e.hp>0 && Math.abs(e.x-s.player.x)<650))h.gesture={elapsed:raw.gesture.elapsed,duration:2.4};
    for (const crystal of h.crystals) {
      const v = Array.isArray(raw.crystals) ? raw.crystals.find(v => v?.id === crystal.id) : null;
      if (!v) continue;
      crystal.hp = integer(v.hp, 0, 2, 2);
      if (['warning', 'falling', 'spent'].includes(v.phase) && crystal.hp === 0) {
        crystal.phase = v.phase; crystal.timer = cap(v.timer, 0, 1.15);
        crystal.z = v.phase === 'spent' ? 0 : cap(v.z, 0, crystal.z, crystal.z);
      } else crystal.hp = Math.max(1, crystal.hp);
    }
    h.ecology = normalizedEcology(s, raw.ecology);
    if (h.skiff && raw.skiff && typeof raw.skiff === 'object') {
      if (raw.skiff.schema != null && raw.skiff.schema !== 1) throw new Error('Version du skiff Badlands non prise en charge.');
      const route = layout(s).skiff, v = h.skiff;
      v.depth = route.depths.includes(raw.skiff.depth) ? raw.skiff.depth : route.depth;
      const x = cap(raw.skiff.x, route.minX, route.maxX, route.x);
      v.x = constrainSkiff(route, x, x, v.depth);
      v.facing = raw.skiff.facing === -1 ? -1 : 1;
      v.mounted = raw.skiff.mounted === true && playing(s) && s.player.depth === v.depth && Math.abs(s.player.x - v.x) <= 100;
      v.speed = v.mounted ? cap(raw.skiff.speed, -620, 620) : 0;
      if (v.mounted) {
        s.player.x = v.x; s.player.depth = v.depth; s.player.facing = v.facing; s.player.z = 0; s.player.vz = 0;
        h.shield = false; h.grapple = null; h.air=null;h.gesture=null;h.blades.stuck = null;
      }
    }
    h.toy.attempts = integer(raw.toy?.attempts, 0, 100000);
    h.toy.successes = integer(raw.toy?.successes, 0, h.toy.attempts);
    if (c.toy && ['windup', 'window', 'recovery'].includes(raw.toy?.phase)) {
      h.toy.phase = raw.toy.phase; h.toy.timer = cap(raw.toy.timer, 0, raw.toy.phase === 'window' ? .5 : 1);
    }
    const maxId = [...ids].reduce((n, id) => Math.max(n, Number(id.split('-')[1]) || 0), 0);
    h.nextId = Math.max(maxId + 1, integer(raw.nextId, 1, 999999999, 1));
    if (h.shield || h.grapple || h.blades.stuck || h.skiff?.mounted) {h.sword = 'folded'; h.swordTransition = null;h.styleTransition=null;}
    // Rebuild scan markers after restoring world state: imported saves cannot
    // inject phantom enemies or resurrect an already fallen crystal in the HUD.
    h.scan.ttl = c.scan ? cap(raw.scan?.ttl, 0, 4) : 0;
    s.huntKit = h;
    if (h.scan.ttl > 0) h.scan.targets = targets(s);
    return h;
  }
  G.create = (...args) => {const s = base.create(...args); ensure(s); return s;};
  G.attack = attack;
  G.step = step;
  G.action = (s, name) => {
    const h = ensure(s);
    if (commands.has(name)) return command(s, name);
    if (name === 'fire') {attack(s); return s;}
    if (h.skiff?.mounted && playing(s)) {
      if (name === 'depth') {
        const route = layout(s).skiff, v = h.skiff, depth = route.depths.find(d => d !== v.depth);
        if (skiffWall(route, v.x, v.x, depth)) s.message = 'La strate occupe ce plan. Freiner ou la contourner avant de changer de plan.';
        else {v.depth = depth; s.player.depth = depth; event(s, 'skiff-lane', 'Skiff : changement de plan.', v.x, depth);}
        return s;
      }
      if (['jump', 'cycle', 'reload', 'heal', 'interact'].includes(name)) {
        s.message = 'Descendre du skiff pour interagir à pied.'; return s;
      }
    }
    if (h.blades.stuck && ['depth', 'jump', 'cycle'].includes(name)) {s.message = 'Détacher ou retirer la lame avant de repartir.'; return s;}
    if(h.grapple?.mode==='swing' && name==='jump'){releaseGrapple(s);return s;}
    if(['depth','jump','cycle','interact'].includes(name))h.gesture=null;
    if (name === 'depth' && playing(s)) {
      const depth = (s.player.depth + 1) % 4;
      if (firstWall(s, s.player.x, s.player.x, depth, 0)) {s.message = 'Passage occupé par une colonne ; se décaler avant de changer de plan.'; return s;}
      h.grapple = null;h.air=null;
    }
    const next = base.action(s, name);
    if (next !== s) {
      const fresh = initial(next);
      // A retry is the existing checkpoint reset. Normal exits carry the actual
      // remaining ammunition and energy, rather than refill at every doorway.
      if (name !== 'retry' && next.campaign === s.campaign) {
        fresh.energy = h.energy; fresh.blades.loaded = h.blades.loaded;
        fresh.blades.reserve = h.blades.reserve; fresh.trapCells = h.trapCells;
        fresh.toy.attempts = h.toy.attempts; fresh.toy.successes = h.toy.successes;
        fresh.nextId = h.nextId;
        fresh.swordStyle=h.swordStyle;
      }
      next.huntKit = fresh;
    } else if (s.gear[s.player.selected] !== 'plasma_sword') {
      if (h.swordTransition?.to === 'deployed') setSword(s, 'folded', true);
      else setSword(s, 'folded');
    }
    return next;
  };
  G.restore = raw => {
    const v = typeof raw === 'string' ? JSON.parse(raw) : copy(raw);
    const s = base.restore(v); s.huntKit = normalized(s, v.huntKit);
    if (s.campaign === 'expedition' && s.scene === 'bl_kalisk') {
      for (const e of s.enemies) if (e.id === 'kalisk_boss') {
        e.hp = Math.max(e.hp, e.maxHp * .45);
        e.phase = e.hp <= e.maxHp / 3 ? 3 : e.hp <= e.maxHp * 2 / 3 ? 2 : 1;
      }
    }
    return s;
  };
  function summary(s) {
    const h = s.huntKit || initial(s), c = capabilities(s);
    if (!c.yautja && !c.scan) return '';
    return `Énergie ${Math.ceil(h.energy)}%${c.sword ? ` · ${h.swordStyle==='tonfa'?'Tonfa':'Épée'} ${h.swordTransition || h.styleTransition ? 'en mouvement' : h.sword === 'deployed' ? 'active' : 'repliée'}` : ''}` +
      (c.tech ? ` · Lames ${h.blades.loaded}/2 + ${h.blades.reserve}${h.blades.reload ? ' (recharge)' : ''}${h.blades.stuck ? ' (coincée)' : ''} · Pièges ${h.trapCells}` : '') +
      (h.shield ? ' · Bouclier frontal' : '') + (h.skiff?.mounted ? ' · Skiff piloté' : '') +
      (h.grapple?.mode==='swing'?' · Balancier — A/D, B lâcher':'') +
      (h.traps.some(t=>t.phase==='holding')?' · Cible contenue':'') +
      (s.scene === 'bl_fauna' ? ` · Prédations relevées ${h.ecology.observedKills}/2` : '');
  }
  globalThis.BADLANDS_HUNT_KIT = Object.freeze({version: 1, layout, capabilities, targets, summary, ecologyActors, swordPose,tonfaPose});
})();
