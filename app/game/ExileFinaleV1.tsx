"use client";

/* eslint-disable @next/next/no-img-element -- transparent source portraits, drawn at their own ratio */
import { Suspense, lazy, useEffect, useMemo, useRef, useState } from "react";
import styles from "./ExileFinaleV1.module.css";
import { controlActionShortcut } from "./controlBindingLabels";
import { normalizeHunterAppearanceV146 } from "./save";
import type { GameMusicContext, GameSfxId } from "./sound";
import { controlBindingsForContext } from "./systems/controlBindings";
import { EXILE_FINALE_ACTION_DATA_V1, createExileDuelV1, exileDuelOutcomeV1 } from "./systems/exileFinaleActionV1";
import { normalizeExileFinaleV1 } from "./systems/exileFinaleStateV1";
import { exileFinaleViewV1, type ExileDuelOutcomeV1, type ExileDuelV1, type ExileFinaleCommandV1 } from "./systems/exileFinaleV1";
import { resolveHunterPresentationV3 } from "./systems/hunterAppearanceIdentityV3";
import type { MissionResult, SaveGame } from "./types";

const HuntCanvas = lazy(() => import("./HuntCanvas"));
const DUELS = EXILE_FINALE_ACTION_DATA_V1.duels;
const SWORD = "/assets/produced-arsenal/armored-lost-sword-neca.png";
const date = (at: string) => new Date(at).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });

export interface ExileFinaleV1Props {
  save: SaveGame;
  disabled?: boolean;
  /** Writes one command; the message is shown only after the save accepted it. */
  onCommand(command: ExileFinaleCommandV1): { ok: boolean; message: string };
  /** True from the start of a duel until its last screen is left: the caller keeps this view mounted. */
  onDuelLive(live: boolean): void;
  onSound?(sound: GameSfxId): void;
  onMusicContext?(context: GameMusicContext | null): void;
  onClose(): void;
}

/** One duel: hunt, then its outcome. The outcome is written before it is announced, and a final death at once. */
function ExileDuel({ save, duel, onRecord, onDone, onSound, onMusicContext }: {
  save: SaveGame; duel: ExileDuelV1; onRecord(outcome: ExileDuelOutcomeV1): { ok: boolean; message: string }; onDone(): void;
  onSound?: ExileFinaleV1Props["onSound"]; onMusicContext?: ExileFinaleV1Props["onMusicContext"];
}) {
  const hunt = useMemo(() => createExileDuelV1(duel), [duel]);
  // Frozen at the start: recording the outcome replaces the save while the last frame is still shown.
  const [hunter] = useState(() => ({ appearance: resolveHunterPresentationV3(save, "campaign", normalizeHunterAppearanceV146).appearance,
    loadout: save.loadout, inventory: save.inventory, settings: save.settings }));
  const [final] = useState(() => duel === "traque" || !!save.hardcoreV155);
  const [end, setEnd] = useState<{ outcome: ExileDuelOutcomeV1 | null; note: string; saved: boolean } | null>(null);
  const written = useRef<{ ok: boolean; message: string } | null>(null), settled = useRef(false);
  const write = (outcome: ExileDuelOutcomeV1) => {
    if (!written.current?.ok) written.current = onRecord(outcome);
    return written.current;
  };
  const settle = (result: MissionResult) => {
    if (settled.current) return;
    settled.current = true;
    const outcome = written.current?.ok ? "defaite" : exileDuelOutcomeV1(result);
    const kept = outcome ? write(outcome) : { ok: true, message: "" };
    setEnd({ outcome, note: kept.message, saved: kept.ok });
  };
  if (end) {
    const text = hunt.spec.debrief[end.outcome ?? "quitte"];
    return <section className={styles.panel} data-exile-debrief={end.outcome ?? "quitte"}>
      <p className={styles.eyebrow}>{hunt.spec.text.location}</p>
      <h2>{text.title}</h2>
      <p className={styles.lead}>{text.body}</p>
      <p role="status" className={end.saved ? styles.note : styles.warning}>{end.note}</p>
      <div className={styles.actions}>
        {!end.saved && end.outcome && <button type="button" data-exile-retry-save onClick={() => {
          const kept = write(end.outcome!); setEnd({ ...end, note: kept.message, saved: kept.ok });
        }}>Enregistrer de nouveau</button>}
        {end.saved && <button type="button" data-exile-continue autoFocus onClick={onDone}>Poursuivre</button>}
      </div>
    </section>;
  }
  return <section className={styles.hunt} data-exile-hunt={duel}>
    <Suspense fallback={<p role="status" className={styles.loading}>{hunt.spec.text.location}…</p>}>
      <HuntCanvas key={hunt.level.id} mission={hunt.mission} customLevel={hunt.level} encounterRun={hunt.encounterRun}
        loadout={hunter.loadout} inventory={hunter.inventory} appearance={hunter.appearance} difficulty={hunter.settings.difficultyId}
        controlBindings={hunter.settings.controlBindings} huntAccessibility={hunter.settings.huntAccessibility}
        reducedGore={hunter.settings.reducedGore} screenShake={hunter.settings.screenShake} highContrastVision={hunter.settings.highContrastVision}
        hardcore={final} onHardcoreDeath={() => { write("defaite"); }}
        onSound={onSound} onMusicContext={onMusicContext} onFinish={settle} onAbort={settle} />
    </Suspense>
  </section>;
}

function DuelBrief({ save, duel, onStart, onBack }: { save: SaveGame; duel: ExileDuelV1; onStart(): void; onBack(): void }) {
  const { spec, mission, errors } = createExileDuelV1(duel), terminal = duel === "traque" || !!save.hardcoreV155;
  const [accepted, setAccepted] = useState(!terminal);
  const entries = controlBindingsForContext("hunt", save.settings.controlBindings);
  return <section className={styles.panel} data-exile-brief={duel}>
    <div className={styles.brief}>
      <div>
        <p className={styles.eyebrow}>{spec.text.location}</p>
        <h2>{spec.text.title}</h2>
        <p className={styles.lead}>{spec.text.briefing}</p>
        <ol className={styles.steps}>{mission.objectives.map(o => <li key={o.id}><strong>{o.label}</strong> {o.description}</li>)}</ol>
        <p className={terminal ? styles.warning : styles.note} data-exile-stakes={terminal ? "terminal" : "normal"}>
          {duel === "chef" && terminal ? spec.text.terminalStakes : spec.text.stakes}</p>
        {terminal && <label className={styles.accept}><input type="checkbox" checked={accepted} data-exile-accept
          onChange={event => setAccepted(event.target.checked)} /> J’accepte que cette mort soit la dernière.</label>}
        {errors.length > 0 && <p role="alert" className={styles.warning}>Ce terrain est illisible ; le duel ne peut pas commencer.</p>}
        <div className={styles.actions}>
          <button type="button" onClick={onBack} data-exile-back>Revenir</button>
          <button type="button" className={styles.primary} data-exile-start={duel} disabled={!accepted || errors.length > 0} onClick={onStart}>{spec.text.start}</button>
        </div>
        <details><summary>Commandes</summary><dl className={styles.controls}>{EXILE_FINALE_ACTION_DATA_V1.controlActionIds.flatMap(id => {
          const entry = entries.find(e => e.actionId === id);
          return entry ? [<div key={id}><dt>{entry.label}</dt><dd>{controlActionShortcut(entry.actionId, save.settings.controlBindings)}</dd></div>] : [];
        })}</dl></details>
      </div>
      <figure className={styles.portrait}><img src={spec.portrait} alt={spec.boss.name} /><figcaption>{spec.boss.name}<small>{spec.boss.title}</small></figcaption></figure>
    </div>
  </section>;
}

const EPILOGUE = [
  "Tu n’as pas donné d’ordre. Le maître d’armes a posé sa lame contre le siège du chef et s’est écarté du passage. Le bricoleur a rallumé les commandes une à une, sans te quitter des yeux.",
  "Vous sortez du portail au-dessus d’un monde que personne n’a réclamé. Aucun Ancien n’a ouvert cette chasse. Le maître d’armes te laisse la première trace ; le bricoleur parie déjà contre toi.",
  "Au retour, chacun garde ce qu’il a tué. Il n’y a pas de mur où le pendre. Loin derrière, un signal des Enforcers s’allume, et tu laisses ta main sur le portail un instant de trop.",
];

/** The three Bad Blood endings: rendezvous, choice, duels and what follows. */
export default function ExileFinaleV1({ save, disabled = false, onCommand, onDuelLive, onSound, onMusicContext, onClose }: ExileFinaleV1Props) {
  const view = useMemo(() => exileFinaleViewV1(save), [save]);
  const [scene, setScene] = useState<{ kind: "hub" } | { kind: "brief" | "hunt"; duel: ExileDuelV1 } | { kind: "surrender" }>({ kind: "hub" });
  const [message, setMessage] = useState(""), [page, setPage] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => { heading.current?.focus(); }, [scene.kind]);
  const command = (value: Parameters<typeof onCommand>[0]) => { const done = onCommand(value); setMessage(done.message); return done; };
  const state = view.state;
  if (scene.kind === "hunt") return <ExileDuel save={save} duel={scene.duel} onSound={onSound} onMusicContext={onMusicContext}
    onRecord={outcome => onCommand({ type: "duel", duel: scene.duel, outcome, expectedRevision: view.revision })}
    onDone={() => { setScene({ kind: "hub" }); setMessage(""); onDuelLive(false); }} />;
  if (scene.kind === "brief") return <DuelBrief save={save} duel={scene.duel} onBack={() => setScene({ kind: "hub" })}
    onStart={() => { onDuelLive(true); setScene({ kind: "hunt", duel: scene.duel }); }} />;
  const close = <div className={styles.actions}><button type="button" onClick={onClose} data-exile-close>Fermer le dossier</button></div>;
  if (view.blocked) return <section className={styles.panel} data-exile-finale="blocked"><h2 ref={heading} tabIndex={-1}>Le rendez-vous des exilés</h2>
    <p className={styles.lead}>{view.blocked}</p>{close}</section>;
  if (!state) return <section className={styles.panel} data-exile-finale="rendez-vous">
    <p className={styles.eyebrow}>Saal · Sas du prototype</p>
    <h2 ref={heading} tabIndex={-1}>Trois exilés t’attendent</h2>
    <div className={styles.trio}>
      <figure className={styles.portrait}><img src={DUELS.chef.portrait} alt="Le chef des exilés" /><figcaption>Le chef<small>Banni pour ses armes interdites. Il parle peu et compte tes pas.</small></figcaption></figure>
      <figure className={styles.portrait}><img src={SWORD} alt="L’épée du maître d’armes" /><figcaption>Le maître d’armes<small>Trompé dans le vol, condamné avec les autres. Il garde son épée entre vous.</small></figcaption></figure>
      <p className={styles.lead}>Le troisième, le bricoleur, ne lève pas la tête du portail ouvert. Deux guetteurs restent au fond du couloir. Le chef connaît ton nom et ce que tu as fait. Il t’offre une place à bord. En passant près de toi, le maître d’armes effleure un montant déjà entaillé.</p>
    </div>
    <div className={styles.actions}><button type="button" onClick={onClose} data-exile-close>Repartir</button>
      <button type="button" className={styles.primary} data-exile-meet disabled={disabled || !view.canMeet}
        onClick={() => { command({ type: "rendez-vous", expectedRevision: view.revision }); }}>Monter à bord</button></div>
    <p role="status" className={styles.note}>{message}</p>
  </section>;
  if (scene.kind === "surrender" && view.canSurrender) return <section className={styles.panel} data-exile-finale="reddition">
    <p className={styles.eyebrow}>Yautja Prime · Salle du jugement</p>
    <h2 ref={heading} tabIndex={-1}>Tu rends le prototype</h2>
    <p className={styles.lead}>Le maître d’armes a coupé le verrou pendant que les deux autres dormaient. Tu poses la coque devant le conseil et tu avances les mains ouvertes. L’Adjudicator fait lire tes actes un par un. Aucun n’est effacé. Puis on te demande ce que tu es venu chercher.</p>
    <div className={styles.choices}>
      <article><h3>Accepter l’exil</h3><p>Tu pars sans clan, mais plus personne ne te suit.</p>
        <button type="button" data-exile-verdict="exil" disabled={disabled} onClick={() => { if (command({ type: "reddition", verdict: "exil", expectedRevision: view.revision }).ok) setScene({ kind: "hub" }); }}>Accepter</button></article>
      <article><h3>Demander à réparer</h3><p>Tu serviras les proches de tes victimes sous la garde du prévôt.</p>
        <button type="button" data-exile-verdict="reparation" disabled={disabled} onClick={() => { if (command({ type: "reddition", verdict: "reparation", expectedRevision: view.revision }).ok) setScene({ kind: "hub" }); }}>Demander</button></article>
    </div>
    <p className={styles.note}>Les deux jugements closent tes mandats. Ta déclaration Bad Blood reste inscrite, et les exilés ne te reprendront pas.</p>
    <div className={styles.actions}><button type="button" data-exile-back onClick={() => setScene({ kind: "hub" })}>Revenir</button></div>
    <p role="status" className={styles.warning}>{message}</p>
  </section>;
  if (state.surrender) return <section className={styles.panel} data-exile-finale="BB-E3">
    <p className={styles.eyebrow}>Fin Bad Blood · {date(state.surrender.at)}</p>
    <h2 ref={heading} tabIndex={-1}>La rédemption tardive</h2>
    <p className={styles.lead}>{state.surrender.verdict === "exil"
      ? "On ouvre les portes et personne ne détourne la tête. Tu passes entre deux rangs qui te regardent partir. Au dernier seuil, quelqu’un pose ton masque au sol, une entaille profonde en travers du front, puis le ramasse avant que tu ne le touches."
      : "Ton premier jour, tu portes de l’eau à une maison qui porte le deuil. On te laisse sur le seuil. Le lendemain, la porte reste entrouverte."}</p>
    <p className={styles.lead}>Ton masque rayé rejoint les Archives, avec ton nom et ceux de tes victimes. Le prototype est remis au conseil.</p>
    <p role="status" className={styles.note}>{message || "Tes mandats sont clos. Ta vie de chasseur continue."}</p>{close}
  </section>;
  return <section className={styles.panel} data-exile-finale={state.chief.defeatedAt ? "BB-E1" : "choix"}>
    {state.chief.defeatedAt ? <>
      <p className={styles.eyebrow}>Fin Bad Blood · {date(state.chief.defeatedAt)}</p>
      <h2 ref={heading} tabIndex={-1}>Le chef des exilés</h2>
      <p className={styles.lead} aria-live="polite" data-exile-epilogue={page}>{EPILOGUE[page]}</p>
      <div className={styles.actions}>
        {page > 0 && <button type="button" onClick={() => setPage(page - 1)}>Précédent</button>}
        {page < EPILOGUE.length - 1 && <button type="button" className={styles.primary} data-exile-next onClick={() => setPage(page + 1)}>Suite</button>}
      </div>
    </> : <>
      <p className={styles.eyebrow}>À bord du prototype</p>
      <h2 ref={heading} tabIndex={-1}>À qui iras-tu ?</h2>
      <p className={styles.lead}>Le portail se recharge. Les Enforcers ont capté ton dernier passage. Le maître d’armes te montre le verrou de la coque : il peut l’ouvrir, une fois.</p>
    </>}
    <div className={styles.choices}>
      {view.canFightChief && <article><h3>Rester avec les exilés</h3><p>Tu ouvres la prochaine route pour eux. Le chef n’a pas prévu de t’emmener.</p>
        {state.chief.losses > 0 && <p className={styles.note} data-exile-losses={state.chief.losses}>Défaites face au chef : {state.chief.losses}</p>}
        <button type="button" data-exile-duel="chef" disabled={disabled} onClick={() => setScene({ kind: "brief", duel: "chef" })}>Rester à bord</button></article>}
      {view.canSurrender && <article><h3>Rendre le prototype</h3><p>Tu quittes les exilés pour te livrer au conseil. Tu ne pourras plus prendre leur tête.</p>
        <button type="button" data-exile-surrender disabled={disabled} onClick={() => { setMessage(""); setScene({ kind: "surrender" }); }}>Aller au conseil</button></article>}
      {view.canFightEnforcer && <article data-terminal="true"><h3>Répondre au chef des Enforcers</h3><p>Il t’attend seul. Si tu perds, cette chronique est close. Si tu gagnes, tu ne pourras plus te rendre.</p>
        <button type="button" data-exile-duel="traque" disabled={disabled} onClick={() => setScene({ kind: "brief", duel: "traque" })}>Aller à sa rencontre</button></article>}
    </div>
    {state.enforcerDefeatedAt && <p className={styles.note} data-exile-enforcer="defeated">Le chef des Enforcers est tombé le {date(state.enforcerDefeatedAt)}. Son masque est resté sur lui.</p>}
    <p role="status" className={styles.note}>{message}</p>{close}
  </section>;
}

/** BB-E2: the chronicle after a lost last hunt. Read-only; replaces the whole session. */
export function ExileChronicleClosedV1({ save, busy, onMainMenu }: { save: SaveGame; busy: boolean; onMainMenu(): void }) {
  const state = normalizeExileFinaleV1(save.exileFinaleV1, save.createdAt);
  return <section className="screen panel-screen" role="alertdialog" aria-modal="true" aria-labelledby="exile-closed-title" data-exile-chronicle="closed">
    <div className="screen-safe"><div className={styles.panel}>
      <p className={styles.eyebrow}>Fin Bad Blood{state?.lastHunt ? ` · ${date(state.lastHunt.diedAt)}` : ""}</p>
      <h1 id="exile-closed-title">La dernière traque</h1>
      <p className={styles.lead}><strong>{save.profile.hunterName || "Chasseur sans nom"}</strong> est tombé sur le plateau des piliers, face au chef des Enforcers. Le Black Warrior n’a pas réclamé cette mort. Le masque a été brisé sur place et aucune niche ne porte son nom au Mausolée.</p>
      <dl className={styles.controls}>
        <div><dt>Chasses réussies</dt><dd>{save.statistics.missionsCompleted}</dd></div>
        <div><dt>Trophées</dt><dd>{save.trophies.length}</dd></div>
        <div><dt>Honneur au dernier jour</dt><dd>{save.profile.honor}</dd></div>
        {state && state.chief.defeatedAt && <div><dt>Bande des exilés</dt><dd>Il en était le chef</dd></div>}
      </dl>
      <p className={styles.note} data-exile-legacy>Un descendant peut recevoir sa légende, une seule fois, dans une nouvelle partie. Il ne recevra ni masque, ni arme, ni honneur.</p>
      <p className={styles.note}>Cette chronique reste lisible. Ses sauvegardes sont conservées, mais aucune ne ramène ce chasseur.</p>
      <div className={styles.actions}><button type="button" data-exile-menu disabled={busy} onClick={onMainMenu}>Revenir au menu principal</button></div>
    </div></div>
  </section>;
}
