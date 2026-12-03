import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BIBLE_COMPLEMENT_DIRECTORY, REQUIRED_DOMAINS, loadComplementData } from './audit-bible-complements-20261203.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const directory = resolve(root, BIBLE_COMPLEMENT_DIRECTORY);
const data = await loadComplementData(root);
const baseUrl = `https://github.com/darknigthmare/yautja-la-longue-chasse/blob/${data.bible.metadata.referenceMain}/`;
const newDecorIds = new Set(data.assets.productionUpdate?.addedIds ?? []);
const decorPresent = data.assets.prProjection.admittedBriefCount + newDecorIds.size;
const decorMissing = data.assets.assets.length - decorPresent;
const decorSummary = decorMissing
  ? `Dans la PR nº 236, ${decorPresent} de ces décors figurent au catalogue et ${decorMissing} en sont encore absents.`
  : 'Les 336 décors de ces fiches figurent désormais au catalogue de la PR. [Voir les 258 nouveaux sprites par planète](../../art/qa/decors-v19-20261203/README.md).';
const checkOnly = process.argv.includes('--check');

const labels = {
  promise: 'Promesse', pillars: 'Piliers', sessionLoop: 'Boucle de session',
  fidelityContract: 'Contrat de fidélité', provenanceLevels: 'Niveaux de provenance',
  sourceFields: 'Fiche de source', continuityRules: 'Règles de continuité',
  mainMenuOrder: 'Ordre du menu', continue: 'Reprise', newGame: 'Nouvelle partie',
  modeCards: 'Fiches de mode', settingsTabs: 'Réglages', navigation: 'Navigation',
  firstLaunch: 'Première ouverture', visualDirection: 'Direction visuelle',
  modes: 'Modes', informationOrder: 'Hiérarchie de lecture', map: 'Carte', journal: 'Journal',
  scanPresentation: 'Lecture du scan', damageFeedback: 'Retour des impacts', codex: 'Codex',
  encounterContract: 'Contrat de rencontre', verbs: 'Verbes de jeu', objectiveKinds: 'Objectifs',
  failForward: 'Échec et poursuite', counterplay: 'Réponses du joueur', replay: 'Rejeu',
  movement: 'Déplacement', levelMetrics: 'Métriques de niveau', interactionRules: 'Interactions',
  weaponRoles: 'Rôles des armes', attackContract: 'Contrat d’attaque', feedbackTargets: 'Cibles d’essai',
  upgradeBranches: 'Branches d’amélioration', perceptionModel: 'Perception', humanStates: 'États humains',
  alternatives: 'Alternatives', characterDirection: 'Direction des personnages', origins: 'Origines',
  centralQuestion: 'Question du récit', thresholds: 'Seuils', recognition: 'Reconnaissance',
  honorLedger: 'Sources d’honneur', tribunal: 'Tribunal', measurementStatus: 'Statut des durées',
  routeTargets: 'Cibles de parcours', firstEpilogueBudgetHours: 'Budget du premier épilogue, en heures',
  honorModel: 'Modèle de rythme', sessionTypes: 'Sessions', sourceRegister: 'Registre des sources',
  implementationMethod: 'Méthode d’intégration', thisDelivery: 'Portée de cette livraison',
  completionRule: 'Condition d’achèvement', packages: 'Lots de production', tracking: 'Suivi',
};
const human = key => labels[key] ?? key.replace(/([a-zà-ÿ])([A-Z])/g, '$1 $2').replace(/^./, s => s.toUpperCase());
const inline = value => String(value).replace(/\|/g, '\\|').replace(/\n/g, ' ');
function valueMarkdown(value, level = 0) {
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (value === null) return 'Non renseigné.';
  if (Array.isArray(value)) {
    return value.map(item => {
      if (item && typeof item === 'object') return '- ' + valueMarkdown(item, level + 1).replace(/\n/g, '\n  ');
      return '- ' + String(item);
    }).join('\n');
  }
  return Object.entries(value).map(([key, item]) => `**${human(key)} :** ${valueMarkdown(item, level + 1)}`).join('\n\n');
}
function sourceLink(path, line) {
  return `[${path}${line ? ':' + line : ''}](${baseUrl}${path}${line ? '#L' + line : ''})`;
}

const introduction = `# Yautja — La Longue Chasse\n\n## Compléments de conception · 3 décembre 2026\n\nCette annexe développe les concepts et les critères encore incomplets de la bible du jeu, à partir de la base \`${data.bible.metadata.referenceMain}\`. Elle couvre **36 domaines**, rapproche **68 missions et 138 sujets transverses**, détaille **8 topologies de chasse**, **60 contrats terrestres**, **10 scènes** et **40 événements audio/visuels**. Les **${data.assets.assets.length} fiches de décors V19** conservent les identifiants et prompts d’origine. ${decorSummary}\n\nLes motifs de conception décrivent les objectifs de production. Le relevé de vérification et les planches de sprites documentent les décors livrés. Les autres propositions gardent leur statut de conception. Les états historiques du dépôt sont conservés. Les travaux de la PR [#236](https://github.com/darknigthmare/yautja-la-longue-chasse/pull/236) ont été inspectés au commit \`${data.bible.metadata.inspectedOpenBranch.commit}\` et restent distingués de main.\n\nLe [dossier interactif](DOSSIER.html) permet de chercher les domaines, restes et briefs. Le [registre des 206 entrées](REGISTRE.md), les [plans de chasse](NIVEAUX.md), les [contrats Terre](CONTRATS_TERRE.md) et les [scripts](SCENES.md) donnent les détails de production. Le JSON [BIBLE_COMPLEMENTS.json](BIBLE_COMPLEMENTS.json) constitue la source structurée de ce document.\n\n`;
const contents = '## Lecture par domaine\n\n' + REQUIRED_DOMAINS.map((key, i) => `${i + 1}. [${data.bible[key].title}](#domaine-${key.toLowerCase()})`).join('\n') + '\n\n';
const body = REQUIRED_DOMAINS.map((key, i) => {
  const domain = data.bible[key];
  const c = domain.conclusion;
  return `<a id="domaine-${key.toLowerCase()}"></a>\n\n## ${i + 1}. ${domain.title}\n\n### Motifs de conception\n\n${domain.reasoning.map(r => '- ' + r).join('\n')}\n\n### Spécification\n\n${valueMarkdown(c.decisions)}\n\n### Raccord au projet\n\n${c.implementationAnchors.map(path => '- ' + sourceLink(path)).join('\n')}\n\n### Critères d’acceptation\n\n${c.acceptance.map(a => '- ' + a).join('\n')}\n\n**Choix de structure :** ${c.alternativeConsidered}\n\n`;
}).join('');
const references = '## Provenance et arbitrages\n\n' + data.sources.sources.map(source => `- **${source.id}** — [${source.title}](${source.url}). ${source.scope} **Portée :** ${source.limit}`).join('\n') + '\n\nLes [quatorze arbitrages de lecture](ARBITRAGES.json) précisent les différences de continuité, l’ordre des rites et la portée des décisions du projet.\n';

const registerMarkdown = '# Registre des 206 éléments suivis\n\nLes états ci-dessous sont ceux de l’inventaire source, pas de nouvelles attestations de jeu. « Raccordé » peut conserver un reste artistique, matériel ou de parcours. Le [JSON complet](REGISTRE.json) conserve observations, preuves historiques, recettes et chemins d’intégration.\n\n| ID | Domaine | État historique | Reste conservé |\n| --- | --- | --- | --- |\n' + data.register.entries.map(entry => `| ${inline(entry.id)} | ${inline(data.bible[entry.domain].title)} | ${entry.historicalState} | ${inline(entry.sourceRemaining || 'Aucun reste détaillé dans cette ligne historique ; conserver sa recette.')} |`).join('\n') + '\n\n## Conditions de fin communes par chantier\n\n' + Object.entries(data.register.closureProfiles).map(([key, profile]) => `### ${key} · ${profile.goal}\n\n${profile.acceptance.map(item => '- ' + item).join('\n')}\n\nLot ${profile.package}. Domaine : ${profile.domain}.\n`).join('\n');

const levelMarkdown = '# Les huit chasses — plans et critères\n\nCes graphes sont des **plans de conception**. Leurs clefs représentent la réussite prévue d’une action, pas une victoire automatique à l’entrée d’une salle. Les tests vérifient l’accès abstrait, le retour et les états de terrain déclarés ; ils ne qualifient ni collisions, ni sauts, ni durée de combat.\n\n' + data.levels.hunts.map((hunt, index) => {
  const graph = data.levels.graphs[index];
  return `## ${hunt.missionId} · ${hunt.planet}\n\n**Identité :** ${hunt.identity}\n\n**Apex :** ${hunt.bossName}, ${hunt.bossHP} PV selon la fiche source. **Référence de replay :** ${hunt.referenceMinutes} min, à distinguer d’une première exploration.\n\n### Objectifs et phases\n\n${hunt.objectives.map(item => '- ' + item).join('\n')}\n\n${hunt.bossMechanics.map(item => '- ' + item).join('\n')}\n\n**Objectifs d’honneur :** ${hunt.honorObjectives.join(' ; ')}. **Prise :** ${hunt.trophy}.\n\n**Recette complète :** ${hunt.fullRouteAcceptance}\n\nSource : ${sourceLink('docs/campagne/BIBLE_DE_CAMPAGNE.md', hunt.sourceLine)}.\n\n### Espaces de conception\n\n| Identifiant | Lieu | Usage et expérience |\n| --- | --- | --- |\n${graph.rooms.map(room => `| ${inline(room.id)} | ${inline(room.label)} | ${inline(room.playerExperience)} |`).join('\n')}\n\n### Connexions et états\n\nÉtats : ${graph.states.map(state => state.id).join(', ')}. Entrée : \`${graph.entry}\`. Extraction : \`${graph.goal}\`.\n\n${graph.edges.filter(edge => edge.from < edge.to || edge.requires.length || edge.states).map(edge => `- \`${edge.from}\` → \`${edge.to}\`${edge.requires.length ? ' ; exige ' + edge.requires.join(', ') : ''}${edge.states ? ' ; états ' + edge.states.join(', ') : ''}.`).join('\n')}\n\nLe [JSON des graphes](NIVEAUX.json) conserve toutes les directions, y compris les retours, et les clefs nécessaires.\n`;
}).join('\n');

const earthMarkdown = '# Les soixante contrats terrestres\n\nCes fiches complètent la recette des contrats déjà écrits. Elles ne remplacent pas leur récit, leurs personnes ni leur calendrier. Le [JSON complet](CONTRATS_TERRE.json) conserve le texte source de chaque fiche.\n\n' + data.earth.contracts.map(contract => `## ${contract.id} · ${contract.title}\n\n**Résolution distinctive :** ${contract.criticalResolution}\n\n${contract.acceptance.map(item => '- ' + item).join('\n')}\n\nSource : ${sourceLink(contract.source.path, contract.source.line)}. État historique : ${contract.historicalState}.\n`).join('\n');

const scenesMarkdown = '# Dix scènes majeures — scripts de production\n\nRépliques originales en français, à sous-titrer. Aucune traduction yautja n’est inventée. Les durées sont des cibles, aucun film ou asset n’est rendu par ces scripts.\n\n' + data.scenes.scenes.map(scene => `## ${scene.id} · ${scene.title}\n\n**Mission :** ${scene.mission}. **Distribution conditionnelle :** ${scene.cast}. **Cible :** ${scene.durationTargetSeconds.join('–')} s.\n\n**Entrée :** ${scene.precondition}\n\n${scene.shots.map(shot => `### Plan ${shot.number} · ${shot.framing}\n\n${shot.visibleAction}\n\n**Action du joueur :** ${shot.playerAction}${shot.frenchSubtitle ? '\n\n**Sous-titre :** ' + shot.frenchSubtitle : ''}\n`).join('\n')}\n**État à conserver :** ${scene.saveConclusion}\n\n**Interruption et passage :** ${scene.skipAndResume}\n\nÉvénements : ${scene.audioEvents.join(', ')} ; voir [AUDIO_VFX.json](AUDIO_VFX.json).\n`).join('\n');

const dossierData = {
  bible: data.bible,
  entries: data.register.entries.map(({ id, title, category, domain, historicalState, sourceRemaining, specificRecipe, acceptance, package: pack }) => ({ id, title, category, domain, historicalState, sourceRemaining, specificRecipe, acceptance, package: pack })),
  levels: data.levels, scenes: data.scenes.scenes, audio: data.audio.events,
  sources: data.sources.sources, arbitrations: data.arbitrations.arbitrations,
  decorPresent, decorMissing,
  assets: data.assets.assets.map(({ id, label, biomeId, role, subject, silhouette, prompt, gameplayAcceptance, presentInPrProjection }) => ({ id, label, biomeId, role, subject, silhouette, prompt, gameplayAcceptance, available: presentInPrProjection || newDecorIds.has(id) })),
  domainKeys: REQUIRED_DOMAINS,
};
const payload = JSON.stringify(dossierData).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
const template = await readFile(resolve(root, 'scripts/bible-complements-dossier-20261203.html'), 'utf8');
const html = template.replace('<!-- BIBLE_DATA -->', `<script type="application/json" id="bible-data">${payload}</script>`);

const outputs = new Map([
  ['BIBLE_COMPLEMENTS.md', introduction + contents + body + references],
  ['REGISTRE.md', registerMarkdown], ['NIVEAUX.md', levelMarkdown],
  ['CONTRATS_TERRE.md', earthMarkdown], ['SCENES.md', scenesMarkdown], ['DOSSIER.html', html],
]);
let failures = 0;
for (const [name, raw] of outputs) {
  const content = name.endsWith('.md') ? raw.replace(/[ \t]+$/gm, '') : raw;
  const path = resolve(directory, name);
  if (checkOnly) {
    let current = null;
    try { current = await readFile(path, 'utf8'); } catch { /* reported below */ }
    if (current !== content) { process.stderr.write(`À régénérer : ${name}\n`); failures += 1; }
  } else {
    await writeFile(path, content);
  }
}
process.stdout.write(`${checkOnly ? 'Contrôle' : 'Construction'} du dossier : ${outputs.size} fichiers${failures ? ', ' + failures + ' différences' : ', OK'}.\n`);
if (failures) process.exitCode = 1;
