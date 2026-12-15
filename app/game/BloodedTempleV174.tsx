"use client";

import { LastLooksPanel, useLastLooksAvailable } from "./LastLooksPanel";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { SaveGame } from "./types";
import { BLOODED_ROOMS, bloodedAttackDelayM017, bloodedEncounterV174, bloodedHuntRecordM017, inspectBloodedTempleV174, templePassageLaneV174, type TempleActionV174, type TempleCommandV174 } from "./systems/bloodedTempleV174";
import { shipAcquisitionAuthorityV161 } from "./systems/shipReceiptV161";
import styles from "./BloodedTempleV174.module.css";
import TempleArenaV205 from "./TempleArenaV205";
import MaskCeremonyL03V211 from "./MaskCeremonyL03V211";
import { YautjaTermV67 } from "./YautjaTranslationV67";

type Props = {
  save: SaveGame;
  suspended: boolean;
  onCommand: (command: TempleCommandV174) => { ok: boolean; notice: string };
  onClose: () => void;
};

export function BloodedHuntReportM017({ record }: { record: ReturnType<typeof bloodedHuntRecordM017> }) {
  if (!record) return null;
  return <div className={styles.huntRecord} data-blooded-hunt-record={record.witnessed ? "witnessed" : "active"}>
    <h5>Chasses du rite</h5>
    <ul>
      {record.hunts.map(hunt => <li key={hunt.role} data-blooded-hunt-role={hunt.role} data-blooded-hunt-confirmed={hunt.confirmed}>
        <strong>{hunt.hunter}</strong><span>{hunt.site}</span>
        <span>{hunt.confirmed ? "Xénomorphe abattu" : "Prise à établir"}</span>
        {hunt.supportedBy && <span>Appui de {hunt.supportedBy}</span>}
      </li>)}
    </ul>
    {record.witnessed && <p>Le témoin de la marque a reçu le relevé de la triade.</p>}
  </div>;
}

/** Keyed by the journal revision. An unrelated rerender must not restart the tell.
 * On resume keep the balance. Reopening the dossier gives a full visible warning. */
function AttackWarningM017({ delay, suspended, onImpact }: {
  delay: number; suspended: boolean; onImpact: () => boolean;
}) {
  const remaining = useRef(delay);
  const [seconds, setSeconds] = useState(Math.ceil(delay / 1000));
  const impact = useEffectEvent(() => !suspended && onImpact());
  useEffect(() => {
    if (suspended || remaining.current <= 0) return;
    let previous = Date.now();
    function resync() { previous = Date.now(); }
    const timer = window.setInterval(() => {
      const now = Date.now();
      // Never catch up after a sleeping tab, a blurred window or a long frame.
      const delta = Math.min(250, Math.max(0, now - previous));
      previous = now;
      if (document.hidden || !document.hasFocus()) return;
      remaining.current = Math.max(0, remaining.current - delta);
      setSeconds(Math.ceil(remaining.current / 1000));
      if (!remaining.current) {
        if (impact()) window.clearInterval(timer);
        else {
          // A refused write leaves the journal unchanged. Give the player
          // a new warning instead of leaving this encounter stuck at zero.
          remaining.current = delay;
          setSeconds(Math.ceil(delay / 1000));
        }
      }
    }, 100);
    document.addEventListener("visibilitychange", resync);
    window.addEventListener("focus", resync);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", resync);
      window.removeEventListener("focus", resync);
    };
  }, [suspended, delay]);
  return <span role="timer" data-temple-impact-seconds={seconds}>Impact dans {seconds} s</span>;
}

export default function BloodedTempleV174({ save, suspended, onCommand, onClose }: Props) {
  const lastLooksAvailable = useLastLooksAvailable();
  const temple = inspectBloodedTempleV174(save.bloodedTempleV174, save.createdAt);
  const { state, view } = temple;
  const huntRecord = bloodedHuntRecordM017(save, temple);
  const [feedback, setFeedback] = useState("");
  const [gesture, setGesture] = useState<{ action: TempleActionV174; hit: boolean; room: number } | null>(null);
  useEffect(() => {
    if (!gesture) return;
    const timer = window.setTimeout(() => setGesture(null), 380);
    return () => window.clearTimeout(timer);
  }, [gesture]);
  const [clock, setClock] = useState(() => Date.now());
  const room = BLOODED_ROOMS[view.room];
  const nameFor = (role: "joueur" | "pisteur" | "garde") =>
    huntRecord?.hunts.find(hunt => hunt.role === role)?.hunter;
  const hunter = "hunter" in room ? nameFor(room.hunter) : null;
  const encounter = state?.version === 2 ? bloodedEncounterV174(view) : null;
  const attackDelay = bloodedAttackDelayM017(view, state?.version);
  const deadline = view.deadline;
  useEffect(() => {
    if (deadline === null) return;
    const timer = window.setInterval(() => setClock(Date.now()), 250);
    return () => window.clearInterval(timer);
  }, [deadline]);
  function act(action: TempleActionV174) {
    if (suspended) return false;
    setClock(Date.now());
    const result = onCommand({ action, expectedRevision: state?.events.length ?? 0 });
    setFeedback(result.notice);
    if (result.ok && view.stage === "temple") {
      const hit = action === "strike" && (state?.version === 2 ? view.supportReady : view.guarded);
      setGesture({ action, hit, room: view.room });
    }
    return result.ok;
  }
  const button = (action: TempleActionV174, label: string, disabled = false) => (
    <button type="button" className="ghost-button" data-blooded-action={typeof action === "string" ? action : "mark-" + action.mark}
      disabled={suspended || disabled} onClick={() => act(action)}>{label}</button>
  );
  const elapsed = deadline !== null && clock >= deadline;
  const canFight = view.column === 3 && view.lane === room.lane && view.enemy > 0;
  const opening = canFight && encounter ? view.supportReady ? "supported" : view.guarded ? "covered" : "telegraph" : undefined;
  const currentGesture = gesture?.room === view.room ? gesture : null;
  const action = currentGesture?.action;
  const walking = action === "left" || action === "right" || action === "lane";
  const striking = action === "strike";
  const playerPose = view.carriesWounded ? "porter-blessé" : walking ? "avancer" :
    striking && ("hunter" in room && (state?.version === 1 || room.hunter === "joueur")) ? "frappe" :
    action === "dodge" ? "esquive" : action === "guard" || view.guarded ? "garde" : "idle";
  const showStrike = currentGesture?.hit === true;
  // Hold both hunters at their posts through impact, including the room's closing blow.
  const combatRoom = state?.version === 2 && "hunter" in room && (encounter || showStrike) ? room : null;
  const inPosition = view.supportReady || showStrike;
  const formation = combatRoom ? (["pisteur", "garde"] as const).map((role, index) => {
    const atTarget = inPosition && role === combatRoom.hunter;
    const column = atTarget ? 4 : inPosition && role === combatRoom.support ? 3 : index + 1;
    // Within cell four the fighter stands just left of the creature, facing it.
    return { role, lane: atTarget ? room.lane : 1 - room.lane, column, spriteColumn: atTarget ? column - 0.4 : column };
  }) : [];
  const tracing = view.marks.at(-1) ?? [];
  return (
    <section className={styles.temple} aria-labelledby="blooded-temple-title"
      data-blooded-temple-v174={view.stage} data-blooded-room={view.room} data-blooded-column={view.column}
      data-blooded-opening={opening} data-blooded-attack={encounter?.attack}
      onKeyDown={(event) => {
        if (event.ctrlKey || event.metaKey || event.altKey || suspended) return;
        if (view.stage === "complete" && view.ceremony && !view.witnessGreeted && view.courtPosition < 2 && event.key === "ArrowRight") {
          event.preventDefault();
          if (!event.repeat) act("right");
          return;
        }
        if (view.stage !== "temple") return;
        const action = event.key === "ArrowLeft" ? "left" : event.key === "ArrowRight" ? "right" :
          event.key === "ArrowUp" || event.key === "ArrowDown" ? "lane" : null;
        if (!action) return;
        event.preventDefault();
        if (!event.repeat) act(action);
      }}>
      <header>
        <h3 id="blooded-temple-title">Le rite de la pyramide</h3>
        <button type="button" className="ghost-button" onClick={onClose}>Revenir au dossier</button>
      </header>
      <p><YautjaTermV67 term="kainde-amedha-chiva" /></p>
      {view.stage === "council" && <>
        <MaskCeremonyL03V211 named={false} />
        <p>Les Anciens portent le masque cérémoniel. Ils attendent le crâne du Quatza-Rij et le témoignage du trio rentré ensemble.</p>
        {button("present", "Présenter le crâne et entendre les Anciens")}
      </>}
      {view.stage === "temple" && view.room === 0 && view.column === 0 && !view.plate && <MaskCeremonyL03V211 named />}
      {view.stage === "temple" && <>
        <h4>{room.name}</h4>
        {view.column === 2 && view.lane === room.lane && deadline === null && !suspended && <LastLooksPanel sector="temple" site={"temple-" + view.room} />}
        <p>{view.room === 4 ? "La reine captive force la grille. Prépare la console puis déclenche la purge derrière le verrou."
          : view.room === 5 ? "Prends le blessé au mécanisme et atteins le sas avant sa fermeture."
          : view.room === 0 && view.plate ? "La cloison a basculé. Le passage s’ouvre sur l’autre voie." :
            room.objective + ". La voie du mécanisme est marquée au sol."}</p>
        {view.room === 5 && deadline !== null && lastLooksAvailable && <p>Deux signaux dans le sas. Passe la cloison avec le blessé pour examiner les masques à couvert.</p>}
        <p className={styles.report}>
          <span>Preuves des chasseurs · {view.proofs.length}/3</span>
          <span>Endurance · {view.vitality}/3</span>
          {attackDelay !== null && <AttackWarningM017 key={state?.events.length} delay={attackDelay}
            suspended={suspended} onImpact={() => act("xeno-impact")} />}
          {deadline !== null && <span>Purge · {Math.max(0, Math.ceil((deadline - clock) / 1000))} s</span>}
        </p>
        <TempleArenaV205 roomName={room.name} purge={deadline !== null}
          player={{ column: view.column, lane: view.lane, carriesWounded: view.carriesWounded, pose: playerPose }}
          allies={formation.map(member => ({
            role: member.role, lane: member.lane, column: member.spriteColumn, name: nameFor(member.role) ?? undefined,
            pose: showStrike && member.role === combatRoom?.hunter ? "frappe" :
              inPosition && member.role === combatRoom?.support ? "appui" : walking ? "avancer" : "idle",
          }))}
          sealedPassage={view.room === 0 && !view.plate}
          woundedWaiting={view.room === 5 && !view.carriesWounded}
          mechanism={{ column: 2, lane: room.lane, done: view.prepared }} passageLane={templePassageLaneV174(view)}
          threat={"hunter" in room ? { lane: room.lane, attack: encounter?.attack ?? null, opening, impact: action === "xeno-impact",
            condition: view.enemy === 0 ? "mort" : currentGesture?.hit ? "touché" : undefined } : null} />
        <div className={styles.floor} role="img" aria-label={"Voie " + (view.lane + 1) + ", position " + (view.column + 1) + " sur 6"}>
          {[0, 1].flatMap(lane => Array.from({ length: 6 }, (_, column) => {
            const player = view.column === column && view.lane === lane;
            const mechanism = column === 2 && lane === room.lane;
            const threat = column === 4 && lane === room.lane && view.enemy > 0;
            const passage = column === 3 && lane === templePassageLaneV174(view);
            const ally = formation.find(member => member.lane === lane && member.column === column);
            return <div aria-hidden="true" key={lane + ":" + column} data-player={player} data-mechanism={mechanism}
              data-exit={column === 5} data-threat={threat} data-passage={passage}
              data-blooded-ally={ally?.role} data-blooded-ally-column={ally?.column}>
              {player ? encounter ? "Toi" : "Trio" : mechanism ? "Levier" : threat ? "Kainde" : passage ? "Passage" : column === 5 ? "Sas" : ""}
              {ally && <span className={styles.ally}>{nameFor(ally.role) ?? ally.role}</span>}
            </div>;
          }))}
        </div>
        {opening && encounter && view.vitality > 0 && <p className={styles.opening} aria-live="polite">
          {attackDelay !== null && "Réagis avant l’impact ou recule. "}
          {opening === "supported" ? (encounter.fighter === "joueur" ? "L’appui est en place. Frappe dans l’ouverture."
            : `${hunter ?? encounter.fighter} est au poste de frappe. Donne le signal.`)
            : opening === "covered" ? `Place l’appui de ${nameFor(encounter.support) ?? encounter.support} pendant l’ouverture.`
            : encounter.attack === "charge" ? "Le Xénomorphe ramasse ses pattes avant la charge. Tiens la garde."
              : "La queue se lève pour balayer la voie. Esquive le balayage."}
        </p>}
        {(elapsed || !view.vitality) ? <p>{button("retry", elapsed ? "Reprendre à la nef" : "Reformer le trio à l’entrée")}</p> :
          <div className={styles.controls}>
            {button("left", "Reculer", view.column === 0)}
            {button("right", "Avancer", view.column === 5)}
            {button("lane", "Changer de voie", view.column === 3 || view.column === 4)}
            {view.prepared && view.room === 4 && view.deadline === null && view.column === 3
              ? button("interact", "Fermer la grille et lancer la purge")
              : view.room === 0 && view.prepared && !view.plate ? button("interact", "Déplacer la cloison") :
                !view.prepared && button("interact", room.objective)}
            {canFight && "hunter" in room && <>
              {button("guard", "Tenir la garde", view.guarded)}
              {encounter && <>
                {button("dodge", "Esquiver le balayage", view.guarded)}
                {button("signal", `Placer l’appui de ${nameFor(encounter.support) ?? encounter.support}`, !view.guarded || view.supportReady)}
              </>}
              {button("strike", room.hunter === "joueur" ? "Frapper dans l’ouverture" : hunter ? `Donner le signal à ${hunter}` : "Donner le signal au " + room.hunter)}
            </>}
            {button("next", view.room === 5 ? "Franchir le sas avec le blessé" : "Franchir le passage", view.column !== 5)}
          </div>}
      </>}
      {view.stage === "mark" && <>
        <h4>Le retour et la marque</h4>
        {lastLooksAvailable && !suspended && <div>
          <p>Le blessé est à couvert. Les effets recueillis dans le sas reposent près de la civière.</p>
          <LastLooksPanel sector="temple" site="temple-5" />
        </div>}
        {view.marks.length === 3 ? button("return-tools", "Rendre les outils aux témoins") : <>
          <p>{view.marks.length === 1 ? "Trace le symbole du clan sur le masque. Relie au moins quatre points voisins."
            : "Reproduis sur le front le tracé du masque, dans le même ordre."}</p>
          <div className={styles.mark} aria-label={view.marks.length === 1 ? "Tracé sur le masque" : "Tracé sur le front"}>
            {Array.from({ length: 9 }, (_, point) => <button type="button" key={point} disabled={suspended || tracing.includes(point)}
              aria-label={"Point " + (point + 1)} aria-pressed={tracing.includes(point)} data-blooded-action={"mark-" + point}
              onClick={() => act({ mark: point })}>{tracing.includes(point) ? tracing.indexOf(point) + 1 : "·"}</button>)}
          </div>
          <div className={styles.controls}>
            {button("clear-mark", "Effacer le tracé en cours", !tracing.length)}
            {button("seal-mark", "Consigner le tracé", tracing.length < 4)}
          </div>
        </>}
      </>}
      {view.stage === "complete" && <section className={styles.returnCourt} data-blooded-ceremony={view.ceremony ?? "choice"}
        data-blooded-witness={view.witnessGreeted} data-blooded-court-position={view.courtPosition} aria-labelledby="blooded-court-title">
        <h4 id="blooded-court-title">{view.ceremony === "cohort" ? "La cour de la cohorte" :
          view.ceremony === "quiet" ? "La galerie des témoins" : "Les témoins de la marque"}</h4>
        <p>{shipAcquisitionAuthorityV161(save) ? "Ta marque Blooded est consignée. Le chantier naval peut ouvrir ton dossier." :
          "La marque est consignée dans le registre du rite."}</p>
        {!view.ceremony && <div className={styles.controls}>
          {button("celebrate-cohort", "Célébrer avec la cohorte")}
          {button("visit-quietly", "Rendre une visite calme")}
        </div>}
        {view.ceremony && <>
          <p>{view.ceremony === "cohort" ? "La cohorte s’écarte et les témoins te font signe dans la cour éclairée." :
            "Dans la galerie calme, un témoin abaisse sa lanterne devant la marque."}</p>
          <ol className={styles.courtRoute} aria-label="Trajet des témoins de la marque">
            {["Entrée", view.ceremony === "cohort" ? "Cour" : "Galerie", "Témoins"].map((stop, index) =>
              <li key={stop} aria-current={index === view.courtPosition ? "step" : undefined}>{stop}</li>)}
          </ol>
          {view.witnessGreeted ? <p>{view.ceremony === "cohort" ? "La cohorte reprend le salut avec toi." :
            "Le témoin rend ton salut et laisse la galerie au silence."}</p> : view.courtPosition < 2 ?
            button("right", "Approcher des témoins") : button("greet-witness", "Saluer les témoins")}
          {view.witnessGreeted && !suspended && lastLooksAvailable && <details>
            <summary>Effets des chasseurs rapportés de la pyramide</summary>
            <p>Les témoins ont scellé les trouvailles salle par salle. Tu peux examiner les masques laissés dans le Temple.</p>
            {[0, 1, 2, 5].map(index => <LastLooksPanel key={index} sector="temple" site={"temple-" + index} />)}
          </details>}
          {view.witnessGreeted && !view.huntRecordPresented && huntRecord && button("present-hunt-record", "Présenter les trois prises aux témoins")}
        </>}
      </section>}
      <BloodedHuntReportM017 record={huntRecord} />
      {feedback && <p role="status">{feedback}</p>}
    </section>
  );
}
