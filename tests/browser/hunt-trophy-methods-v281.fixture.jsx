import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import HuntRitesMenuV77 from '../../app/game/HuntRitesMenuV77';
import FieldPackV112 from '../../app/game/FieldPackV112';
import ConservationPanelV112 from '../../app/game/ConservationPanelV112';
import { ConservationSpecimenV271 } from '../../app/game/ConservationSpecimenV271';
import { enemyV7ForId } from '../../app/game/enemyRosterV7';
import { createRitesOfHuntV77, registerRitePreyV77, startHuntRiteV77, stepHuntRiteV77 } from '../../app/game/systems/ritesOfHuntV77';
import { huntRiteMenuSnapshotV77, riteRuntimeContextV77 } from '../../app/game/systems/huntRitesRuntimeV77';
import { carriedFieldSpecimensV112, fieldStashCanTakeV112, moveFieldSpecimenV112 } from '../../app/game/systems/fieldStashV112';
import { emptyHarvestInventoryV112, harvestInventoryForV112, fieldLoadV112, tryCarrySpecimenV112,
  toolConditionAfterUsesV112, flayingToolWorkMultiplierV112, deliverHarvestV112, startConservationV112,
  workConservationV112, pauseConservationV112, resumeConservationV112, repairFieldToolV112,
  archiveMountedSpecimenV112 } from '../../app/game/systems/harvestInventoryV112';
import { drawFieldTrophyPartV281 } from '../../app/game/systems/huntTrophyPartsV281';

// Controlled defeated actor and campaign stock. Every admission, preview,
// field transfer and conservation action below delegates to production code.
// This fixture does not mount HuntCanvas, simulate combat or fly an extraction.
const missionId = 'jungle-vey', encounterRun = 7, corpseId = 'qa-human-v281';
const actor = { x: 470, y: 452, width: 72, height: 116, health: 100, grounded: true, climbing: false };
const prey = [{ id: corpseId, archetype: 'colonial-marine', kind: 'human', x: 500, y: 508,
  width: 40, height: 60, health: 0, maxHealth: 80, alive: false, active: true, boss: false,
  riteDefeatedAt: 1, riteIntegrityLossV112: 12 }];
const world = { width: 1200, floorY: 568, platforms: [] };
const label = id => enemyV7ForId(id)?.name ?? id;
const plain = value => JSON.parse(JSON.stringify(value));
const toolReceipts = rites => rites.completedEventIds.filter(id => id.startsWith('flay:') || id.startsWith('harvest-'));
const texturePaths = {
  human: '/game/rituals/v270/flayed-human.png',
  skull: '/game/rituals/v270/human-skull.png',
  spine: '/game/assets/v3/actors/yautja/hunter/trophies/registered/trophy-spine.webp',
};
const imageFailures = [], images = {};
await Promise.all(Object.entries(texturePaths).map(async ([name, path]) => {
  const image = new Image(); image.src = path;
  try { await image.decode(); images[name] = image; }
  catch { images[name] = null; imageFailures.push(path); }
}));
function pixelDigest(data) {
  let value = 2166136261;
  for (const byte of data) value = Math.imul(value ^ byte, 16777619) >>> 0;
  return value.toString(16).padStart(8, '0');
}
const gallerySamples = {};
const galleryParts = [
  { part: 'head', partId: 'head', label: 'Tête brute' },
  { part: 'skull-spine', partId: 'skull', label: 'Crâne et colonne' },
  { part: 'spine', partId: 'spine', label: 'Colonne seule' },
  { part: 'limb', partId: 'limb', label: 'Avant-bras' },
];
function PartPreview({ part, partId, label: title }) {
  const canvas = useRef(null);
  useEffect(() => {
    const context = canvas.current.getContext('2d');
    context.clearRect(0, 0, 220, 160);
    const ok = drawFieldTrophyPartV281(context, images, { part, anchor: { x: 110, y: 24 }, size: 120,
      elapsed: 2, progress: .8, facing: 1, reducedMotion: true, reducedGore: false });
    const data = context.getImageData(0, 0, 220, 160).data;
    let opaque = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] > 0) opaque++;
    gallerySamples[part] = { ok, opaque, digest: pixelDigest(data), width: 220, height: 160 };
  }, [part]);
  return <article className="qa-part" data-qa-part={part}>
    <h3>{title}</h3><canvas ref={canvas} width={220} height={160} aria-label={`Rendu de terrain : ${title}`} />
    <ConservationSpecimenV271 item={{ speciesId: 'colonial-marine', partId, stage: 'raw' }}
      reducedGore={false} reducedMotion />
  </article>;
}
function Fixture() {
  const model = useRef(null);
  const [, repaint] = useState(0);
  const [view, setView] = useState('field');
  const [notice, setNotice] = useState('Acteur vaincu contrôlé · les règles et menus sont ceux de production.');
  if (!model.current) {
    // Only the fields consumed by delivery/conservation are fixture data.
    // Avoid allocating an entire unrelated campaign while exercising these
    // production contracts in a small browser verification process.
    const save = {profile:{clanMarks:80},inventory:{fieldToolIds:['flaying-tool'],harvestV112:emptyHarvestInventoryV112()},
      missionProgress:{[missionId]:{attempts:encounterRun}}};
    model.current = { save, rites: createRitesOfHuntV77(`${missionId}:${encounterRun}`, missionId),
      selected: corpseId, delivered: false, actions: [] };
    const context = runtimeContext();
    const admitted = registerRitePreyV77(model.current.rites, context.prey[0], context);
    if (!admitted.accepted) throw new Error(admitted.message);
    model.current.rites = admitted.state;
  }
  function runtimeOptions() {
    const current = model.current, ledger = harvestInventoryForV112(current.save.inventory);
    const carried = carriedFieldSpecimensV112(current.rites);
    const toolCondition = toolConditionAfterUsesV112(100, toolReceipts(current.rites).length, ledger.reinforcedTool);
    return { flayingToolOwned: current.save.inventory.fieldToolIds.includes('flaying-tool'),
      grounded: actor.grounded, climbing: actor.climbing, supports: [], toolCondition,
      toolWorkMultiplier: flayingToolWorkMultiplierV112(toolCondition),
      fieldLoad: () => fieldLoadV112(carried, 'hunter'),
      acceptSpecimen: item => tryCarrySpecimenV112(carried, item, 'hunter').ok,
      specimenPreview: item => { const result = tryCarrySpecimenV112(carried, item, 'hunter');
        return { accepted: result.ok, reason: result.reason ?? '', projectedLoad: fieldLoadV112([...carried, item], 'hunter') }; },
    };
  }
  function runtimeContext() {
    return riteRuntimeContextV77(model.current.rites, actor, prey, label, false, runtimeOptions());
  }
  function currentMenu() {
    return huntRiteMenuSnapshotV77(model.current.rites, runtimeContext().actor, model.current.selected, true, runtimeOptions());
  }
  function changed(message) {
    if (message) setNotice(message);
    repaint(count => count + 1);
  }
  function riteAction(action, methodV281) {
    const result = startHuntRiteV77(model.current.rites, corpseId, action, runtimeContext(),
      methodV281 ? { methodV281 } : {});
    model.current.rites = result.state;
    model.current.actions.push({ kind: 'rite', action, methodV281, accepted: result.accepted, message: result.message });
    changed(result.message);
    return { accepted: result.accepted, message: result.message };
  }
  function advance(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0 || seconds > 60) throw new Error('Invalid controlled simulation budget');
    let remaining = seconds, last;
    while (remaining > 1e-8 && model.current.rites.operation) {
      const delta = Math.min(.05, remaining);
      last = stepHuntRiteV77(model.current.rites, delta, runtimeContext());
      model.current.rites = last.state; remaining -= delta;
    }
    changed(last?.message);
    return snapshot();
  }
  function bagAction(action, id) {
    const result = moveFieldSpecimenV112(model.current.rites, action, id, actor, world, 'hunter',
      { suspended: false, operationActive: !!model.current.rites.operation });
    model.current.rites = result.state;
    model.current.actions.push({ kind: 'bag', action, id, accepted: result.accepted });
    changed(result.message);
  }
  function deliver() {
    const current = model.current;
    const uses = toolReceipts(current.rites).map(receipt => `${current.rites.runId}:${receipt}`);
    const result = deliverHarvestV112(current.save, carriedFieldSpecimensV112(current.rites), uses, true, missionId, encounterRun);
    if (result.ok) { current.save = { ...current.save, inventory: result.inventory }; current.delivered = true; }
    current.actions.push({ kind: 'controlled-delivery', ok: result.ok, reason: result.reason });
    changed(result.reason || 'Résultat d’extraction contrôlé enregistré par deliverHarvestV112.');
    if (result.ok) setView('workshop');
    return { ok: result.ok, reason: result.reason };
  }
  function conserve(action, id) {
    const operations = { start: startConservationV112, work: workConservationV112, pause: pauseConservationV112,
      resume: resumeConservationV112, repair: repairFieldToolV112, archive: archiveMountedSpecimenV112 };
    const operation = operations[action];
    if (!operation) return { ok: false, message: 'Action hors du scénario de vérification.' };
    const result = operation(model.current.save, id);
    model.current.save = result.save;
    model.current.actions.push({ kind: 'conservation', action, id, ok: result.ok, message: result.message });
    changed(result.message);
    return { ok: result.ok, message: result.message };
  }
  function snapshot() {
    const current = model.current;
    return plain({ rites: current.rites, menu: currentMenu(), carried: carriedFieldSpecimensV112(current.rites),
      ledger: harvestInventoryForV112(current.save.inventory), marks: current.save.profile.clanMarks,
      delivered: current.delivered, actions: current.actions });
  }
  useEffect(() => {
    window.huntTrophyMethodsV281 = { ready: true, snapshot, advance, deliver, conserve,
      gallery: () => plain(gallerySamples), assets: () => ({ failures: [...imageFailures],
        images: Object.fromEntries(Object.entries(images).map(([name, image]) => [name, image ?
          { path: texturePaths[name], width: image.naturalWidth, height: image.naturalHeight } : null])) }) };
    return () => { delete window.huntTrophyMethodsV281; };
  });
  const current = model.current, menu = currentMenu();
  const nearby = (current.rites.stashedSpecimensV112 ?? []).map(entry => {
    const item = current.rites.specimensV112.find(specimen => specimen.id === entry.specimenId);
    return { item, distance: Math.hypot(entry.x - (actor.x + actor.width / 2), entry.y - (actor.y + actor.height / 2)),
      canTake: fieldStashCanTakeV112(current.rites, item.id, actor, world, 'hunter') };
  });
  return <main className="qa-shell">
    <header className="qa-header"><p>V281 · vérification ciblée de composants de production</p>
      <h1>Prélèvement et conservation</h1>
      <nav aria-label="Scénarios de vérification">
        <button type="button" onClick={() => setView('field')}>Terrain</button>
        <button type="button" onClick={() => setView('workshop')}>Atelier</button>
        <button type="button" onClick={() => setView('parts')}>Pièces</button>
      </nav><p role="status" data-qa-feedback>{notice}</p>
    </header>
    {view === 'field' && <section className="qa-field" aria-label="Terrain contrôlé">
      <div className="qa-pack">
        <p>Un combattant humain vaincu · intégrité conservée par les règles anatomiques.</p>
        <FieldPackV112 carried={carriedFieldSpecimensV112(current.rites)} nearby={nearby}
          canDrop={!current.rites.operation && !current.rites.carryingCorpseId} disabled={current.delivered} onAction={bagAction} />
        <button type="button" className="qa-transfer" disabled={!!current.rites.operation || !carriedFieldSpecimensV112(current.rites).length}
          onClick={deliver}>Transférer les prises à l’atelier</button>
        <small>Commande du banc de vérification : soumet le résultat à la fonction de livraison de production.</small>
      </div>
      <HuntRitesMenuV77 menu={menu} onOpen={() => { current.selected = corpseId; changed(); }}
        onClose={() => { current.selected = null; current.rites = { ...current.rites, operation: null }; changed('Menu fermé.'); }}
        onAction={riteAction} />
    </section>}
    {view === 'workshop' && <ConservationPanelV112 inventory={current.save.inventory}
      clanMarks={current.save.profile.clanMarks} atForge={false} reducedGore={false} reducedMotion onAction={conserve} />}
    {view === 'parts' && <section aria-label="Rendus des pièces" data-qa-gallery>
      <h2>Pièces de terrain et aperçu d’atelier</h2>
      <p>Textures du dépôt, helper Canvas et composant de conservation de production.</p>
      <div className="qa-gallery">{galleryParts.map(part => <PartPreview key={part.part} {...part} />)}</div>
    </section>}
  </main>;
}
createRoot(document.getElementById('root')).render(<Fixture />);
