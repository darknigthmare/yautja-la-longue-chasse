import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const BIBLE_COMPLEMENT_DIRECTORY = 'docs/campagne/complements-20261203';
export const REQUIRED_DOMAINS = [
  'vision', 'lore', 'coherence', 'menuDesign', 'hud', 'gameplayDesign', 'gameplay',
  'combat', 'ai', 'levelDesign', 'worldDesign', 'narrative', 'quests', 'progression',
  'gameLength', 'cinematics', 'narration', 'sfx', 'music', 'vfx', 'artDirection',
  'animation', 'customization', 'companions', 'mobility', 'shipsSpace',
  'economyCrafting', 'gameModes', 'multiplayer', 'accessibility', 'localization',
  'saveSystems', 'technology', 'performance', 'qualityAssurance', 'production',
];

const nonempty = value => typeof value === 'string' && value.trim().length > 0;
const digest = text => createHash('sha256').update(text).digest('hex');

/**
 * Search distinct (room, held keys) states. Never union keys from incompatible
 * branches. `grants` denotes successful completion of a documented room action,
 * not evidence that entering a runtime room resolves its fight or objective.
 * World states are fixed snapshots, not a physics or timed-hazard simulation.
 */
export function reachableDesignStates(graph, worldState, start = graph.entry, initialKeys = graph.initialKeys ?? []) {
  const rooms = new Map(graph.rooms.map(room => [room.id, room]));
  const exits = new Map(graph.rooms.map(room => [room.id, []]));
  for (const edge of graph.edges) exits.get(edge.from)?.push(edge);
  const pending = [{ room: start, keys: [...initialKeys] }];
  const seen = new Set();
  const states = [];
  while (pending.length) {
    const current = pending.pop();
    const room = rooms.get(current.room);
    if (!room) continue;
    const keys = new Set([...current.keys, ...(room.grants ?? [])]);
    const ordered = [...keys].sort();
    const identity = JSON.stringify([room.id, ordered]);
    if (seen.has(identity)) continue;
    seen.add(identity);
    states.push({ room: room.id, keys: ordered });
    for (const exit of exits.get(room.id) ?? []) {
      if (exit.states && !exit.states.includes(worldState)) continue;
      if (!(exit.requires ?? []).every(key => keys.has(key))) continue;
      pending.push({ room: exit.to, keys: ordered });
    }
  }
  return states;
}

const meetsGoal = (state, graph) => state.room === graph.goal &&
  (graph.requiredKeysAtGoal ?? []).every(key => state.keys.includes(key));

export function validateDesignGraph(graph) {
  const issues = [];
  const prefix = `graphe ${graph.id}`;
  const ids = graph.rooms.map(room => room.id);
  const known = new Set(ids);
  const worldIds = new Set(graph.states.map(state => state.id));
  if (known.size !== ids.length) issues.push(`${prefix} : salle dupliquée`);
  for (const key of ['entry', 'goal', 'boss']) {
    if (!known.has(graph[key])) issues.push(`${prefix} : ${key} absent`);
  }
  for (const edge of graph.edges) {
    if (!known.has(edge.from) || !known.has(edge.to)) issues.push(`${prefix} : connexion vers une salle absente`);
    if (edge.states?.some(state => !worldIds.has(state))) issues.push(`${prefix} : état de connexion inconnu`);
  }
  if (graph.expectedRooms && ids.length !== graph.expectedRooms) issues.push(`${prefix} : nombre de salles incorrect`);
  if (graph.expectedSubregions && new Set(graph.rooms.map(room => room.subregion)).size !== graph.expectedSubregions) {
    issues.push(`${prefix} : nombre de sous-régions incorrect`);
  }
  if (!nonempty(graph.kind) || !graph.rooms.every(room => nonempty(room.playerExperience))) {
    issues.push(`${prefix} : expérience ou portée de conception manquante`);
  }
  if (issues.length) return { issues, explored: 0 };
  let explored = 0;
  for (const world of graph.states) {
    const states = reachableDesignStates(graph, world.id);
    explored += states.length;
    if (!states.some(state => meetsGoal(state, graph))) issues.push(`${prefix}/${world.id} : objectif inaccessible avec ses preuves`);
    const reachedRooms = new Set(states.map(state => state.room));
    const missingRooms = ids.filter(id => !reachedRooms.has(id));
    if (missingRooms.length) issues.push(`${prefix}/${world.id} : salles sans accès : ${missingRooms.join(', ')}`);
    // Check return from every reachable room/key state, keeping the keys actually
    // obtained on that route. A one-way branch must not strand the player.
    for (const state of states) {
      const onward = reachableDesignStates(graph, world.id, state.room, state.keys);
      if (!onward.some(next => meetsGoal(next, graph))) {
        issues.push(`${prefix}/${world.id} : pas de sortie depuis ${state.room} avec [${state.keys.join(', ')}]`);
        break;
      }
    }
  }
  const beats = graph.pacingBeats ?? [];
  if (beats[0]?.type !== 'teach') issues.push(`${prefix} : introduction de règle absente`);
  let highRun = 0;
  for (let i = 0; i < beats.length; i += 1) {
    const beat = beats[i];
    if (!known.has(beat.room)) issues.push(`${prefix} : point de rythme absent`);
    highRun = beat.intensity >= 0.7 ? highRun + 1 : 0;
    if (highRun > 2) issues.push(`${prefix} : pression forte sans respiration`);
    if (beat.type === 'climax' && beats[i - 1]?.type !== 'rest') issues.push(`${prefix} : climax sans halte précédente`);
  }
  return { issues, explored };
}

export function validateComplementData(data) {
  const { bible, register, inventory, levels, earth, scenes, audio, sources, arbitrations, assets } = data;
  const issues = [];
  for (const key of REQUIRED_DOMAINS) {
    const value = bible[key];
    if (!value || !Array.isArray(value.reasoning) || value.reasoning.length < 2 || !value.reasoning.every(nonempty)) {
      issues.push(`domaine ${key} : motifs de conception absents`);
    }
    if (!value?.conclusion?.decisions || !Array.isArray(value.conclusion.acceptance) || value.conclusion.acceptance.length < 2) {
      issues.push(`domaine ${key} : spécification ou recette absente`);
    }
  }
  const pairs = [
    ['mission', inventory.missions, 'etatSurMain'],
    ['transverse', inventory.transverses, 'etat'],
  ];
  for (const [category, originals, stateField] of pairs) {
    const entries = register.entries.filter(entry => entry.category === category);
    const map = new Map(entries.map(entry => [entry.id, entry]));
    if (map.size !== entries.length) issues.push(`${category} : identifiant dupliqué`);
    if (entries.length !== originals.length) issues.push(`${category} : couverture incorrecte`);
    for (const original of originals) {
      const entry = map.get(original.id);
      if (!entry) { issues.push(`${category} ${original.id} : entrée manquante`); continue; }
      if (entry.historicalState !== original[stateField]) issues.push(`${original.id} : état historique modifié`);
      if (entry.sourceRemaining !== (original.reste ?? '')) issues.push(`${original.id} : reste source perdu`);
      if (!REQUIRED_DOMAINS.includes(entry.domain)) issues.push(`${original.id} : domaine inconnu`);
      if (!nonempty(entry.specificRecipe) || !Array.isArray(entry.acceptance) || entry.acceptance.length < 2) {
        issues.push(`${original.id} : condition de fin insuffisante`);
      }
      if (entry.conceptStatus !== 'documenté dans ce complément') issues.push(`${original.id} : portée documentaire modifiée`);
    }
    for (const id of map.keys()) if (!originals.some(original => original.id === id)) issues.push(`${id} : entrée source inconnue`);
  }
  const sourceIds = new Set(sources.sources.map(source => source.id));
  if (sourceIds.size !== sources.sources.length) issues.push('source de lore dupliquée');
  for (const source of sources.sources) {
    if (!nonempty(source.scope) || !nonempty(source.limit)) issues.push(`${source.id} : portée ou limite de source absente`);
    if (source.type === 'unresolved' && source.verified !== null) issues.push(`${source.id} : source non résolue présentée comme vérifiée`);
    try { if (new URL(source.url).protocol !== 'https:') issues.push(`${source.id} : URL non HTTPS`); }
    catch { issues.push(`${source.id} : URL invalide`); }
  }
  for (const item of arbitrations.arbitrations) {
    if (item.sourceIds.some(id => !sourceIds.has(id))) issues.push(`${item.id} : référence de lore inconnue`);
  }
  const earthIds = new Set(earth.contracts.map(contract => contract.id));
  const expectedEarth = inventory.transverses.filter(item => item.id.startsWith('T-CT-')).map(item => item.id);
  if (earth.contracts.length !== 60 || earthIds.size !== 60 || expectedEarth.some(id => !earthIds.has(id))) {
    issues.push('Terre : les soixante contrats ne correspondent pas à la source');
  }
  for (const contract of earth.contracts) {
    if (!nonempty(contract.sourceText) || !nonempty(contract.criticalResolution)) issues.push(`${contract.id} : source ou résolution absente`);
  }
  if (assets.assets.length !== 336 || new Set(assets.assets.map(asset => asset.id)).size !== 336) issues.push('V19 : 336 fiches historiques uniques requises');
  if (assets.catalogueTotal !== 800 || assets.availableInSourceProjection + assets.missingCount !== 800) issues.push('V19 : cible de catalogue modifiée');
  const pr = assets.prProjection;
  const admittedBriefs = assets.assets.filter(asset => asset.presentInPrProjection === true).length;
  if (!pr || !/^[0-9a-f]{40}$/.test(pr.commit) || pr.commit !== bible.metadata.prIntegration?.commit) {
    issues.push('V19 : révision de la projection de PR absente ou incohérente');
  } else if (pr.admittedBriefCount !== admittedBriefs || pr.missingCount !== assets.assets.length - admittedBriefs ||
      pr.availableCount + pr.missingCount !== assets.catalogueTotal) {
    issues.push('V19 : totaux de la projection de PR incohérents');
  }
  for (const asset of assets.assets) {
    if (asset.presentInRuntimeProjection !== false || !nonempty(asset.prompt) || asset.gameplayAcceptance.length < 3) issues.push(`${asset.id} : brief ou portée V19 incorrects`);
    if (typeof asset.presentInPrProjection !== 'boolean') issues.push(`${asset.id} : statut de PR absent`);
    if (asset.provenance !== 'project-original') issues.push(`${asset.id} : provenance V19 modifiée`);
  }
  const audioIds = new Set(audio.events.map(event => event.id));
  if (audio.events.length !== 40 || audioIds.size !== 40) issues.push('audio/VFX : quarante événements uniques requis');
  for (const event of audio.events) {
    if (!nonempty(event.trigger) || !nonempty(event.stopCondition) || !nonempty(event.visualEquivalent)) {
      issues.push(`${event.id} : cycle ou équivalent visuel absent`);
    }
  }
  if (scenes.scenes.length !== 10 || new Set(scenes.scenes.map(scene => scene.id)).size !== 10) issues.push('cinématiques : dix scripts uniques requis');
  for (const scene of scenes.scenes) {
    if (scene.shots.length < 4 || !nonempty(scene.precondition) || !nonempty(scene.saveConclusion)) issues.push(`${scene.id} : script incomplet`);
    if (scene.audioEvents.some(id => !audioIds.has(id))) issues.push(`${scene.id} : événement audio inconnu`);
  }
  if (levels.hunts.length !== 8 || levels.graphs.length !== 8) issues.push('niveaux : huit chasses et huit graphes requis');
  if (new Set(levels.hunts.map(hunt => hunt.missionId)).size !== 8) issues.push('niveaux : mission de chasse dupliquée');
  const graphReports = levels.graphs.map(graph => ({ id: graph.id, ...validateDesignGraph(graph) }));
  for (const report of graphReports) issues.push(...report.issues);
  const budget = bible.gameLength?.conclusion.decisions.firstEpilogueBudgetHours ?? [];
  const totalMin = budget.reduce((sum, part) => sum + part.min, 0);
  const totalMax = budget.reduce((sum, part) => sum + part.max, 0);
  if (totalMin !== 25 || totalMax !== 38) issues.push('durée : somme du budget différente de 25–38 h');
  const thresholds = bible.progression?.conclusion.decisions.thresholds.map(tier => tier.honor);
  if (JSON.stringify(thresholds) !== JSON.stringify([100, 500, 1500, 3000, 5000, 8000, 12000, 18000, 25000, 40000])) {
    issues.push('progression : les dix seuils décidés ont changé');
  }
  return { issues, graphReports, counts: { domains: REQUIRED_DOMAINS.length, entries: register.entries.length, earthContracts: earth.contracts.length, scenes: scenes.scenes.length, audioEvents: audio.events.length, graphs: levels.graphs.length, designRooms: levels.graphs.reduce((sum, graph) => sum + graph.rooms.length, 0), missingAssetBriefs: assets.assets.length } };
}

export async function loadComplementData(root) {
  const base = resolve(root, BIBLE_COMPLEMENT_DIRECTORY);
  const json = async path => JSON.parse(await readFile(path, 'utf8'));
  const [bible, register, inventory, levels, earth, scenes, audio, sources, arbitrations, assets] = await Promise.all([
    json(resolve(base, 'BIBLE_COMPLEMENTS.json')),
    json(resolve(base, 'REGISTRE.json')),
    json(resolve(root, 'production/INVENTAIRE_BIBLE_20261127.json')),
    json(resolve(base, 'NIVEAUX.json')),
    json(resolve(base, 'CONTRATS_TERRE.json')),
    json(resolve(base, 'SCENES.json')),
    json(resolve(base, 'AUDIO_VFX.json')),
    json(resolve(base, 'SOURCES_LORE.json')),
    json(resolve(base, 'ARBITRAGES.json')),
    json(resolve(base, 'ASSETS_V19_MANQUANTS.json')),
  ]);
  return { bible, register, inventory, levels, earth, scenes, audio, sources, arbitrations, assets };
}

export async function auditComplement(root) {
  const data = await loadComplementData(root);
  const result = validateComplementData(data);
  const anchors = new Set(REQUIRED_DOMAINS.flatMap(key => data.bible[key].conclusion.implementationAnchors));
  for (const entry of data.register.entries) for (const path of entry.implementationAnchors) anchors.add(path);
  for (const path of anchors) {
    try { await readFile(resolve(root, path)); }
    catch { result.issues.push(`chemin d’intégration absent : ${path}`); }
  }
  for (const source of data.bible.metadata.sourceFiles) {
    try {
      const actual = digest(await readFile(resolve(root, source.path)));
      const currentHash = source.path === data.assets.prProjection.sourcePath
        ? data.assets.productionUpdate?.availabilitySha256 : undefined;
      if (actual !== (currentHash ?? source.prSha256 ?? source.sha256)) result.issues.push(`source différente du relevé : ${source.path}`);
    } catch { result.issues.push(`source absente : ${source.path}`); }
  }
  const availability = await readFile(resolve(root, 'app/game/environmentPropAvailabilityData.ts'), 'utf8');
  const admittedIds = new Set(availability.match(/environment-prop-v19-[a-z0-9-]+/g));
  result.issues.push(...comparePrAvailability(data.assets, admittedIds));
  const missionSource = await readFile(resolve(root, 'app/game/data.ts'), 'utf8');
  for (const hunt of data.levels.hunts) {
    if (!nonempty(hunt.runtimeMissionId) || !missionSource.includes(`id: "${hunt.runtimeMissionId}"`)) {
      result.issues.push(`${hunt.missionId} : mission runtime absente de la source`);
    }
  }
  const roomSource = await readFile(resolve(root, 'app/game/systems/oserisLevelDesign.ts'), 'utf8');
  const roomArray = roomSource.match(/export const OSERIS_ROOMS[^=]*=\s*\[([\s\S]*?)\]\s*as const/);
  const pilotIds = [...(roomArray?.[1] ?? '').matchAll(/id: "([^"]+)"/g)].map(match => match[1]);
  const preserved = data.levels.graphs.find(graph => graph.id === 'OSERIS-48')?.rooms.filter(room => room.runtimeId) ?? [];
  if (pilotIds.length !== 12 || preserved.length !== pilotIds.length || pilotIds.some(id => !preserved.some(room => room.id === id && room.runtimeId === id))) {
    result.issues.push('Oseris : les douze identifiants pilotes ne sont pas conservés');
  }
  return {
    scope: 'Contrôle documentaire du complément ; aucun test de gameplay, rendu, écoute, matériel ou réseau.',
    referenceMain: data.bible.metadata.referenceMain,
    inspectedOpenBranch: data.bible.metadata.inspectedOpenBranch,
    prProjection: data.assets.prProjection,
    status: result.issues.length ? 'FAIL' : 'PASS',
    ...result,
  };
}

export function comparePrAvailability(assets, admittedIds) {
  const issues = [];
  const produced = new Set(assets.productionUpdate?.addedIds ?? []);
  const expectedNew = new Set(assets.assets.filter(asset => !asset.presentInPrProjection).map(asset => asset.id));
  if (produced.size !== (assets.productionUpdate?.addedIds.length ?? 0)) issues.push('V19 : ID produit en double');
  for (const id of produced) {
    if (!expectedNew.has(id)) issues.push(id + ' : ID hors des briefs manquants du relevé initial');
  }
  if (admittedIds.size !== assets.prProjection?.availableCount + produced.size) issues.push('V19 : taille du manifeste de PR différente du relevé');
  for (const asset of assets.assets) {
    if (admittedIds.has(asset.id) !== (asset.presentInPrProjection || produced.has(asset.id))) {
      issues.push(`${asset.id} : statut différent du manifeste de PR`);
    }
  }
  return issues;
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isMain) {
  const args = process.argv.slice(2);
  const rootFlag = args.indexOf('--root');
  const reportFlag = args.indexOf('--report');
  const root = rootFlag < 0 ? resolve(dirname(fileURLToPath(import.meta.url)), '..') : resolve(args[rootFlag + 1]);
  try {
    const result = await auditComplement(root);
    if (reportFlag >= 0) {
      const path = resolve(args[reportFlag + 1]);
      await mkdir(dirname(path), { recursive: true });
      await writeFile(path, JSON.stringify(result, null, 2) + '\n');
    }
    process.stdout.write(JSON.stringify(result, null, 2) + '\n');
    if (result.issues.length) process.exitCode = 1;
  } catch (error) {
    process.stderr.write(`Audit du complément impossible : ${error.message}\n`);
    process.exitCode = 1;
  }
}
