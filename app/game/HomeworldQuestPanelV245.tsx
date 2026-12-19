'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { OpenWorldStateV225 } from './systems/homeworldOpenWorldV225';
import { HOMEWORLD_REGIONS_V68, type HomeworldRegionIdV68 } from './systems/homeworldRegionsV68';
import { questJournalV245, type RegionalQuestInteractionV245, type RegionalQuestSiteV245,
  type questEncounterForWorldV245 } from './systems/homeworldQuestsV245';
import { activeInstanceZoneV241, instanceEntrancesV241 } from './systems/homeworldInstancesV241';
import { huntReturnSecuredV242 } from './systems/homeworldHuntCampaignV242';
import { regionalQuestByIdV244 } from './systems/homeworldQuestCatalogueV244';
import type { RegionalQuestActivityV245 } from './systems/homeworldQuestTypesV245';
import base from './HomeworldQuestPanelV244.module.css';
import styles from './HomeworldQuestPanelV245.module.css';

const places = { surface: 'À ciel ouvert', upper: 'Galerie haute', deep: 'Chambre profonde', elite: 'Terres élites', hall: 'Hall du clan' } as const;
const tiers = { surface: 'Chasses et rencontres', depths: 'Aventures des profondeurs', elite: 'Chasses Élite' } as const;
const verbs: Record<RegionalQuestActivityV245, string> = { inspect: 'Examiner', observe: 'Observer', recover: 'Récupérer', hunt: 'Chasser', choose: 'Décider', talk: 'Parler', return: 'Raconter la chasse' };
type Encounter = ReturnType<typeof questEncounterForWorldV245>;

/** Buttons only send recorded native controls. Neither a conversation nor the
 * combat counter can award an act, a kill or a reward from the presentation. */
export function HomeworldQuestHudV245({ interaction, encounter, disabled = false, onExamineHeld, onAdvance, onChoose }: {
  interaction: RegionalQuestInteractionV245 | null; encounter: Encounter; disabled?: boolean;
  onExamineHeld: (held: boolean) => void; onAdvance: () => void; onChoose: (choice: 1 | 2) => void;
}) {
  const held = useRef(false), callback = useRef(onExamineHeld);
  const release = useCallback(() => { if (!held.current) return; held.current = false; callback.current(false); }, []);
  const blocked = disabled || !interaction?.ready;
  useEffect(() => { callback.current = onExamineHeld; }, [onExamineHeld]);
  useEffect(() => { if (blocked) release(); return release; }, [blocked, interaction?.site.id, release]);
  useEffect(() => {
    const hide = () => { if (document.visibilityState !== 'visible') release(); };
    window.addEventListener('blur', release); document.addEventListener('visibilitychange', hide);
    return () => { window.removeEventListener('blur', release); document.removeEventListener('visibilitychange', hide); release(); };
  }, [release]);
  if (!interaction) return encounter ? <aside className={`${base.hud} ${styles.encounter}`} aria-label="Chasse en cours"
    data-quest-hunt-v245={encounter.site.id}>
    <span className={base.eyebrow}>{encounter.quest.title} · {places[encounter.stage.location]}</span>
    <strong>{encounter.stage.title}</strong><p>{encounter.stage.objective}</p>
    <div className={styles.counter}><span>Proies abattues <b data-quest-takes-v245>{encounter.kills} / {encounter.total}</b></span>
      <small>X · Frapper &nbsp; C · Tirer &nbsp; V · Esquiver</small></div>
  </aside> : null;
  const { quest, stage, site } = interaction;
  const conversation = stage.activity === 'talk' || stage.activity === 'return';
  const choosing = stage.activity === 'choose', discovered = site.discovered;
  const begin = () => { if (blocked || held.current) return; held.current = true; callback.current(true); };
  return <aside className={`${base.hud} ${conversation ? styles.dialogue : ''}`} aria-label={conversation ? 'Conversation de chasse' : 'Aventure en cours'}
    data-quest-hud-v245={site.id} data-quest-ready={interaction.ready} data-quest-dialogue-line={interaction.dialogueLine}>
    {conversation ? <>
      <div className={styles.speaker}><strong>{interaction.lastDialogue?.speaker === 'hunter' ? 'Toi' : quest.contact.name}</strong>
        <small>{interaction.dialogueLine ? `${interaction.dialogueLine} / ${stage.dialogue?.length ?? 0}` : quest.title}</small></div>
      <span className={styles.contactRole}>{interaction.lastDialogue?.speaker === 'hunter' ? `Face à ${quest.contact.name} · ` : ''}{quest.contact.role}</span>
      <p className={styles.line} aria-live="polite" data-quest-spoken-v245>{interaction.lastDialogue?.text ?? stage.objective}</p>
      {interaction.reason && <small className={base.reason}>{interaction.reason}</small>}
      <button type="button" className={base.hold} disabled={blocked} aria-keyshortcuts="E" data-quest-speak-v245
        onClick={() => { release(); onAdvance(); }}><kbd>E</kbd> {interaction.dialogueLine ? 'Poursuivre' : 'Engager la conversation'}</button>
    </> : <>
      <span className={base.eyebrow}>{discovered ? `${HOMEWORLD_REGIONS_V68[quest.regionId].clan} · ${verbs[stage.activity]}` : 'Une aventure à découvrir'}</span>
      <strong>{discovered ? quest.title : site.label}</strong><p>{discovered ? stage.objective : quest.discovery.text}</p>
      {interaction.reason && <small className={base.reason}>{interaction.reason}</small>}
      {choosing ? <div className={base.choices} role="group" aria-label="Décider de la suite de la chasse">
        {interaction.choices.map((choice, index) => <button key={choice.id} type="button" disabled={blocked}
          aria-keyshortcuts={String(index + 1)} data-quest-choice-v245={index + 1}
          onClick={() => { release(); onChoose((index + 1) as 1 | 2); }}><span aria-hidden="true">{index + 1}</span>{choice.label}</button>)}
      </div> : <>
        <progress max={Math.max(1, interaction.totalTicks)} value={interaction.ticks} aria-label={`${verbs[stage.activity]} : ${site.label}`} />
        <button type="button" className={base.hold} disabled={blocked} aria-keyshortcuts="E"
          aria-label={`Maintenir E pour ${verbs[stage.activity].toLocaleLowerCase('fr-FR')}`}
          onPointerDown={event => { if (event.button !== 0 || !event.isPrimary) return; event.preventDefault(); event.currentTarget.setPointerCapture?.(event.pointerId); begin(); }}
          onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release} onBlur={release}
          onKeyDown={event => { if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); if (!event.repeat) begin(); } }}
          onKeyUp={event => { if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); release(); } }}>
          <kbd>E</kbd> Maintenir · {verbs[stage.activity]}</button>
      </>}
    </>}
  </aside>;
}

/** The last spoken line survives the act transition. A personal reaction waits
 * until that line has had time to be read, rather than overwriting it. */
export function HomeworldQuestSpeechV245({ world, interaction }: { world: OpenWorldStateV225; interaction: RegionalQuestInteractionV245 | null }) {
  const state = world.questsV245;
  if (world.questVersion !== 245 || !state) return null;
  const speech = state.lastSpeech, thought = state.lastCommentary;
  const speaking = !!interaction?.lastDialogue && (interaction.stage.activity === 'talk' || interaction.stage.activity === 'return');
  const speechAge = speech ? world.tick - speech.tick : Infinity;
  const speechDuration = speech ? Math.max(300, Math.min(780, speech.text.length * 3)) : 0;
  const thoughtAge = thought ? world.tick - thought.tick : Infinity;
  const thoughtDelay = speech && thought && speech.tick === thought.tick ? speechDuration : 0;
  if (speaking && speech?.questId === interaction?.quest.id && speech?.stageId === interaction?.stage.id) return null;
  if (speech && speechAge >= 0 && speechAge < speechDuration) return <aside className={styles.speech} aria-live="polite" data-quest-last-speech-v245>
    <strong>{speech.speaker === 'hunter' ? 'Toi' : speech.name}</strong><p>{speech.text}</p></aside>;
  if (thought && thoughtAge >= thoughtDelay && thoughtAge < thoughtDelay + Math.max(300, Math.min(720, thought.text.length * 3))) return <aside
    className={`${styles.speech} ${styles.thought}`} aria-live="polite" data-quest-commentary-v245><p>{thought.text}</p></aside>;
  return null;
}

type Destination = Pick<RegionalQuestSiteV245, 'zoneId' | 'x' | 'y' | 'label'>;

export default function HomeworldQuestPanelV245({ world, region, disabled = false, onGuide, guidance }: {
  world: OpenWorldStateV225; region: HomeworldRegionIdV68; disabled?: boolean; onGuide: (site: Destination) => void;
  guidance?: { label: string; distance: number | null; message: string } | null;
}) {
  const entries = questJournalV245(world, region);
  const [selectedId, setSelectedId] = useState<string | null>(null), [showFinished, setShowFinished] = useState(false);
  const visible = entries.filter(entry => showFinished || !['claimed', 'legacy'].includes(entry.status));
  const selected = visible.find(entry => entry.quest.id === selectedId) ?? visible[0];
  const legacy = selected?.status === 'legacy' ? regionalQuestByIdV244(selected.quest.id) : null;
  const current = selected?.stage, shownQuest = legacy ?? selected?.quest;
  const changesPlace = !!selected?.site && selected.site.zoneId !== (world.instancesV241?.activeZoneId ?? null);
  const zone = activeInstanceZoneV241(world);
  // Only point to the shelter. E and the native threat check still own rest.
  const rest = selected?.status === 'active' && zone && world.mode === 'foot' && world.health > 0 && world.health < 100
    ? zone.features.find(feature => feature.kind === 'rest'
      && !world.instancesV241?.restedZones.includes(zone.kind === 'elite-wilds' ? feature.id : zone.id)) : null;
  const secured = selected?.status === 'ready' && huntReturnSecuredV242(world);
  const hall = selected?.status === 'ready' && !secured && world.health > 0
    ? instanceEntrancesV241(world).find(entry => entry.region === region && entry.kind === 'clan-hall') : null;
  const finished = entries.filter(entry => ['claimed', 'legacy'].includes(entry.status)).length;
  return <section className={base.journal} aria-label="Chasses et aventures de la région" data-quest-journal-v245={region}>
    <header className={base.heading}><div><span className={base.eyebrow}>Carnet de chasse</span><h3>{HOMEWORLD_REGIONS_V68[region].name}</h3>
      <p>Les proies poursuivies, les rencontres et les décisions qui donnent son histoire à ta chasse.</p></div>
      <div className={base.count}><strong>{entries.length}</strong><span>aventures découvertes</span><small>{finished} reconnues au clan</small></div></header>
    <label className={base.filter}><input type="checkbox" checked={showFinished} onChange={event => setShowFinished(event.target.checked)} />Afficher les aventures déjà reconnues</label>
    {!visible.length ? <div className={base.empty}><strong>{entries.length ? 'Ces aventures ont été reconnues.' : 'Tes prochaines chasses commencent sur le terrain.'}</strong>
      <p>Explore les pistes, descends dans les galeries et rencontre les chasseurs au hall. Une découverte peut ouvrir plusieurs chasses et des retrouvailles avec ceux qui t’y ont conduit.</p></div>
      : <div className={base.layout}><nav className={base.index} aria-label="Choisir une aventure découverte">
        {visible.map(entry => <button type="button" key={entry.quest.id} aria-pressed={selected?.quest.id === entry.quest.id}
          data-quest-journal-entry={entry.quest.id} onClick={() => setSelectedId(entry.quest.id)}>
          <small>{tiers[entry.quest.tier]}{entry.quest.arc ? ` · ${entry.quest.arc.chapter}/${entry.quest.arc.total}` : ''}</small>
          <strong>{entry.status === 'legacy' ? regionalQuestByIdV244(entry.quest.id)?.title ?? entry.quest.title : entry.quest.title}</strong>
          <span>{entry.status === 'legacy' || entry.status === 'claimed' ? 'Reconnue' : entry.status === 'ready' ? 'Retour à consigner' : `Acte ${entry.completedActs + 1} / ${entry.quest.stages.length}`}</span>
        </button>)}
      </nav>{selected && shownQuest && <article className={base.story} data-quest-selected-v245={selected.quest.id}>
        <div className={base.storyHeading}><span className={base.eyebrow}>{shownQuest.arc?.title ?? 'Aventure indépendante'}</span>
          <span className={styles.profile}>{legacy ? 'Mémoire antérieure' : selected.quest.actionProfile === 'hunt' ? 'Chasse' : 'Vie du clan'}</span></div>
        <h4>{shownQuest.title}</h4><p>{shownQuest.premise}</p>
        {legacy ? <p className={styles.legacy}>Ce récit a déjà été reconnu lors de tes précédentes sorties. Ta récompense et cette mémoire sont conservées.</p> : <>
          <p className={base.witness}><strong>{selected.quest.contact.name}</strong> · {selected.quest.contact.role}<br />{selected.quest.giver.motive}</p>
          {current && <section className={base.current} aria-label="Acte à accomplir"><span className={base.eyebrow}>Acte {selected.completedActs + 1} · {places[current.location]}</span>
            <h5>{current.title}</h5><p>{current.objective}</p>
            {current.activity === 'hunt' && <p className={styles.counter}>Proies abattues <b>{selected.encounterKills.length} / {current.encounter?.count ?? 1}</b></p>}
            {current.activity === 'choose' && <small>Prends ta décision sur place, au repère de cet acte.</small>}
            {current.dialogue && selected.dialogueLine > 0 && <p className={styles.lineCount}>Conversation en cours · {selected.dialogueLine} répliques entendues</p>}
            {selected.site && <button className={base.guide} type="button" disabled={disabled} data-quest-guide-v245={selected.quest.id}
              onClick={() => onGuide(selected.site!)}>{changesPlace ? 'Guider vers le prochain passage' : 'Guider vers la prochaine étape'}</button>}
            {changesPlace && <small>Franchis le passage indiqué, puis relance le guidage du carnet.</small>}
          </section>}
          {rest && zone && <div className={styles.shelter} data-quest-shelter-v245={rest.id}>
            <div><strong>Vitalité · {Math.max(1, Math.floor(world.health))} / 100</strong>
              <p>Une fois à l’abri et hors de danger, arrête-toi et appuie sur E pour récupérer.</p></div>
            <button type="button" className={base.guide} disabled={disabled}
              onClick={() => onGuide({ zoneId: zone.id, label: rest.label, x: rest.x, y: rest.y })}>Repérer la halte</button>
          </div>}
          {selected.status === 'ready' && (secured || hall) && <div className={styles.returnNote} data-quest-return-v245={secured ? 'secured' : 'away'}>
            {secured ? <p>Tu peux consigner cette chasse ici. Reprends la traversée, ouvre la pause et choisis « Rentrer à la capitale ».</p>
              : hall && <><p>Pour consigner cette chasse, rejoins le hall du clan ou la capitale avant de rentrer. Un retour de sécurité ne rapporte aucune marque.</p>
                <button type="button" className={base.guide} disabled={disabled} data-quest-return-guide-v245={hall.id}
                  onClick={() => onGuide({ zoneId: null, x: hall.x, y: hall.y, label: hall.label })}>
                  {zone ? 'Repérer le passage vers la surface' : `Rejoindre le hall · ${hall.label}`}</button>
                {zone && <small>Rouvre le carnet après chaque passage pour poursuivre vers le hall.</small>}
              </>}
          </div>}
          {(current || selected.status === 'ready') && <div role="status" aria-atomic="true" className={styles.route}>
            {guidance && <><strong>Repère · {guidance.label}{guidance.distance !== null && ` · ${Math.round(guidance.distance).toLocaleString('fr-FR')} u`}</strong>
              <p>{guidance.message}</p></>}
          </div>}
          {selected.history.length > 0 && <details className={base.history}><summary>Souvenirs de cette aventure · {selected.completedActs} actes accomplis</summary>
            <ol>{selected.history.map(act => <li key={act.stageId}><strong>{act.title}</strong>{act.revelation && <p>{act.revelation}</p>}
              {act.dialogue.length > 0 && <div className={styles.spoken}>{act.dialogue.map((line, index) => <p key={index}>
                <strong>{line.speaker === 'hunter' ? 'Toi' : selected.quest.contact.name}</strong> — {line.text}</p>)}</div>}
              {act.commentary && <p className={styles.thought}>{act.commentary}</p>}
              {act.choice && <blockquote><strong>{act.choice.label}</strong><br />{act.choice.consequence}</blockquote>}</li>)}</ol>
          </details>}
          {selected.status !== 'active' && <div className={base.resolution}><strong>{selected.quest.reward.recognition}</strong>
            <p>{selected.quest.delayedConsequence}</p><span>{selected.status === 'claimed' ? 'Récompense déjà reconnue' : 'Récompense après consignation de la sortie'} · {selected.quest.reward.marks} marques</span></div>}
          <details className={base.help}><summary>Interrompre cette aventure et la reprendre</summary><p>{selected.quest.failureRecovery}</p>
            <p>La sauvegarde conserve ta sortie, les répliques entendues et les prises de l’affrontement en cours. Un retour vivant consigne les actes partiels ; un secours ou une défaite conserve ce qui avait déjà été rapporté auparavant.</p></details>
        </>}
      </article>}</div>}
  </section>;
}
