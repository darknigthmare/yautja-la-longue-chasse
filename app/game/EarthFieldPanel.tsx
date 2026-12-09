"use client";

import { LastLooksPanel, useLastLooksAvailable } from "./LastLooksPanel";
import { lastLooksEarthMarker } from "./systems/lastLooksFieldSites";
import { useEffect, useId, useRef, type CSSProperties, type KeyboardEvent } from "react";
import HomeworldModularHunter from "./HomeworldModularHunter";
import EarthHiveGauge from "./EarthHiveGauge";
import EarthCongoVoiceBank, { type EarthCongoVoiceBankHandle } from "./EarthCongoVoiceBank";
import { congoCapturedFrequencyV270 } from "./systems/earthCongoVoice";
import EarthHumanNewsV211 from "./EarthHumanNewsV211";
import EarthFieldManualV211 from "./EarthFieldManualV211";
import EarthPackOuting from "./EarthPackOuting";
import EarthFieldHuntPanel from "./EarthFieldHuntPanel";
import EarthTraceList from "./EarthTraceList";
import { EarthBiomaskAnalysis, EarthTargetGlyph } from "./EarthBiomaskAnalysis";
import { earthTargetReading } from "./systems/earthTargetMarks";
import type { SaveGame } from "./types";
import {
  EARTH_FIELD_MODES, earthFieldVisorModes, earthFieldAlertLimit, earthFieldCanExtract, earthFieldDangerAt, earthFieldGoal,
  earthFieldHuntPending, earthFieldInteractionBlocker, earthFieldMove, earthLundNotebookOffered,
  type EarthFieldCommand, type EarthFieldContract, type EarthFieldDirection, type EarthFieldLane,
  type EarthFieldView,
} from "./systems/earthFieldContracts";
import {
  EARTH_FIELD_ROUTES, earthFieldAdmissionBlocker, earthFieldContract, earthFieldProgressBlocker,
  type EarthFieldAdmission, type EarthFieldJournal, type EarthFieldOrder,
} from "./systems/earthFieldJournal";
import { tharKeshWitnessFrame } from "./systems/earthFieldTharKesh";
import EarthGiftIndexV211 from "./EarthGiftIndexV211";
import { EARTH_WARRIOR_GIFTS } from "./systems/earthWarriorGifts";
import EarthArchiveReadersV211, { EarthAncientFind } from "./EarthArchiveReadersV211";
import { EarthBodyHeat, EarthIndexMeter, EarthSign, earthWindowReadout } from "./EarthInstrumentsV210";
import styles from "./EarthFieldPanel.module.css";

const directionKeys = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" } satisfies Record<string, EarthFieldDirection>;
const directions = { left: "Gauche", right: "Droite", up: "Monter", down: "Descendre" } satisfies Record<EarthFieldDirection, string>;
const catalogue = new Map<string, EarthFieldContract[]>();
for (const contract of EARTH_FIELD_ROUTES) {
  const list = catalogue.get(contract.region);
  if (list) list.push(contract);
  else catalogue.set(contract.region, [contract]);
}

export function EarthFieldArchive({ contract, view }: { contract: EarthFieldContract; view: EarthFieldView }) {
  const id = useId();
  const mask = lastLooksEarthMarker(contract);
  return <section className={styles.archive} aria-labelledby={id} data-earth-field-archive={contract.id}>
    <h3 id={id}><EarthSign id="debrief" /> {contract.id} · {contract.title} · Rapport scellé</h3>
    <ul>{contract.goals.map(goal => <li key={goal.id}>{goal.choices?.find(choice => choice.id === view.choices[goal.id])?.report ?? goal.report}</li>)}</ul>
    {contract.id === "T-CT-15B" && view.choices.copies === "accept-notebook" && <p>Hanne Lund a confié son carnet au chasseur.</p>}
    {view.hunt?.phase === "honored" && <p data-earth-field-honored={contract.id}>
      {view.argosDuel ? contract.hunt?.target + " · Honorée · " + (view.giftToMira ? EARTH_WARRIOR_GIFTS[view.giftToMira].name + " · Honneur +40" : "Gage consigné")
        : contract.hunt?.duel?.spare}
    </p>}
    {contract.hunt && view.hunt?.phase === "secured" && <p data-earth-field-extracted-hunt={contract.hunt.sourceId}>
      {contract.hunt.trophy ?? "Duel de Thar-Kesh"} · {contract.region} · Extraction confirmée
      {contract.hunt.duel?.defenselessAtDecision && <span data-earth-field-contested-trophy={contract.hunt.sourceId}>
        {" · Mise à mort après désarmement"}
      </span>}
    </p>}
    {mask && <LastLooksPanel sector="earth" site={mask.site} />}
    {view.hivePressure !== undefined && <EarthHiveGauge view={view} />}
    <EarthTraceList contract={contract} view={view} />
    {contract.pack && view.pack && <p data-earth-pack-return>{view.pack.members.length} Unblooded rentrés · {view.pack.members.filter(member => member.trophy).length} trophées de faune</p>}
    <p>Alerte de sortie {view.alert} / {earthFieldAlertLimit(contract)} · Transmissions {view.exposure}</p>
  </section>;
}

export function EarthFieldRegistry({ journal, admission, priorSurveys, blocked, onOrder, onRealtime }: {
  journal: EarthFieldJournal;
  admission: EarthFieldAdmission;
  priorSurveys: readonly string[];
  blocked: boolean;
  onOrder(order: EarthFieldOrder): boolean;
  /** When given, each open contract can also be played in real time (V1); same debrief in the register. */
  onRealtime?(contractId: string): void;
}) {
  const archived = Object.keys(journal.archives).length;
  const last = journal.last && earthFieldContract(journal.last.contractId, journal.last.view.argosDuel);
  return <section className={styles.registry} aria-labelledby="earth-field-register-title" data-earth-field-registry>
    <div className={styles.summary}>
      <h2 id="earth-field-register-title"><EarthSign id="registre" /> Contrats de terrain</h2>
      <p>Débriefs scellés {archived} / {EARTH_FIELD_ROUTES.length}</p>
      <EarthIndexMeter value={journal.indice} />
    </div>
    <EarthHumanNewsV211 journal={journal} era={admission.era} />
    {last && journal.last?.view.stage === "archived" && <EarthFieldArchive contract={last} view={journal.last.view} />}
    {last && journal.last?.view.stage === "withdrawn" && <p role="status" data-earth-field-withdrawn={last.id}>
      {last.title} · {journal.last.view.hivePressure !== 100 && "Repli confirmé. "}{journal.last.view.lastEvent}
    </p>}
    {journal.last?.view.stage === "withdrawn" && journal.last.view.hivePressure !== undefined && <EarthHiveGauge view={journal.last.view} />}
    {journal.packIncidents && <details><summary>Sorties du pack · Incidents de discipline</summary>
      <ul>{Object.entries(journal.packIncidents).map(([id, member]) => <li key={id}>{earthFieldContract(id)?.region} · Unblooded {member} et son Adjutant · infraction au code consignée</li>)}</ul>
    </details>}
    <EarthArchiveReadersV211 journal={journal} />
    {admission.rank !== "blooded" && <EarthFieldManualV211 />}
    <div className={styles.locations}>{Array.from(catalogue, ([region, contracts]) =>
      <details key={region} data-earth-field-region={region}>
        <summary>{region}</summary>
        <div className={styles.contracts}>{contracts.map(contract => {
          const report = journal.archives[contract.id];
          const reason = earthFieldAdmissionBlocker(contract, admission) ?? earthFieldProgressBlocker(journal, contract, priorSurveys);
          return <article key={contract.id} className={styles.contract} data-earth-field-card={contract.id}>
            <h3>{contract.id} · {contract.title}</h3>
            <p>{contract.briefing}</p>
            {report ? <details><summary>Consulter le débrief</summary><EarthFieldArchive contract={earthFieldContract(contract.id, report.argosDuel) ?? contract} view={report} /></details>
              : <><button type="button" className="alien-button" data-earth-field-prepare={contract.id} disabled={blocked || !!reason}
                onClick={() => onOrder({ kind: "field-prepare", contractId: contract.id })}>Partir · {contract.title}{onRealtime ? " · version d’origine" : ""}</button>
                {onRealtime && <button type="button" className="ghost-button" data-earth-realtime-contract={contract.id} disabled={blocked || !!reason}
                  onClick={() => onRealtime(contract.id)}>Chasser en temps réel · {contract.title}</button>}
                {reason && <p className={styles.lock}>{reason}</p>}</>}
          </article>;
        })}</div>
      </details>
    )}</div>
  </section>;
}

export default function EarthFieldPanel({ contract, view, indice, appearance, loadout, blocked, voiceVolume = 1, journal, onOrder }: {
  contract: EarthFieldContract;
  view: EarthFieldView;
  indice?: number;
  voiceVolume?: number;
  journal?: EarthFieldJournal;
  appearance: SaveGame["appearance"];
  loadout: SaveGame["loadout"];
  blocked: boolean;
  onOrder(order: EarthFieldOrder): boolean;
}) {
  const transmitButton = useRef<HTMLButtonElement>(null);
  const voiceBank = useRef<EarthCongoVoiceBankHandle>(null);
  const board = useRef<HTMLDivElement>(null);
  const mask = useLastLooksAvailable() ? lastLooksEarthMarker(contract) : null;
  const nearMask = mask && view.lane === mask.lane && view.x === mask.x;
  const huntPending = earthFieldHuntPending(view);
  useEffect(() => { if (!blocked && !huntPending) board.current?.focus({ preventScroll: true }); }, [blocked, contract.id, huntPending]);
  const goal = earthFieldGoal(contract, view);
  const reading = earthTargetReading(goal, view);
  const witness = tharKeshWitnessFrame(contract.id, view);
  const blocker = earthFieldInteractionBlocker(contract, view);
  const modeOptions = earthFieldVisorModes(contract);
  const congo = contract.id === "T-CT-07A";
  const imitates = congo && goal?.id === "imitation";
  const position = { "--field-columns": Math.max(...contract.tiles.map(row => row.length)) } as CSSProperties;
  const send = (command: EarthFieldCommand) => {
    const accepted = onOrder({ kind: "field-act", command });
    const frequency = congoCapturedFrequencyV270(contract.id, goal?.id, command.kind, accepted);
    if (frequency) voiceBank.current?.capture(frequency);
    return accepted;
  };

  if (contract.pack && view.pack) return <EarthPackOuting site={contract.pack} view={view} blocked={blocked} send={send} />;

  const step = (event: KeyboardEvent<HTMLDivElement>) => {
    if (blocked || huntPending || event.repeat || event.target !== event.currentTarget) return;
    const direction = directionKeys[event.key as keyof typeof directionKeys];
    const key = event.key.toLowerCase();
    if (imitates && (key === "e" || key === "enter")) {
      event.preventDefault();
      event.stopPropagation();
      transmitButton.current?.click();
      return;
    }
    const command: EarthFieldCommand | null = direction ? { kind: "move", direction }
      : key === "c" ? { kind: "crouch" } : key === " " ? { kind: "wait" }
        : (key === "e" || key === "enter") && goal && !goal.choices ? { kind: "interact" }
          : (key === "e" || key === "enter") && earthFieldCanExtract(contract, view) ? { kind: "extract" } : null;
    if (!command) return;
    event.preventDefault();
    event.stopPropagation();
    send(command);
  };

  return <section className={styles.field} aria-labelledby="earth-field-active-title" data-earth-field-active={contract.id}
    data-earth-field-position={view.x + ":" + view.lane} data-earth-field-turn={view.turn} data-earth-field-stance={view.crouched ? "cover" : "standing"}>
    <div className={styles.summary}>
      <div><h2 id="earth-field-active-title"><EarthSign id="briefing" /> {contract.id} · {contract.title}</h2><p>{contract.briefing}</p></div>
      <p>Tour {view.turn} · Alerte {view.alert} / {earthFieldAlertLimit(contract)} · {contract.lanes[view.lane]}</p>
    </div>
    {view.hivePressure !== undefined && <EarthHiveGauge view={view} />}
    <div className={styles.instruments}>
      {indice !== undefined && <EarthIndexMeter value={indice} />}
      <EarthBodyHeat contract={contract} view={view} />
      {goal?.window && <span className={styles.instrument} data-earth-window><EarthSign id="fenetre" />{earthWindowReadout(goal.window, view.turn)}</span>}
      {goal?.beforeTurn !== undefined && <span className={styles.instrument} data-earth-deadline>
        <EarthSign id="fenetre" />Échéance · {Math.max(0, goal.beforeTurn - view.turn)} tours restants
      </span>}
    </div>
    <div className={styles.terrain} aria-label="Terrain de chasse" role="group" tabIndex={blocked || huntPending ? -1 : 0} onKeyDown={step} ref={board}>
      <div className={styles.grid} style={position} data-earth-field-mode={view.mode}>
        {contract.tiles.flatMap((row, lane) => Array.from(row, (tile, x) => {
          const point = { x, lane: lane as EarthFieldLane };
          const here = x === view.x && lane === view.lane;
          const reachable = tile !== "#" && !contract.gates?.some(gate =>
            gate.at.x === x && gate.at.lane === lane && !view.completed.includes(gate.after));
          const target = goal?.at.x === x && goal.at.lane === lane;
          const exit = contract.exits.some(gate => gate.x === x && gate.lane === lane);
          const danger = !huntPending && reachable && earthFieldDangerAt(contract, view, point);
          const hunterContact = witness && witness.hunter.x === x && witness.hunter.lane === lane;
          const scanContact = reading && reading.at.x === x && reading.at.lane === lane;
          const quarryContact = witness?.quarry && witness.quarry.x === x && witness.quarry.lane === lane;
          return <div className={styles.tile} key={x + ":" + lane} aria-hidden
            style={{ gridRow: lane + 1, gridColumn: x + 1 }}
            data-blocked={!reachable} data-cover={tile === "+"} data-target={target} data-exit={exit} data-danger={danger}>
            {mask && lane === mask.lane && x === mask.x && <span title="Signal de biomasque">◎</span>}
            {target && <span title={goal.label}>{view.mode === "em" && (goal.id === "radios-a" || goal.id === "radios-b")
              ? <EarthSign id="voix" size={24} /> : "◆"}</span>}{exit && <span title="Dépôt">⌂</span>}{danger && <span title="Danger au prochain tour">!</span>}
            {scanContact && (reading.stored || view.mode === "analysis") && <span className={styles.scanContact} data-earth-contact-mark={reading.stored ?? "signal"}>
              {reading.stored ? <EarthTargetGlyph mark={reading.stored} size={32} /> : <span className={styles.unreadContact}>◇</span>}
            </span>}
            {hunterContact && <span className={styles.contact} data-field-contact="hunter" title="Thar-Kesh">T</span>}
            {quarryContact && <span className={styles.contact} data-field-contact="quarry" title="Proie"><EarthSign id="cible" size={20} /></span>}
            {here && <div className={styles.hunter} data-crouched={view.crouched}>
              <HomeworldModularHunter animated worldMorphology className={styles.hunterParts} appearance={appearance} morphId={appearance.bodyMorphId}
                dreadStyleId={appearance.dreadStyleId} showArmor armorId={loadout.armorId} hasWristblades={loadout.weaponIds.includes("wristblades")} />
            </div>}
          </div>;
        }))}
      </div>
    </div>
    <p className={styles.legend}>{view.mode === "em" && (goal?.id === "radios-a" || goal?.id === "radios-b") ? "Signal vocal" : "◆ Objectif"} · ⌂ Dépôt · ! Danger au prochain tour{witness && " · T Thar-Kesh · réticule rouge Proie"}</p>
    {mask && <p className={styles.legend}>◎ Signal de biomasque · {contract.lanes[mask.lane]}, case {mask.x + 1}.</p>}
    {nearMask && !blocked && !huntPending && <LastLooksPanel sector="earth" site={mask.site} />}
    <EarthTraceList contract={contract} view={view} blocked={blocked || huntPending}
      onClean={residue => send({ kind: "dissolve", residue })} />
    {witness && <p role="status" className={styles.legend}>{witness.cue}</p>}
    {huntPending && contract.hunt && view.hunt
      ? <EarthFieldHuntPanel hunt={contract.hunt} state={view.hunt} hasBiomask={appearance.biomaskId !== null} blocked={blocked} journal={journal}
          onGive={journal ? gift => onOrder({ kind: "field-gift", gift }) : undefined}
          onAction={action => send({ kind: "hunt-act", action })} onWithdraw={() => send({ kind: "withdraw" })} />
      : <>
        <div className={styles.actions}>
          {Object.entries(directions).map(([direction, label]) =>
            <button type="button" className="ghost-button" key={direction} data-earth-field-move={direction}
              disabled={blocked || !earthFieldMove(contract, view, direction as EarthFieldDirection)}
              onClick={() => send({ kind: "move", direction: direction as EarthFieldDirection })}>{label}</button>)}
          <button type="button" className="ghost-button" data-earth-field-wait disabled={blocked} onClick={() => send({ kind: "wait" })}>Attendre un tour</button>
          <button type="button" className="ghost-button" data-earth-field-crouch aria-pressed={view.crouched}
            disabled={blocked} onClick={() => send({ kind: "crouch" })}>{view.crouched ? "Se redresser" : "S’accroupir"}</button>
        </div>
        <div className={styles.actions} aria-label="Vision">
          {modeOptions.map(mode => <button type="button" className="ghost-button" key={mode} data-earth-field-visor={mode}
            disabled={blocked || view.mode === mode} aria-pressed={view.mode === mode}
            onClick={() => send({ kind: "mode", mode })}>{EARTH_FIELD_MODES[mode]}</button>)}
        </div>
        {view.mode === "analysis" && <EarthBiomaskAnalysis goal={goal} view={view} blocked={blocked}
          onScan={() => send({ kind: "scan-target" })} />}
        <section className={styles.objective} aria-label="Objectif de terrain" data-earth-field-goal={goal?.id}>
          <h3>{goal?.label ?? (contract.hunt?.duel?.surrenderRequired && view.hunt?.phase === "honored" ? "Ramener les caisses au dépôt"
            : view.hunt?.phase === "secured" || view.hunt?.phase === "honored" ? "Ramener la preuve au dépôt" : "Rejoindre un dépôt avec le relevé")}</h3>
          {congo && <EarthCongoVoiceBank ref={voiceBank} key={contract.id} view={view} blocked={blocked} canTransmit={imitates && !blocker}
            volume={voiceVolume} transmitButton={transmitButton} onTransmit={choice => send({ kind: "interact", choice })} />}
          {contract.id === "T-CT-19A" && goal?.choices?.some(choice => choice.id === "honorer") && <EarthGiftIndexV211 />}
          {(goal?.id === "marque" || goal?.id === "gravures") && goal.at.x === view.x && goal.at.lane === view.lane
            && <EarthAncientFind contractId={contract.id} />}
          {goal?.id === "patient" && <p><EarthSign id="patient" /> Feuillet du terminal ARGOS</p>}
          <p>{goal ? (blocker ?? "Le geste est disponible ici.") : "L’extraction scelle le rapport et ouvre les suites applicables."}</p>
          <div className={styles.actions}>
            {imitates ? null : goal?.choices ? goal.choices.map(choice =>
              <button type="button" className="alien-button" key={choice.id} data-earth-field-choice={choice.id} disabled={blocked || !!blocker}
                onClick={() => send({ kind: "interact", choice: choice.id })}>{choice.id === "honorer" && <EarthSign id="don" />} {choice.label}</button>)
              : goal && <button type="button" className="alien-button" data-earth-field-interact disabled={blocked || !!blocker}
                onClick={() => send({ kind: "interact" })}>{goal.action}</button>}
            {earthLundNotebookOffered(contract, view) && <button type="button" className="alien-button" data-earth-accept-notebook disabled={blocked}
              onClick={() => send({ kind: "accept-lund-notebook" })}>Accepter le carnet offert par Hanne Lund</button>}
            <button type="button" className="alien-button" data-earth-field-extract disabled={blocked || !earthFieldCanExtract(contract, view)}
              onClick={() => send({ kind: "extract" })}>Extraire et sceller le rapport</button>
            <button type="button" className="ghost-button" data-earth-field-withdraw disabled={blocked}
              onClick={() => send({ kind: "withdraw" })}>Se replier sans débrief</button>
          </div>
          {view.lastEvent && <p role="status">{view.lastEvent}</p>}
        </section>
      </>}
  </section>;
}
