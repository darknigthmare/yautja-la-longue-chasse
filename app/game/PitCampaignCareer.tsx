"use client";

import { useEffect, useRef, useState, type ComponentProps } from "react";
import PitCanvas from "./PitCanvas";
import PitCampaignMelee from "./PitCampaignMelee";
import type { PitPersonalFighterPropV147 } from "./PitPersonalFighterCardV147";
import {
  PIT_CAREER_EVENTS, confirmPitCareerVerdict,
  type PitCareerAttempt, type PitCareerKind,
} from "./systems/pitCampaignCareer";
import { PIT_CAREER_RULES_VERSION, PIT_CAREER_TITLES, pitCareerHonor } from "./systems/pitCampaignCareerSave";
import { registerPitCareer, type PitRegistration } from "./systems/pitCareerAdmissionV1";
import { PIT_ARENAS } from "./systems/pitCombat";
import { useMenuGamepad } from "./useMenuGamepad";
import styles from "./PitCampaignCareer.module.css";

export interface PitCareerCampaignLink { completed: number; onWin: (index: number, rules: number) => boolean }
const eventNames: Record<PitCareerKind, string> = {
  duel: "Duel", relay: "Relais", melee: "Mêlée", champion: "Champion",
};

export default function PitCampaignCareer({ owner, campaign, personal, pit, onBack }: {
  owner: string;
  campaign: PitCareerCampaignLink;
  personal: PitPersonalFighterPropV147;
  pit: ComponentProps<typeof PitCanvas>;
  onBack: () => void;
}) {
  const [attempt, setAttempt] = useState<PitCareerAttempt | null>(null);
  const [message, setMessage] = useState("");
  const [checking, setChecking] = useState(false);
  const [withdraw, setWithdraw] = useState(false);
  const pending = useRef<symbol | null>(null);
  const registration = useRef<PitRegistration | null>(null);
  useEffect(() => () => {
    pending.current = null;
    registration.current?.release();
    registration.current = null;
  }, []);
  const active = useRef<PitCareerAttempt | null>(null);
  const root = useRef<HTMLElement>(null);
  const event = PIT_CAREER_EVENTS[attempt?.eventIndex ?? campaign.completed];
  const phase = checking ? "checking" : withdraw ? "withdraw" : attempt?.phase ?? "card";
  const staged = phase === "registered" || phase === "between" || phase === "withdraw";
  const tier = event?.tier ?? PIT_CAREER_TITLES.length;
  const route = PIT_CAREER_EVENTS.slice((tier - 1) * 3, tier * 3);
  const reviewing = phase === "unsaved" || phase === "leave";

  function change(next: PitCareerAttempt | null) {
    // Drop callbacks from a previous leg before a synchronous writer can re-render.
    active.current = next?.phase === "fight" ? next : null;
    if (!next || next.phase === "lost" || next.phase === "earned") {
      registration.current?.release();
      registration.current = null;
    }
    setWithdraw(false);
    setMessage("");
    setAttempt(next);
  }
  function back() {
    if (pending.current) {
      pending.current = null;
      setChecking(false);
      return;
    }
    if (!attempt) return onBack();
    if (staged) return setWithdraw(!withdraw);
    if (reviewing) return change({ ...attempt, phase: phase === "leave" ? "unsaved" : "leave" });
    change(null);
  }
  useMenuGamepad(root, phase !== "fight", `career-${phase}-${event?.index}`, back);
  useEffect(() => { if (phase !== "fight") root.current?.focus(); }, [phase]);

  useEffect(() => {
    if (message) root.current?.querySelector('[role="alert"]')?.scrollIntoView({ block: "nearest" });
  }, [message]);

  async function start(eventIndex: number) {
    if (pending.current || registration.current) return;
    const token = Symbol();
    pending.current = token;
    setChecking(true);
    setMessage("");
    try {
      const result = await registerPitCareer(owner, campaign.completed, eventIndex);
      if (pending.current !== token) {
        if ("ticket" in result) result.ticket.release();
        return;
      }
      if ("reason" in result) return setMessage(result.reason);
      registration.current = result.ticket;
      change(result.attempt);
    } catch {
      if (pending.current === token) setMessage("Impossible de vérifier l’inscription. Réessayez.");
    } finally {
      if (pending.current === token) {
        pending.current = null;
        setChecking(false);
      }
    }
  }
  function enter() {
    if (!attempt || !registration.current) return;
    const next = registration.current.enter(attempt, campaign.completed);
    if (typeof next === "string") return setMessage(next);
    change(next);
  }
  function verdict(won: boolean, health: number) {
    if (!attempt || active.current !== attempt) return;
    active.current = null;
    const next = registration.current?.verdict(attempt, won, health);
    if (next) change(confirmPitCareerVerdict(next, campaign.onWin));
  }
  function abandonFight() {
    if (attempt && active.current === attempt) change(null);
  }
  if (attempt?.phase === "fight") {
    if (event.kind === "melee") return <PitCampaignMelee rivals={event.rivals} personal={personal}
      highContrast={pit.highContrast} controlBindings={pit.controlBindings} onExit={abandonFight} onResult={won => verdict(won, 0)} />;
    const rival = event.rivals[attempt.leg];
    return <PitCanvas key={rival.id} {...pit} personalFighterV147={personal}
      narrativeEncounter={{ id: rival.id, leftId: personal.baseFighterId, rightId: rival.id, arenaId: rival.stageId }}
      careerDuel={{ tier: event.tier, champion: event.kind === "champion", remainingHealth: attempt.hp }}
      onCareerVerdict={verdict} onExit={abandonFight} exitLabel="Quitter l’épreuve" />;
  }
  return <section ref={root} tabIndex={-1} data-screen-focus data-pit-career={phase} className={styles.root}
    onKeyDown={e => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); if (!e.repeat) back(); } }} aria-labelledby="pit-career-title">
    <header className={styles.header}><div><span>THE PIT · CAMPAGNE</span><h2 id="pit-career-title">Carrière d’arène</h2></div>
      {!reviewing && !staged && !checking && <button type="button" onClick={onBack}>Retour à THE PIT</button>}</header>
    <p className={styles.progress}>{personal.name} · {campaign.completed} / {PIT_CAREER_EVENTS.length} épreuves remportées</p>
    <ol className={styles.route} aria-label={`Titre du cercle · ${PIT_CAREER_TITLES[tier - 1]}`}>
      {route.map(step => <li key={step.index} aria-current={event?.index === step.index ? "step" : undefined}
        data-earned={campaign.completed > step.index}>
        <strong>{eventNames[step.kind]}</strong>
        <span>{campaign.completed > step.index ? "Remportée" : event?.index === step.index ? "En cours" : "À venir"}</span>
      </li>)}
    </ol>
    {message && <p role="alert" className={styles.refusal}>{message}</p>}
    {checking && <p role="status">Vérification des participants… <button type="button" onClick={back}>Annuler</button></p>}
    {phase === "card" && event && <>
      <h3>Rang {event.tier} · {eventNames[event.kind]}</h3>
      <p className={styles.rules} data-pit-career-rules={PIT_CAREER_RULES_VERSION}>
        Cercle de la Fosse · Règlement {PIT_CAREER_RULES_VERSION} · {PIT_CAREER_TITLES[tier - 1]}<br />
        {personal.outfitName || "Tenue de campagne"} · Équipement porté ({personal.loadout.weaponIds.length} en main ou en réserve).
        La tenue modifie votre silhouette. Les règles du cercle fixent vos capacités.
        Stabilisez toute blessure récente et terminez les missions en cours avant de vous inscrire.
        Aucun droit d’entrée, aucun dépôt, aucune charge consommée. Une défaite vous ramène ici sans blessure de campagne. Chaque titre rapporte une fois de l’honneur hors classement rituel.
      </p>
      <p>{event.kind === "relay" ? "Affrontez trois chasseurs l’un après l’autre. Vos points de vie passent d’un duel au suivant. Quitter remet le relais au départ."
        : event.kind === "melee" ? "Les trois chasseurs vous affrontent en même temps dans la même arène."
        : event.kind === "champion" ? `Battez le champion pour gagner le titre « ${PIT_CAREER_TITLES[event.tier - 1]} » et ${pitCareerHonor(event.tier)} points d’honneur en campagne.`
        : "Remportez une manche avec votre Yautja de campagne pour ouvrir l’épreuve suivante."}</p>
      <div className={styles.rivals}>{event.rivals.map(rival => <article key={rival.id}>
        {/* eslint-disable-next-line @next/next/no-img-element -- Native career portraits use their original WebP source. */}
        <img src={rival.art.portrait} alt="" width={104} height={126} />
        <div><h4>{rival.name}</h4><p>{rival.race} · {rival.outfit}</p><p>{rival.style}</p>{event.kind === "relay" && <p>{PIT_ARENAS[rival.stageId].name}</p>}</div></article>)}</div>
      <p>{PIT_ARENAS[event.rivals[0].stageId].name}{event.kind === "relay" ? " · Première arène du relais" : ""}</p>
      {event.kind !== "melee" && <p>Au signal jaune, quittez la zone ou sautez au-dessus des pointes. Le piège frappe les deux combattants avant sa recharge.</p>}
      <button type="button" data-pit-career-start onClick={() => start(event.index)}>Inscrire les participants</button>
    </>}
    {phase === "card" && !event && <h3>Champion de la Fosse · Les trente adversaires sont vaincus.</h3>}
    {attempt && !checking && <div role="status" className={styles.receipt}>
      {phase === "registered" && <>
        <h3>Inscription confirmée · {eventNames[event.kind]}</h3>
        <p>{personal.name} · {personal.outfitName || "Tenue de campagne"} · Règlement {attempt.rules}</p>
        <ol className={styles.roll}>{event.rivals.map(rival => <li key={rival.id}>
          <strong>{rival.name}</strong> · {PIT_ARENAS[event.kind === "melee" ? event.rivals[0].stageId : rival.stageId].name}
        </li>)}</ol>
        <p>{attempt.replay ? "Reprise sans nouveau gain." : "Seule une victoire complète fait avancer votre carrière."} Combat non létal, sans dépôt ni frais.
          Les places sont réservées pour cette séance. La disponibilité sera vérifiée avant chaque entrée.</p>
        <button type="button" onClick={enter}>Entrer dans l’arène</button>
      </>}
      {phase === "withdraw" && <>
        <h3>Libérer les places ?</h3>
        <p>{attempt.leg > 0 ? "Vous reprendrez le relais au premier duel. " : ""}Vos épreuves remportées restent acquises.</p>
        <button type="button" onClick={back}>Garder les places</button>
        <button type="button" onClick={() => change(null)}>Confirmer le retrait</button>
      </>}
      {phase === "between" && <><h3>Relais · {attempt.leg + 1} / {event.rivals.length}</h3>
        <p>{event.rivals[attempt.leg].name} entre dans l’arène. Il vous reste {attempt.hp} PV.</p>
        <p>{PIT_ARENAS[event.rivals[attempt.leg].stageId].name} · Quitter maintenant remet le relais au départ.</p>
        <button type="button" onClick={enter}>Affronter le suivant</button></>}
      {(phase === "registered" || phase === "between") && <button type="button" onClick={back}>Se retirer…</button>}
      {phase === "lost" && <><h3>Défaite</h3><p>Vos victoires et votre équipement sont préservés. Reprenez cette épreuve à son premier adversaire.</p>
        <button type="button" onClick={() => start(event.index)}>Réessayer l’épreuve</button></>}
      {phase === "earned" && <><h3>Épreuve remportée</h3><p>{attempt.replay ? "Épreuve rejouée. Votre rang et vos récompenses sont conservés." : event.kind === "champion"
        ? `Titre obtenu · ${PIT_CAREER_TITLES[event.tier - 1]} · +${pitCareerHonor(event.tier)} honneur`
        : "La victoire est enregistrée dans votre campagne."}</p>
        <button type="button" onClick={() => change(null)}>Voir ma carrière</button></>}
      {phase === "unsaved" && <><h3>Victoire en attente de sauvegarde</h3><p>La campagne n’a pas confirmé cette victoire. Réessayez avant de quitter.</p>
        <button type="button" onClick={() => change(confirmPitCareerVerdict(attempt, campaign.onWin))}>Réessayer la sauvegarde</button>
        <button type="button" onClick={back}>Quitter sans confirmation…</button></>}
      {phase === "leave" && <><h3>Abandonner la confirmation ?</h3>
        <p>Le dernier verdict reste incertain. Si l’écriture a échoué, il faudra rejouer cette épreuve.</p>
        <button type="button" onClick={back}>Revenir à la sauvegarde</button>
        <button type="button" onClick={() => { change(null); onBack(); }}>Quitter malgré le risque</button></>}
    </div>}
    {(phase === "earned" || phase === "lost" || phase === "card") &&
      <button type="button" className={styles.depart} onClick={pit.onExit} data-pit-career-exit>{pit.exitLabel || "Quitter la Fosse"}</button>}
    <details className={styles.table}><summary>Les six rangs et leurs adversaires</summary>
      {PIT_CAREER_TITLES.map((title, rank) => <section key={title}><h4>Rang {rank + 1} · {title}{campaign.completed >= (rank + 1) * 3 ? " · Titre obtenu" : ""}</h4>
        <ol>{PIT_CAREER_EVENTS.slice(rank * 3, rank * 3 + 3).map(e => <li key={e.index}>{eventNames[e.kind]} · {e.rivals.map(r => r.name).join(" / ")}{campaign.completed > e.index ? <> · Remportée {phase === "card" && <button type="button" aria-label={`Rejouer le rang ${e.tier}, ${eventNames[e.kind]}`} onClick={() => start(e.index)}>Rejouer</button>}</> : ""}</li>)}</ol>
      </section>)}</details>
  </section>;
}
