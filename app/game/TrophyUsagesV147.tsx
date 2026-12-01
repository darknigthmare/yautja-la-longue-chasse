"use client";
/**
 * V147 — Trophées : usages, dans le mur des trophées existant.
 * Bilan (respect, effets portés, échanges, pistes) et commandes par trophée.
 * Chaque changement passe par `onApply`, branché sur l'écriture durable de la
 * campagne : rien n'est annoncé tant que la sauvegarde n'est pas confirmée.
 */
import ActionGlyphV200 from "./ActionGlyphV200";
import React, { useState } from "react";
import type { SaveGame, TrophyRecord } from "./types";
import {
  COMMUNITY_RESPECT_MAX_V147, MAX_WORN_TROPHIES_V147, REVELATION_LEADS_V147,
  TROPHY_DISPLAY_SITES_V147, TROPHY_DISPLAY_SITE_LABELS_V147, TROPHY_EXCHANGE_CLANS_V147,
  checkTrophyUsageV147, communityRespectV147, exchangeFavorsV147, openedRevelationLeadsV147,
  isPersonalShipTrophyDisplayV147,
  trophyUsageV147, wornTrophyEffectsV147,
  type TrophyAssignmentV147, type TrophyExchangeClanIdV147, type TrophyUsageActionV147, type TrophyUsageStationV147,
} from "./systems/trophyUsagesV147";
import { houseV149 } from "./systems/residenceV149";
import { mobilityTrophyHallOffer, mobilityTrophyHallSlots, TROPHY_HALL_REFIT_MARKS, type MobilityCommand } from "./systems/mobility/ledger";
import {
  trophyIntroductionChoices, trophyIntroductionMission, trophyIntroductionResidence,
  type TrophyIntroductionActionR2M038,
} from "./systems/trophyIntroductionR2M038";
import {
  DEFAULT_TROPHY_DISPLAY_PRESENTATION_V147, TROPHY_DISPLAY_MOUNTS_V147,
  isTrophyDisplayMountV147, sameTrophyDisplayPresentationV147, type TrophyDisplayMountV147,
} from "./systems/trophyDisplayPresentationV147";
import styles from "./TrophyUsagesV147.module.css";

export type TrophyUsageApplyV147 = (action: TrophyUsageActionV147, confirmation: string) => boolean;

export function TrophyUsageSummaryV147({ save }: { save: SaveGame }) {
  const respect = communityRespectV147(save);
  const worn = wornTrophyEffectsV147(save);
  const favors = exchangeFavorsV147(save);
  const exchanges = save.trophyUsagesV147?.exchanges ?? [];
  const leads = openedRevelationLeadsV147(save);
  const studied = Object.keys(save.trophyUsagesV147?.studies ?? {}).length;
  const introduction = save.trophyUsagesV147?.introduction;
  const origin = introduction?.stage === "complete" ? trophyIntroductionMission(introduction.missionId) : null;
  return (
    <section className={styles.summary} aria-label="Usages des trophées">
      {introduction?.stage === "complete" && origin && <div data-trophy-introduction-receipt>
        <h3>L’histoire dans le meuble</h3>
        <p>Provenance consignée · {origin.planetName} · {origin.title}</p>
        <p>Première installation · {introduction.place.site === "ship" ? "Salle des trophées du vaisseau"
          : houseV149(introduction.place.houseId)?.title}</p>
      </div>}
      <div>
        <h3>Prestige</h3>
        <p>
          Respect de la communauté : <strong>{respect.value}</strong> / {COMMUNITY_RESPECT_MAX_V147}
          {" "}({respect.displayedCount} exposé{respect.displayedCount > 1 ? "s" : ""})
        </p>
        <meter min={0} max={COMMUNITY_RESPECT_MAX_V147} value={respect.value} aria-label="Respect de la communauté" />
        <p className={styles.note}>
          {TROPHY_DISPLAY_SITES_V147.map(site => `${TROPHY_DISPLAY_SITE_LABELS_V147[site]} ${respect.bySite[site]}`).join(" · ")}
        </p>
      </div>
      <div>
        <h3>Porté</h3>
        <p>{worn.wornTrophyIds.length} / {MAX_WORN_TROPHIES_V147} sur l’armure · pression sur le moral des proies : {worn.moralePressure}</p>
        {worn.reactions.length > 0
          ? <ul>{worn.reactions.map(reaction => <li key={reaction.id}>{reaction.label}</li>)}</ul>
          : <p className={styles.note}>Aucune réaction de proie déclenchée par les trophées portés.</p>}
      </div>
      <div>
        <h3>Échange</h3>
        <p>{exchanges.length} trophée{exchanges.length > 1 ? "s" : ""} cédé{exchanges.length > 1 ? "s" : ""} · {favors.length} faveur{favors.length > 1 ? "s" : ""} due{favors.length > 1 ? "s" : ""}</p>
        {exchanges.length > 0 && (
          <ul className={styles.ledger}>
            {exchanges.slice(-5).reverse().map(entry => (
              <li key={entry.trophy.id}>
                {entry.trophy.targetName} → {TROPHY_EXCHANGE_CLANS_V147.find(clan => clan.id === entry.clanId)?.name ?? entry.clanId}
                {" "}({entry.received.kind === "favor" ? "faveur" : `${entry.received.units} matériaux`})
              </li>
            ))}
          </ul>
        )}
      </div>
      <div>
        <h3>Révélation</h3>
        <p>{studied} trophée{studied > 1 ? "s" : ""} étudié{studied > 1 ? "s" : ""} · {leads.length} piste{leads.length > 1 ? "s" : ""} ouverte{leads.length > 1 ? "s" : ""}</p>
        {leads.length > 0
          ? <ul>{leads.map(lead => <li key={lead.id}>{lead.id} · {lead.label}</li>)}</ul>
          : <p className={styles.note}>
            Registre : {REVELATION_LEADS_V147.length} pistes nommées par la bible, aucune encore reliée à un trophée.
          </p>}
      </div>
    </section>
  );
}

export function TrophyHallRefitPanel({ save, disabled, onRefit }: {
  save: SaveGame;
  disabled: boolean;
  onRefit: (command: Extract<MobilityCommand, { type: 'refit-trophy-hall' }>) => void;
}) {
  const offer = mobilityTrophyHallOffer(save);
  const refitted = Boolean(save.mobilityV1?.trophyHallRefit);
  return (
    <section className={styles.summary} aria-labelledby="trophy-hall-refit-title"
      data-trophy-hall-refit={refitted ? "installed" : offer.trophyId ? "available" : "locked"}>
      <div>
        <h3 id="trophy-hall-refit-title">Agrandissement de la Salle des trophées</h3>
        <p>{mobilityTrophyHallSlots(save.mobilityV1)} places d’exposition à bord.</p>
        {refitted ? <p>Les deux nouvelles alcôves sont installées. Ton porteur personnel est au hangar des Forges.</p> : <>
          <p>Ajoute deux places d’exposition et reçois un porteur personnel. {TROPHY_HALL_REFIT_MARKS} Marques.</p>
          {offer.reason && <p>{offer.reason}</p>}
          <button type="button" disabled={disabled || offer.trophyId === null} onClick={() => {
            if (offer.trophyId === null) return;
            onRefit({ type: "refit-trophy-hall", trophyId: offer.trophyId,
              expectedCost: TROPHY_HALL_REFIT_MARKS, ownerCreatedAt: save.createdAt,
              expectedRevision: save.mobilityV1?.revision ?? 0 });
          }}>Agrandir la salle · {TROPHY_HALL_REFIT_MARKS} Marques</button>
        </>}
      </div>
    </section>
  );
}

const MOUNT_LABELS: Record<TrophyDisplayMountV147, string> = {
  wall: "Fixation murale", pedestal: "Socle", cradle: "Berceau",
};
const DISPLAY_COLOR_ZONES = [
  { key: "patina", label: "Patine" },
  { key: "support", label: "Support" },
  { key: "lighting", label: "Éclairage" },
] as const;

function TrophyDisplayEditor({ save, trophy, assignment, disabled, station, onApply }: {
  save: SaveGame;
  trophy: TrophyRecord;
  assignment: Extract<TrophyAssignmentV147, { usage: "displayed" }> & { site: "ship" };
  disabled: boolean;
  station: TrophyUsageStationV147;
  onApply: TrophyUsageApplyV147;
}) {
  const saved = assignment.presentation ?? DEFAULT_TROPHY_DISPLAY_PRESENTATION_V147;
  const [edit, setEdit] = useState(() => ({ base: saved, draft: saved }));
  const draft = sameTrophyDisplayPresentationV147(edit.base, saved) ? edit.draft : saved;
  const setDraft = (next: typeof saved) => setEdit({ base: saved, draft: next });
  const action: TrophyUsageActionV147 = {
    kind: "style-display", trophyId: trophy.id, since: assignment.since, expected: saved, presentation: draft,
  };
  const canSave = checkTrophyUsageV147(save, action, station).ok;
  const isDefault = sameTrophyDisplayPresentationV147(draft, DEFAULT_TROPHY_DISPLAY_PRESENTATION_V147);
  return <fieldset disabled={disabled} className={styles.displayEditor} data-trophy-display-editor={trophy.id}>
    <legend>Présentation à bord</legend>
    <div className={styles.displayZones}>
      {DISPLAY_COLOR_ZONES.map(zone => <label key={zone.key}>
        {zone.label}
        <input type="color" value={draft[zone.key]} data-trophy-display-color={zone.key}
          onChange={event => setDraft({ ...draft, [zone.key]: event.currentTarget.value })} />
      </label>)}
      <label>Monture du support
        <select value={draft.mount} data-trophy-display-mount-choice onChange={event => {
          const mount = event.currentTarget.value;
          if (isTrophyDisplayMountV147(mount)) setDraft({ ...draft, mount });
        }}>
          {TROPHY_DISPLAY_MOUNTS_V147.map(mount => <option key={mount} value={mount}>{MOUNT_LABELS[mount]}</option>)}
        </select>
      </label>
    </div>
    <div className={styles.row}>
      <button type="button" disabled={!canSave} data-trophy-display-save
        onClick={() => onApply(action, "Présentation du trophée enregistrée.")}>Appliquer à l’alcôve</button>
      <button type="button" disabled={isDefault}
        onClick={() => setDraft({ ...DEFAULT_TROPHY_DISPLAY_PRESENTATION_V147 })}>Rétablir l’apparence d’origine</button>
    </div>
  </fieldset>;
}

const USAGE_LABELS = { reserve: "En réserve", displayed: "Exposé", worn: "Porté", traded: "Échangé" } as const;

function TrophyIntroductionControls({ save, trophy, disabled, station, onApply }: {
  save: SaveGame;
  trophy: TrophyRecord;
  disabled: boolean;
  station?: TrophyUsageStationV147;
  onApply: TrophyUsageApplyV147;
}) {
  const [feedback, setFeedback] = useState("");
  const intro = save.trophyUsagesV147?.introduction;
  if (intro?.stage === "complete" || (intro && intro.trophyId !== trophy.id)) return null;
  const origin = trophyIntroductionMission(trophy.missionId);
  if (!origin) return null;
  const residence = trophyIntroductionResidence(save.residenceV149);
  const button = (step: { step: "inspect" | "support" | "abandon" } |
      { step: "label"; missionId: TrophyRecord["missionId"] } | { step: "install"; site: "ship" | "home" },
    label: string, confirmation: string, key?: string) => {
    const action: TrophyIntroductionActionR2M038 = { kind: "introduce", trophyId: trophy.id, ...step };
    const check = checkTrophyUsageV147(save, action, station);
    return <button key={key} type="button" data-trophy-introduction-action={step.step}
      title={check.ok || step.step === "label" ? undefined : check.reason}
      disabled={disabled || (!check.ok && step.step !== "label")} onClick={() => {
        if (!check.ok) setFeedback(check.reason);
        else if (onApply(action, confirmation)) setFeedback("");
      }}>{label}</button>;
  };
  if (!intro) return button({ step: "inspect" }, "Inspecter la prise au berceau", "Prise inspectée. Règle le support à l’atelier.");
  return <section data-trophy-introduction={intro.stage} className={styles.controls} aria-label="L’histoire dans le meuble">
    <h4>L’histoire dans le meuble</h4>
    {intro.stage === "support" && <>
      <p>La condition de la prise figure sur sa fiche. Utilise le geste « Préparer » pour monter la prise, puis vérifie l’appui.</p>
      {button({ step: "support" }, "Vérifier le support", "Support vérifié. Rapproche la prise du rapport de chasse.")}
    </>}
    {intro.stage === "provenance" && <>
      <p>Rapport {origin.title} · {trophy.targetName} · {new Date(trophy.claimedAt).toLocaleDateString("fr-FR")}. Associe le monde à l’étiquette.</p>
      <div className={styles.row} aria-label="Monde de provenance">
        {trophyIntroductionChoices(trophy).map(mission => button({ step: "label", missionId: mission.id },
          mission.planetName, "Étiquette de provenance consignée.", mission.id))}
      </div>
    </>}
    {intro.stage === "mount" && <>
      <p>L’étiquette {origin.planetName} est prête. Choisis un seul meuble pour cet original.</p>
      <div className={styles.row}>
        {button({ step: "install", site: "ship" }, "Installer au vaisseau", "L’histoire dans le meuble · prise installée dans le vaisseau.")}
        {button({ step: "install", site: "home" }, residence ? "Installer · " + residence.title : "Installer dans la résidence",
          "L’histoire dans le meuble · prise installée dans la résidence.")}
      </div>
    </>}
    {feedback && <p role="status">{feedback}</p>}
    {button({ step: "abandon" }, "Rendre la prise à la réserve", "Parcours interrompu. La prise reste dans la collection.")}
  </section>;
}

export function TrophyUsageControlsV147({ save, trophy, disabled, station, onApply }: {
  save: SaveGame;
  trophy: TrophyRecord;
  disabled: boolean;
  station?: TrophyUsageStationV147;
  onApply: TrophyUsageApplyV147;
}) {
  const [clanId, setClanId] = useState<TrophyExchangeClanIdV147>(TROPHY_EXCHANGE_CLANS_V147[0].id);
  const [receive, setReceive] = useState<"favor" | "materials">("favor");
  const [confirming, setConfirming] = useState(false);
  const usage = trophyUsageV147(save, trophy.id) ?? "reserve";
  const assignment = save.trophyUsagesV147?.assignments[trophy.id];
  const study = save.trophyUsagesV147?.studies[trophy.id];
  const run = (action: TrophyUsageActionV147, confirmation: string) => {
    if (onApply(action, confirmation)) setConfirming(false);
  };
  const button = (action: TrophyUsageActionV147, label: string, confirmation: string) => {
    const check = checkTrophyUsageV147(save, action, station);
    return (
      <button type="button" disabled={disabled || !check.ok} title={check.ok ? undefined : check.reason}
        onClick={() => run(action, confirmation)}>{label}</button>
    );
  };
  const exchange: TrophyUsageActionV147 = { kind: "exchange", trophyId: trophy.id, clanId, receive };
  const exchangeCheck = checkTrophyUsageV147(save, exchange);
  const clanName = TROPHY_EXCHANGE_CLANS_V147.find(clan => clan.id === clanId)?.name ?? clanId;
  return (
    <div className={styles.controls} aria-label={`Usage de ${trophy.targetName}`}>
      <p className={styles.state}>
        Usage : <strong>{USAGE_LABELS[usage]}</strong>
        {assignment?.usage === "displayed" ? ` · ${TROPHY_DISPLAY_SITE_LABELS_V147[assignment.site]}` : ""}
        {study ? ` · étudié${study.leadIds.length ? ` (${study.leadIds.join(", ")})` : ", aucune piste"}` : ""}
      </p>
      <TrophyIntroductionControls save={save} trophy={trophy} disabled={disabled} station={station} onApply={onApply} />
      {station?.atPersonalTrophyHall && station.personalShipDisplayVisible && isPersonalShipTrophyDisplayV147(assignment) &&
        <TrophyDisplayEditor key={assignment.since} save={save} trophy={trophy} disabled={disabled}
          station={station} assignment={assignment} onApply={onApply} />}
      <div className={styles.row}>
        {TROPHY_DISPLAY_SITES_V147.map(site => (
          <React.Fragment key={site}>
            {button({ kind: "display", trophyId: trophy.id, site },
              `Exposer · ${TROPHY_DISPLAY_SITE_LABELS_V147[site]}`,
              `Trophée exposé (${TROPHY_DISPLAY_SITE_LABELS_V147[site]}).`)}
          </React.Fragment>
        ))}
        {button({ kind: "wear", trophyId: trophy.id }, "Porter", "Trophée porté sur l’armure.")}
        {button({ kind: "store", trophyId: trophy.id }, "Ranger", "Trophée rangé en réserve.")}
        {button({ kind: "study", trophyId: trophy.id }, "Étudier", "Étude enregistrée à l’atelier.")}
      </div>
      <div className={styles.row}>
        <label>
          Clan
          <select value={clanId} disabled={disabled} onChange={(event: React.ChangeEvent<HTMLSelectElement>) => { setClanId(event.target.value as TrophyExchangeClanIdV147); setConfirming(false); }}>
            {TROPHY_EXCHANGE_CLANS_V147.map(clan => <option key={clan.id} value={clan.id}>{clan.name}</option>)}
          </select>
        </label>
        <label>
          Contre
          <select value={receive} disabled={disabled} onChange={(event: React.ChangeEvent<HTMLSelectElement>) => { setReceive(event.target.value as "favor" | "materials"); setConfirming(false); }}>
            <option value="favor">une faveur</option>
            <option value="materials">des matériaux</option>
          </select>
        </label>
        {confirming ? (
          <>
            <button type="button" className={styles.danger} disabled={disabled || !exchangeCheck.ok}
              onClick={() => run(exchange, `Trophée cédé à ${clanName}.`)}>
              <ActionGlyphV200 action="offrir" />Confirmer : l’original quitte la collection
            </button>
            <button type="button" onClick={() => setConfirming(false)}>Annuler</button>
          </>
        ) : (
          <button type="button" disabled={disabled || !exchangeCheck.ok}
            title={exchangeCheck.ok ? undefined : exchangeCheck.reason}
            onClick={() => setConfirming(true)}><ActionGlyphV200 action="echanger" />Échanger…</button>
        )}
      </div>
    </div>
  );
}
