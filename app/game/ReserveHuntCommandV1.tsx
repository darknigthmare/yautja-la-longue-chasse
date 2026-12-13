"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import type { SaveGame } from "./types";
import { ARMOR_BY_ID, GEAR_BY_ID, WEAPON_BY_ID } from "./data";
import ClanWarCommandOverlay from "./ClanWarCommandOverlay";
import HunterRigPreview from "./HunterRigPreview";
import { playerProstheticsVisualV1 } from "./playerProstheticsVisualV1";
import ReserveHuntEquipmentManifestV1 from "./ReserveHuntEquipmentManifestV1";
import ReserveHuntActorArtV5 from "./ReserveHuntActorArtV5";
import { reserveIslesNativeArtFallbackV9 } from "./systems/reserveIslesNativeArtV9";
import { useMenuGamepad } from "./useMenuGamepad";
import { HUNT_GAMEPAD_LABELS_V112, normalizeHuntAccessibilityV112 } from "./systems/huntAccessibilityV112";
import {
  getReserveHuntView, type ReserveHuntCommandV1 as ReserveCommand, type ReserveHuntContextV1,
  type ReserveHuntDraftV1,
} from "./systems/reserveHuntV1";
import {
  RESERVE_HUNT_MAX_PREY_V1, RESERVE_TRANSPORT_LABELS_V1, reserveWorldV1, reservePreyV1, reservePreyLabelV1, type ReserveArtV1, type ReserveSpeciesV1,
} from "./systems/reserveHuntCatalogueV1";
import ReserveHuntTerrainMapV2 from "./ReserveHuntTerrainMapV2";
import ReserveHuntIntakePanelV1, { type ReserveHuntCommandResponseV1 } from "./ReserveHuntIntakePanelV1";
import { reserveHuntWorldV2 } from "./systems/reserveHuntWorldsV2";
import { reserveHuntPlayerPresentationV1, reserveHuntAcolytePresentationV1, reserveHuntAcolytePreparationV7, reserveHuntEquipmentReadoutV1 } from "./systems/reserveHuntPresentationV1";
import { reserveHuntSupportArtV7 } from "./systems/reserveHuntSupportArtV7";
import { reserveExpanseIdV3, reserveOriginalIdV3 } from "./systems/reserveHuntExpanseV3";
import { shipProfileAssetPath, shipForId } from "./shipCatalogue";
import { reserveHuntSupportReturnReadoutV1 } from "./systems/reserveHuntReturnReadoutV1";
import type { ExpeditionMemberId } from "./systems/planetInsertion";
import styles from "./ReserveHuntCommandV1.module.css";
import { reserveArtNativeFrameStyleV1 } from './reserveArtFrameV1';

const STEPS = [
  { id: "world", label: "Monde", title: "Choisis le terrain de chasse", description: "Des pistes ouvertes, des passages verticaux et des zones d’affrontement. Chaque réserve possède ses propres itinéraires." },
  { id: "stasis", label: "Stase", title: "Désigne les proies", description: "Déploie tes captifs en stase ou prépare la capture d’une proie locale. Leur identité et leur sort suivent chaque chasse." },
  { id: "squad", label: "Escouade", title: "Compose le groupe de chasse", description: "Engage tes acolytes disponibles, un chien et une monture. Chaque présence occupe une place dans le transport." },
  { id: "equipment", label: "Équipement", title: "Définis les moyens de la traque", description: "Ton armement et celui des proies se préparent séparément. Ton choix s’applique réellement au terrain." },
  { id: "insertion", label: "Insertion", title: "Prépare le largage", description: "Choisis le secteur, l’avance des proies et le règlement de cette chasse. Le transport respecte le gabarit de chacun." },
  { id: "briefing", label: "Briefing", title: "Vérifie le manifeste", description: "Dernier contrôle avant le départ. Les caissons, les effectifs et le coût seront engagés ensemble." },
] as const;
type StepId = typeof STEPS[number]["id"];
type SpeciesFilter = "all" | ReserveSpeciesV1;
type View = ReturnType<typeof getReserveHuntView>;
type CrewRow = View["allies"][number] | View["hounds"][number] | View["mounts"][number];
type ConsoleIntent = { type: "configure"; draft: ReserveHuntDraftV1 } | { type: "buy"; offerId: string } | { type: "admit-capture"; captureId: string; expectedSourceRevision: number } | { type: "launch"; layout: "hybrid-v2"; encounterRules: "tactics-v1"; terrainRules: "habitat-v4"; rescueRules: "support-rescue-v1"; medicalRules: "recovery-v1"; deploymentRules: "airdrop-v1"; presentationRules: "loadout-v1"; mobilityRules: "native-v1" } | { type: "archive" } | { type: "restock" };
const SPECIES_LABELS: Record<ReserveSpeciesV1, string> = { human: "Humain", alien: "Extraterrestre", yautja: "Yautja ennemi", synthetic: "Synthétique", flora: "Flore offensive" };
const BIOME_LABELS = { jungle: "Jungle", desert: "Canyons arides", ice: "Monde glaciaire" };
const EQUIPMENT = [
  { id: "standard", name: "Arsenal équipé", icon: "mask", text: "Emporte l’armure et les armes de ta configuration actuelle. Le camouflage reste disponible." },
  { id: "blades", name: "Lames seules", icon: "blades", text: "Approche au contact avec les lames, sans armure, biomask ni gantelet. Aucun tir à distance ni camouflage." },
  { id: "unarmed", name: "Mains nues", icon: "hand", text: "Sans armes, armure, biomask ni gantelet. Immobilisation au contact uniquement ; la capture reste possible, sans camouflage." },
] as const;
const DOCTRINES = [
  { id: "clan", name: "Règlement du clan", text: "Proies capables de se défendre. Le bilan relève les atteintes au règlement de cette chasse." },
  { id: "war", name: "Chasse de guerre", text: "Adversaires déclarés, y compris les Yautja ennemis inscrits au contrat. Le conflit reste explicite." },
  { id: "rogue", name: "Chasse sans restriction", text: "Une pratique de clan dissident. Les conséquences annoncées au manifeste restent applicables." },
] as const;
const STATUS_LABELS: Record<string, string> = { stasis: "En stase", deployed: "Déployé", dead: "Mort", escaped: "Évadé" };
const format = (n: number) => n.toLocaleString("fr-FR");

function ConsoleSigil({ className }: { className?: string }) {
  return <svg className={className} viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7">
    <path d="M12 12 32 3l20 9v20L32 60 12 32Z" /><path d="m21 18 11-5 11 5v13L32 47 21 31Z" />
    <path d="m15 15 13 14-9 5m30-19L36 29l9 5M32 17v18m-5-7 5 7 5-7" />
  </svg>;
}
function Icon({ kind, className }: { kind: string; className?: string }) {
  return <svg className={className} viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
    {kind === "stasis" ? <><path d="m10 3-4 5v18l4 4h12l4-4V8l-4-5Z" /><path d="M11 8h10v16H11Zm-5 8h5m10 0h5M13 3v5m6-5v5M13 24v6m6-6v6" /><path d="M13 13h6m-6 4h6m-5 4h4" /></>
      : kind === "blades" ? <><path d="M9 29 5 23 18 5l-6 21Zm7-3L26 3l-5 24-5 3ZM6 23l15 4" /></>
      : kind === "hand" ? <><path d="m8 17-3-4c-2-2-4 0-3 2l6 10c2 4 13 5 17 0l3-6V7c0-3-4-3-4 0v8-11c0-3-4-3-4 0v10V3c0-3-4-3-4 0v11-8c0-3-4-3-4 0v13" /></>
      : kind === "transport" ? <><path d="M3 13Q16-5 29 13ZM3 13l10 13m16-13L19 26M10 13l4 13m8-13-4 13M12 26h8v4h-8Z" /></>
      : kind === "lock" ? <><rect x="6" y="14" width="20" height="16" rx="1" /><path d="M10 14V8a6 6 0 0 1 12 0v6m-6 6v5" /></>
      : kind === "arrow" ? <path d="M26 16H6m7-7-7 7 7 7" />
      : <><path d="M8 3h16l4 7-3 13-9 7-9-7L4 10Z" /><path d="m7 11 6 3-1 5-5-2m18-6-6 3 1 5 5-2M13 25l3-3 3 3M16 8v7" /></>}
  </svg>;
}
/** Atlas crops keep native frame proportions. Whole sheets are never shown as portraits. */
function NativePortrait({ art, name, pose = 'idle' }: { art?: ReserveArtV1; name: string; pose?: 'idle' | 'stasis' | 'dead' }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  if (!art || failedSrc === art.src) return <span className={styles.portrait} aria-hidden="true"><ConsoleSigil /></span>;
  if (reserveIslesNativeArtFallbackV9(art)) return <span className={styles.portrait}>
    <ReserveHuntActorArtV5 art={art} pose={pose} facing={1} tick={0} portrait view="quarter"
      label={name} width={135} maxHeight={155} />
  </span>;
  const nativeStyle = reserveArtNativeFrameStyleV1(art, 256, 192);
  if (nativeStyle) return <span className={styles.portrait}><span role="img" aria-label={name} style={{ ...nativeStyle, display: 'block', margin: 'auto' }} /></span>;
  const columns = Math.max(1, art.columns ?? 1), rows = Math.max(1, art.rows ?? 1), frame = art.frame ?? 0;
  return <span className={styles.portrait}>
    <Image unoptimized src={art.src} alt={name} width={columns * 256} height={rows * 192}
      className={art.kind === "sheet" ? styles.portraitSheet : styles.portraitImage}
      style={art.kind === "sheet" ? { width: `${columns * 100}%`, height: "auto", left: `${-(frame % columns) * 100}%`, top: `${-Math.floor(frame / columns) * 100}%` } : undefined}
      loading="lazy" decoding="async" onError={() => setFailedSrc(art.src)} />
  </span>;
}
/** Nearby cards alone mount the full modular rig and decode its textures. */
function AcolytePreparationPortraitV7({ save, row }: { save: SaveGame; row: CrewRow }) {
  const host = useRef<HTMLSpanElement>(null), [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!host.current) return;
    if (typeof IntersectionObserver === "undefined") {
      const frame = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(frame);
    }
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { rootMargin: "160px" });
    observer.observe(host.current);
    return () => observer.disconnect();
  }, []);
  const member = visible ? reserveHuntAcolytePreparationV7(save, row.id as ExpeditionMemberId, row.name) : null;
  return <span ref={host} className={styles.portrait} data-reserve-preparation-acolyte-rig={row.id}>
    {member && <HunterRigPreview appearance={member.appearance} armorId={member.loadout.armorId} weaponIds={member.loadout.weaponIds}
      gearIds={member.loadout.gearIds} size={78} framing="contain" facing={1} pose="idle" phase={0} speed={0} bladesExtended={false} aiming={false}
      label={`${row.name} · tenue de préparation`} />}
  </span>;
}
function CrewGroup({ label, rows, onToggle, disabled, empty, limit, renderPortrait }: {
  label: string; rows: readonly CrewRow[]; onToggle: (id: string) => void; disabled: boolean; empty: string; limit?: number;
  renderPortrait?: (row: CrewRow) => ReactNode;
}) {
  return <section>
    <h3 className={styles.groupHeading}>{label}<span>{rows.filter(row => row.selected).length} engagé(s)</span></h3>
    {!rows.length ? <p className={styles.note}>{empty}</p> : <div className={styles.crewList}>
      {rows.map(row => <article key={row.id} className={styles.crew} data-selected={row.selected}>
        {renderPortrait ? renderPortrait(row) : <NativePortrait art={row.art} name={row.name} />}
        <div className={styles.crewDetails}><strong>{row.name}</strong><p>{row.role} · {RESERVE_TRANSPORT_LABELS_V1[row.transport]}</p>
          {row.reason && <p className={styles.warning}>{row.reason}</p>}
        </div>
        <button type="button" aria-pressed={row.selected} disabled={disabled || !row.available && !row.selected || !row.selected && limit !== undefined && rows.filter(item => item.selected).length >= limit}
          onClick={() => onToggle(row.id)}>{row.selected ? "Retirer" : "Embarquer"}</button>
      </article>)}
    </div>}
  </section>;
}
function HuntDebrief({ save, view, onArchive, temporary }: { save: SaveGame; view: View; onArchive: () => void; temporary: boolean }) {
  const field = view.state.active;
  const report = field && view.state.history.find(entry => entry.runId === field.runId);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: 'start' });
  }, [field?.runId]);
  if (!field || !report) return <p className={styles.warning} role="alert">Le bilan de cette chasse est indisponible. Le manifeste engagé reste conservé.</p>;
  const worn = reserveHuntPlayerPresentationV1(field, save), kit = reserveHuntEquipmentReadoutV1(field, worn.appearance);
  const clinical = playerProstheticsVisualV1(save.prostheticsV1, save.createdAt);
  return <section className={styles.debrief} aria-label="Bilan individuel de la chasse" data-reserve-hunt-debrief={field.runId}
    data-reserve-debrief-presentation={field.presentationV1 ? "loadout-v1" : "legacy"}>
    <div className={styles.debriefHeading}><div><p className={styles.eyebrow}>TRANSMISSION DE RETOUR · BILAN CONFIRMÉ</p><h2 ref={heading} tabIndex={-1}>{report.outcome === 'returned' ? 'Le sort de chaque individu.' : 'La chasse s’est interrompue.'}</h2><p>{temporary ? 'Le registre temporaire conserve ces résultats jusqu’à la fin de cet essai.' : 'Le registre de campagne conserve les résultats ci-dessous.'} L’archivage ouvre la préparation suivante.</p></div><span className={styles.badge} data-tone={report.outcome === 'returned' ? undefined : 'red'}>{report.outcome === 'returned' ? 'Retour au vaisseau' : 'Chasseur neutralisé'}</span></div>
    <dl className={styles.debriefMetrics}>
      <div><dt>Proies en stase</dt><dd>{report.capturedIds.length}</dd></div><div><dt>Morts</dt><dd>{report.killedIds.length}</dd></div><div><dt>Évasions</dt><dd>{report.escapedIds.length}</dd></div><div><dt>Marques engagées</dt><dd>{format(report.cost)}</dd></div>
    </dl>
    <div className={styles.debriefLoadout}>
      <section className={styles.debriefPlayer} aria-label="Chasseur au retour" data-reserve-debrief-player>
        <div className={styles.debriefPlayerPortrait}><HunterRigPreview appearance={worn.appearance} prostheticsVisualV1={clinical} armorId={field.loadout.armorId}
          weaponIds={kit.weaponIds} gearIds={kit.gearIds} size={142} facing={1} pose="idle" phase={0} speed={0}
          showArmor={kit.standard} showGauntlet={kit.standard} maskWorn={kit.maskWorn} bladesExtended={false} aiming={false}
          gauntletVariantId={worn.gauntletVariantId} heavyWearV146={kit.standard ? worn.heavyWear : undefined}
          label={`${worn.name} · ${field.presentationV1 ? "tenue du départ" : "tenue du chasseur"}`} /></div>
        <div><p className={styles.eyebrow}>CHASSEUR AU RETOUR</p><h3>{worn.name}</h3>
          <strong>{report.outcome === "returned" ? "De retour au vaisseau" : field.recoveryV1 ? "Récupéré après neutralisation" : "Chasseur neutralisé"}</strong>
          <p>{worn.outfitName ? `${worn.outfitName} · ` : ""}{field.presentationV1 ? "Tenue et paquetage engagés au départ." : "Paquetage engagé pour cette sortie."}</p>
        </div>
      </section>
      <ReserveHuntEquipmentManifestV1 field={field} appearance={worn.appearance} />
    </div>
    <div className={styles.debriefRecords}>
      <section><h3 className={styles.groupHeading}>Registre des proies</h3><ul className={styles.resultList}>
        {field.prey.map(prey => {
          const definition = reservePreyV1(prey.definitionId);
          const name = reservePreyLabelV1(prey.definitionId, prey.id);
          const outcome = report.capturedIds.includes(prey.id) ? 'captured' : report.killedIds.includes(prey.id) ? 'dead' : report.escapedIds.includes(prey.id) ? 'escaped' : 'undeployed';
          return <li key={prey.id} data-outcome={outcome}><NativePortrait art={definition?.art} name={name} pose={outcome === 'captured' ? 'stasis' : outcome === 'dead' ? 'dead' : 'idle'} /><div><strong>{name}</strong><small>{prey.source === 'wild' ? 'Faune locale' : 'Individu déployé depuis la stase'}{definition ? ` · ${SPECIES_LABELS[definition.species]}` : ''}</small></div><span>{outcome === 'captured' ? 'Capturé · en stase' : outcome === 'dead' ? 'Mort' : outcome === 'escaped' ? 'Évadé' : 'Caisson non déployé'}</span></li>;
        })}
      </ul></section>
      <section><h3 className={styles.groupHeading}>Retour du groupe</h3>{field.supports.length ? <ul className={styles.resultList}>
        {field.supports.map(actor => {
          const rows = actor.kind === "acolyte" ? view.allies : actor.kind === "hound" ? view.hounds : view.mounts;
          const row = rows.find(entry => entry.id === actor.id);
          const result = reserveHuntSupportReturnReadoutV1(field, report, actor);
          const member = actor.kind === "acolyte" ? reserveHuntAcolytePresentationV1(field, actor.id as ExpeditionMemberId) : null;
          return <li key={actor.id} data-outcome={result.outcome === "missing" ? "escaped" : result.injured ? "injured" : result.outcome === "undeployed" ? "undeployed" : "returned"}
            data-reserve-debrief-support-id={actor.id} data-return-outcome={result.outcome} data-recovering={result.recovering}>
            {member ? <span className={`${styles.portrait} ${styles.debriefAcolytePortrait}`} data-reserve-debrief-acolyte-rig={actor.id}>
              <HunterRigPreview appearance={member.appearance} armorId={member.loadout.armorId} weaponIds={member.loadout.weaponIds}
                gearIds={member.loadout.gearIds} size={78} facing={1} pose="idle" phase={0} speed={0} bladesExtended={false} aiming={false}
                label={`${actor.name} · ${field.presentationV1 ? "tenue du départ" : "tenue de l’acolyte"}`} />
            </span> : <NativePortrait art={row?.art ?? reserveHuntSupportArtV7(actor, save) ?? undefined} name={actor.name} />}
            <div><strong>{actor.name}</strong><small>{actor.kind === "acolyte" ? "Acolyte" : actor.kind === "hound" ? "Chien de chasse" : "Monture"}{result.injured && result.outcome === "missing" ? " · blessé" : ""}</small>
              {result.detail && <p className={styles.debriefSupportDetail}>{result.detail}</p>}</div><span>{result.label}</span>
          </li>;
        })}
      </ul> : <p className={styles.note}>Chasse en solitaire : aucun allié engagé.</p>}
      <p className={report.honorIncidents ? styles.warning : styles.note}>{report.honorIncidents ? `${report.honorIncidents} incident(s) au règlement relevé(s) pendant la traque.` : 'Aucun incident au règlement relevé pendant la traque.'}</p></section>
    </div>
    {field.recoveryV1 && report.outcome === 'incapacitated' && <p className={styles.warning} data-reserve-medical-return="torso">
      {temporary ? 'Un traumatisme du tronc a été consigné dans cet essai. Recommencer réinitialise aussi ce dossier médical.' : 'Un traumatisme du tronc a été consigné. Archive ce bilan, puis rejoins l’infirmerie du vaisseau ou la Maison des soins pour une récupération gratuite.'}
      {view.medical.movementPenaltyPercent ? ` La gêne de marche reste limitée à ${view.medical.movementPenaltyPercent} %.` : ' La récupération assistée conserve toute ta mobilité.'}
    </p>}
    <div className={styles.debriefFooter}><p>Les marques ont été engagées au départ. {temporary ? 'Les pertes, captures et blessures restent uniquement dans cet essai.' : 'Les pertes, captures et blessures sont déjà inscrites dans cette campagne.'}</p><button className={styles.primary} type="button" onClick={onArchive}>Archiver et préparer la prochaine chasse</button></div>
  </section>;
}

/** Preparation is rendered from the campaign owner. Commands never claim success
 * until the parent acknowledges its real persistence; local state is UI-only. */
export default function ReserveHuntCommandV1({ save, context, onCommand, onClose, onLegacy, onCaptureExpedition, fieldSlot, blocked = false, temporary = false }: {
  save: SaveGame;
  context?: ReserveHuntContextV1;
  onCommand: (command: ReserveCommand) => ReserveHuntCommandResponseV1;
  onClose: () => void;
  onLegacy?: () => void;
  onCaptureExpedition?: () => void;
  fieldSlot?: ReactNode;
  blocked?: boolean;
  /** Developer owner acknowledges memory updates; no campaign persistence is claimed. */
  temporary?: boolean;
}) {
  const root = useRef<HTMLElement>(null);
  const sectionHeading = useRef<HTMLHeadingElement>(null);
  const sequence = useRef(0);
  const titleId = useId(), sectionId = useId(), searchId = useId(), advanceId = useId(), dropId = useId();
  const [step, setStep] = useState<StepId>("world");
  const [filter, setFilter] = useState<SpeciesFilter>("all");
  const [query, setQuery] = useState("");
  const [market, setMarket] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; message: string } | null>(null);
  const [pendingCommand, setPendingCommand] = useState<ReserveCommand | null>(null);
  const pendingCommandRef = useRef<ReserveCommand | null>(null), retryButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!pendingCommand) return;
    retryButton.current?.focus({ preventScroll: true });
    retryButton.current?.scrollIntoView({ block: "nearest" });
  }, [pendingCommand]);
  const view = getReserveHuntView(save, context), draft = view.state.draft;
  const world = reserveWorldV1(draft.worldId) ?? view.worlds[0];
  const territory = reserveHuntWorldV2(world.id)!;
  const drop = territory.dropZones.find(zone => zone.id === draft.dropZoneId) ?? territory.dropZones[0];
  const stage = STEPS.find(candidate => candidate.id === step)!;
  const stageIndex = STEPS.findIndex(candidate => candidate.id === step);
  const active = view.phase !== "planning";
  const terrainActive = view.phase === "field" && Boolean(save.reserveHuntV1?.active?.hybrid) && Boolean(fieldSlot);
  const locked = Boolean(view.accessReason) && !active;
  const selectedPrey = view.captives.filter(prey => draft.preyIds.includes(prey.id));
  const wild = draft.source === "wild";
  const plannedPrey = wild ? [view.nativePrey] : selectedPrey;
  const selectedCrew = [...view.allies, ...view.hounds, ...view.mounts].filter(row => row.selected);
  const currentEquipment = EQUIPMENT.find(item => item.id === draft.equipment)!;
  const currentDoctrine = DOCTRINES.find(item => item.id === draft.doctrine)!;
  const fold = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("fr");
  const matches = (entry: { name: string; species: ReserveSpeciesV1; description: string }) =>
    (filter === "all" || entry.species === filter) && fold(`${entry.name} ${entry.description}`).includes(fold(query.trim()));
  const owned = view.captives.filter(matches), offers = view.offers.filter(matches);

  const navigate = (next: StepId) => {
    if (pendingCommandRef.current) return;
    setStep(next); setConfirm(false);
    requestAnimationFrame(() => { sectionHeading.current?.focus({ preventScroll: true }); sectionHeading.current?.scrollIntoView({ block: "nearest" }); });
  };
  const close = () => { if (pendingCommandRef.current) return; if (confirm) setConfirm(false); else onClose(); };
  const menuButtons = normalizeHuntAccessibilityV112(save.settings.huntAccessibility).gamepadButtons;
  useMenuGamepad(root, !blocked && (!active || view.phase === "debrief"), `${save.createdAt}:${active ? view.phase : step}:${market}:${Boolean(pendingCommand)}`, close,
    { confirmButton: menuButtons.jump, backButton: menuButtons.interact });
  const dispatch = (command: ReserveCommand): ReserveHuntCommandResponseV1 => {
    const result = onCommand(command);
    setNotice(result);
    const pending = !result.ok && (result.retryable || pendingCommandRef.current) ? command : null;
    pendingCommandRef.current = pending;
    setPendingCommand(pending);
    if (result.ok && (command.type === "launch" || command.type === "archive")) setConfirm(false);
    return result;
  };
  const submit = (intent: ConsoleIntent) => {
    if (blocked || pendingCommandRef.current) return { ok: false, message: "La préparation est suspendue. Confirme d’abord l’ordre en attente." };
    const id = `${view.state.revision}:${++sequence.current}`;
    return dispatch({ ...intent, ownerCreatedAt: save.createdAt, expectedRevision: view.state.revision, commandId: `reserve-ui:${id}` });
  };
  const configure = (patch: Partial<ReserveHuntDraftV1>) => submit({ type: "configure", draft: { ...draft, ...patch } });
  const togglePrey = (id: string) => configure({ preyIds: draft.preyIds.includes(id) ? draft.preyIds.filter(value => value !== id) : [...draft.preyIds, id] });
  const handleKey = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== "Escape" || event.defaultPrevented || active || event.target instanceof HTMLElement && event.target.closest("dialog")) return;
    event.preventDefault(); event.stopPropagation(); close();
  };
  const ready = view.launchIssues.length === 0 && !locked && view.medical.available;
  const durable = Boolean(save.reserveHuntV1);
  const header = <>
    <div className={styles.topline}>
      <div className={styles.identity}><ConsoleSigil className={styles.sigil} /><span>LA LONGUE CHASSE / PUPITRE DU CLAN</span></div>
      <div className={styles.network}><i className={styles.light} /><span>{active ? "Liaison de terrain" : "Liaison orbitale"}</span><button type="button" className={styles.back} onClick={close}><span aria-hidden="true">←</span> Retour</button></div>
    </div>
    <header className={styles.masthead}>
      <div><p className={styles.eyebrow}>{view.phase === 'field' ? 'MONDES RÉSERVE · CHASSE EN COURS' : view.phase === 'debrief' ? 'MONDES RÉSERVE · RAPPORT DE CHASSE' : 'MONDES RÉSERVE · PRÉPARATION DE CHASSE'}</p><h1 id={titleId} className={styles.title}>Réserve <span>/</span> {world.name}</h1>
        <p className={styles.subtitle}>{active ? "Manifeste engagé. La chasse et le retour décident du sort de chaque individu." : "Choisis les proies. Prépare ton groupe. Donne le signal."}</p></div>
      <div className={styles.hunterStamp}><strong>{save.profile.hunterName}</strong><small>{format(save.profile.clanMarks)} marques de clan</small></div>
    </header>
  </>;

  return <section ref={root} className={styles.console} inert={blocked} aria-labelledby={titleId} data-reserve-command-v1={view.phase} data-reserve-console-version="3"
    data-reserve-command-revision={view.state.revision} data-reserve-terrain-active={terrainActive} onKeyDown={handleKey}>
    <div className={styles.commandBody} inert={Boolean(pendingCommand)}>
    {terrainActive ? <h1 id={titleId} className={styles.srOnly}>Réserve · {world.name}</h1> : header}
    {!active && onCaptureExpedition && <div className={styles.actions}><button type="button" disabled={locked || blocked} onClick={onCaptureExpedition}>Partir capturer une proie</button></div>}
    {locked ? <div className={styles.locked}>
      <div className={styles.lockedArt}><Icon kind="lock" /></div><div><p className={styles.eyebrow}>DROIT D’INTENDANCE</p><h2>Une réserve se mérite.</h2>
        <p>{view.accessReason}</p><ul><li>Reconnaissance Elite de la campagne.</li><li>Coordonnées de réserve acquises selon ton parcours.</li><li>Vaisseau personnel disponible pour le déploiement.</li></ul>
        <p>Les expéditions déjà accessibles gardent leur propre point de reprise.</p><div className={styles.actions}>{onLegacy && <button type="button" onClick={onLegacy}>Expéditions de réserve</button>}<button type="button" onClick={onClose}>Revenir au vaisseau</button></div>
      </div>
    </div> : active ? <div className={styles.fieldSlot}>
      {fieldSlot ?? <p className={styles.warning}>La liaison de terrain se prépare. Le manifeste engagé reste enregistré.</p>}
      {view.phase === "debrief" && <HuntDebrief save={save} view={view} temporary={temporary} onArchive={() => { if (submit({ type: "archive" }).ok) navigate("stasis"); }} />}
    </div> : <>
      <nav className={styles.stepper} aria-label="Étapes de préparation">
        {STEPS.map((item, index) => <button key={item.id} type="button" aria-current={step === item.id ? "step" : undefined}
          aria-controls={sectionId} onClick={() => navigate(item.id)}><span className={styles.stepNumber}>0{index + 1}</span><span>{item.label}</span></button>)}
      </nav>
      <div className={styles.layout}>
        <div className={styles.workspace} id={sectionId}>
          <div className={styles.sectionTitle}><div><p className={styles.eyebrow}>ÉTAPE 0{stageIndex + 1} / 06</p><h2 ref={sectionHeading} tabIndex={-1}>{stage.title}</h2><p>{stage.description}</p></div>
            {step === "stasis" && <button className={styles.toolbarButton} type="button" onClick={() => setMarket(value => !value)}>{market ? "← Soute de stase" : "Marché des caissons →"}</button>}
          </div>

          {step === "world" && <div className={styles.worldLayout}>
            <div className={styles.worldList} role="group" aria-label="Réserves disponibles">
              {view.worlds.map((entry, index) => <button key={entry.id} type="button" className={styles.worldCard} data-selected={reserveOriginalIdV3(draft.worldId) === reserveOriginalIdV3(entry.id)} aria-pressed={reserveOriginalIdV3(draft.worldId) === reserveOriginalIdV3(entry.id)}
                onClick={() => configure({ worldId: entry.id, dropZoneId: entry.dropZones[0].id })}>
                <Image unoptimized className={styles.worldBackdrop} src={entry.background} alt="" width={800} height={450} />
                <span className={styles.worldIndex}>TERRITOIRE 0{index + 1}<span aria-hidden="true"> ⌬</span></span><strong>{entry.name}</strong><small>{BIOME_LABELS[entry.biome]}</small><span className={styles.worldExtent}>Sept grands secteurs · accès reliés</span>
              </button>)}
            </div>
            <article className={styles.planetPanel}><div className={styles.planetInfo}><div><strong>{world.name.toLocaleUpperCase("fr")}</strong><small>{BIOME_LABELS[world.biome]} · terrain de traque</small></div><span className={styles.planetBadge}>COORDONNÉES LIÉES</span></div>
              <div className={styles.orbitalPreview}>
                <Image unoptimized src={world.background} alt="" fill className={styles.worldBackdrop} />
                <div className={styles.orbitalContours} aria-hidden="true" />
                {view.context.shipId && <div className={styles.transportPreview}><Image unoptimized src={shipProfileAssetPath(view.context.shipId)} width={560} height={210} alt={shipForId(view.context.shipId).name} /><span>VAISSEAU D’INSERTION</span></div>}
                <div className={styles.targetMark} aria-hidden="true"><i /><i /><i /></div>
                <span className={styles.previewCaption}>Sonde du clan <strong>{territory.scenes.find(scene => scene.id === territory.entrySceneId)?.name}</strong></span>
              </div>
              <p className={styles.worldDescription}>{territory.description}</p><dl className={styles.worldFacts}><div><dt>Territoire</dt><dd>{territory.scenes.length} secteurs reliés</dd></div><div><dt>Approches</dt><dd>3 formes de terrain</dd></div><div><dt>Charge du secteur</dt><dd>{world.capacity} unités</dd></div></dl>
              {reserveExpanseIdV3(world.id) !== world.id && <div className={styles.legacyTerrain}><p>Cette préparation conserve son ancien terrain.</p><button type="button" onClick={() => configure({ worldId: reserveExpanseIdV3(world.id) })}>Choisir les grands secteurs</button></div>}
            </article>
          </div>}

          {step === "world" && <div className={styles.terrainRhythm} aria-label="Rythme de la chasse">
            <article><span>01 / REPÉRER</span><strong>Traque isométrique</strong><p>Lis les pistes, contourne les obstacles et choisis le prochain passage.</p></article>
            <article><span>02 / FRANCHIR</span><strong>Forêt et corniches en 2D</strong><p>Saute les crevasses, prends de la hauteur ou emprunte la voie basse.</p></article>
            <article><span>03 / AFFRONTER</span><strong>Combat en profondeur</strong><p>Décale-toi, aligne ton attaque et maintiens la pression avec ton groupe.</p></article>
          </div>}

          {step === "stasis" && <>
            <ReserveHuntIntakePanelV1 intake={view.intake} blocked={blocked} onAdmit={(captureId, sourceRevision) => {
              submit({ type: "admit-capture", captureId, expectedSourceRevision: sourceRevision });
            }} />
            <div className={styles.sourceChoice} role="group" aria-label="Origine des proies">
              <button type="button" className={styles.rule} aria-pressed={!wild} onClick={() => configure({ source: 'stasis' })}><strong>Depuis la stase</strong><small>Choisis les captifs déjà présents dans tes caissons.</small></button>
              <button type="button" className={styles.rule} aria-pressed={wild} onClick={() => { if (configure({ source: 'wild', preyIds: [] }).ok) setMarket(false); }}><strong>Capturer une proie locale</strong><small>Traque un adulte de la faune du secteur et ramène-le vivant.</small></button>
            </div>
            {wild && !market ? <article className={styles.wildPrey}>
              <div className={styles.personArt}><NativePortrait art={view.nativePrey.art} name={view.nativePrey.name} /><span className={styles.badge} data-tone="amber">FAUNE LOCALE</span></div>
              <div><p className={styles.eyebrow}>CAPTURE DE TERRAIN</p><h3>{view.nativePrey.name}</h3><p>{view.nativePrey.description}</p><p className={styles.note}>Cet individu vit déjà dans le secteur. Immobilise-le, ferme le caisson puis rejoins la navette pour l’admettre en stase.</p><span className={styles.badge}>Danger {view.nativePrey.danger} / 5 · armes naturelles</span></div>
            </article> : <>
            <div className={styles.filterbar}><div className={styles.segmented} role="group" aria-label="Espèce des proies">
              {([['all', 'Toutes'], ['human', 'Humains'], ['alien', 'Aliens'], ['yautja', 'Yautja']] as const).map(([id, label]) => <button type="button" key={id} aria-pressed={filter === id} onClick={() => setFilter(id)}>{label}</button>)}
            </div><label className={styles.search} htmlFor={searchId}><span className={styles.srOnly}>Rechercher une proie</span><input id={searchId} type="search" value={query} placeholder="Nom ou profil de combat" onChange={event => setQuery(event.target.value)} /></label></div>
            {market ? <>
              <div className={styles.groupHeading}><h3>Bourse des convoyeurs</h3><span>Convoi {view.restock.shipment} · {view.offers.filter(offer => offer.stock > 0).length} caissons</span></div>
              <p className={styles.note}>Chaque achat transfère un individu identifié vers ta soute. Son caisson sera choisi séparément pour la chasse.</p>
              <div className={styles.cardGrid}>
                {offers.map(offer => <article key={offer.id} className={styles.person} data-disabled={!offer.available}>
                  <div className={styles.personArt}><NativePortrait art={offer.art} name={offer.name} /><span className={styles.badge} data-tone="amber">{SPECIES_LABELS[offer.species]}</span><span className={styles.ordinal}>{offer.stock ? "CAISSON SCELLÉ / TRANSFERT" : "TRANSFERT DÉJÀ EFFECTUÉ"}</span></div>
                  <div className={styles.personInfo}><p className={styles.eyebrow}>{offer.role}</p><h3>{offer.name}</h3><p>{offer.description}</p>
                    <dl className={styles.personStats}><div><dt>Danger</dt><dd>{offer.danger} / 5</dd></div><div><dt>Transport</dt><dd>{RESERVE_TRANSPORT_LABELS_V1[offer.transport]}</dd></div></dl>
                    {offer.reason && <p className={styles.warning}>{offer.reason}</p>}
                    <button type="button" disabled={!offer.available} onClick={() => submit({ type: "buy", offerId: offer.id })}>{offer.stock ? `Acquérir · ${format(offer.price)} marques` : "Caisson acquis"}</button>
                  </div>
                </article>)}
              </div>
              <div className={styles.restock}><button type="button" disabled={!view.restock.available} onClick={() => submit({ type: 'restock' })}>Appeler le prochain convoi</button><p>{view.restock.reason ?? 'Un nouveau convoi présente ses caissons. Aucun achat n’est engagé par cet appel.'}</p></div>
              {!offers.length && <div className={styles.empty}><Icon kind="stasis" /><h3>Aucun caisson correspondant</h3><p>Modifie le filtre ou le nom recherché.</p></div>}
            </> : !view.captives.length ? <div className={styles.empty}><Icon kind="stasis" /><h3>La soute attend ses premières proies.</h3><p>{view.intake.pending ? "La prise vivante présentée ci-dessus attend son admission. " : ""}Acquiers un caisson au marché des convoyeurs ou ramène une nouvelle prise. Les individus recapturés au cours de tes sorties reviennent ici après l’extraction.</p><button type="button" className={styles.toolbarButton} onClick={() => setMarket(true)}>Ouvrir le marché des caissons →</button></div> : <>
              <div className={styles.cardGrid}>
                {owned.map(prey => <article key={prey.id} className={styles.person} data-selected={prey.selected} data-disabled={!prey.available && !prey.selected || !prey.selected && draft.preyIds.length >= RESERVE_HUNT_MAX_PREY_V1}>
                  <div className={styles.personArt}><NativePortrait art={prey.art} name={prey.name} pose={prey.status === 'stasis' ? 'stasis' : prey.status === 'dead' ? 'dead' : 'idle'} /><span className={styles.badge} data-tone={prey.status === 'stasis' ? undefined : 'red'}>{STATUS_LABELS[prey.status]}</span><span className={styles.ordinal}>{SPECIES_LABELS[prey.species].toLocaleUpperCase("fr")}</span></div>
                  <div className={styles.personInfo}><p className={styles.eyebrow}>{prey.sourceLabel}</p><h3>{prey.name}</h3><p>{prey.description}</p>
                    <dl className={styles.personStats}><div><dt>Danger</dt><dd>{prey.danger} / 5</dd></div><div><dt>Reprises vivantes</dt><dd>{prey.recaptures}</dd></div></dl>
                    {prey.reason && <p className={styles.warning}>{prey.reason}</p>}
                    <button type="button" aria-pressed={prey.selected} disabled={!prey.available && !prey.selected || !prey.selected && draft.preyIds.length >= RESERVE_HUNT_MAX_PREY_V1} onClick={() => togglePrey(prey.id)}>{prey.selected ? "✓ Au manifeste · retirer" : "Ajouter à la chasse"}</button>
                  </div>
                </article>)}
              </div>
              {!owned.length && <div className={styles.empty}><Icon kind="stasis" /><h3>Aucune proie correspondante</h3><p>Modifie le filtre ou le nom recherché.</p></div>}
            </>}
            </>}
            <p className={styles.note}>Stase occupée : {view.quote.stasisUsed} / {view.quote.stasisCapacity}. Les individus morts ou évadés restent identifiés dans le registre.</p>
          </>}

          {step === "squad" && <>
            <CrewGroup label="Acolytes et compagnons de terrain" rows={view.allies} disabled={locked} limit={2}
              renderPortrait={row => <AcolytePreparationPortraitV7 save={save} row={row} />}
              empty="Aucun acolyte disponible au registre. Recrute et affecte tes compagnons à la coque de départ avant la préparation."
              onToggle={id => configure({ allyIds: draft.allyIds.includes(id as ReserveHuntDraftV1['allyIds'][number]) ? draft.allyIds.filter(value => value !== id) : [...draft.allyIds, id as ReserveHuntDraftV1['allyIds'][number]] })} />
            <CrewGroup label="Chiens de chasse" rows={view.hounds} disabled={locked}
              empty="Aucun chien recruté. Le Chenil des Pisteurs gère l’adoption, les soins et le lien."
              onToggle={id => configure({ houndId: draft.houndId === id ? null : id })} />
            <CrewGroup label="Monture" rows={view.mounts} disabled={locked}
              empty="Aucune monture recrutée. Prépare son lien et son état à l’enclos avant de l’embarquer."
              onToggle={id => configure({ mountId: draft.mountId === id ? null : id })} />
            <p className={styles.note}>Sans sélection, tu chasses seul. Les proies Yautja demeurent des adversaires ; les acolytes conservent leur place dans ton groupe.</p>
          </>}

          {step === "equipment" && <>
            <h3 className={styles.groupHeading}>Armement du chasseur</h3><div className={styles.options} role="group" aria-label="Armement du chasseur">
              {EQUIPMENT.map(item => <button type="button" key={item.id} className={styles.option} data-selected={draft.equipment === item.id} aria-pressed={draft.equipment === item.id} onClick={() => configure({ equipment: item.id })}>
                <span className={styles.optionIcon}><Icon kind={item.icon} /></span><strong>{item.name}</strong><small>{item.text}</small><span className={styles.selectedMark}>{draft.equipment === item.id ? "✓ Équipé pour cette chasse" : "Choisir ce défi"}</span>
              </button>)}
            </div>
            {draft.equipment === 'standard' && <><h3 className={styles.groupHeading}>Configuration actuelle</h3><ul className={styles.equipmentList}>
              <li>{ARMOR_BY_ID[save.loadout.armorId]?.name ?? save.loadout.armorId}</li>
              {save.loadout.weaponIds.map(id => <li key={id}>{WEAPON_BY_ID[id]?.name ?? id}</li>)}
              {save.loadout.gearIds.map(id => <li key={id}>{GEAR_BY_ID[id]?.name ?? id}</li>)}
            </ul></>}
            <h3 className={styles.groupHeading}>Armement des proies</h3><div className={styles.settingsGrid}>
              <button type="button" className={styles.rule} aria-pressed={draft.preyArmament === 'original'} onClick={() => configure({ preyArmament: 'original' })}><strong>Armement opérationnel</strong><small>Les humains et les Yautja disposent de leur équipement de combat opérationnel à la dépose.</small></button>
              <button type="button" className={styles.rule} aria-pressed={draft.preyArmament === 'disarmed'} onClick={() => configure({ preyArmament: 'disarmed' })}><strong>Armement neutralisé</strong><small>Charges, mécanismes et munitions neutralisés avant la dépose. Les armes naturelles restent intactes.</small></button>
            </div>
            {draft.preyArmament === 'disarmed' && <p className={styles.warning}>La neutralisation change les moyens de défense. Le règlement du clan peut refuser ce manifeste ; vérifie les motifs à droite.</p>}
            <p className={styles.note}>{temporary ? 'Cette préparation conserve l’équipement de départ de cet essai.' : 'Cette préparation ne remplace pas ton équipement de campagne.'} La configuration de la chasse est fixée au départ.</p>
          </>}

          {step === "insertion" && <>
            <ReserveHuntTerrainMapV2 worldId={world.id} dropZoneId={draft.dropZoneId} mounted={!!draft.mountId} wild={wild} />
            <div className={styles.settingsGrid}>
              <div className={styles.setting}><label htmlFor={dropId}>{wild ? "Secteur de prospection" : "Secteur de largage des proies"}</label><select id={dropId} value={draft.dropZoneId} onChange={event => configure({ dropZoneId: event.target.value })}>{territory.dropZones.map(zone => <option key={zone.id} value={zone.id}>{zone.label}</option>)}</select><p>Le groupe de chasse rejoint la navette, dans le secteur d’arrivée. Les proies sont déposées dans le secteur choisi.</p></div>
              <div className={styles.setting}><label htmlFor={advanceId}>Avance accordée aux proies</label><select id={advanceId} value={draft.headStartSeconds} onChange={event => configure({ headStartSeconds: Number(event.target.value) as ReserveHuntDraftV1['headStartSeconds'] })}>{[0, 15, 30, 60].map(seconds => <option key={seconds} value={seconds}>{seconds === 0 ? "Aucune avance supplémentaire" : `${seconds} secondes`}</option>)}</select><p>Les proies se dispersent dès leur arrivée. L’avance laisse le temps de changer de secteur ; les pistes permettent de les retrouver.</p></div>
            </div>
            <h3 className={styles.groupHeading}>Règlement de cette chasse</h3><div className={styles.ruleGrid} role="group" aria-label="Règlement de chasse">{DOCTRINES.map(rule => <button type="button" key={rule.id} className={styles.rule} data-rogue={rule.id === 'rogue'} aria-pressed={draft.doctrine === rule.id} onClick={() => configure({ doctrine: rule.id })}><strong>{rule.name}</strong><small>{rule.text}</small></button>)}</div>
            <h3 className={styles.groupHeading}>Moyens de dépose</h3><ul className={styles.transportList}>
              {plannedPrey.map(prey => <li key={prey.id}><div><strong>{prey.name}</strong><small>{SPECIES_LABELS[prey.species]} · {wild ? "proie locale" : "proie"}</small></div><span className={styles.badge} data-tone="amber">{wild ? "Présente sur le terrain" : RESERVE_TRANSPORT_LABELS_V1[prey.transport]}</span></li>)}
              {selectedCrew.map(row => <li key={row.id}><div><strong>{row.name}</strong><small>{row.role} · groupe de chasse</small></div><span className={styles.badge}>{RESERVE_TRANSPORT_LABELS_V1[row.transport]}</span></li>)}
              {!plannedPrey.length && !selectedCrew.length && <li><p>Aucun individu au manifeste.</p></li>}
            </ul><p className={styles.note}>Harnais, capsules freinées et nacelle lourde sont attribués selon le gabarit. La monture descend dans sa propre nacelle.</p>
          </>}

          {step === "briefing" && <>
            <div className={styles.reviewHero}><Image unoptimized src={world.background} alt="" fill className={styles.worldBackdrop} /><div><p className={styles.eyebrow}>{ready ? 'MANIFESTE PRÊT' : 'MANIFESTE À COMPLÉTER'}</p><h3>La prochaine traque<br />commence ici.</h3><p>{world.name} · {currentDoctrine.name}. {view.quote.preyCount} proie(s), {selectedCrew.length} allié(s), {draft.headStartSeconds} secondes d’avance supplémentaire.</p></div><ConsoleSigil /></div>
            <div className={styles.reviewGrid}>
              <section className={styles.reviewBlock}><h3>{wild ? "Proie locale" : "Proies en stase"}</h3>{plannedPrey.length ? <ul>{plannedPrey.map(prey => <li key={prey.id}>{prey.name} · {SPECIES_LABELS[prey.species]}</li>)}</ul> : <p>Aucune proie sélectionnée.</p>}<button type="button" className={styles.reviewEdit} onClick={() => navigate('stasis')}>Modifier les proies →</button></section>
              <section className={styles.reviewBlock}><h3>Groupe de chasse</h3>{selectedCrew.length ? <ul>{selectedCrew.map(row => <li key={row.id}>{row.name} · {row.role}</li>)}</ul> : <p>Chasse en solitaire.</p>}<button type="button" className={styles.reviewEdit} onClick={() => navigate('squad')}>Modifier l’escouade →</button></section>
              <section className={styles.reviewBlock}><h3>Équipement</h3><p>{currentEquipment.name}</p><p>Proies : {draft.preyArmament === 'original' ? 'armement opérationnel' : 'armement neutralisé, armes naturelles intactes'}.</p><button type="button" className={styles.reviewEdit} onClick={() => navigate('equipment')}>Modifier l’armement →</button></section>
              <section className={styles.reviewBlock}><h3>Insertion et retour</h3><p>{drop.label} · avance {draft.headStartSeconds} s.</p><p>Retour par les passages jusqu’à la navette d’insertion. Les individus recapturés ne retournent en stase qu’au retour confirmé.</p><button type="button" className={styles.reviewEdit} onClick={() => navigate('insertion')}>Modifier le déploiement →</button></section>
            </div>
            <section className={styles.reviewBlock} aria-label="Conseils de traque">
              <h3>Lire la proie avant d’engager</h3>
              <p>Les tirs et les déplacements peuvent révéler ta position. Romps le contact derrière un couvert et change d’approche pendant que la proie recherche ta dernière position connue.</p>
              <p>Dans les zones de combat en profondeur, les refuges existent sur plusieurs plans. Les proies peuvent s’y cacher aussi. Immobilise-toi dans la végétation ; dans les jungles, rejoins un tronc marqué pour grimper puis bondir entre les branches reliées. Le flair, la proximité et les tirs en hauteur restent une menace.</p>
              <p>Une branche stable permet aussi une embuscade en chute : choisis une proie visible et une réception dégagée avant d’engager. Le point reste fixé pendant la descente ; une esquive peut faire manquer l’attaque. Neutralisation et frappe létale sont deux gestes distincts.</p>
              {selectedCrew.length > 0 && <p data-reserve-rescue-briefing>Un compagnon à terre peut être stabilisé sur place. Rejoins-le à pied et maintiens Interagir pendant deux secondes, à l’abri des coups. Il regagne ensuite la navette par les passages du territoire ; sa blessure exige toujours des soins au retour.</p>}
              {plannedPrey.some(prey => prey.species === 'human') && <p>{draft.preyArmament === 'original' ? 'Humains armés : surveille leurs lignes de tir et profite de leur préparation pour changer de profondeur ou rejoindre un couvert.' : 'Humains désarmés : ils cherchent à s’éloigner du danger. Anticipe leur trajet et conserve une possibilité de capture.'}</p>}
              {plannedPrey.some(prey => prey.species === 'alien') && <p>Créatures : leurs armes naturelles restent actives. Une attaque préparée ouvre une occasion d’esquive ; la récupération permet de les neutraliser.</p>}
              {plannedPrey.some(prey => prey.species === 'yautja') && <p>Rivaux Yautja : leur rôle détermine leur approche. Garde une issue de repli et lis l’attaque annoncée avant de t’exposer.</p>}
            </section>
            <p className={styles.warning}>Les proies peuvent s’évader ou mourir. Les alliés peuvent être blessés. Le résultat de la sortie est conservé dans leur registre.</p>
          </>}
        </div>

        <aside className={styles.manifest} aria-label="Manifeste de déploiement">
          <div className={styles.manifestHeader}><h2>Manifeste</h2><span>ORBITAL / 01</span></div>
          <p className={styles.manifestStatus} data-ready={ready}><span aria-hidden="true">{ready ? '●' : '◇'}</span>{ready ? 'Déploiement possible' : 'Préparation en cours'}</p>
          <dl className={styles.manifestRows}>
            <div><dt>Réserve</dt><dd>{world.name}</dd></div><div><dt>Proies</dt><dd>{view.quote.preyCount} / {wild ? 1 : RESERVE_HUNT_MAX_PREY_V1}</dd></div>
            <div><dt>Groupe</dt><dd>{selectedCrew.length ? `${selectedCrew.length} allié(s)` : 'Solitaire'}</dd></div><div><dt>Équipement</dt><dd>{currentEquipment.name}</dd></div>
            <div><dt>Avance</dt><dd>{draft.headStartSeconds} s</dd></div><div><dt>Règlement</dt><dd>{currentDoctrine.name}</dd></div>
          </dl>
          {(plannedPrey.length > 0 || selectedCrew.length > 0) && <ul className={styles.manifestNames}>{plannedPrey.map(prey => <li key={prey.id}>{prey.name}<span>{wild ? "LOCALE" : "PROIE"}</span></li>)}{selectedCrew.map(row => <li key={row.id}>{row.name}<span>ALLIÉ</span></li>)}</ul>}
          <meter className={styles.meter} value={Math.min(view.quote.cargoUsed, view.quote.cargoCapacity)} min={0} max={Math.max(1, view.quote.cargoCapacity)} high={view.quote.cargoCapacity} low={0} optimum={0} aria-label={`Charge : ${view.quote.cargoUsed} sur ${view.quote.cargoCapacity}`} />
          <p className={styles.cargoCaption}><span>Capacité de transport</span><strong>{view.quote.cargoUsed} / {view.quote.cargoCapacity}</strong></p>
          <div className={styles.cost}><span>Déploiement</span><strong>{format(view.quote.cost)} <small>MARQUES</small></strong></div>
          {view.medical.available && <p className={styles.note} data-reserve-medical-briefing>
            {view.medical.modeLabel} · {view.medical.unresolvedInjuries} zone(s) à soigner.
            {view.medical.movementPenaltyPercent ? ` Marche réduite de ${view.medical.movementPenaltyPercent} % ; les sauts, esquives et montures restent disponibles.` : ' Mobilité conservée.'}
          </p>}
          {!view.medical.available && <p className={styles.warning} role="alert">Le dossier médical doit être récupéré dans une version compatible avant un nouveau départ.</p>}
          {view.launchIssues.length > 0 && <ul className={styles.refusalList}>{view.launchIssues.map(issue => <li key={issue}>{issue}</li>)}</ul>}
          <button type="button" className={styles.primary} disabled={!ready} onClick={() => { setStep('briefing'); setConfirm(true); }}>Préparer le départ →</button>
          <button type="button" className={styles.saveButton} onClick={() => submit({ type: 'configure', draft })}>Mémoriser ce manifeste</button>
          <p className={styles.saveCaption}>{durable ? temporary ? 'Préparation conservée dans cet essai temporaire.' : 'Préparation enregistrée dans cette campagne.' : 'Aucun départ engagé.'}</p>
        </aside>
      </div>
      <div className={styles.bottomline}><div className={styles.footerHints}><span><kbd>Tab</kbd> Parcourir</span><span><kbd>Entrée</kbd> Choisir</span><span><kbd>{HUNT_GAMEPAD_LABELS_V112[menuButtons.interact]}</kbd> Retour manette</span></div><span>CHASSE ORGANISÉE / {world.name.toLocaleUpperCase('fr')}</span><div className={styles.actions}>
        <button type="button" disabled={stageIndex === 0} onClick={() => navigate(STEPS[stageIndex - 1].id)}>← Étape précédente</button>
        {stageIndex < STEPS.length - 1 && <button type="button" onClick={() => navigate(STEPS[stageIndex + 1].id)}>Suivant · {STEPS[stageIndex + 1].label} →</button>}
      </div></div>
    </>}
    <ClanWarCommandOverlay open={confirm && !active && !locked && !pendingCommand} onClose={() => setConfirm(false)} title="Autoriser le déploiement" eyebrow="DERNIÈRE TRANSMISSION AVANT LARGAGE" kind="dialog">
      <div className={styles.confirmBox}><h3>{world.name} · {currentDoctrine.name}</h3><p>{view.quote.preyCount} proie(s) et {selectedCrew.length} allié(s). {currentEquipment.name}. {draft.headStartSeconds} secondes d’avance. Le départ engage <strong>{format(view.quote.cost)} marques</strong> {wild ? "et la capacité de rapatriement de la proie." : "et les caissons sélectionnés."}</p>
        <p className={styles.note}>{temporary ? 'L’équipement de départ de cet essai reste à bord lorsque tu choisis un défi.' : 'Ton ancien équipement de campagne reste à bord lorsque tu choisis un défi.'} Les prises, blessures et évasions seront rapprochées au retour.</p>
        <p className={styles.note}>Les proies sont larguées en premier. Leur avance choisie s’ajoute à la descente du paquetage et de ton groupe. Passer la séquence fait avancer la même simulation jusqu’à ton atterrissage.</p>
        <p className={styles.note}>Récupération : {view.medical.modeLabel}. Une mise hors combat laisse un traumatisme du tronc, sans perte de membre. Les soins essentiels sont gratuits au retour.</p>
        {view.launchIssues.length > 0 && <ul className={styles.refusalList}>{view.launchIssues.map(issue => <li key={issue}>{issue}</li>)}</ul>}
        <div className={styles.actions}><button type="button" onClick={() => setConfirm(false)}>Revoir la préparation</button><button type="button" className={styles.primary} disabled={!ready} onClick={() => submit({ type: 'launch', layout: 'hybrid-v2', encounterRules: 'tactics-v1', terrainRules: 'habitat-v4', rescueRules: 'support-rescue-v1', medicalRules: 'recovery-v1', deploymentRules: 'airdrop-v1', presentationRules: 'loadout-v1', mobilityRules: 'native-v1' })}>Engager la chasse · {format(view.quote.cost)}</button></div>
      </div>
    </ClanWarCommandOverlay>
    </div>
    {notice && (!active || !notice.ok) && <p className={styles.message} data-error={!notice.ok} role={notice.ok ? 'status' : 'alert'}>{notice.message}</p>}
    {pendingCommand && <aside className={styles.pendingWrite} role="alert" data-reserve-write-pending="intake-console">
      <p>Le dernier ordre attend sa confirmation. Les autres commandes restent suspendues jusqu’à sa reprise.</p>
      <button ref={retryButton} type="button" disabled={blocked} data-reserve-write-retry
        onClick={() => { const pending = pendingCommandRef.current; if (!blocked && pending) dispatch(pending); }}>
        Réessayer l’enregistrement
      </button>
    </aside>}
  </section>;
}
