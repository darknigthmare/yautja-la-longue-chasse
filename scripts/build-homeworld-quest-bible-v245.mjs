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
const activityNames = { inspect: 'Examiner', observe: 'Observer', recover: 'Récupérer', hunt: 'Affronter la proie', choose: 'Décider', talk: 'Parler', return: 'Revenir au clan' };
const sources = JSON.parse(readFileSync(resolve(root, 'docs/campagne/quetes-regionales-v245/sources.json'), 'utf8'));
const sourceIds = new Set(sources.sources.map(source => source.id));
const all = Object.keys(regions).flatMap(region => JSON.parse(readFileSync(resolve(root, `app/game/data/quests-v245/${region}.json`), 'utf8')));
const pathBudgets = new Map();
const contactRoles = new Set(['hunter','guard','instructor','artisan','healer','archivist','porter','guide']);
function paths(quest) {
  let variants = [{ hunts: 0, kills: 0, pending: null }];
  for (const stage of quest.stages) {
    const next = [];
    for (const path of variants) {
      const activity = path.pending?.nextActivity ?? stage.activity;
      const encounter = path.pending ? path.pending.nextEncounter : stage.encounter;
      const current = { hunts: path.hunts + Number(activity === 'hunt'), kills: path.kills + (activity === 'hunt' ? encounter?.count ?? 0 : 0), pending: null };
      if (activity === 'choose') for (const choice of stage.choices ?? []) next.push({ ...current, pending: choice });
      else next.push(current);
    }
    variants = next;
  }
  return variants;
}
const legacyPaths = Object.keys(regions).flatMap(region => JSON.parse(readFileSync(resolve(root, `app/game/data/quests-v244/${region}.json`), 'utf8'))).map(q => paths(q));
const legacyComparison = { mandatoryCombat: legacyPaths.filter(p => p.every(v => v.hunts > 0)).length, optionalCombat: legacyPaths.filter(p => p.some(v => v.hunts > 0) && p.some(v => v.hunts === 0)).length, noCombat: legacyPaths.filter(p => p.every(v => v.hunts === 0)).length };
const errors = [], titles = new Set(), ids = new Set(), byId = new Map(all.map(q => [q.id, q]));
function insist(condition, message) { if (!condition) errors.push(message); }
function prose(value, label) { insist(typeof value === 'string' && value.trim().length >= 5, label + ': texte absent ou insuffisant'); }
for (const [region, name] of Object.entries(regions)) {
  const quests = all.filter(q => q.regionId === region);
  insist(quests.length === 20, `${name}: 20 quêtes attendues, ${quests.length} trouvées`);
  insist(new Set(quests.map(q => q.number)).size === 20, name + ': numéros dupliqués');
  for (const [tier, expected] of [['surface', 8], ['depths', 8], ['elite', 4]]) insist(quests.filter(q => q.tier === tier).length === expected, name + ': répartition ' + tier);
  insist(quests.filter(q => q.actionProfile === 'hunt').length >= 16, name + ': au moins 16 aventures de chasse');
  const contacts = new Map();
  for (const q of quests) {
    const known = contacts.get(q.contact?.name);
    insist(!known || known.visualRole === q.contact?.visualRole, q.id + ': apparence du contact instable selon la quête');
    contacts.set(q.contact?.name, q.contact);
  }
  for (const quest of quests) {
    const tag = quest.id;
    insist(quest.id === `${region}-q${String(quest.number).padStart(2, '0')}` && quest.number >= 1 && quest.number <= 20, tag + ': identité');
    insist(!ids.has(tag), tag + ': doublon'); ids.add(tag);
    insist(!titles.has(quest.title), tag + ': titre déjà utilisé'); titles.add(quest.title);
    insist(['hunt','respite'].includes(quest.actionProfile), tag + ': profil action absent');
    insist(quest.contact?.name === quest.giver?.name && quest.contact?.role === quest.giver?.role && contactRoles.has(quest.contact?.visualRole), tag + ': interlocuteur incohérent');
    const variants = paths(quest);
    pathBudgets.set(tag, { paths: variants.length, minHunts: Math.min(...variants.map(p => p.hunts)), maxHunts: Math.max(...variants.map(p => p.hunts)), minKills: Math.min(...variants.map(p => p.kills)), maxKills: Math.max(...variants.map(p => p.kills)) });
    insist(quest.actionProfile !== 'hunt' || variants.every(p => p.hunts >= 2 && p.kills >= 3), tag + ': chaque branche de chasse doit garantir au moins 2 affrontements et 3 proies');
    const playerText = [quest.premise, quest.delayedConsequence, quest.reward.recognition, quest.giver.motive, quest.giver.limitedKnowledge, ...quest.stages.flatMap(s => [s.objective, s.revelation, s.commentary, ...(s.dialogue ?? []).map(l => l.text), ...(s.choices ?? []).flatMap(c => [c.label,c.consequence,c.nextObjective,c.nextCommentary ?? ''])])];
    insist(playerText.every(text => typeof text === 'string' && !/\bjoueur\b|proie\(s\)/i.test(text)), tag + ': texte de conception exposé dans la narration');
    insist(quest.stages.every(s => !s.dialogue || s.commentary !== s.dialogue.at(-1)?.text), tag + ': dernière réplique répétée en commentaire');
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
    insist(Array.isArray(quest.stages) && quest.stages.length >= 6 && quest.stages.length <= 12, tag + ': 6 à 12 actes requis');
    insist(new Set(quest.stages.map(stage => stage.id)).size === quest.stages.length, tag + ': actes dupliqués');
    insist(['inspect', 'observe', 'recover', 'talk'].includes(quest.stages[0]?.activity), tag + ': la découverte doit pouvoir être examinée');
    insist(quest.stages.at(-1)?.activity === 'return' && quest.stages.at(-1)?.location === 'hall', tag + ': retour manquant');
    insist(quest.stages.filter(stage => stage.activity === 'choose').length >= 1 && quest.stages.filter(stage => stage.activity === 'choose').length <= 2, tag + ': une à deux décisions requises');
    insist(quest.stages.some(stage => (stage.dialogue?.length ?? 0) >= 3), tag + ': échange réellement jouable absent');
    insist(new Set(quest.stages.map(stage => stage.location)).size >= 2, tag + ': parcours sans changement de lieu');
    if (quest.tier === 'depths') insist(quest.stages.filter(stage => ['upper', 'deep'].includes(stage.location)).length >= 3, tag + ': présence souterraine insuffisante');
    if (quest.tier === 'elite') insist(quest.stages.some(stage => stage.location === 'elite'), tag + ': territoire élite absent');
    else insist(!quest.stages.some(stage => stage.location === 'elite'), tag + ': accès élite prématuré');
    for (const [index, stage] of quest.stages.entries()) {
      const stepTag = tag + '/' + stage.id;
      insist(Object.hasOwn(activityNames, stage.activity), stepTag + ': action inconnue');
      insist(Object.hasOwn(locationNames, stage.location), stepTag + ': lieu inconnu');
      for (const key of ['title', 'objective', 'revelation', 'commentary']) prose(stage[key], stepTag + '/' + key);
      const conversation = ['talk', 'return'].includes(stage.activity);
      if (conversation) {
        insist(stage.location === 'hall', stepTag + ': interlocuteur absent hors du hall');
        insist(Array.isArray(stage.dialogue) && stage.dialogue.length >= 3 && stage.dialogue.length <= 6, stepTag + ': échange de 3 à 6 répliques requis');
        insist(new Set(stage.dialogue?.map(line => line.speaker)).size === 2, stepTag + ': le chasseur et le contact doivent se répondre');
        for (const line of stage.dialogue ?? []) { insist(['hunter','contact'].includes(line.speaker), stepTag + ': locuteur absent'); insist(typeof line.text === 'string' && line.text.trim().length >= 3, stepTag + ': réplique absente'); }
      } else insist(stage.dialogue === undefined, stepTag + ': faux échange à distance');
      if (stage.activity === 'hunt') insist(stage.encounter?.role === 'guard' && [1,2,3].includes(stage.encounter?.count), stepTag + ': rencontre native de 1 à 3 proies requise');
      else insist(stage.encounter === undefined, stepTag + ': rencontre hors chasse');
      if (stage.activity === 'hunt') insist(['upper', 'deep', 'elite'].includes(stage.location), stepTag + ': chasse hors lieu de combat');
      if (stage.activity === 'choose') {
        insist(stage.choices?.length === 2, stepTag + ': deux décisions requises');
        insist(index < quest.stages.length - 2, stepTag + ': un acte jouable doit suivre la décision');
        insist(new Set((stage.choices ?? []).map(option => option.id)).size === 2, stepTag + ': choix dupliqué');
        insist(new Set((stage.choices ?? []).map(option => JSON.stringify([option.nextActivity, option.nextEncounter?.count ?? 0]))).size === 2, stepTag + ': les deux branches doivent changer le geste ou le nombre de proies');
        insist(!['talk','return','choose'].includes(quest.stages[index + 1]?.activity), stepTag + ': décision suivie d’un acte non substituable');
        for (const option of stage.choices ?? []) {
          for (const key of ['id', 'label', 'consequence', 'nextObjective', 'flag']) {
            if (key === 'id') insist(typeof option.id === 'string' && option.id.length > 0, stepTag + ': identifiant de choix');
            else prose(option[key], stepTag + ': choix/' + key);
          }
          insist(option.flag.startsWith(tag + ':'), stepTag + ': drapeau non local');
          insist(['inspect', 'observe', 'recover', 'hunt'].includes(option.nextActivity), stepTag + ': branche non jouable');
          if (option.nextActivity === 'hunt') insist(option.nextEncounter?.role === 'guard' && [1,2,3].includes(option.nextEncounter?.count), stepTag + ': rencontre de branche absente');
          else insist(option.nextEncounter === undefined, stepTag + ': rencontre sur une branche sans chasse');
          if (option.nextCommentary !== undefined) prose(option.nextCommentary, stepTag + ': commentaire de branche');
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
const dir = 'docs/campagne/quetes-regionales-v245';
if (!check) mkdirSync(resolve(root, dir), { recursive: true });
for (const [region, name] of Object.entries(regions)) {
  const quests = all.filter(q => q.regionId === region).sort((a, b) => a.number - b.number);
  let doc = `# ${name} — vingt quêtes V245\n\n[Sommaire des dix régions](README.md) · [Principes et recherche](conception.md)\n\nCréations originales de **La Longue Chasse**. Les durées sont des budgets de conception, à mesurer en jeu. Les actes et les branches exclusives ne sont pas comptés comme des quêtes supplémentaires. Les interlocuteurs utilisent les poses adultes existantes dans les halls. Les répliques et les pensées sont affichées en texte. Les autres gestes proposés restent une direction de mise en scène ; aucune nouvelle cinématique ni animation spécifique n’est déclarée produite.\n\n## Catalogue\n\n| Nº | Quête | Amorce | Série |\n| --- | --- | --- | --- |\n`;
  for (const q of quests) doc += `| ${q.number} | [${q.title}](#${q.id}) | ${tierNames[q.tier]} | ${q.arc ? q.arc.title + ' · ' + q.arc.chapter + '/3' : 'Aventure autonome'} |\n`;
  for (const q of quests) {
    doc += `\n<a id="${q.id}"></a>\n\n## ${String(q.number).padStart(2, '0')} · ${q.title}\n\n**Profil :** ${q.actionProfile === 'hunt' ? 'Chasse et action' : 'Respiration'} · **Combats garantis par branche :** ${pathBudgets.get(q.id).minHunts} · **Proies garanties :** ${pathBudgets.get(q.id).minKills}\n\n**Identifiant :** \`${q.id}\` · **Parcours :** ${tierNames[q.tier]} · **Budget :** ${q.estimatedMinutes[0]}–${q.estimatedMinutes[1]} min\n\n`;
    doc += `**Série :** ${q.arc ? `${q.arc.title}, chapitre ${q.arc.chapter}/${q.arc.total}` : 'Autonome'} · **Préalable :** ${q.prerequisites.length ? q.prerequisites.map(id => byId.get(id).title).join(', ') : 'Découverte sur le terrain'}\n\n`;
    doc += `**Découverte :** ${q.discovery.text}\n\n${q.premise}\n\n**Interlocuteur :** ${q.giver.name}, ${q.giver.role}. ${q.giver.motive}\n\n**Limite de son savoir :** ${q.giver.limitedKnowledge}\n\n### Déroulement\n\n`;
    for (const [index, stage] of q.stages.entries()) {
      doc += `**Acte ${index + 1} — ${stage.title}.** ${locationNames[stage.location]} · ${activityNames[stage.activity]}.\n\n${stage.objective}\n\n*Ce que cet acte révèle :* ${stage.revelation}\n\n`;
      if (stage.encounter) doc += `**Rencontre jouable :** ${stage.encounter.count} proie(s) régionale(s).\n\n`;
      for (const line of stage.dialogue ?? []) doc += `> **${line.speaker === 'hunter' ? 'Chasseur' : q.contact.name} :** ${line.text}\n\n`;
      doc += `*Réaction personnelle :* « ${stage.commentary} »\n\n`;
      for (const choice of stage.choices ?? []) doc += `- **${choice.label}** — ${choice.consequence} Geste suivant : **${activityNames[choice.nextActivity]}**. ${choice.nextObjective}${choice.nextEncounter ? ' Rencontre : ' + choice.nextEncounter.count + ' proie(s).' : ''}${choice.nextCommentary ? ' Réaction : « ' + choice.nextCommentary + ' ».' : ''} Drapeau mémorisé : \`${choice.flag}\`.\n\n`;
    }
    doc += `### Suite, reconnaissance et reprise\n\n**Rappel différé :** ${q.delayedConsequence}\n\n**En cas d’interruption :** ${q.failureRecovery}\n\n**Récompense :** ${q.reward.marks} marques après remise validée. ${q.reward.recognition}\n\n`;
    doc += `### Culture et mise en scène\n\n**Usage local original :** ${q.culture.localRule}\n\n**Geste :** ${q.presentation.gesture}\n\n**Sous-titre français proposé :** « ${q.presentation.line} »\n\n**Indice perceptible :** ${q.presentation.environmentalCue}\n\n**Références de contrôle :** ${q.culture.sourceIds.map(id => { const s = sources.sources.find(s => s.id === id); return `[${s.title}](${s.url})`; }).join(' · ')}. Elles étayent la méthode ou le comportement ; elles ne rendent pas canonique cette intrigue.\n`;
  }
  output(`${dir}/${region}.md`, doc);
}
const summary = { version: 245, baseline: '4cf6730892774c20d75b8b4a4e376c7f7a7f8141', quests: all.length,
  actionQuests: all.filter(q => q.actionProfile === 'hunt').length,
  respiteQuests: all.filter(q => q.actionProfile === 'respite').length,
  dialogueActs: all.reduce((n,q) => n + q.stages.filter(s => s.dialogue).length, 0),
  dialogueLines: all.reduce((n,q) => n + q.stages.reduce((m,s) => m + (s.dialogue?.length ?? 0), 0), 0),
  guaranteedHuntActs: [...pathBudgets.values()].reduce((n,p) => n + p.minHunts, 0),
  guaranteedQuarry: [...pathBudgets.values()].reduce((n,p) => n + p.minKills, 0),
  auditedPaths: [...pathBudgets.values()].reduce((n,p) => n + p.paths, 0),
  stages: all.reduce((n, q) => n + q.stages.length, 0), decisions: all.reduce((n, q) => n + q.stages.filter(s => s.activity === 'choose').length, 0),
  alternatives: all.reduce((n, q) => n + q.stages.reduce((m, s) => m + (s.choices?.length ?? 0), 0), 0),
  arcs: new Set(all.flatMap(q => q.arc ? [q.regionId + ':' + q.arc.id] : [])).size,
  standaloneQuests: all.filter(q => q.arc === null).length,
  regions: Object.entries(regions).map(([id, name]) => ({ id, name, quests: all.filter(q => q.regionId === id).length,
    action: all.filter(q => q.regionId === id && q.actionProfile === 'hunt').length, respite: all.filter(q => q.regionId === id && q.actionProfile === 'respite').length,
    minHunts: all.filter(q => q.regionId === id).reduce((n,q) => n + pathBudgets.get(q.id).minHunts, 0),
    minQuarry: all.filter(q => q.regionId === id).reduce((n,q) => n + pathBudgets.get(q.id).minKills, 0),
    surface: all.filter(q => q.regionId === id && q.tier === 'surface').length, depths: all.filter(q => q.regionId === id && q.tier === 'depths').length,
    elite: all.filter(q => q.regionId === id && q.tier === 'elite').length })),
  comparisonV244: legacyComparison,
  pathBudgets: Object.fromEntries(pathBudgets),
  durationStatus: 'design-estimates-not-measured', loreStatus: 'original-stories-reviewed-against-project-and-licensed-sources',
  validation: 'identities, counts, all branch combat budgets, native encounter counts, physical dialogue contacts, spoken turns, personal commentary, prerequisites, acyclic chains, source IDs, generated documentation' };
output(`${dir}/catalogue-summary.json`, JSON.stringify(summary, null, 2) + '\n');
let index = `# Monde natal — 200 quêtes régionales V245\n\n[Conception, inspirations et limites](conception.md) · [Livraison et raccords](../../homeworld-quests-v245.md) · [Résumé structuré](catalogue-summary.json)\n\n**200 quêtes distinctes : ${summary.actionQuests} chasses et ${summary.respiteQuests} respirations.** ${summary.dialogueLines} répliques jouables, ${summary.guaranteedHuntActs} affrontements et ${summary.guaranteedQuarry} proies garantis sur les branches les moins combatives.\n\n**${summary.stages} actes, ${summary.decisions} décisions et ${summary.alternatives} alternatives.** Les ${summary.arcs} séries comprennent trois quêtes chacune ; ${summary.standaloneQuests} aventures sont autonomes. Les alternatives exclusives ne s’additionnent pas dans le temps de jeu.\n\n| Région | Surface | Souterrains | Élite | Chasses | Respirations | Proies minimum |\n| --- | ---: | ---: | ---: | ---: | ---: | ---: |\n`;
for (const region of summary.regions) index += `| [${region.name}](${region.id}.md) | ${region.surface} | ${region.depths} | ${region.elite} | ${region.action} | ${region.respite} | ${region.minQuarry} |\n`;
index += '\nLes huit quêtes souterraines de chaque région se déroulent dans ses deux niveaux. Le compte désigne vingt aventures par région, pas vingt par étage. Les quatre retours Élite conservent les conditions d’accès V242. Les quarante contrats V242/V243 restent disponibles et ne sont pas inclus dans ces deux cents entrées.\n\n## Lire les fiches\n\nChaque fiche contient une amorce, un interlocuteur et les limites de son savoir, six à douze actes, une ou deux décisions jouables, plusieurs affrontements pour les chasses, un échange avec un interlocuteur présent, une reconnaissance locale, un rappel différé et une règle de reprise. Les répliques sont jouées une à une dans les halls, et les commentaires personnels suivent les actes. Les gestes décrits orientent la mise en scène ; les poses existantes ne sont pas de nouvelles animations. Les durées proposées restent à mesurer lors des essais de jeu.\n';
output(`${dir}/README.md`, index);
console.log(JSON.stringify({ result: process.exitCode ? 'FAIL' : 'PASS', mode: check ? 'check' : 'write', ...summary }, null, 2));
