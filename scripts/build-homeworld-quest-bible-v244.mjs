/** The human-readable bible is generated from the exact authored runtime catalogue.
 * --check validates data and rejects stale documents without modifying anything. */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd(), check = process.argv.includes('--check');
const regions = {
  'ash-marches': 'Marches de Cendre', 'glass-desert': 'Désert de Verre',
  'pillar-jungle': 'Jungle des Piliers', 'luminous-marshes': 'Marais Luminescents',
  'storm-chain': 'Chaîne des Orages', 'leviathan-coast': 'Côte des Léviathans',
  'thermal-caves': 'Grottes Thermiques', 'cold-crown': 'Couronne Froide',
  'first-city-ruins': 'Ruines de la Première Cité', 'forbidden-reserve': 'Réserve Interdite',
};
const tierNames = { surface: 'Amorce en surface', depths: 'Souterrains', elite: 'Retour Élite' };
const locationNames = { surface: 'Région extérieure', upper: 'Galerie haute', deep: 'Chambre profonde', elite: 'Territoire élite', hall: 'Hall du clan' };
const activityNames = { inspect: 'Examiner', observe: 'Observer', recover: 'Récupérer', hunt: 'Affronter la proie', choose: 'Décider', return: 'Revenir au clan' };
const sources = JSON.parse(readFileSync(resolve(root, 'docs/campagne/quetes-regionales-v244/sources.json'), 'utf8'));
const sourceIds = new Set(sources.sources.map(source => source.id));
const all = Object.keys(regions).flatMap(region => JSON.parse(readFileSync(resolve(root, `app/game/data/quests-v244/${region}.json`), 'utf8')));
const errors = [], titles = new Set(), ids = new Set(), byId = new Map(all.map(q => [q.id, q]));
function insist(condition, message) { if (!condition) errors.push(message); }
function prose(value, label) { insist(typeof value === 'string' && value.trim().length >= 5, label + ': texte absent ou insuffisant'); }
for (const [region, name] of Object.entries(regions)) {
  const quests = all.filter(q => q.regionId === region);
  insist(quests.length === 20, `${name}: 20 quêtes attendues, ${quests.length} trouvées`);
  insist(new Set(quests.map(q => q.number)).size === 20, name + ': numéros dupliqués');
  for (const [tier, expected] of [['surface', 8], ['depths', 8], ['elite', 4]]) insist(quests.filter(q => q.tier === tier).length === expected, name + ': répartition ' + tier);
  for (const quest of quests) {
    const tag = quest.id;
    insist(quest.id === `${region}-q${String(quest.number).padStart(2, '0')}` && quest.number >= 1 && quest.number <= 20, tag + ': identité');
    insist(!ids.has(tag), tag + ': doublon'); ids.add(tag);
    insist(!titles.has(quest.title), tag + ': titre déjà utilisé'); titles.add(quest.title);
    prose(quest.title, tag); prose(quest.premise, tag + ': enjeu'); prose(quest.discovery?.text, tag + ': découverte');
    insist(['trail', 'signal', 'witness', 'encounter', 'remains'].includes(quest.discovery?.kind), tag + ': amorce inconnue');
    for (const key of ['name', 'role', 'motive', 'limitedKnowledge']) prose(quest.giver?.[key], tag + ': donneur/' + key);
    prose(quest.delayedConsequence, tag + ': rappel'); prose(quest.failureRecovery, tag + ': reprise');
    insist(Array.isArray(quest.estimatedMinutes) && quest.estimatedMinutes.length === 2 && quest.estimatedMinutes.every(Number.isFinite)
      && quest.estimatedMinutes[0] >= 15 && quest.estimatedMinutes[1] >= quest.estimatedMinutes[0], tag + ': budget de durée');
    insist(quest.reward?.marks >= 25 && quest.reward?.marks <= 90, tag + ': marques'); prose(quest.reward?.recognition, tag + ': reconnaissance');
    insist(quest.culture?.status === 'original-compatible', tag + ': statut culturel'); prose(quest.culture?.localRule, tag + ': usage local');
    insist(Array.isArray(quest.culture?.sourceIds) && quest.culture.sourceIds.length > 0 && quest.culture.sourceIds.every(id => sourceIds.has(id)), tag + ': source inconnue');
    for (const key of ['gesture', 'line', 'environmentalCue']) prose(quest.presentation?.[key], tag + ': présentation/' + key);
    insist(Array.isArray(quest.stages) && quest.stages.length >= 5 && quest.stages.length <= 8, tag + ': 5 à 8 actes requis');
    insist(new Set(quest.stages.map(stage => stage.id)).size === quest.stages.length, tag + ': actes dupliqués');
    insist(['inspect', 'observe', 'recover'].includes(quest.stages[0]?.activity), tag + ': la découverte doit pouvoir être examinée');
    insist(quest.stages.at(-1)?.activity === 'return' && quest.stages.at(-1)?.location === 'hall', tag + ': retour manquant');
    insist(quest.stages.some(stage => stage.activity === 'choose'), tag + ': bifurcation absente');
    insist(new Set(quest.stages.map(stage => stage.location)).size >= 2, tag + ': parcours sans changement de lieu');
    if (quest.tier === 'depths') insist(quest.stages.filter(stage => ['upper', 'deep'].includes(stage.location)).length >= 3, tag + ': présence souterraine insuffisante');
    if (quest.tier === 'elite') insist(quest.stages.some(stage => stage.location === 'elite'), tag + ': territoire élite absent');
    else insist(!quest.stages.some(stage => stage.location === 'elite'), tag + ': accès élite prématuré');
    for (const [index, stage] of quest.stages.entries()) {
      const stepTag = tag + '/' + stage.id;
      insist(Object.hasOwn(activityNames, stage.activity), stepTag + ': action inconnue');
      insist(Object.hasOwn(locationNames, stage.location), stepTag + ': lieu inconnu');
      for (const key of ['title', 'objective', 'revelation']) prose(stage[key], stepTag + '/' + key);
      if (stage.activity === 'hunt') insist(['upper', 'deep', 'elite'].includes(stage.location), stepTag + ': chasse hors lieu de combat');
      if (stage.activity === 'choose') {
        insist(stage.choices?.length === 2, stepTag + ': deux décisions requises');
        insist(index < quest.stages.length - 2, stepTag + ': un acte jouable doit suivre la décision');
        insist(new Set((stage.choices ?? []).map(option => option.id)).size === 2, stepTag + ': choix dupliqué');
        insist(new Set((stage.choices ?? []).map(option => option.nextActivity)).size === 2, stepTag + ': les deux branches ne changent pas le geste suivant');
        for (const option of stage.choices ?? []) {
          for (const key of ['id', 'label', 'consequence', 'nextObjective', 'flag']) {
            if (key === 'id') insist(typeof option.id === 'string' && option.id.length > 0, stepTag + ': identifiant de choix');
            else prose(option[key], stepTag + ': choix/' + key);
          }
          insist(option.flag.startsWith(tag + ':'), stepTag + ': drapeau non local');
          insist(['inspect', 'observe', 'recover', 'hunt'].includes(option.nextActivity), stepTag + ': branche non jouable');
          if (option.nextActivity === 'hunt') insist(['upper', 'deep', 'elite'].includes(quest.stages[index + 1]?.location), stepTag + ': branche chasse hors lieu de combat');
        }
      }
    }
    const chain = quest.number === 2 ? 1 : quest.number === 3 ? 2 : quest.number === 10 ? 9 : quest.number === 11 ? 10 : quest.number === 12 ? 4 : quest.number === 17 ? 12 : quest.number === 13 ? 5 : quest.number === 18 ? 13 : null;
    const expected = chain === null ? [] : [`${region}-q${String(chain).padStart(2, '0')}`];
    insist(JSON.stringify(quest.prerequisites) === JSON.stringify(expected), tag + ': précédent de chaîne incorrect');
    const inArc = [1, 2, 3, 4, 5, 9, 10, 11, 12, 13, 17, 18].includes(quest.number);
    insist(inArc ? quest.arc?.total === 3 && quest.arc.chapter >= 1 && quest.arc.chapter <= 3 : quest.arc === null, tag + ': série de trois incorrecte');
    for (const dependency of quest.prerequisites ?? []) insist(byId.has(dependency), tag + ': dépendance inconnue ' + dependency);
  }
}
const visiting = new Set(), visited = new Set();
function visit(id) {
  if (visited.has(id)) return;
  if (visiting.has(id)) { errors.push('Cycle de prérequis: ' + id); return; }
  visiting.add(id);
  for (const dependency of byId.get(id)?.prerequisites ?? []) visit(dependency);
  visiting.delete(id); visited.add(id);
}
all.forEach(q => visit(q.id));
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }

function output(relative, value) {
  const path = resolve(root, relative);
  if (check) {
    if (!existsSync(path) || readFileSync(path, 'utf8') !== value) { console.error('Document périmé: ' + relative); process.exitCode = 1; }
  } else writeFileSync(path, value);
}
const dir = 'docs/campagne/quetes-regionales-v244';
if (!check) mkdirSync(resolve(root, dir), { recursive: true });
for (const [region, name] of Object.entries(regions)) {
  const quests = all.filter(q => q.regionId === region).sort((a, b) => a.number - b.number);
  let doc = `# ${name} — vingt quêtes V244\n\n[Sommaire des dix régions](README.md) · [Principes et recherche](conception.md)\n\nCréations originales de **La Longue Chasse**. Les durées sont des budgets de conception, à mesurer en jeu. Les actes et les branches exclusives ne sont pas comptés comme des quêtes supplémentaires. Les conséquences consignées ne prétendent pas ajouter des animations, des portes ou des PNJ absents du moteur.\n\n## Catalogue\n\n| Nº | Quête | Amorce | Série |\n| --- | --- | --- | --- |\n`;
  for (const q of quests) doc += `| ${q.number} | [${q.title}](#${q.id}) | ${tierNames[q.tier]} | ${q.arc ? q.arc.title + ' · ' + q.arc.chapter + '/3' : 'Aventure autonome'} |\n`;
  for (const q of quests) {
    doc += `\n<a id="${q.id}"></a>\n\n## ${String(q.number).padStart(2, '0')} · ${q.title}\n\n**Identifiant :** \`${q.id}\` · **Parcours :** ${tierNames[q.tier]} · **Budget :** ${q.estimatedMinutes[0]}–${q.estimatedMinutes[1]} min\n\n`;
    doc += `**Série :** ${q.arc ? `${q.arc.title}, chapitre ${q.arc.chapter}/${q.arc.total}` : 'Autonome'} · **Préalable :** ${q.prerequisites.length ? q.prerequisites.map(id => byId.get(id).title).join(', ') : 'Découverte sur le terrain'}\n\n`;
    doc += `**Découverte :** ${q.discovery.text}\n\n${q.premise}\n\n**Interlocuteur :** ${q.giver.name}, ${q.giver.role}. ${q.giver.motive}\n\n**Limite de son savoir :** ${q.giver.limitedKnowledge}\n\n### Déroulement\n\n`;
    for (const [index, stage] of q.stages.entries()) {
      doc += `**Acte ${index + 1} — ${stage.title}.** ${locationNames[stage.location]} · ${activityNames[stage.activity]}.\n\n${stage.objective}\n\n*Ce que cet acte révèle :* ${stage.revelation}\n\n`;
      for (const choice of stage.choices ?? []) doc += `- **${choice.label}** — ${choice.consequence} Geste suivant : **${activityNames[choice.nextActivity]}**. ${choice.nextObjective} Drapeau mémorisé : \`${choice.flag}\`.\n\n`;
    }
    doc += `### Suite, reconnaissance et reprise\n\n**Rappel différé :** ${q.delayedConsequence}\n\n**En cas d’interruption :** ${q.failureRecovery}\n\n**Récompense :** ${q.reward.marks} marques après remise validée. ${q.reward.recognition}\n\n`;
    doc += `### Culture et mise en scène\n\n**Usage local original :** ${q.culture.localRule}\n\n**Geste :** ${q.presentation.gesture}\n\n**Sous-titre français proposé :** « ${q.presentation.line} »\n\n**Indice perceptible :** ${q.presentation.environmentalCue}\n\n**Références de contrôle :** ${q.culture.sourceIds.map(id => { const s = sources.sources.find(s => s.id === id); return `[${s.title}](${s.url})`; }).join(' · ')}. Elles étayent la méthode ou le comportement ; elles ne rendent pas canonique cette intrigue.\n`;
  }
  output(`${dir}/${region}.md`, doc);
}
const summary = { version: 244, baseline: '8c17e18d6163161177bd68afeecbd65bb13ea7cb', quests: all.length,
  stages: all.reduce((n, q) => n + q.stages.length, 0), decisions: all.reduce((n, q) => n + q.stages.filter(s => s.activity === 'choose').length, 0),
  alternatives: all.reduce((n, q) => n + q.stages.reduce((m, s) => m + (s.choices?.length ?? 0), 0), 0),
  arcs: new Set(all.flatMap(q => q.arc ? [q.regionId + ':' + q.arc.id] : [])).size,
  standaloneQuests: all.filter(q => q.arc === null).length,
  regions: Object.entries(regions).map(([id, name]) => ({ id, name, quests: all.filter(q => q.regionId === id).length,
    surface: all.filter(q => q.regionId === id && q.tier === 'surface').length, depths: all.filter(q => q.regionId === id && q.tier === 'depths').length,
    elite: all.filter(q => q.regionId === id && q.tier === 'elite').length })),
  durationStatus: 'design-estimates-not-measured', loreStatus: 'original-stories-reviewed-against-project-and-licensed-sources',
  validation: 'identities, counts, prerequisites, acyclic chains, branch activities, combat locations, source IDs, generated documentation' };
output(`${dir}/catalogue-summary.json`, JSON.stringify(summary, null, 2) + '\n');
let index = `# Monde natal — 200 quêtes régionales V244\n\n[Conception, inspirations et limites](conception.md) · [Livraison et raccords](../../homeworld-quests-v244.md) · [Résumé structuré](catalogue-summary.json)\n\n**200 quêtes distinctes, ${summary.stages} actes, ${summary.decisions} décisions et ${summary.alternatives} alternatives.** Les ${summary.arcs} séries comprennent trois quêtes chacune ; ${summary.standaloneQuests} aventures sont autonomes. Les alternatives exclusives ne s’additionnent pas dans le temps de jeu.\n\n| Région | Surface | Souterrains | Élite | Total |\n| --- | ---: | ---: | ---: | ---: |\n`;
for (const region of summary.regions) index += `| [${region.name}](${region.id}.md) | ${region.surface} | ${region.depths} | ${region.elite} | ${region.quests} |\n`;
index += '\nLes huit quêtes souterraines de chaque région se déroulent dans ses deux niveaux. Le compte désigne vingt aventures par région, pas vingt par étage. Les quatre retours Élite conservent les conditions d’accès V242. Les quarante contrats V242/V243 restent disponibles et ne sont pas inclus dans ces deux cents entrées.\n\n## Lire les fiches\n\nChaque fiche contient une amorce, un interlocuteur et les limites de son savoir, cinq à huit actes, une bifurcation jouable, une reconnaissance locale, un rappel différé et une règle de reprise. Les gestes et répliques constituent la direction narrative ; les nouvelles cinématiques et les animations spécifiques ne sont pas déclarées produites. Les durées proposées restent à mesurer lors des essais de jeu.\n';
output(`${dir}/README.md`, index);
console.log(JSON.stringify({ result: process.exitCode ? 'FAIL' : 'PASS', mode: check ? 'check' : 'write', ...summary }, null, 2));
