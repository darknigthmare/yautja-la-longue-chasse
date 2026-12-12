import { canAidHuntCompanion, evaluateCompanionMeleeV27,
  type CompanionStepInput, type HuntCompanion, type HuntInsertionState } from './huntInsertion';
import { apprenticeTrialCanObserveV5, apprenticeTrialEvidenceV5, apprenticeTrialNativeReadoutV5,
  createApprenticeTrialNativeV5, type ApprenticeTrialEnemyV5, type ApprenticeTrialOpponentV5 } from './apprenticeTrialNativeV5';
import { expeditionMember } from './planetInsertion';

export interface ApprenticeTrialFieldGuidanceV7 {
  readout: NonNullable<ReturnType<typeof apprenticeTrialNativeReadoutV5>>;
  code: string;
  tone: 'progress' | 'ready' | 'retry' | 'blocked';
  title: string;
  detail: string;
  witness: { id: string; name: string; state: 'watching' | 'out-of-sight' | 'downed' | 'unavailable' | 'recorded' | 'unconfirmed'; label: string };
  combat: string | null;
  care: string | null;
  damage: { earned: number; needed: number; remaining: number; possible: boolean } | null;
}
export interface ApprenticeTrialGuidanceInputV7 extends Pick<CompanionStepInput,
  'world' | 'enemyBrains' | 'covers' | 'trainingDoctrineV23'> {
  player: CompanionStepInput['player'] & { medicomps: number; grounded: boolean };
  enemies: readonly ApprenticeTrialEnemyV5[];
}
const centre = (body: { x: number; y: number; width: number; height: number }) =>
  ({ x: body.x + body.width / 2, y: body.y + body.height / 2 });
const distance = (a: Parameters<typeof centre>[0], b: Parameters<typeof centre>[0]) =>
  Math.hypot(centre(a).x - centre(b).x, centre(a).y - centre(b).y);
const present = (body: HuntCompanion) => body.status === 'active' && body.health > 0;
const lost = (body: HuntCompanion) => ['dead', 'left-behind'].includes(body.status);

/** A projection only: no order, target selection, counter, damage or witness is
 * written here. Hidden opponents supply no live health or movement information. */
export function apprenticeTrialFieldGuidanceV7(insertion: HuntInsertionState | undefined,
  input: ApprenticeTrialGuidanceInputV7): ApprenticeTrialFieldGuidanceV7 | null {
  const trial = insertion?.apprenticeTrialV5;
  if (!insertion || !trial || trial.nativeRunId !== insertion.runId ||
      input.world.missionId !== trial.intent.missionId || !createApprenticeTrialNativeV5(trial.intent, insertion)) return null;
  const pupil = insertion.companions.find(body => body.id === trial.intent.id)!;
  const witnessBody = insertion.companions.find(body => body.id === trial.intent.witnessId)!;
  const witnessName = expeditionMember(witnessBody.id)?.name ?? 'Le témoin';
  const initial = apprenticeTrialNativeReadoutV5(trial)!;
  const proof = apprenticeTrialEvidenceV5(trial, input.enemies);
  const combat = evaluateCompanionMeleeV27(insertion, pupil, input);
  const seen = present(pupil) ? input.enemies.filter(enemy => enemy.active &&
    apprenticeTrialCanObserveV5(pupil, enemy, input.world, input.covers)) : [];
  const observed = trial.opponents.flatMap(row => {
    const enemy = seen.find(enemy => enemy.id === row.enemyId && enemy.archetype === row.archetype &&
      enemy.kind === row.kind && enemy.maxHealth === row.maxHealth);
    return enemy ? [{ row, enemy }] : [];
  });
  const possible = (row: ApprenticeTrialOpponentV5, enemy: ApprenticeTrialEnemyV5) =>
    enemy.alive && row.damage + enemy.health + 1e-8 >= row.maxHealth / 2 &&
    !(initial.family === 'observe' && row.firstStrikeAt !== null && row.observedBeforeStrike < 2);
  const sortObserved = (a: typeof observed[number], b: typeof observed[number]) =>
    Number(combat.strikeTarget?.id === b.enemy.id) - Number(combat.strikeTarget?.id === a.enemy.id) ||
    b.row.damage - a.row.damage || distance(pupil, a.enemy) - distance(pupil, b.enemy) || a.enemy.id.localeCompare(b.enemy.id);
  const viable = observed.filter(({ row, enemy }) => possible(row, enemy)).sort(sortObserved);
  const returnPending = initial.family === 'regroup' ? trial.opponents.find(row => row.lethalAt !== null &&
    row.witnessedAt === row.lethalAt && row.strikes >= 2 && row.damage >= row.maxHealth / 2) : undefined;
  // A completed or returning personal prise keeps priority. An irrecoverable
  // old kill must not mask progress on a newly observed, viable opponent.
  const row = proof ? trial.opponents.find(row => row.enemyId === proof.opponent.enemyId) :
    returnPending ?? viable[0]?.row ?? observed.sort(sortObserved)[0]?.row ??
    [...trial.opponents].sort((a, b) => b.damage - a.damage || b.firstSeenAt - a.firstSeenAt)[0];
  const target = row ? seen.find(enemy => enemy.id === row.enemyId) : undefined;
  const readout = apprenticeTrialNativeReadoutV5({ ...trial, opponents: row ? [row] : [] })!;
  readout.ready = !!proof;
  // Never display 50% while the exact owned damage still falls below half.
  readout.damageShare = row ? Math.floor(row.damage / row.maxHealth * 100 + 1e-8) : 0;
  const damage = row && target?.alive ? { earned: row.damage, needed: Math.max(0, row.maxHealth / 2 - row.damage),
    remaining: target.health, possible: row.damage + target.health + 1e-8 >= row.maxHealth / 2 } : null;
  const witnessState: ApprenticeTrialFieldGuidanceV7['witness']['state'] = lost(witnessBody) ? 'unavailable' :
    witnessBody.status === 'downed' || witnessBody.health <= 0 ? 'downed' : row?.witnessedAt !== null && row?.witnessedAt !== undefined
      ? 'recorded' : present(witnessBody) && target && apprenticeTrialCanObserveV5(witnessBody, target, input.world, input.covers)
        ? 'watching' : present(witnessBody) && target ? 'out-of-sight' : 'unconfirmed';
  const witnessLabels = {
    unavailable: `${witnessName} ne peut plus revenir avec cette sortie. Son absence ne peut pas être remplacée après coup.`,
    downed: row?.witnessedAt !== null && row?.witnessedAt !== undefined
      ? `${witnessName} a vu le coup décisif. Il est maintenant à stabiliser pour pouvoir revenir ; son témoignage reste consigné.`
      : `${witnessName} est à stabiliser. Un témoin à terre ne peut pas attester le coup décisif.`,
    recorded: `${witnessName} a vu le coup décisif. Son retour vivant reste nécessaire.`,
    watching: `${witnessName} voit actuellement cet adversaire. Cette vue doit rester ouverte au coup décisif.`,
    'out-of-sight': `${witnessName} ne voit pas cet adversaire. Fais-le rejoindre un appui avec une vue dégagée avant le dernier coup.`,
    unconfirmed: `La vue de ${witnessName} sur la proie reste à vérifier depuis une position où l’apprenti la voit aussi.`,
  };
  const help = (body: HuntCompanion) => {
    const name = expeditionMember(body.id)?.name ?? 'Le compagnon';
    if (lost(body) || ['boarding', 'extracted'].includes(body.status) || body.health > body.maxHealth * .4) return null;
    if (input.player.medicomps <= 0) return `${name} est en difficulté et tu n’as plus de médicomp. Romps le contact et prépare le retour.`;
    if (canAidHuntCompanion(body, input.player, input.world, input.covers))
      return `Tu peux stabiliser ${name} avec une charge de médicomp. Ce soin conserve ses gestes et son mérite.`;
    return `Rejoins ${name} sur un appui dégagé pour le stabiliser. Le soin demande une proximité réelle.`;
  };
  const care = help(pupil) ?? help(witnessBody);
  const combatLabels = {
    inactive: null,
    watching: target?.alive ? 'L’adversaire est visible, mais l’apprenti n’est pas encore engagé. Avance avec lui en gardant sa trajectoire libre.' : null,
    recovering: 'L’apprenti reprend sa garde avant sa prochaine frappe.',
    'out-of-reach': 'L’adversaire est hors de portée de ses lames. Conduis la formation jusqu’au contact.',
    'player-in-lane': 'Ton corps coupe sa trajectoire de frappe. Décale-toi sans prendre sa place au combat.',
    'ally-in-lane': 'Son équipier coupe la trajectoire de frappe. Déplace le témoin en gardant sa vue sur la proie.',
    ready: 'L’apprenti peut porter sa prochaine frappe.',
  };
  const combatText = target && combat.candidates.length > 0 && !combat.candidates.some(enemy => enemy.id === target.id)
    ? 'Son engagement actuel concerne une autre proie visible. Replace la formation pour poursuivre celle de son relevé.'
    : combatLabels[combat.reason];
  const result = (code: string, tone: ApprenticeTrialFieldGuidanceV7['tone'], title: string, detail: string): ApprenticeTrialFieldGuidanceV7 =>
    ({ readout, code, tone, title, detail, witness: { id: witnessBody.id, name: witnessName, state: witnessState,
      label: witnessLabels[witnessState] }, combat: combatText, care, damage });
  if (lost(pupil)) return result('apprentice-unavailable', 'blocked', 'Le retour de l’apprenti est impossible',
    'Cette sortie ne peut pas accorder sa reconnaissance. Le dossier conserve les actes et la perte réellement enregistrés.');
  if (lost(witnessBody)) return result('witness-unavailable', 'blocked', 'Le témoin ne peut pas revenir', witnessLabels.unavailable);
  if (pupil.status === 'downed' || pupil.health <= 0) return result('apprentice-downed', 'blocked', 'Stabilise l’apprenti',
    care ?? 'Rejoins-le sur un appui dégagé. Sa formation et les actes déjà accomplis restent consignés.');
  if (witnessState === 'downed') return result('witness-downed', 'blocked', 'Stabilise le témoin', witnessLabels.downed);
  if (proof) return result('return-together', 'ready', 'L’épreuve personnelle est attestée',
    'Achève la mission et ramène les deux compagnons vivants. Le rang Blooded sera proposé aux archives après leur retour.');
  if (returnPending) return result('regroup-after-kill', 'progress', 'Le trajet de retour reste à accomplir',
    returnPending.regroupDistance >= 160 && !returnPending.regrouped
      ? 'Son trajet de retour est accompli. Fais quelques pas vers lui pour vous retrouver, en gardant un passage libre entre les deux compagnons.'
      : 'Éloigne-toi de la prise, puis donne Regrouper. Laisse-le parcourir lui-même le retour avant de vous retrouver.');
  if (!row) return result('find-opponent', 'progress', 'Approche un adversaire que l’apprenti peut voir',
    'Garde le témoin à proximité. Les boss, rencontres particulières et humains sans défense ne comptent pas pour cette épreuve.');
  if (row.lethalAt !== null && row.witnessedAt === null) return result('kill-unwitnessed', 'retry', 'Ce dernier coup n’a pas été vu',
    'Le témoin ne peut pas attester cette prise après coup. Prépare une nouvelle proie avec une vue dégagée pour les deux compagnons.');
  if (row.lethalAt !== null) return result('kill-incomplete', 'retry', 'Cette prise ne suffit pas à l’épreuve',
    'Les deux frappes, la moitié des dégâts et le geste personnel doivent appartenir au même adversaire. Prépare une nouvelle prise.');
  if (!target) return result('sight-lost', 'progress', 'La proie n’est plus en vue de l’apprenti',
    'Retrouve une ligne de vue avant de poursuivre. Le journal garde les gestes observés sans révéler sa position actuelle.');
  if (!target.alive) return result('other-last-strike', 'retry', 'Le dernier coup ne revient pas à l’apprenti',
    'Cette prise conserve son véritable auteur. Choisis un autre adversaire pour son épreuve personnelle.');
  if (initial.family === 'observe' && row.firstStrikeAt !== null && row.observedBeforeStrike < 2)
    return result('observation-missed', 'retry', 'La première frappe a précédé l’observation requise',
      'Le temps de regard ne peut pas être ajouté après le premier coup. Sur la prochaine proie, donne Tenir à distance pendant deux secondes de vue continue.');
  if (damage && !damage.possible) return result('own-share-unreachable', 'retry', 'Il ne reste plus assez de dégâts à lui attribuer',
    'L’aide apportée à cette proie dépasse la part compatible avec son épreuve. Choisis une autre proie et réserve-lui au moins la moitié des dégâts.');
  if (care) return result('care-needed', 'progress', 'Préserve le retour de la triade', care);
  if (witnessState === 'out-of-sight') return result('place-witness', 'progress', 'Replace le témoin avant le coup décisif', witnessLabels['out-of-sight']);
  if (initial.family === 'observe' && row.firstStrikeAt === null && readout.value < readout.target)
    return result('observe-before-strike', 'progress', 'Laisse-lui le temps de regarder', readout.instruction);
  if (initial.family === 'hold' && readout.value < readout.target)
    return result('hold-visible-threat', 'progress', 'Prépare sa garde face à la menace', readout.instruction);
  if (['player-in-lane', 'ally-in-lane'].includes(combat.reason))
    return result(combat.reason, 'progress', 'Dégage la trajectoire de frappe', combatLabels[combat.reason]!);
  if (initial.family === 'approach' && readout.value < readout.target)
    return result('approach-visible-prey', 'progress', 'Laisse l’apprenti accomplir son approche',
      'Avance avec lui vers le même adversaire visible et garde un passage libre. Il doit accomplir sa propre approche avant de terminer son engagement.');
  if (combat.reason === 'watching' || combat.reason === 'out-of-reach')
    return result('close-to-engage', 'progress', 'Conduis la formation jusqu’au contact', combatLabels[combat.reason]!);
  return result('personal-engagement', 'progress', 'Laisse-lui accomplir son propre engagement',
    'Deux frappes, au moins la moitié des dégâts et son propre coup décisif restent nécessaires sur cette proie. Le témoin doit voir ce dernier geste.');
}
