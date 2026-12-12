"use client";

import { useId, useRef, useState, type KeyboardEvent } from 'react';
import type { MissionId, SaveGame } from './types';
import { APPRENTICE_ROSTER_V2, APPRENTICE_STYLE_LABELS_V2, APPRENTICE_TEACHING_STYLES_V2, apprenticeFieldReportLabelV2,
  type ApprenticeTeachingStyleV2 } from './systems/apprenticeRosterV2';
import { APPRENTICE_FIELD_ACTIONS_V2, APPRENTICE_FIELD_LIMIT_V2, getApprenticeMentorshipViewV2, stepApprenticeFieldV2,
  type ApprenticeFieldActionV2, type ApprenticeMentorshipCommandV2 } from './systems/apprenticeMentorshipV2';
import styles from './ApprenticeMentorshipPanelV2.module.css';
import { apprenticeFieldDossierV3 } from './systems/apprenticeFieldDossierV3';
import { MISSION_BY_ID } from './data';
import ApprenticeTrialPanelV5 from './ApprenticeTrialPanelV5';

export interface ApprenticeMentorshipPanelV2Props {
  save: SaveGame; onAction: (command: ApprenticeMentorshipCommandV2) => boolean;
  disabled?: boolean; onClose?: () => void; onOpenCompanions?: () => void;
  onPrepareHunt?: (missionId: MissionId) => void;
}
type Command = ApprenticeMentorshipCommandV2 extends infer T ? T extends ApprenticeMentorshipCommandV2 ? Omit<T, 'expectedRevision'> : never : never;
type Active = NonNullable<ReturnType<typeof getApprenticeMentorshipViewV2>['active']>;
const LABELS: Record<ApprenticeFieldActionV2, string> = { up: 'Monter', down: 'Descendre', left: 'À gauche', right: 'À droite',
  call: 'Rappeler au signal', observe: 'Observer et transmettre', guide: 'Laisser avancer', cover: 'Couvrir le passage', rest: 'Reprendre le souffle', extract: 'Conclure le retour' };
const keyMap: Record<string, ApprenticeFieldActionV2> = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  z: 'up', w: 'up', s: 'down', q: 'left', a: 'left', d: 'right', c: 'call', e: 'observe', g: 'guide', v: 'cover', r: 'rest', x: 'extract' };
const cellName = (x: number, y: number) => `${String.fromCharCode(65 + x)}${y + 1}`;

const STAT_LABELS: Record<string, string> = { tracking: 'Observation', agility: 'Agilité', endurance: 'Endurance', resolve: 'Sang-froid', craft: 'Technique' };
function Exercise({ active, blocked, suspended, onCommand }: { active: Active; blocked: boolean; suspended: boolean; onCommand: (command: Command) => void }) {
  const { profile, plan, run, lesson } = active, uid = useId();
  const [leaving, setLeaving] = useState(false);
  const possible = (action: ApprenticeFieldActionV2) => !blocked && !suspended && !!stepApprenticeFieldV2(profile, lesson.stage, run, action);
  const send = (action: ApprenticeFieldActionV2) => { if (possible(action)) onCommand({ type: 'field', action }); };
  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return;
    const action = keyMap[event.key] ?? keyMap[event.key.toLowerCase()]; if (!action) return;
    event.preventDefault(); event.stopPropagation(); send(action);
  };
  return <section className={styles.exercise} aria-labelledby={`${uid}-title`} data-apprentice-exercise={profile.id} data-phase={run.phase}
    data-mentor-position={`${run.mentor.x},${run.mentor.y}`} data-pupil-position={`${run.pupil.x},${run.pupil.y}`} data-stamina={run.stamina} data-cover={run.cover} data-objective={run.objective}>
    <header className={styles.sectionHeader}><div><p className={styles.eyebrow}>Aire d’exercice · vue tactique</p><h3 id={`${uid}-title`}>{plan.title}</h3></div><b>{lesson.stage + 1} / 3</b></header>
    <p>Observe chaque repère, transmets-le à portée de signal puis laisse {profile.name} parcourir le trajet. Revenez ensemble au point A4. Les cloisons coupent la vue et les ordres.</p>
    <div className={styles.meters}>
      <span>Souffle <strong>{run.stamina}/{plan.maxStamina}</strong></span><span>Pression <strong>{run.stress}/{plan.maxStress}</strong></span>
      <span>Couverture <strong>{run.cover} pas</strong></span><span>Gestes <strong>{run.turn}/{APPRENTICE_FIELD_LIMIT_V2}</strong></span>
    </div>
    <div className={styles.fieldLayout}>
      <div className={styles.fieldFocus} role="group" tabIndex={0} onKeyDown={onKey} aria-label={`Commandes du cercle de ${profile.name}`} aria-describedby={`${uid}-controls`} data-apprentice-field-controls>
        <svg viewBox="-14 -14 748 430" role="img" aria-labelledby={`${uid}-map-title ${uid}-map-desc`} className={styles.map}>
          <title id={`${uid}-map-title`}>{`Terrain coopératif de ${profile.name}`}</title>
          <desc id={`${uid}-map-desc`}>Mentor en {cellName(run.mentor.x, run.mentor.y)}, apprenti en {cellName(run.pupil.x, run.pupil.y)}. {run.objective}/2 repères accomplis. Les cellules rayées sont exposées périodiquement.</desc>
          <defs><pattern id={`${uid}-danger`} width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><path d="M0 0V10" stroke="#d29762" strokeWidth="3" /></pattern></defs>
          {Array.from({ length: 45 }, (_, i) => { const x = i % 9, y = Math.floor(i / 9), wall = plan.walls.some(p => p.x === x && p.y === y), hazard = plan.hazards.some(p => p.x === x && p.y === y);
            return <g key={i}><rect x={x * 80 + 2} y={y * 80 + 2} width="76" height="76" rx="6" className={wall ? styles.wall : styles.cell} />
              {hazard && <rect x={x * 80 + 5} y={y * 80 + 5} width="70" height="70" rx="4" fill={`url(#${uid}-danger)`} opacity={(run.turn + lesson.stage + 1) % 4 === 0 ? 0.9 : 0.2} />}
              <text x={x * 80 + 8} y={y * 80 + 17} className={styles.coordinate}>{cellName(x, y)}</text></g>; })}
          <rect x={plan.exit.x * 80 + 10} y={plan.exit.y * 80 + 10} width="60" height="60" rx="10" fill="none" stroke="#99c8b7" strokeWidth="3" strokeDasharray="5 5" />
          {plan.goals.map((goal, i) => <g key={i} opacity={i < run.objective ? 0.35 : 1}><circle cx={goal.x * 80 + 40} cy={goal.y * 80 + 40} r="24" fill={i < run.objective ? '#4c8863' : i === run.objective && run.observed ? '#b59345' : '#26343d'} stroke="#d5b66e" strokeWidth="2" /><text x={goal.x * 80 + 40} y={goal.y * 80 + 47} textAnchor="middle" className={styles.tokenText}>{i < run.objective ? '✓' : i + 1}</text></g>)}
          <g transform={`translate(${run.mentor.x * 80 + 40},${run.mentor.y * 80 + 40})`}><path d="M0 -23L19 15L0 8L-19 15Z" fill="#d5e8e2" stroke="#173c36" strokeWidth="3" /><text y="34" textAnchor="middle" className={styles.markerLabel}>TOI</text></g>
          <g transform={`translate(${run.pupil.x * 80 + 40 + (run.pupil.x === run.mentor.x && run.pupil.y === run.mentor.y ? 15 : 0)},${run.pupil.y * 80 + 40})`}><circle r="15" fill={profile.accent} stroke="#f3e8cd" strokeWidth="3" /><text y="5" textAnchor="middle" fill="#12211d" fontSize="12" fontWeight="800">A</text></g>
        </svg>
        <p id={`${uid}-controls`} className={styles.keyHelp}>Flèches / ZQSD : ton déplacement · E : observer · G : laisser avancer · C : rappeler · V : couvrir · R : souffle · X : retour. Ces touches agissent seulement quand le terrain est sélectionné.</p>
      </div>
      <aside className={styles.orders}>
        <p className={styles.objective}>{run.objective < 2 ? `${run.objective + 1}. ${plan.objectiveLabels[run.objective]}` : 'Revenir ensemble à A4'}</p>
        <p>{run.objective < 2 ? run.observed ? 'Repère transmis. L’apprenti peut avancer.' : 'Trouve un angle d’observation avec l’apprenti à portée de signal.' : 'Rappelle l’apprenti ; il doit être à un appui du retour.'}</p>
        <div className={styles.dpad}>{(['up', 'left', 'down', 'right'] as const).map(action => <button key={action} type="button" onClick={() => send(action)} disabled={!possible(action)} aria-label={LABELS[action]}>{({ up: '↑', down: '↓', left: '←', right: '→' })[action]}</button>)}</div>
        {APPRENTICE_FIELD_ACTIONS_V2.filter(a => !['up', 'down', 'left', 'right'].includes(a)).map(action => <button type="button" key={action} onClick={() => send(action)} disabled={!possible(action)}>{LABELS[action]}</button>)}
      </aside>
    </div>
    <p className={styles.fieldMessage} role="status">{run.message}</p>
    {run.phase === 'complete' && <button className={styles.primary} type="button" disabled={blocked || suspended} onClick={() => onCommand({ type: 'debrief' })}>Consigner l’enseignement et le retour</button>}
    {!leaving ? <button className={styles.quiet} type="button" disabled={blocked} onClick={() => setLeaving(true)}>Interrompre l’exercice</button>
      : <div className={styles.confirm}><p>Les deux participants reviennent. Aucun enseignement terminé ne sera attribué ; la tentative restera dans l’accord.</p><button type="button" disabled={blocked} onClick={() => onCommand({ type: 'abandon' })}>Confirmer le repli</button><button type="button" onClick={() => setLeaving(false)}>Poursuivre la séance</button></div>}
  </section>;
}

export default function ApprenticeMentorshipPanelV2({ save, onAction, disabled = false, onClose, onOpenCompanions, onPrepareHunt }: ApprenticeMentorshipPanelV2Props) {
  const view = getApprenticeMentorshipViewV2(save), [selected, setSelected] = useState(() => view.state?.activeId ?? APPRENTICE_ROSTER_V2[0].id);
  const [style, setStyle] = useState<ApprenticeTeachingStyleV2>('demonstrate'), [notice, setNotice] = useState(''), [release, setRelease] = useState(false);
  const busy = useRef(false), uid = useId();
  const candidate = view.candidates.find(c => c.profile.id === (view.active ? view.active.profile.id : selected)) ?? view.candidates[0], profile = candidate.profile;
  const method = candidate.record?.style ?? style, blocked = disabled || !!view.protectedReason;
  const send = (command: Command) => {
    if (busy.current || blocked) return;
    busy.current = true;
    try { const accepted = onAction({ ...command, expectedRevision: view.revision } as ApprenticeMentorshipCommandV2);
      setNotice(accepted ? '' : 'L’écriture ou le geste a été refusé. Le dossier affiché reste inchangé.');
      if (accepted && command.type === 'release') setRelease(false);
    } finally { busy.current = false; }
  };
  const choose = (id: string) => { if (view.active) return; setSelected(id); setRelease(false); setNotice(''); };
  const selectedIsActive = view.state?.activeId === profile.id;
  const fieldDossier = apprenticeFieldDossierV3(save, profile.id);
  return <section className={styles.panel} aria-labelledby={`${uid}-title`} data-apprentice-panel>
    <header className={styles.header}><div><p className={styles.eyebrow}>Les voix du cercle</p><h2 id={`${uid}-title`}>Vingt apprentis, vingt engagements</h2><p>Rencontrer, choisir une méthode, puis enseigner par les gestes.</p></div>{onClose && <button type="button" onClick={onClose} disabled={!!view.active}>Fermer le dossier</button>}</header>
    <p className={styles.scope}>Un accord personnel à la fois. Chacun garde son clan, son histoire et ses propres épreuves. Ces jeunes adultes commencent Unblooded ; une épreuve personnelle puis un rite avec leur témoin peuvent faire reconnaître leur rang Blooded.</p>
    {view.protectedReason && <p role="alert" className={styles.notice}>{view.protectedReason}</p>}
    {notice && <p role="alert" className={styles.notice}>{notice}</p>}
    {view.reasons.length > 0 && <div className={styles.notice}><strong>Mentorat suspendu</strong>{view.reasons.map(reason => <p key={reason}>{reason}</p>)}</div>}
    {!view.active && <div className={styles.roster} role="group" aria-label="Choix parmi vingt apprentis">
      {view.candidates.map(c => <button key={c.profile.id} type="button" className={styles.candidate} aria-pressed={selected === c.profile.id} onClick={() => choose(c.profile.id)} data-apprentice-select={c.profile.id}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={c.profile.portrait} alt="" loading="lazy" onLoad={event => { event.currentTarget.style.visibility = 'visible'; }} onError={event => { event.currentTarget.style.visibility = 'hidden'; }} />
        <span><strong>{c.profile.name}</strong><small>{c.profile.specialty}</small><i>{c.profile.phenotype} · {c.profile.sex}{view.state?.activeId === c.profile.id ? ' · Accord actif' : c.record ? ' · Dossier conservé' : ''}</i></span>
      </button>)}
    </div>}
    <div className={styles.dossier} data-apprentice-dossier={profile.id}>
      <div className={styles.portrait} style={{ borderColor: profile.accent }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={profile.portrait} alt={`Portrait de ${profile.name}, Yautja ${profile.phenotype}, ${profile.appearance}`} onLoad={event => { event.currentTarget.style.visibility = 'visible'; }} onError={event => { event.currentTarget.style.visibility = 'hidden'; }} />
        <span>{profile.clan}</span>
      </div>
      <div className={styles.identity}><p className={styles.eyebrow}>{profile.origin} · {profile.sex} · morphotype {profile.phenotype}</p><h3>{profile.name}</h3><p className={styles.specialty}>{profile.specialty}</p><p>{profile.history}</p><p><strong>Sa manière d’apprendre.</strong> {profile.mentality}</p><p><strong>Son apparence.</strong> {profile.appearance}</p>
        <div className={styles.stats}>{Object.entries(profile.stats).map(([key, value]) => <div key={key}><span>{STAT_LABELS[key]}</span><meter min={0} max={10} value={value}>{value}/10</meter><b>{value}</b></div>)}</div>
        <p className={styles.keyHelp}>Observation : portée du relevé · Agilité : pas couverts · Endurance : souffle · Sang-froid : portée du signal et résistance à la pression · Technique : récupération au repos. Ces effets s’appliquent dans le cercle d’exercice.</p>
        <p className={styles.status}>{candidate.status}{candidate.trust !== null ? ` · Confiance ${candidate.trust}/100` : ''}</p>
      </div>
    </div>
    <ol className={styles.chapters}>{profile.chapters.map((chapter, i) => <li key={chapter} data-completed={(candidate.record?.lessons.length ?? 0) > i}><b>{i + 1}</b><span>{chapter}</span><small>{(candidate.record?.lessons.length ?? 0) > i ? 'Enseignement consigné' : 'À accomplir'}</small></li>)}</ol>
    {fieldDossier && !view.active && <section className={styles.agreement} data-apprentice-native-dossier={profile.id}>
      <h3>Sa place dans la chasse</h3>
      <p>{profile.legacyCadet
        ? `Rejoins les quartiers de ${profile.name} pour préparer son accord de chasse, sa formation et son alcôve. Ses retours, sa tenue et son état médical suivent ses propres sorties.`
        : `Après les trois enseignements, prépare avec ${profile.name} une reconnaissance récente, un accord de terrain et son alcôve. Il pourra rejoindre la triade avec son apparence et son équipement personnels.`}</p>
      <p><strong>Rang personnel :</strong> {fieldDossier.rank}{fieldDossier.trial?.status === 'awaiting-ceremony' ? ' · Épreuve accomplie, cérémonie encore à choisir.' : fieldDossier.trial?.status === 'blooded' ? ' · Épreuve et cérémonie reconnues avec son témoin.' : ' · Sa propre épreuve reste à accomplir.'}</p>
      <p><strong>État :</strong> {fieldDossier.protected ? 'Registre à récupérer' : fieldDossier.death ? 'Décès enregistré'
        : fieldDossier.loyalty?.status === 'independent' ? 'Route indépendante · départs dans la triade clos' : fieldDossier.deployed ? 'Sortie en cours · retour à confirmer'
        : ({ camp: 'Au camp', ready: fieldDossier.installed ? 'Installé et disponible' : 'Accord de terrain accepté · alcôve à préparer', recovering: 'Convalescence · soins nécessaires', missing: 'Disparu · rapatriement nécessaire', suspended: 'Accord de bord suspendu', dead: 'Décès enregistré' })[fieldDossier.availability]}.</p>
      <p className={styles.keyHelp}>Santé de terrain : {fieldDossier.profile.health} · Force du coup : {fieldDossier.profile.attack.damage} · Intervalle entre frappes : {fieldDossier.profile.attack.cooldown.toFixed(2)} s. L’endurance, le sang-froid et l’agilité individuels fixent ces valeurs de départ ; les acquis de terrain viennent des retours vérifiés.</p>
      {fieldDossier.gate && <p className={styles.lockReason}>{fieldDossier.gate}</p>}
      {fieldDossier.death && <p data-apprentice-memorial={profile.id}>Décès constaté pendant {MISSION_BY_ID[fieldDossier.death.missionId].title}, après une exposition à la lave. Sa mémoire demeure auprès des enseignements et des retours qu’il a réellement accomplis.</p>}
      {(fieldDossier.recruited || !fieldDossier.gate) && onOpenCompanions && <button type="button" disabled={blocked || fieldDossier.protected} onClick={onOpenCompanions}>{fieldDossier.death || fieldDossier.loyalty?.status === 'independent' ? 'Consulter son histoire aux archives' : fieldDossier.recruited ? 'Rejoindre ses quartiers et les soins' : 'Rejoindre son accord et son quartier de terrain'}</button>}
      {fieldDossier.recruited && !fieldDossier.gate && fieldDossier.loyalty?.status !== 'active' && onPrepareHunt && <div className={styles.prepareHunt}><button type="button" disabled={blocked || fieldDossier.protected || fieldDossier.deployed || fieldDossier.availability !== 'ready'} onClick={() => onPrepareHunt(profile.missionId)}>Ouvrir le briefing de sa route de chasse</button><p className={styles.keyHelp}>Choisis {profile.name} dans l’un des deux emplacements de la triade. L’embarquement vérifie son accord, son alcôve sur cette coque et son état réel.</p></div>}
      <p><strong>Retours vivants vérifiés :</strong> {fieldDossier.mastery.hunts} · Maîtrise de terrain {fieldDossier.mastery.level} · {fieldDossier.mastery.xp} XP propres.</p>
      {fieldDossier.receipts.length === 0 ? <p>Aucune chasse de terrain accomplie et revenue avec cet apprenti n’est encore consignée.</p>
        : <ol>{fieldDossier.receipts.slice(-5).map(receipt => <li key={receipt.runId}>{MISSION_BY_ID[receipt.missionId].title} · rencontre {receipt.encounterRun + 1} · retour du {receipt.completedAt.slice(0, 10)} · {receipt.scans} relevés. Référence : {receipt.runId}.</li>)}</ol>}
    </section>}
    {!view.active && <ApprenticeTrialPanelV5 key={`trial-${profile.id}`} save={save} id={profile.id} disabled={blocked}
      onAction={onAction} onPrepareHunt={onPrepareHunt} onOpenArchives={onOpenCompanions} />}
    {fieldDossier?.loyaltyContract && !view.active && <section className={`${styles.agreement} ${styles.fieldStory}`} data-apprentice-loyalty-v4={profile.id}>
      <p className={styles.eyebrow}>Son histoire dans la chasse</p>
      <h3>{fieldDossier.loyaltyContract.title}</h3>
      <p>{fieldDossier.loyaltyContract.preface}</p>
      <p className={styles.scope}>Six nouvelles chasses partagées, chacune suivie d’une conversation aux archives. Les trois enseignements du cercle et la chasse du mentor ne remplacent pas sa présence dans la triade ni son retour vivant. Ce parcours n’attribue pas un rite Blooded.</p>
      <p><strong>Conversations consignées :</strong> {fieldDossier.loyalty?.chapterIndex ?? 0}/6
        {fieldDossier.loyalty?.status === 'awaiting-debrief' ? ' · Un retour attend votre conversation.' : ''}</p>
      <ol className={styles.storyChapters}>{fieldDossier.loyaltyContract.chapters.map((chapter, i) => <li key={chapter.questId}
        data-completed={(fieldDossier.loyalty?.chapterIndex ?? 0) > i}
        aria-current={fieldDossier.loyalty && fieldDossier.loyalty.chapterIndex === i ? 'step' : undefined}>
        <b>{chapter.chapter}. {chapter.title}</b><span>{MISSION_BY_ID[chapter.missionId].planetName}</span>
        <small>{(fieldDossier.loyalty?.chapterIndex ?? 0) > i ? 'Retour discuté'
          : fieldDossier.loyalty?.status === 'awaiting-debrief' && fieldDossier.loyalty.chapterIndex === i ? 'Retour confirmé · conversation attendue'
            : `${chapter.requiredScans} relevés de groupe · score ${chapter.requiredScore}`}</small>
      </li>)}</ol>
      {fieldDossier.death ? <p>L’histoire s’arrête aux retours réellement vécus. Les chapitres inachevés restent dans sa mémoire sans nouvelle récompense.</p>
        : fieldDossier.loyalty?.status === 'independent' ? <p>{profile.name} a choisi de poursuivre hors de la triade. Les six retours et la décision finale restent conservés.</p>
          : fieldDossier.loyalty?.status === 'pledged' ? <p>{profile.name} a accepté de poursuivre vos chasses ensemble. Son accord de mentorat, son état médical et son installation continuent de compter à chaque départ.</p>
            : !fieldDossier.loyalty ? <p>{fieldDossier.recruited ? 'Rencontre cet apprenti aux archives pour accepter sa première sortie personnelle.' : 'Son histoire de terrain s’ouvrira après son recrutement et son accord de bord.'}</p>
              : fieldDossier.loyalty.status === 'awaiting-debrief' ? <>
                <p>{fieldDossier.loyaltyChapter?.objective}</p>
                <p className={styles.keyHelp}>Retour du {fieldDossier.loyalty.receipts.at(-1)?.completedAt.slice(0, 10)} · {fieldDossier.loyalty.receipts.at(-1)?.scans} relevés de groupe. Retrouve {profile.name} aux archives pour choisir votre conclusion.</p>
              </> : fieldDossier.loyaltyChapter && <>
                <p><strong>Prochaine chasse :</strong> {MISSION_BY_ID[fieldDossier.loyaltyChapter.missionId].title}.</p>
                <p>{fieldDossier.loyaltyChapter.fieldChallenge}</p>
                {onPrepareHunt && <button type="button" disabled={blocked || fieldDossier.protected || !!fieldDossier.gate || !fieldDossier.installed || fieldDossier.deployed || fieldDossier.availability !== 'ready' || save.missionProgress[fieldDossier.loyaltyChapter.missionId]?.status === 'locked'}
                  data-apprentice-loyalty-briefing={profile.id}
                  onClick={() => onPrepareHunt(fieldDossier.loyaltyChapter!.missionId)}>Préparer cette chasse avec {profile.name}</button>}
                <p className={styles.keyHelp}>Choisis {profile.name} dans l’un des deux emplacements de la triade. Une ancienne victoire, un départ sans lui ou une extraction qui le laisse sur place ne termine pas le chapitre.</p>
              </>}
      {fieldDossier.recruited && onOpenCompanions && <button type="button" className={styles.quiet} disabled={blocked || fieldDossier.protected || fieldDossier.deployed} onClick={onOpenCompanions}>Rejoindre son dossier aux archives</button>}
    </section>}
    {!view.active && !selectedIsActive && <div className={styles.agreement}>
      <label htmlFor={`${uid}-style`}>Méthode proposée</label><select id={`${uid}-style`} value={method} disabled={!!candidate.record || blocked} onChange={event => setStyle(event.target.value as ApprenticeTeachingStyleV2)}>{APPRENTICE_TEACHING_STYLES_V2.map(option => <option key={option} value={option}>{APPRENTICE_STYLE_LABELS_V2[option]}</option>)}</select>
      <p>Préférence de {profile.name} : {APPRENTICE_STYLE_LABELS_V2[profile.preferredStyle].toLowerCase()}. Une autre méthode reste possible ; elle commence avec une confiance plus prudente.</p>
      <button type="button" className={styles.primary} disabled={blocked || !candidate.available} onClick={() => send({ type: 'enroll', id: profile.id, style: method })}>{candidate.record ? 'Reprendre cet accord conservé' : 'Proposer cet apprentissage'}</button>
      {!candidate.available && candidate.reasons.map(reason => <p className={styles.lockReason} key={reason}>{reason}</p>)}
      {profile.legacyCadet && onOpenCompanions && <button type="button" onClick={onOpenCompanions}>Rejoindre les compagnons et leur formation</button>}
    </div>}
    {!view.active && selectedIsActive && <section className={styles.agreement}>
      <h3>Préparer le prochain enseignement</h3>
      <p>{profile.legacyCadet ? 'Ses exercices de compagnons et leurs retours vivants restent la preuve de terrain de ce cadet. Une nouvelle séance du cercle des compagnons ouvre chaque enseignement de ce dossier.' : `Rapporte une nouvelle victoire : ${apprenticeFieldReportLabelV2(profile)}. L’apprenti demeure au camp pendant ta chasse : le rapport ouvre un exercice commun, sans lui attribuer ta prise.`}</p>
      {!profile.legacyCadet && (candidate.record?.lessons.length ?? 0) < 3 && onPrepareHunt && <div className={styles.prepareHunt}>
        <button type="button" disabled={blocked || view.reasons.length > 0 || !save.missionProgress[profile.missionId] || save.missionProgress[profile.missionId].status === 'locked'} onClick={() => onPrepareHunt(profile.missionId)}>Préparer la chasse du mentor</button>
        <p className={styles.keyHelp}>{apprenticeFieldReportLabelV2(profile)}{save.missionProgress[profile.missionId]?.status === 'locked' ? ' · Cette route de chasse doit encore être débloquée dans la campagne.' : ''}</p>
      </div>}
      <button type="button" className={styles.primary} disabled={blocked || !view.canStart} onClick={() => send({ type: 'start-lesson' })}>Commencer l’exercice commun</button>
      {view.startReasons.map(reason => <p key={reason} className={styles.lockReason}>{reason}</p>)}
      {profile.legacyCadet && onOpenCompanions && <button type="button" onClick={onOpenCompanions}>Rejoindre la formation des compagnons</button>}
      {!release ? <button type="button" className={styles.quiet} disabled={blocked} onClick={() => setRelease(true)}>Suspendre cet accord</button> : <div className={styles.confirm}><p>Sa progression et sa méthode restent conservées. Tu pourras choisir un autre apprenti, puis reprendre cet accord.</p><button type="button" disabled={blocked} onClick={() => send({ type: 'release', acknowledge: true })}>Confirmer la suspension</button><button type="button" onClick={() => setRelease(false)}>Garder l’accord</button></div>}
    </section>}
    {view.active && <Exercise active={view.active} blocked={blocked} suspended={view.reasons.length > 0} onCommand={send} />}
  </section>;
}
