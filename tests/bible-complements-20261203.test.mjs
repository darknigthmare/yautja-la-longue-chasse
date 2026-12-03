import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  auditComplement, comparePrAvailability, loadComplementData, reachableDesignStates,
  validateComplementData, validateDesignGraph,
} from '../scripts/audit-bible-complements-20261203.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const original = await loadComplementData(root);

function graph(rooms, edges, extra = {}) {
  return {
    id: 'fixture', kind: 'graphe abstrait de recette', entry: 'start', goal: 'goal', boss: 'goal',
    initialKeys: [], requiredKeysAtGoal: [], states: [{ id: 'normal' }],
    rooms: rooms.map(([id, grants = []]) => ({ id, grants, playerExperience: 'Geste prévu dans la recette.' })),
    edges: edges.map(([from, to, requires = [], states]) => ({ from, to, requires, ...(states ? { states } : {}) })),
    pacingBeats: [{ room: 'start', type: 'teach', intensity: 0.1 }, { room: 'start', type: 'rest', intensity: 0.1 }, { room: 'goal', type: 'climax', intensity: 1 }],
    ...extra,
  };
}

test('le complément couvre les sources et garde toutes les empreintes', async () => {
  const result = await auditComplement(root);
  assert.deepEqual(result.issues, []);
  assert.equal(result.status, 'PASS');
  assert.deepEqual(result.counts, { domains: 36, entries: 206, earthContracts: 60, scenes: 10, audioEvents: 40, graphs: 8, designRooms: 142, missingAssetBriefs: 336 });
});

test('un ID de campagne manquant échoue même si les compteurs déclarés sont inchangés', () => {
  const data = structuredClone(original);
  data.register.entries = data.register.entries.filter(entry => entry.id !== 'R2-M017');
  assert.ok(validateComplementData(data).issues.some(issue => issue.includes('R2-M017') && issue.includes('manquante')));
});

test('une promotion documentaire du statut historique est refusée', () => {
  const data = structuredClone(original);
  data.register.entries.find(entry => entry.id === 'R2-M017').historicalState = 'RACCORDE';
  assert.ok(validateComplementData(data).issues.some(issue => issue.includes('R2-M017') && issue.includes('historique modifié')));
});

test('la perte du reste source est détectée même pour une ligne raccordée', () => {
  const data = structuredClone(original);
  const target = data.register.entries.find(entry => entry.historicalState === 'RACCORDE' && entry.sourceRemaining);
  target.sourceRemaining = '';
  assert.ok(validateComplementData(data).issues.some(issue => issue.includes(target.id) && issue.includes('reste source perdu')));
});

test('un domaine omis ne disparaît pas derrière la couverture des missions', () => {
  const data = structuredClone(original);
  delete data.bible.accessibility;
  assert.ok(validateComplementData(data).issues.some(issue => issue.includes('domaine accessibility')));
});

test('une source non résolue ne peut pas recevoir une date de vérification', () => {
  const data = structuredClone(original);
  data.sources.sources.find(source => source.type === 'unresolved').verified = '2026-12-03';
  assert.ok(validateComplementData(data).issues.some(issue => issue.includes('non résolue présentée comme vérifiée')));
});

test('une scène qui appelle un événement sonore absent échoue', () => {
  const data = structuredClone(original);
  data.scenes.scenes[0].audioEvents.push('SFX-INEXISTANT');
  assert.ok(validateComplementData(data).issues.some(issue => issue.includes('événement audio inconnu')));
});

test('le budget de durée ne reste pas valide après une modification incohérente', () => {
  const data = structuredClone(original);
  data.bible.gameLength.conclusion.decisions.firstEpilogueBudgetHours[0].max = 20;
  assert.ok(validateComplementData(data).issues.some(issue => issue.includes('somme du budget')));
});

test('un brief V19 officiel ou doublonné ne passe pas pour une création manquante distincte', () => {
  const data = structuredClone(original);
  data.assets.assets[0].provenance = 'official';
  data.assets.assets[1].id = data.assets.assets[0].id;
  const issues = validateComplementData(data).issues;
  assert.ok(issues.some(issue => issue.includes('336 fiches')));
  assert.ok(issues.some(issue => issue.includes('provenance V19 modifiée')));
});

test('la projection V19 signale deux états inversés même si les totaux restent exacts', () => {
  const assets = {
    prProjection: { availableCount: 1 },
    assets: [
      { id: 'admise', presentInPrProjection: false },
      { id: 'absente', presentInPrProjection: true },
    ],
  };
  const issues = comparePrAvailability(assets, new Set(['admise']));
  assert.deepEqual(issues, [
    'admise : statut différent du manifeste de PR',
    'absente : statut différent du manifeste de PR',
  ]);
});

test('les totaux de PR restent liés aux 336 briefs de la base', () => {
  const data = structuredClone(original);
  data.assets.prProjection.missingCount++;
  assert.ok(validateComplementData(data).issues.includes('V19 : totaux de la projection de PR incohérents'));
});

test('une livraison enrichit le relevé sans promouvoir un ID absent du manifeste', () => {
  const assets = {
    prProjection: { availableCount: 1 },
    assets: [{ id: 'conservé', presentInPrProjection: true }, { id: 'nouveau', presentInPrProjection: false }],
    productionUpdate: { addedIds: ['nouveau'] },
  };
  assert.deepEqual(comparePrAvailability(assets, new Set(['conservé', 'nouveau'])), []);
  assert.ok(comparePrAvailability(assets, new Set(['conservé', 'intrus'])).some(issue => issue.includes('nouveau')));
  assets.productionUpdate.addedIds = ['conservé'];
  assert.ok(comparePrAvailability(assets, new Set(['conservé', 'nouveau'])).some(issue => issue.includes('hors des briefs')));
});

test('la clef placée derrière sa propre porte est inaccessible', () => {
  const g = graph([['start'], ['key', ['red']], ['goal']], [['start', 'key', ['red']], ['key', 'goal']]);
  assert.ok(validateDesignGraph(g).issues.some(issue => issue.includes('objectif inaccessible')));
});

test('les clefs de branches à sens unique incompatibles ne sont pas fusionnées', () => {
  const g = graph(
    [['start'], ['left', ['red']], ['right', ['blue']], ['join'], ['goal']],
    [['start', 'left'], ['start', 'right'], ['left', 'join'], ['right', 'join'], ['join', 'goal', ['red', 'blue']]],
  );
  const states = reachableDesignStates(g, 'normal');
  assert.equal(states.some(state => state.room === 'goal'), false);
  assert.equal(states.some(state => state.keys.includes('red') && state.keys.includes('blue')), false);
});

test('une branche visitable sans retour est signalée même si une autre mène à la sortie', () => {
  const g = graph([['start'], ['trap'], ['goal']], [['start', 'goal'], ['start', 'trap']]);
  assert.ok(validateDesignGraph(g).issues.some(issue => issue.includes('pas de sortie depuis trap')));
});

test('un état de terrain qui efface la seule sortie est refusé', () => {
  const g = graph([['start'], ['goal']], [['start', 'goal', [], ['normal']]], { states: [{ id: 'normal' }, { id: 'flooded' }] });
  assert.ok(validateDesignGraph(g).issues.some(issue => issue.includes('flooded') && issue.includes('objectif inaccessible')));
});

test('un cycle avec acquisition et retour reste fini et ne modifie pas le graphe', () => {
  const g = graph([['start'], ['key', ['red']], ['goal']], [['start', 'key'], ['key', 'start'], ['start', 'goal', ['red']], ['goal', 'start']]);
  const before = JSON.stringify(g);
  const result = validateDesignGraph(g);
  assert.deepEqual(result.issues, []);
  assert.ok(result.explored > 0 && result.explored < 10);
  assert.equal(JSON.stringify(g), before);
});

test('une connexion vers un lieu absent est rejetée avant le parcours', () => {
  const g = graph([['start'], ['goal']], [['start', 'missing']]);
  assert.ok(validateDesignGraph(g).issues.some(issue => issue.includes('salle absente')));
});

test('le rythme demande une halte avant le climax', () => {
  const g = graph([['start'], ['goal']], [['start', 'goal']]);
  g.pacingBeats.splice(1, 1);
  assert.ok(validateDesignGraph(g).issues.some(issue => issue.includes('climax sans halte')));
});
