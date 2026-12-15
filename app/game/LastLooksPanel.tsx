"use client";
import { useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import originals from "./data/lastLooksOriginal.json";
import catalog from "./data/lastLooks.json";
import { LastLooksContext } from "./LastLooksContext";
import { encounterForSave, endingIndex, lookDecision, type LastLooksSector, type LookPhase, type LookQuest } from "./systems/lastLooks";
import { lastLooksFieldSite } from "./systems/lastLooksFieldSites";
import { lastLookDetail, lastLookPlate, type LastLookPlate } from "./systems/lastLooksPlates";
import { LastLooksDuel } from "./LastLooksDuel";
import { lastLookDuel } from "./systems/lastLooksDuels";
import styles from "./LastLooksPanel.module.css";
import { LastLooksListening } from "./LastLooksListening";
import { LastLooksMirrorEvidence } from "./LastLooksMirrorEvidence";
import { LastLooksCounterweight } from "./LastLooksCounterweight";
import { LastLooksTusk } from "./LastLooksTusk";
import { LastLooksRope } from "./LastLooksRope";
import { LastLooksRelief } from "./LastLooksRelief";
import { LastLooksShutter } from "./LastLooksShutter";
import { LastLooksGong } from "./LastLooksGong";
import { LastLooksStoneTrack } from "./LastLooksStoneTrack";
import { LastLooksGobiCarry, LastLooksTempleLift } from "./LastLooksRecovery";
import { LastLooksOutlawConvoy } from "./LastLooksOutlawConvoy";
import { LastLooksPreyHunt } from "./LastLooksPreyHunt";
import { LastLooksHookImprint } from "./LastLooksHookImprint";

export type { LastLooksSector };
export function useLastLooksAvailable() { return useContext(LastLooksContext) !== null; }
const quests = catalog as LookQuest[];
const originalEncounters = new Map((originals as LookQuest[]).map(q => [q.id, q]));
const sectorNames: Record<LastLooksSector, string> = {
  homeworld: "Monde natal", earth: "Terre", reserve: "Réserve", ship: "Vaisseau de clan",
  warp: "Warp", pit: "The PIT", clan: "Guerre des clans", temple: "Temple",
};
const memoryPhases = ["first-frame", "second-frame", "third-frame"] as const;
const fieldPhases: LookPhase[] = ["lead", "trail", "proof"];

function phaseLabel(phase?: LookPhase) {
  if (!phase) return "Examiner la trace";
  if (endingIndex(phase) !== -1) return "Témoignage scellé";
  if (phase === "held") return "Biomasque récupéré";
  if (phase === "verdict") return "Geste à accomplir";
  return fieldPhases.includes(phase) ? "Piste ouverte" : "Enregistrement en cours";
}

/** Context plates belong to the clan atlas. Only a recording can fill the optical frame. */
function FieldPlate({ plate }: { plate: Exclude<LastLookPlate, { kind: "recording" }> }) {
  return <div className={styles.plate} data-memory-plate={plate.kind}>
    {"src" in plate && <picture><img src={plate.src} alt="" decoding="async" /></picture>}
    {plate.kind === "lanes" && <>
      <svg viewBox={`0 0 ${plate.tiles[0].length * 18} 60`} role="img"
        aria-label={`Signal du masque sur la voie ${plate.lane + 1}, case ${plate.x + 1}`}>
        {plate.tiles.map((row, y) => <g key={y} transform={`translate(0 ${y * 20})`}>
          {[...row].map((cell, x) => <g key={x} transform={`translate(${x * 18} 0)`}>
            {cell !== "#" && <rect x="1" y="2" width="16" height="16" rx="2" fill={cell === "+" ? "#718e83" : "#334d47"} />}
            {x === plate.x && y === plate.lane && <path d="M9 2 17 10 9 18 1 10Z" fill="#ffd88b" stroke="#181c17" />}
          </g>)}
        </g>)}
      </svg>
      <span>◆ Masque · voie {plate.lane + 1}, case {plate.x + 1}</span>
    </>}
    {plate.kind === "path" && <>
      <svg viewBox="0 0 240 48" aria-hidden="true">
        <path d="M16 24H224" stroke="#a3bfab" strokeWidth="2" />
        {plate.stops.map(({ position }, index) => <g key={position} transform={`translate(${16 + position * 208 / plate.length} 24)`}>
          <circle r="13" fill="#ffda91" />
          <text textAnchor="middle" y="5" fontSize="14" fill="#171c19">{index + 1}</text>
        </g>)}
      </svg>
      <ol>{plate.stops.map(stop => <li key={stop.position}>{stop.landmark}</li>)}</ol>
    </>}
    <strong>{plate.legend}</strong>
    {plate.kind === "territory" && <span>Accès voisins · {plate.links.join(" · ")}</span>}
    <small>{plate.kind === "landmark" ? "Repère du lieu" : "Carte du clan"}</small>
  </div>;
}

function Transcription({ quest, frame, recorded }: { quest: LookQuest; frame: number; recorded: boolean }) {
  const [focus, setFocus] = useState(false);
  const detail = lastLookDetail(quest, frame);
  return <>
    <small>{recorded ? "Enregistrement du porteur" : "Relevé optique transcrit"}</small>
    <span data-memory-text>{focus && detail
      ? <>{detail.before}<mark>{detail.cue}</mark>{detail.after}</>
      : quest.memory[frame]}</span>
    {detail && <button type="button" className={styles.highlight} aria-pressed={focus}
      onClick={() => setFocus(!focus)}>Isoler un détail</button>}
  </>;
}

/** A paused optical record remains legible without sound or animation. */
function MemoryFrame({ quest, frame }: { quest: LookQuest; frame: number }) {
  const legacy = quest === originalEncounters.get(quest.id);
  const plate = legacy ? undefined : lastLookPlate(quest, frame);
  return <figure className={styles.frame} aria-label={`Fragment ${frame + 1} sur 3`}>
    <div className={styles.readout}>OPTIQUE &nbsp;·&nbsp; {String(frame + 1).padStart(2, "0")} / 03
      {!legacy && <span> · {quest.owner}</span>}</div>
    {plate?.kind === "recording" ? <picture key={frame}>
      <img className={styles.frameArt} src={plate.src} alt="" />
    </picture>
      : plate && <FieldPlate plate={plate} />}
    <figcaption>{legacy
      ? <><small>Relevé optique transcrit</small>{quest.memory[frame]}</>
      : <Transcription key={frame} quest={quest} frame={frame} recorded={plate?.kind === "recording"} />}
    </figcaption>
  </figure>;
}

/** Reconstitute the signal heard by the survivor. The pulses can be counted at any speed. */
function LitterSignal({ onLocated }: { onLocated: () => void }) {
  const audio = useContext(LastLooksContext)!;
  const [position, setPosition] = useState(0);
  const [taps, setTaps] = useState(0);
  const [report, setReport] = useState("");
  const points = ["Patin dans la cendre", "Essieu du dernier chariot", "Patin suspendu"];
  return <fieldset className={styles.signal}>
    <legend>Écouter sous le plateau</legend>
    <label>Position de la sonde · {points[position]}
      <input aria-label="Position de la sonde" type="range" min="0" max="2" value={position}
        onChange={e => { setPosition(Number(e.target.value)); setTaps(0); setReport(""); }} />
    </label>
    <button type="button" onClick={() => {
      audio.playSound("ceremony-rack");
      if (position !== 2) { setReport(position === 0 ? "La cendre étouffe le choc." : "L’essieu résonne à vide."); return; }
      const count = Math.min(3, taps + 1);
      setTaps(count);
      if (count === 3) onLocated();
      else setReport(`Le métal porte le son. ${count} choc${count > 1 ? "s" : ""}.`);
    }}>Frapper sur le métal</button>
    <p role="status">{report || "Retrouvez le point de contact et reproduisez le signal du masque."}</p>
  </fieldset>;
}

function PaperLight({ onRead }: { onRead: () => void }) {
  const [angle, setAngle] = useState(0);
  const [feedback, setFeedback] = useState("");
  const readable = angle >= 65 && angle <= 85;
  return <fieldset className={styles.signal}><legend>Présenter le feuillet à la lumière</legend>
    <label>Inclinaison du papier · {angle}°
      <input aria-label="Inclinaison du papier" type="range" min="0" max="90" step="5" value={angle}
        onChange={e => { setAngle(Number(e.target.value)); setFeedback(""); }} /></label>
    <p aria-live="polite">{readable ? "Onze empreintes et un signe en creux ressortent entre les lignes." :
      angle > 85 ? "Le soleil frappe la tranche du feuillet." : angle > 35 ? "Des creux se dessinent. La feuille reste dans son ombre." : "L’encre du registre masque les creux."}</p>
    <button type="button" onClick={() => readable ? onRead() : setFeedback("Il faut voir les empreintes pour en prendre le relevé.")}>Relever les empreintes</button>
    <span role="status">{feedback}</span>
  </fieldset>;
}

function CompareTeeth({ onIdentified }: { onIdentified: () => void }) {
  const context = useContext(LastLooksContext)!;
  const [tooth, setTooth] = useState<number | null>(null);
  const [feedback, setFeedback] = useState("");
  return <fieldset className={styles.signal}><legend>Éprouver les dents du grand crâne</legend>
    <div className={styles.actions}>{[0, 1, 2, 3].map(i => <button type="button" key={i} aria-pressed={tooth === i}
      onClick={() => { setTooth(i); context.playSound("scan"); setFeedback(i === 3 ? "Un tintement clair. Le métal renvoie le feu de l’atelier." : "Un bruit mat. La dent absorbe la lumière."); }}>Dent {i + 1}</button>)}</div>
    <p role="status">{feedback}</p><button type="button" disabled={tooth === null}
      onClick={() => tooth === 3 ? onIdentified() : setFeedback("La surface mate ne présente aucune trace de coulée.")}>Relever l’empreinte de cette dent</button>
  </fieldset>;
}

function FieldAction({ quest, phase, stepIndex, onAdvance, onObservation }: {
  quest: LookQuest; phase: LookPhase; stepIndex: number;
  onAdvance: (next: LookPhase) => void; onObservation: (observation: string) => void;
}) {
  const step = quest.steps[stepIndex];
  const complete = () => onAdvance((["trail", "proof", "verdict"] as const)[stepIndex]);
  if (quest.edition === 2) {
    if (quest.id === "regard-05" && phase === "trail") return <LastLooksStoneTrack onTracked={complete} />;
    if (quest.id === "regard-09" && phase === "proof") return <LastLooksGobiCarry onRecovered={complete} />;
    if (quest.id === "regard-16" && phase === "proof") return <LastLooksTempleLift onRecovered={complete} />;
    if (quest.id === "regard-33" && phase === "proof") return <LastLooksOutlawConvoy onSheltered={complete} />;
  }
  switch (quest.id + "/" + phase) {
    case "regard-01/trail": return <LitterSignal onLocated={complete} />;
    case "regard-06/trail": return <LastLooksMirrorEvidence onIdentified={complete} />;
    case "regard-07/lead": return <LastLooksListening onLocated={complete} />;
    case "regard-08/proof": return <LastLooksTusk onMatched={complete} />;
    case "regard-15/trail": return <LastLooksHookImprint onFit={complete} />;
    case "regard-22/proof": return <LastLooksRelief onRelieved={complete} />;
    case "regard-23/lead": return <CompareTeeth onIdentified={complete} />;
    case "regard-26/trail": return <PaperLight onRead={complete} />;
    case "regard-31/proof": return <LastLooksGong onHeard={complete} />;
    case "regard-37/trail": return <LastLooksCounterweight onFit={complete} />;
    case "regard-38/proof": return <LastLooksShutter onSecured={complete} />;
    case "regard-39/trail": return <LastLooksRope onReached={complete} />;
  }
  return <div className={styles.choices}>{step.options.map((option, i) =>
    <button type="button" key={option} onClick={() => {
      const action = lookDecision(quest, phase, i);
      if (action) onAdvance(action.to);
      else if (step.reactions?.[i]) onObservation(step.reactions[i]);
    }}>{option}</button>)}</div>;
}

function LookReader({ quest, archive, onClose }: { quest: LookQuest; archive: boolean; onClose: () => void }) {
  const context = useContext(LastLooksContext)!;
  const phase = context.ledger?.records[quest.id];
  const ref = useRef<HTMLDialogElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [message, setMessage] = useState("");
  const [replay, setReplay] = useState<number | null>(null);
  const [duelStarted, setDuelStarted] = useState(false);
  const [trackingPrey, setTrackingPrey] = useState(false);
  const preyQuest = quest.edition === 2 && (quest.id === "regard-11" || quest.id === "regard-12") ? quest.id : undefined;
  const challenge = lastLookDuel(quest.id, quest.edition);
  const duel = duelStarted ? challenge : undefined;
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => { dialog.close(); };
  }, []);
  // A confirmed action can replace the focused button. Keep the reading cursor
  // inside the native dialog when the terrain also owns a keyboard focus trap.
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (dialog?.open && !dialog.contains(document.activeElement)) heading.current?.focus({ preventScroll: true });
  });
  const frame = memoryPhases.findIndex(p => p === phase);
  const stepIndex = phase ? fieldPhases.indexOf(phase) : -1;
  const ending = endingIndex(phase);
  const change = (to: LookPhase) => {
    const ok = context.commit({ id: quest.id, from: phase, to });
    setMessage(ok ? "" : "Sauvegarde non confirmée. Vous pouvez réessayer cette action.");
    if (ok) {
      if (to === "first-frame") context.playSound("mask-on");
      if (to === "lead") {
        context.playSound("mask-off");
        setMessage("Vous remettez votre propre masque. La piste reprend ici.");
      }
      if (endingIndex(to) >= 0) context.playSound("ceremony-rack");
      setReplay(null); scroll.current?.scrollTo(0, 0);
    }
  };
  const knownFrames = !phase || phase === "held" ? 0 : frame >= 0 ? frame + 1 : 3;
  const previousStep = phase === "verdict" ? quest.steps[2] : stepIndex > 0 ? quest.steps[stepIndex - 1] : undefined;
  return <dialog ref={ref} aria-label={quest.title} className={styles.dialog}
    onCancel={e => { e.preventDefault(); e.stopPropagation(); onClose(); }}
    onKeyDown={e => e.stopPropagation()} onKeyUp={e => e.stopPropagation()}>
    <header className={styles.header}>
      <div><small>{sectorNames[quest.sector]} · {quest.site}</small><h2 ref={heading} tabIndex={-1}>{quest.title}</h2></div>
      <button type="button" onClick={onClose} aria-label="Fermer le biomasque">Fermer</button>
    </header>
    <div ref={scroll} className={styles.body}>
      {replay !== null ? <>
        <MemoryFrame quest={quest} frame={replay} />
        <div className={styles.actions}>{Array.from({ length: knownFrames }, (_, i) =>
          <button type="button" key={i} aria-pressed={replay === i} onClick={() => setReplay(i)}>Fragment {i + 1}</button>)}</div>
        <button type="button" onClick={() => setReplay(null)}>Revenir à la piste</button>
      </> : <>
        {!phase && !archive && <>
          <p>{quest.discovery}</p>
          <button type="button" onClick={() => change("held")}>Recueillir le biomasque</button>
        </>}
        {phase === "held" && <><p>{quest.discovery}</p><p><strong>Porteur du masque</strong> · {quest.owner}</p>
          {!archive && <button type="button" onClick={() => change("first-frame")}>Porter le masque et ouvrir son enregistrement</button>}
        </>}
        {frame >= 0 && <><MemoryFrame quest={quest} frame={frame} />
          {!archive && <button type="button" onClick={() => change(frame < 2 ? memoryPhases[frame + 1] : "lead")}>
            {frame < 2 ? "Lire le fragment suivant" : "Retirer le masque et suivre l’indice"}
          </button>}</>}
        {previousStep && <p className={styles.clue} aria-live="polite"><small>Sur la piste</small>{previousStep.feedback}</p>}
        {stepIndex >= 0 && <>{stepIndex === 0 && <><p className={styles.clue}><small>Au retrait du masque</small>{quest.clue}</p>
          <blockquote>{quest.dialogue[0]}</blockquote></>}
          <h3>{quest.steps[stepIndex].verb}</h3><p>{quest.steps[stepIndex].goal}</p>
          {!archive && <FieldAction quest={quest} phase={phase!} stepIndex={stepIndex} onAdvance={change} onObservation={setMessage} />}
        </>}
        {phase === "verdict" && <><blockquote>{quest.dialogue[1]}</blockquote>
          {!archive && (preyQuest && trackingPrey
            ? <LastLooksPreyHunt questId={preyQuest} onClaim={() => change("first-ending")} />
            : duel
            ? <LastLooksDuel duel={duel} onClaim={index => change(index === 0 ? "first-ending" : "second-ending")} />
            : challenge?.challengeAction
            ? <button type="button" onClick={() => setDuelStarted(true)}>{challenge.challengeAction}</button>
            : <div className={styles.choices}>{quest.endings.map((e, i) =>
              <button type="button" key={e.action} onClick={() => {
                if (preyQuest && i === 0) setTrackingPrey(true);
                else if (challenge?.outcomes.some(outcome => outcome.ending === i)) setDuelStarted(true);
                else change(i === 0 ? "first-ending" : "second-ending");
              }}>{e.action}</button>)}</div>)}</>}
        {ending >= 0 && <><small>La chronique du clan garde ce geste</small><h3>{quest.endings[ending].action}</h3>
          <p>{quest.endings[ending].result}</p><p className={styles.clue}><small>Trace gardée au mémorial</small>{quest.endings[ending].reward}</p>
          {quest !== originalEncounters.get(quest.id) && <div className={styles.witnesses} data-memory-cast>
            <small>Témoins et traces du récit</small>
            <ul>{quest.cast.map(name => <li key={name}>{name}</li>)}</ul>
          </div>}
        </>}
        {archive && ending < 0 && <p>Pour poursuivre, retrouvez la trace sur place · {quest.site}.</p>}
        {knownFrames > 0 && !(phase === "verdict" && (duel || trackingPrey)) && <button type="button" className={styles.replay} onClick={() => { setMessage(""); setReplay(0); }}>Revoir les fragments disponibles</button>}
        <p role="status" className={styles.response}>{message}</p>
      </>}
    </div>
  </dialog>;
}

function LookList({ rows, archive }: { rows: LookQuest[]; archive: boolean }) {
  const context = useContext(LastLooksContext);
  const [selected, setSelected] = useState("");
  const opener = useRef<HTMLButtonElement | null>(null);
  const visible = rows.map(q => encounterForSave(q, context?.ledger, originalEncounters));
  const quest = visible.find(q => q.id === selected);
  if (!context || !rows.length) return null;
  return <div className={styles.list}>
    {visible.map(q => <button type="button" className={styles.entry} key={q.id} data-memory-entry={archive ? q.id : undefined} onClick={e => { opener.current = e.currentTarget; setSelected(q.id); }}>
      <strong>{q.title}</strong>{archive && <span>{q.owner}</span>}<small>{phaseLabel(context.ledger?.records[q.id])} · {q.site}</small>
    </button>)}
    {quest && <LookReader key={quest.id} quest={quest} archive={archive} onClose={() => {
      setSelected("");
      requestAnimationFrame(() => opener.current?.focus());
    }} />}
  </div>;
}

export function LastLooksPanel({ sector, site }: { sector?: LastLooksSector; site?: string }) {
  const context = useContext(LastLooksContext);
  if (!context || !sector) return null;
  const rows = quests.filter(q => q.sector === sector && (!site || lastLooksFieldSite(q.id) === site));
  if (!rows.length) return null;
  return <details className={styles.panel} onKeyDown={e => {
    if (e.key !== "Tab" && e.key !== "Escape") e.stopPropagation();
  }}><summary>Les Derniers Regards · examiner les traces</summary>
    <LookList rows={rows} archive={false} /></details>;
}

export function LastLooksArchive() {
  const context = useContext(LastLooksContext);
  const [sector, setSector] = useState<LastLooksSector | null>(null);
  const [openOnly, setOpenOnly] = useState(false);
  const [search, setSearch] = useState("");
  if (!context) return null;
  const { ledger } = context;
  const rows = quests.filter(q => !!ledger?.records[q.id])
    .map(q => encounterForSave(q, ledger, originalEncounters));
  const finished = (q: LookQuest) => endingIndex(ledger?.records[q.id]) >= 0;
  const sealed = rows.filter(finished);
  const sectors = new Set(sealed.map(q => q.sector)).size;
  const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("fr");
  const terms = fold(search.trim()).split(/\s+/).filter(Boolean);
  const matching = rows.filter(q => {
    if ((sector && sector !== q.sector) || (openOnly && finished(q))) return false;
    const known = fold([q.owner, q.site, q.title, sectorNames[q.sector]].join(" "));
    return terms.every(term => known.includes(term));
  });
  const reset = () => { setOpenOnly(false); setSector(null); setSearch(""); };
  return <details className={styles.panel} data-last-looks-archive>
    <summary>Les Derniers Regards · chronique du clan ({sealed.length}/{quests.length})</summary>
    {rows.length === 0 && <p>La chronique attend son premier témoin. Dans les Marches de Cendre, gagnez la Corniche des convoyeurs et examinez la trace près de la halte.</p>}
    {rows.length > 0 && <>
      <p>{rows.length} trace{rows.length > 1 ? "s" : ""} retrouvée{rows.length > 1 ? "s" : ""} · {sectors} secteur{sectors > 1 ? "s" : ""} représenté{sectors > 1 ? "s" : ""} au mémorial.</p>
      <div className={styles.hearths} role="group" aria-label="Les huit feux du mémorial">
        {(Object.keys(sectorNames) as LastLooksSector[]).map(area => {
          const known = rows.filter(q => q.sector === area);
          const count = known.filter(finished).length;
          const total = quests.filter(q => q.sector === area).length;
          return <button type="button" key={area} data-memory-sector={area} disabled={!known.length}
            aria-pressed={sector === area} onClick={() => setSector(sector === area ? null : area)}>
            <span>{sectorNames[area]}</span>
            <strong>{count} / {total}<span className={styles.sr}> témoignages scellés, {known.length - count} à poursuivre</span></strong>
            <span className={styles.tallies} aria-hidden="true">{Array.from({ length: total }, (_, i) =>
              <i key={i} data-mark={i < count ? "sealed" : i < known.length ? "found" : "hidden"} />)}</span>
          </button>;
        })}
      </div>
      <div className={styles.traces}>
        <label>Retrouver une trace
          <input type="search" value={search} placeholder="Porteur, lieu, souvenir…" onChange={event => setSearch(event.currentTarget.value)}
            onKeyDown={event => { if (event.key !== "Tab" && event.key !== "Escape") event.stopPropagation(); }} />
        </label>
        <button type="button" aria-pressed={openOnly} data-memory-pending onClick={() => setOpenOnly(!openOnly)}>
          À poursuivre · {rows.length - sealed.length}
        </button>
        <button type="button" onClick={reset} data-memory-reset>Tout afficher</button>
      </div>
      <p role="status" data-memory-count>{sector ? sectorNames[sector] + " · " : ""}
        {matching.length ? matching.length + (matching.length === 1 ? " trace" : " traces") : "Aucune trace ne correspond à ce choix."}</p>
    </>}
    {sectors === 8 && <blockquote>« Huit feux brûlent dans la salle. Des guerriers, des passeurs, des témoins. Le clan prononce leurs noms avant celui de leurs proies. »</blockquote>}
    {sealed.length === quests.length && <section className={styles.clue}><h3>La veillée des quarante</h3>
      <p>Le gardien dégage le sol devant les jeunes. Une novice y frappe les trois coups de la Corniche. Un autre reproduit le salut de Ser. Chacun doit montrer à quel instant il aurait gardé ses lames au poignet ou les aurait tirées. Les témoins encore vivants peuvent le corriger.</p></section>}
    <LookList rows={matching} archive />
  </details>;
}
