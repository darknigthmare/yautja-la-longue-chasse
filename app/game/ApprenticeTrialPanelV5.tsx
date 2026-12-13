"use client";

import { useId, useRef, useState } from 'react';
import type { MissionId, SaveGame } from './types';
import { MISSION_BY_ID } from './data';
import { apprenticeProfileV2 } from './systems/apprenticeRosterV2';
import { actApprenticeMentorshipV2, inspectApprenticeMentorshipV2 } from './systems/apprenticeMentorshipV2';
import { APPRENTICE_TRIAL_FAMILIES_V5, apprenticeCeremonyResponseV5, apprenticeTrialProfileV5,
  isApprenticeTrialIdV5 } from './systems/apprenticeTrialProfilesV5';
import { apprenticeTrialAssemblyReasonV5, apprenticeTrialCeremonyReasonV5, apprenticeTrialDeferReasonV5, apprenticeTrialPreparationReasonV5,
  type ApprenticeTrialCommandV5 } from './systems/apprenticeTrialV5';
import { companionHostLabel, type CompanionHost, type CompanionResidenceObservation } from './systems/companionResidence';
import { expeditionMember } from './systems/planetInsertion';
import styles from './ApprenticeTrialPanelV5.module.css';

export interface ApprenticeTrialPanelV5Props {
  save: SaveGame; id: string; disabled?: boolean;
  onAction?: (command: ApprenticeTrialCommandV5) => boolean;
  onPrepareHunt?: (missionId: MissionId) => void; onOpenArchives?: () => void;
  host?: CompanionHost; observe?: () => CompanionResidenceObservation | null;
}
type Command = ApprenticeTrialCommandV5 extends infer T ? T extends ApprenticeTrialCommandV5 ? Omit<T, 'expectedRevision'> : never : never;

export default function ApprenticeTrialPanelV5({ save, id, disabled = false, onAction, onPrepareHunt, onOpenArchives,
  host, observe }: ApprenticeTrialPanelV5Props) {
  const uid = useId(), busy = useRef(false), [notice, setNotice] = useState('');
  const profile = apprenticeProfileV2(id), personal = apprenticeTrialProfileV5(id);
  if (!profile || !personal || !isApprenticeTrialIdV5(id)) return null;
  const inspection = inspectApprenticeMentorshipV2(save.apprenticeMentorshipV2, save.createdAt);
  const record = inspection.state?.records.find(row => row.id === id), trial = record?.trialV5;
  const family = APPRENTICE_TRIAL_FAMILIES_V5[personal.family];
  const blocked = disabled || !onAction || ['invalid-save', 'future-version'].includes(inspection.status);
  const preparationReason = apprenticeTrialPreparationReasonV5(save, id);
  const observation = host ? observe?.() ?? null : null;
  const assemblyReason = host ? apprenticeTrialAssemblyReasonV5(save, id, host, observation) : null;
  const ceremonyReason = host ? apprenticeTrialCeremonyReasonV5(save, id, host, observation) : null;
  const deferReason = host ? apprenticeTrialDeferReasonV5(save, id, host, observation) : null;
  const receipt = trial?.receipt, opponent = receipt?.native.opponent;
  const witness = receipt ? expeditionMember(receipt.native.intent.witnessId) : null;
  const status = trial?.status === 'blooded' ? 'Blooded reconnu' : trial?.assembly ? 'Invitation aux archives'
    : trial?.status === 'awaiting-ceremony' ? 'Épreuve accomplie · marque à choisir'
      : trial?.status === 'prepared' ? 'Proposition acceptée · départ à préparer' : 'Une épreuve à lui proposer';
  const send = (command: Command) => {
    if (busy.current || blocked) return;
    const request = { ...command, expectedRevision: inspection.state?.revision ?? 0 } as ApprenticeTrialCommandV5;
    const preview = actApprenticeMentorshipV2(save, request);
    if (!preview.ok) { setNotice(preview.message); return; }
    busy.current = true;
    try { setNotice(onAction!(request) ? preview.message : 'L’enregistrement a été refusé. Son épreuve, son rang et les personnes présentes restent inchangés.'); }
    finally { busy.current = false; }
  };
  const assemble = () => {
    const current = observe?.();
    if (!host || !current) { setNotice('Rejoins le poste des archives pour inviter les deux chasseurs.'); return; }
    send({ type: 'trial-assemble', id, host, observation: current });
  };
  const recognize = (kind: 'shared' | 'quiet' | 'defer') => {
    const current = observe?.();
    if (!host || !current) { setNotice('La cérémonie attend votre présence dans les archives.'); return; }
    send({ type: 'trial-recognize', id, kind, host, observation: current });
  };
  return <section className={styles.panel} aria-labelledby={`${uid}-title`} data-apprentice-trial-v5={id}
    data-trial-status={trial?.status ?? 'not-proposed'} data-trial-assembly={!!trial?.assembly}>
    <header className={styles.header}><div><p className={styles.eyebrow}>Son premier engagement personnel</p>
      <h4 id={`${uid}-title`}>{personal.title}</h4></div><strong className={styles.badge}>{status}</strong></header>
    <p className={styles.invitation}>{personal.invitation}</p>
    {trial?.status !== 'blooded' && <>
      <div className={styles.requirement}><strong>{family.label}</strong><p>{family.instruction}</p></div>
      <ol className={styles.steps}>
        <li><b>Partir ensemble</b><span>Choisis {profile.name} et un témoin dans la triade pour {MISSION_BY_ID[profile.missionId].title}.</span></li>
        <li><b>Le laisser s’engager</b><span>Sur le même adversaire capable de combattre : au moins deux de ses propres frappes au contact, la moitié des dégâts nécessaires et son dernier coup. Le témoin doit voir ce dernier geste.</span></li>
        <li><b>Revenir tous deux</b><span>Réussis la chasse puis extrais l’apprenti et son témoin vivants. Les soins restent permis.</span></li>
        <li><b>Choisir la marque</b><span>Après le retour, invite-les aux archives de leur coque pour une reconnaissance personnelle.</span></li>
      </ol>
      <p className={styles.detail}>Les chefs, les acteurs de rencontres particulières et les humains sans défense ne servent pas à cette épreuve. Les scans, le score collectif et tes propres coups ne remplacent aucun de ses gestes.</p>
    </>}
    {!trial && <div className={styles.actions}>
      {preparationReason && <p className={styles.reason}>{preparationReason}</p>}
      <button type="button" disabled={blocked || !!preparationReason} data-apprentice-trial-prepare={id}
        onClick={() => send({ type: 'trial-prepare', id })}>Lui proposer cette épreuve</button>
    </div>}
    {trial?.status === 'prepared' && <div className={styles.actions}>
      <p>La proposition attend un nouveau départ avec {profile.name}. Elle reste disponible après une sortie inachevée.</p>
      {preparationReason && <p className={styles.reason}>{preparationReason}</p>}
      {onPrepareHunt && <button type="button" disabled={disabled || !!preparationReason}
        onClick={() => onPrepareHunt(trial.missionId)}>Préparer sa chasse et sa triade</button>}
      {!host && <button type="button" className={styles.quiet} disabled={blocked || !!preparationReason}
        onClick={() => send({ type: 'trial-cancel', id })}>Retirer la proposition</button>}
    </div>}
    {receipt && opponent && <div className={styles.proof} data-apprentice-trial-proof={receipt.native.intent.runId}>
      <h5>Son retour personnel</h5><p>{MISSION_BY_ID[receipt.native.intent.missionId].title} · {receipt.completedAt.slice(0, 10)}</p>
      <dl><div><dt>Ses frappes</dt><dd>{opponent.strikes} au contact</dd></div>
        <div><dt>Sa part du combat</dt><dd>{Math.round(opponent.damage / opponent.maxHealth * 100)} %</dd></div>
        <div><dt>Le témoin revenu</dt><dd>{witness?.name ?? 'Partenaire de la triade'}</dd></div>
        <div><dt>Son geste</dt><dd>{family.label} · accompli</dd></div></dl>
      <p>Le dernier coup lui appartient ; son témoin l’a vu et vous avez terminé cette chasse avec les deux compagnons extraits vivants.</p>
    </div>}
    {trial?.status === 'awaiting-ceremony' && <div className={styles.ceremony}>
      <h5>La marque de {profile.name}</h5><p>Le signe proposé évoque {personal.mark}. Cette coutume du clan est propre à cette campagne.</p>
      {!host ? <><p>Il reste Unblooded jusqu’à son choix aux archives, avec le même témoin revenu de l’épreuve.</p>
        {onOpenArchives && <button type="button" disabled={disabled} onClick={onOpenArchives}>Rejoindre les archives pour les inviter</button>}</>
        : !trial.assembly ? <>
          <p>Invite {profile.name} et {witness?.name ?? 'son témoin'} à quitter leurs quartiers et à rejoindre les archives de {companionHostLabel(host)}.</p>
          {assemblyReason && <p className={styles.reason}>{assemblyReason}</p>}
          <button type="button" disabled={blocked || !!assemblyReason} data-apprentice-trial-assemble={id} onClick={assemble}>Réunir l’apprenti et son témoin aux archives</button>
        </> : <>
          <p>{profile.name} veut garder une place pour {witness?.name ?? 'son témoin'} dans ce souvenir. Vous pouvez donner une voix publique à la marque, la reconnaître dans un échange plus sobre, ou laisser ce choix mûrir.</p>
          {ceremonyReason && <p className={styles.reason}>{ceremonyReason}</p>}
          <div className={styles.actions}>
            <button type="button" disabled={blocked || !!ceremonyReason} data-apprentice-trial-recognize="shared" onClick={() => recognize('shared')}>Faire entendre son nom et celui du témoin</button>
            <button type="button" disabled={blocked || !!ceremonyReason} data-apprentice-trial-recognize="quiet" onClick={() => recognize('quiet')}>Reconnaître la marque dans un échange sobre</button>
            <button type="button" className={styles.quiet} disabled={blocked || !!deferReason} data-apprentice-trial-recognize="defer" onClick={() => recognize('defer')}>Garder l’épreuve et reporter l’assemblée</button>
          </div>
        </>}
    </div>}
    {trial?.status === 'blooded' && trial.ceremony && <div className={styles.recognized} data-apprentice-rank-v5="blooded">
      <h5>{profile.name}, Blooded</h5><p>{apprenticeCeremonyResponseV5(id, trial.ceremony.kind)}</p>
      <p>Marque : {personal.mark}. Reconnaissance aux archives de {companionHostLabel(trial.ceremony.host)}, avec {witness?.name ?? 'son témoin'}.</p>
      <p>Son accord d’apprentissage est accompli. Ses enseignements, son apparence et ses acquis de terrain lui restent propres ; tu peux accueillir un autre apprenti.</p>
    </div>}
    {notice && <p className={styles.notice} role="status" aria-live="polite">{notice}</p>}
  </section>;
}
