"use client";

import { useEffect, useRef, useState, type ComponentProps } from "react";
import PitCanvas from "./PitCanvas";
import PitCampaignMelee from "./PitCampaignMelee";
import type { PitPersonalFighterPropV147 } from "./PitPersonalFighterCardV147";
import { PIT_CAREER_EVENTS, type PitCareerKind } from "./systems/pitCampaignCareer";
import { PIT_CAREER_TITLES, pitCareerHonor } from "./systems/pitCampaignCareerSave";
import { PIT_ARENAS } from "./systems/pitCombat";
import { useMenuGamepad } from "./useMenuGamepad";
import styles from "./PitCampaignCareer.module.css";

export interface PitCareerCampaignLink { completed: number; onWin: (index: number) => boolean }
const eventNames: Record<PitCareerKind, string> = {
  duel: "Duel", relay: "Relais", melee: "Mêlée", champion: "Champion",
};
type Attempt = { eventIndex: number; leg: number; hp?: number; replay: boolean; phase: "fight" | "between" | "lost" | "earned" | "unsaved" };

export default function PitCampaignCareer({ campaign, personal, pit, onBack }: {
  campaign: PitCareerCampaignLink;
  personal: PitPersonalFighterPropV147;
  pit: ComponentProps<typeof PitCanvas>;
  onBack: () => void;
}) {
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const reported = useRef(false);
  const root = useRef<HTMLElement>(null);
  const event = PIT_CAREER_EVENTS[attempt?.eventIndex ?? campaign.completed];
  const phase = attempt?.phase ?? "card";
  const back = () => attempt ? setAttempt(null) : onBack();
  useMenuGamepad(root, phase !== "fight", `career-${phase}-${event?.index}`, back);
  useEffect(() => { if (phase !== "fight") root.current?.focus(); }, [phase]);
  function start(eventIndex: number) {
    reported.current = false;
    setAttempt({ eventIndex, leg: 0, replay: eventIndex < campaign.completed, phase: "fight" });
  }
  function settle(victory: Attempt) {
    const saved = victory.replay || campaign.onWin(victory.eventIndex);
    setAttempt({ ...victory, phase: saved ? "earned" : "unsaved" });
  }
  function verdict(won: boolean, health: number) {
    if (reported.current || !attempt || attempt.phase !== "fight") return;
    reported.current = true;
    if (!won) setAttempt({ ...attempt, phase: "lost" });
    else if (event.kind === "relay" && attempt.leg + 1 < event.rivals.length)
      setAttempt({ ...attempt, hp: health, leg: attempt.leg + 1, phase: "between" });
    else settle(attempt);
  }
  if (attempt?.phase === "fight") {
    if (event.kind === "melee") return <PitCampaignMelee rivals={event.rivals} personal={personal}
      highContrast={pit.highContrast} controlBindings={pit.controlBindings} onExit={() => setAttempt(null)} onResult={won => verdict(won, 0)} />;
    const rival = event.rivals[attempt.leg];
    return <PitCanvas key={rival.id} {...pit} personalFighterV147={personal}
      narrativeEncounter={{ id: rival.id, leftId: personal.baseFighterId, rightId: rival.id, arenaId: rival.stageId }}
      careerDuel={{ tier: event.tier, champion: event.kind === "champion", remainingHealth: attempt.hp }}
      onCareerVerdict={verdict} onExit={() => setAttempt(null)} exitLabel="Quitter l’épreuve" />;
  }
  return <section ref={root} tabIndex={-1} data-screen-focus data-pit-career={phase} className={styles.root}
    onKeyDown={e => { if (e.key === "Escape") { e.preventDefault(); back(); } }} aria-labelledby="pit-career-title">
    <header className={styles.header}><div><span>THE PIT · CAMPAGNE</span><h2 id="pit-career-title">Carrière d’arène</h2></div>
      <button type="button" onClick={onBack}>Retour à THE PIT</button></header>
    <p className={styles.progress}>{personal.name} · {campaign.completed} / {PIT_CAREER_EVENTS.length} épreuves remportées</p>
    {phase === "card" && event && <>
      <h3>Rang {event.tier} · {eventNames[event.kind]}</h3>
      <p>{event.kind === "relay" ? "Affrontez trois chasseurs l’un après l’autre. Vos points de vie passent d’un duel au suivant."
        : event.kind === "melee" ? "Les trois chasseurs vous affrontent en même temps dans la même arène."
        : event.kind === "champion" ? `Battez le champion pour gagner le titre « ${PIT_CAREER_TITLES[event.tier - 1]} » et ${pitCareerHonor(event.tier)} points d’honneur en campagne.`
        : "Remportez une manche avec votre Yautja de campagne pour ouvrir l’épreuve suivante."}</p>
      <div className={styles.rivals}>{event.rivals.map(rival => <article key={rival.id}>
        <img src={rival.art.portrait} alt="" width={104} height={126} />
        <div><h4>{rival.name}</h4><p>{rival.race} · {rival.outfit}</p><p>{rival.style}</p></div></article>)}</div>
      <p>{PIT_ARENAS[event.rivals[0].stageId].name}{event.kind === "relay" ? " · Première arène du relais" : ""}</p>
      {event.kind !== "melee" && <p>Au signal jaune, quittez la zone ou sautez au-dessus des pointes. Le piège frappe les deux combattants avant sa recharge.</p>}
      <button type="button" data-pit-career-start onClick={() => start(event.index)}>Entrer dans l’arène</button>
    </>}
    {phase === "card" && !event && <h3>Champion de la Fosse · Les trente adversaires sont vaincus.</h3>}
    {attempt && phase !== "card" && <div role="status" className={styles.receipt}>
      {phase === "between" && <><h3>Relais · {attempt.leg + 1} / {event.rivals.length}</h3>
        <p>{event.rivals[attempt.leg].name} entre dans l’arène. Il vous reste {attempt.hp} PV.</p>
        <button type="button" onClick={() => { reported.current = false; setAttempt({ ...attempt, phase: "fight" }); }}>Affronter le suivant</button></>}
      {phase === "lost" && <><h3>Défaite</h3><p>Reprenez cette épreuve à son premier adversaire.</p>
        <button type="button" onClick={() => start(event.index)}>Réessayer l’épreuve</button></>}
      {phase === "earned" && <><h3>Épreuve remportée</h3><p>{attempt.replay ? "Épreuve rejouée. Votre rang et vos récompenses sont conservés." : event.kind === "champion"
        ? `Titre obtenu · ${PIT_CAREER_TITLES[event.tier - 1]} · +${pitCareerHonor(event.tier)} honneur`
        : "La victoire est enregistrée dans votre campagne."}</p>
        <button type="button" onClick={() => setAttempt(null)}>Voir ma carrière</button></>}
      {phase === "unsaved" && <><h3>Victoire en attente de sauvegarde</h3><p>La campagne n’a pas confirmé cette victoire. Réessayez avant de quitter.</p>
        <button type="button" onClick={() => settle(attempt)}>Réessayer la sauvegarde</button></>}
    </div>}
    <details className={styles.table}><summary>Les six rangs et leurs adversaires</summary>
      {PIT_CAREER_TITLES.map((title, rank) => <section key={title}><h4>Rang {rank + 1} · {title}{campaign.completed >= (rank + 1) * 3 ? " · Titre obtenu" : ""}</h4>
        <ol>{PIT_CAREER_EVENTS.slice(rank * 3, rank * 3 + 3).map(e => <li key={e.index}>{eventNames[e.kind]} · {e.rivals.map(r => r.name).join(" / ")}{campaign.completed > e.index ? <> · Remportée {phase === "card" && <button type="button" aria-label={`Rejouer le rang ${e.tier}, ${eventNames[e.kind]}`} onClick={() => start(e.index)}>Rejouer</button>}</> : ""}</li>)}</ol>
      </section>)}</details>
  </section>;
}
