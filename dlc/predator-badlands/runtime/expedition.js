/* Runtime-only campaign choices and appearance. Saves are isolated by campaign and hunter. */
(() => {
  'use strict';
  const G = globalThis.BADLANDS_V2, info = globalThis.BADLANDS_EXPEDITION_DATA;
  const base = {create: G.create, action: G.action, step: G.step, restore: G.restore};
  const fresh = () => ({schema: 1, prey: 'serpent', tunic: true, arrivalAnnounced: false, arrivalAt: null});
  const init = s => {if (s.campaign === 'expedition' && !s.expedition) s.expedition = fresh(); return s;};
  const consoleAvailable = s => s?.scene === 'bl_cockpit' && ['play', 'exit'].includes(s.phase) &&
    s.player.depth === 1 && Math.abs(s.player.x - 420) < 120;
  G.create = (...args) => init(base.create(...args));
  G.step = (s, dt, input) => {
    const previousElapsed = s.elapsed;
    const result = init(base.step(s, dt, input));
    if (result.campaign === 'expedition' && result.scene === 'bl_cockpit' &&
        result.elapsed > previousElapsed && ['play','exit'].includes(result.phase) &&
        result.elapsed >= 3 && !result.expedition.arrivalAnnounced) {
      result.expedition.arrivalAnnounced = true; result.expedition.arrivalAt = result.elapsed;
      result.message = 'Vaisseau : signature en approche. Choisir la proie au cockpit puis rejoindre le sas.';
    }
    return result;
  };
  G.action = (s, name) => {
    init(s);
    if (s.campaign !== 'expedition') return base.action(s, name);
    if (name.startsWith('prey:')) {
      const prey = info.preys.find(p => p.id === name.slice(5));
      if (prey && consoleAvailable(s)) {
        s.expedition.prey = prey.id; s.message = `Proie sélectionnée : ${prey.title}. Rejoindre la sortie pour partir.`;
        if (s.phase === 'play') {
          s.nodes.forEach(n => {n.taken = true;}); s.puzzle = s.nodes.length;
          s.phase = 'outcome'; s.event = 'hologram-prey-selected';
          if (!s.done.includes(s.scene)) s.done.push(s.scene);
        }
      }
      return s;
    }
    if (name === 'tunic-toggle') {
      if (['play', 'exit'].includes(s.phase)) s.expedition.tunic = !s.expedition.tunic;
      return s;
    }
    // The cockpit objective is the actual holographic choice, not a generic relay.
    if (s.scene === 'bl_cockpit' && s.phase === 'play' && name === 'interact') {
      s.message = consoleAvailable(s) ? 'Ouvrir l’hologramme de chasse (P) pour choisir une proie.' : 'La console se trouve au deuxième plan.';
      return s;
    }
    const meta = {...s.expedition}, from = s.scene;
    const leavingCockpit = from === 'bl_cockpit' && s.phase === 'exit' && name === 'interact' && s.player.x >= G.scene(s).width - 170;
    let result = base.action(s, name);
    if (leavingCockpit && result.scene !== from) {
      const selected = info.preys.find(p => p.id === meta.prey);
      const kit = result.huntKit;
      result = G.create('expedition', selected.scene, result.done);
      result.huntKit.energy = kit.energy; result.huntKit.blades.loaded = kit.blades.loaded;
      result.huntKit.blades.reserve = kit.blades.reserve; result.huntKit.trapCells = kit.trapCells;
      result.huntKit.nextId = kit.nextId;
      result.huntKit.toy.attempts = kit.toy.attempts; result.huntKit.toy.successes = kit.toy.successes;
    }
    init(result);
    if (result !== s) result.expedition = name === 'retry'
      ? {...fresh(), prey: meta.prey, tunic: meta.tunic} : meta;
    return result;
  };
  G.restore = raw => {
    const v = typeof raw === 'string' ? JSON.parse(raw) : raw;
    const s = init(base.restore(raw));
    if (s.campaign === 'expedition') {
      const old = v?.expedition;
      if (old?.schema != null && old.schema !== 1) throw new Error('Version de l’expédition non prise en charge.');
      s.expedition.prey = info.preys.some(p => p.id === old?.prey) ? old.prey : 'serpent';
      s.expedition.tunic = old?.tunic !== false;
      s.expedition.arrivalAnnounced = old?.arrivalAnnounced === true;
      s.expedition.arrivalAt = s.expedition.arrivalAnnounced && Number.isFinite(old?.arrivalAt) && old.arrivalAt >= 0 && old.arrivalAt <= s.elapsed ? old.arrivalAt : null;
    }
    return s;
  };
  globalThis.BADLANDS_EXPEDITION = Object.freeze({consoleAvailable});
})();
