"use client";
import { useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import catalog from "./data/lastLooks.json";
import { LastLooksContext } from "./LastLooksContext";
import { endingIndex, lookDecision, type LastLooksSector, type LookPhase, type LookQuest } from "./systems/lastLooks";
import { lastLooksFieldSite } from "./systems/lastLooksFieldSites";
import { LastLooksDuel, lookHasDuel } from "./LastLooksDuel";
import styles from "./LastLooksPanel.module.css";

export type { LastLooksSector };
export function useLastLooksAvailable() { return useContext(LastLooksContext) !== null; }
const quests = catalog as LookQuest[];
const sectorNames: Record<LastLooksSector, string> = {
  homeworld: "Monde natal", earth: "Terre", reserve: "Réserve", ship: "Vaisseau de clan",
  warp: "Warp", pit: "The PIT", clan: "Guerre des clans", temple: "Temple",
};
const memoryPhases = ["first-frame", "second-frame", "third-frame"] as const;
const fieldPhases: LookPhase[] = ["lead", "trail", "proof"];
const maskImage = "/game/assets/v18/enemy-trophy-gameplay/enemy-trophy-biomask-fendu.webp";

function phaseLabel(phase?: LookPhase) {
  if (!phase) return "Examiner la trace";
  if (endingIndex(phase) !== -1) return "Témoignage scellé";
  if (phase === "held") return "Biomasque récupéré";
  if (phase === "verdict") return "Honneur à rendre";
  return fieldPhases.includes(phase) ? "Enquête ouverte" : "Enregistrement en cours";
}

/** A paused optical record remains legible without sound or animation. */
function MemoryFrame({ quest, frame }: { quest: LookQuest; frame: number }) {
  const illustrated = ["regard-01", "regard-23", "regard-26"].includes(quest.id);
  return <figure className={styles.frame} aria-label={`Fragment ${frame + 1} sur 3`}>
    {illustrated && <img key={frame} className={styles.frameArt} src={`/game/last-looks/${quest.id}-${frame + 1}.webp`} alt="" />}
    <div className={styles.readout}>OPTIQUE &nbsp;·&nbsp; {String(frame + 1).padStart(2, "0")} / 03</div>
    <figcaption><small>{illustrated ? "Enregistrement du porteur" : "Relevé optique transcrit"}</small>{quest.memory[frame]}</figcaption>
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
      const count = taps + 1;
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
    <p aria-live="polite">{readable ? "Onze empreintes entre les lignes. Le lieu de rendez-vous apparaît." :
      angle > 85 ? "Le soleil frappe la tranche du feuillet." : angle > 35 ? "Des creux se dessinent. La feuille reste dans son ombre." : "L’encre du registre masque les creux."}</p>
    <button type="button" onClick={() => readable ? onRead() : setFeedback("Il faut voir les empreintes pour en prendre le relevé.")}>Relever les noms</button>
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

function LookReader({ quest, archive, onClose }: { quest: LookQuest; archive: boolean; onClose: () => void }) {
  const context = useContext(LastLooksContext)!;
  const phase = context.ledger?.records[quest.id];
  const ref = useRef<HTMLDialogElement>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [message, setMessage] = useState("");
  const [replay, setReplay] = useState<number | null>(null);
  const [located, setLocated] = useState(false);
  const [duelEnding, setDuelEnding] = useState<number | null>(null);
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
  const change = (to: LookPhase, feedback = "") => {
    const ok = context.commit({ id: quest.id, from: phase, to });
    setMessage(ok ? feedback : "Sauvegarde non confirmée. Vous pouvez réessayer cette action.");
    if (ok) {
      if (to === "first-frame") context.playSound("mask-on");
      if (to === "lead") context.playSound("mask-off");
      if (endingIndex(to) >= 0) context.playSound("trophy");
      setReplay(null); scroll.current?.scrollTo(0, 0);
    }
  };
  const knownFrames = !phase || phase === "held" ? 0 : frame >= 0 ? frame + 1 : 3;
  const isSurvey = quest.id === "regard-01" && stepIndex === 2;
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
        <button type="button" onClick={() => setReplay(null)}>Revenir au dossier</button>
      </> : <>
        {!phase && !archive && <>
          <div className={styles.discovery}><img src={maskImage} alt="" /><p>{quest.discovery}</p></div>
          <button type="button" onClick={() => change("held")}>Recueillir le biomasque</button>
        </>}
        {phase === "held" && <><p>{quest.discovery}</p><p><strong>Porteur identifié</strong> · {quest.owner}</p>
          {!archive && <button type="button" onClick={() => change("first-frame")}>Porter le masque et ouvrir son enregistrement</button>}
        </>}
        {frame >= 0 && <><MemoryFrame quest={quest} frame={frame} />
          {!archive && <button type="button" onClick={() => change(frame < 2 ? memoryPhases[frame + 1] : "lead")}>
            {frame < 2 ? "Lire le fragment suivant" : "Retirer le masque et suivre l’indice"}
          </button>}</>}
        {stepIndex >= 0 && <><p className={styles.clue}><small>Indice enregistré</small>{quest.clue}</p>
          <h3>{quest.steps[stepIndex].verb}</h3><p>{quest.steps[stepIndex].goal}</p>
          {stepIndex === 0 && <blockquote>{quest.dialogue[0]}</blockquote>}
          {!archive && <>{isSurvey && !located ? <LitterSignal onLocated={() => {
            setLocated(true); setMessage("Trois chocs. Une main vous répond sous le plateau.");
          }} /> : quest.id === "regard-23" && stepIndex === 0
            ? <CompareTeeth onIdentified={() => change("trail", quest.steps[0].feedback)} />
            : quest.id === "regard-26" && stepIndex === 1
            ? <PaperLight onRead={() => change("proof", quest.steps[1].feedback)} />
            : <div className={styles.choices}>{quest.steps[stepIndex].options.map((option, i) =>
            <button type="button" key={option} onClick={() => {
              const action = lookDecision(quest, phase!, i);
              if (action) change(action.to, quest.steps[stepIndex].feedback);
              else setMessage("Cette piste ne concorde pas avec le relevé. Vous pouvez revoir les trois fragments.");
            }}>{option}</button>)}</div>}</>}
        </>}
        {phase === "verdict" && <><h3>À qui rendre cet honneur&nbsp;?</h3><blockquote>{quest.dialogue[1]}</blockquote>
          {!archive && (duelEnding !== null
            ? <LastLooksDuel id={quest.id} onClaim={() => change(duelEnding === 0 ? "first-ending" : "second-ending")} />
            : <div className={styles.choices}>{quest.endings.map((e, i) =>
              <button type="button" key={e.action} onClick={() => {
                if (lookHasDuel(quest.id, i)) setDuelEnding(i);
                else change(i === 0 ? "first-ending" : "second-ending");
              }}>{e.action}</button>)}</div>)}</>}
        {ending >= 0 && <><small>Décision inscrite dans la chronique</small><h3>{quest.endings[ending].action}</h3>
          <p>{quest.endings[ending].result}</p><p className={styles.clue}><small>Souvenir consigné</small>{quest.endings[ending].reward}</p></>}
        {archive && ending < 0 && <p>Pour poursuivre, retrouvez la trace sur place · {quest.site}.</p>}
        {knownFrames > 0 && <button type="button" className={styles.replay} onClick={() => { setMessage(""); setReplay(0); }}>Revoir les fragments disponibles</button>}
        <p role="status" className={styles.response}>{message}</p>
      </>}
    </div>
  </dialog>;
}

function LookList({ rows, archive }: { rows: LookQuest[]; archive: boolean }) {
  const context = useContext(LastLooksContext);
  const [selected, setSelected] = useState("");
  const opener = useRef<HTMLButtonElement | null>(null);
  const quest = rows.find(q => q.id === selected);
  if (!context || !rows.length) return null;
  return <div className={styles.list}>
    {rows.map(q => <button type="button" className={styles.entry} key={q.id} onClick={e => { opener.current = e.currentTarget; setSelected(q.id); }}>
      <strong>{q.title}</strong><small>{phaseLabel(context.ledger?.records[q.id])} · {q.site}</small>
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
  if (!context) return null;
  const rows = quests.filter(q => !!context.ledger?.records[q.id]);
  const sealed = rows.filter(q => endingIndex(context.ledger?.records[q.id]) >= 0);
  const sectors = new Set(sealed.map(q => q.sector)).size;
  return <details className={styles.panel}><summary>Les Derniers Regards · chronique du clan ({sealed.length}/40)</summary>
    {rows.length === 0 && <p>La chronique attend son premier témoin. Dans les Marches de Cendre, gagnez la Corniche des convoyeurs et examinez la trace près de la halte.</p>}
    {rows.length > 0 && <p>{rows.length} dossier{rows.length > 1 ? "s" : ""} retrouvé{rows.length > 1 ? "s" : ""} · {sectors} secteur{sectors > 1 ? "s" : ""} représenté{sectors > 1 ? "s" : ""} au mémorial.</p>}
    {sectors === 8 && <blockquote>« Huit feux brûlent dans la salle. Des guerriers, des passeurs, des témoins. Le clan prononce leurs noms avant celui de leurs proies. »</blockquote>}
    {sealed.length === 40 && <section className={styles.clue}><h3>La veillée des quarante</h3>
      <p>Le gardien retourne les quarante masques face au banc des jeunes. Chaque novice choisit un porteur, ouvre son dossier et raconte la décision prise en son nom. La première leçon de chasse se donne assis.</p></section>}
    <LookList rows={rows} archive /></details>;
}
