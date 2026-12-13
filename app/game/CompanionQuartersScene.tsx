'use client';

/* eslint-disable @next/next/no-img-element -- measured native transparent game art */
import { memo, useMemo, useState } from 'react';
import type { SaveGame } from './types';
import type { ShipId } from './shipCatalogue';
import HunterRigPreview from './HunterRigPreview';
import HomeworldNpcSpriteV84 from './HomeworldNpcSpriteV84';
import { HUNTER_RIG_CANVAS } from './hunterRig';
import { CLAN_SHIP_CREW_ART_ROLES, clanShipCrewArtIdentity } from './clanShipCrew';
import { COMPANION_QUARTER_ART } from './companionQuarterArt';
import { COMPANION_PILOT_ART } from './companionPilotArt';
import residentHoundArt from './data/residentHoundArtV147.json';
import { isResidentHoundIdV147 } from './systems/huntingHoundsV147';
import { expeditionMemberAppearance, expeditionMemberLoadout, type ExpeditionMemberId } from './systems/planetInsertion';
import { acolyteAppearanceV1, acolyteLoadoutV1, isAcolyteCandidateV1 } from './systems/acolyteProfilesV1';
import { isNativeApprenticeV3 } from './systems/apprenticeNativeV3';
import { isCadetSparringMentorV25 } from './systems/cadetMentorsV25';
import { acolyteBracerAppearanceV24, acolyteBracerForV24 } from './systems/companionBracerV24';
import { isRareHuntCompanionV1 } from './systems/rareHuntCompanionsV1';
import { isKnownYoungBloodV1 } from './systems/knownYoungBloodCompanionsV1';
import { companionWardrobeAppearanceV21, companionWardrobeForV21,
  isOriginalYautjaWardrobeEligibleV21 } from './systems/companionWardrobeV21';
import { isHistoricalYoungBloodV1 } from './systems/historicalYoungBloodsV1';
import type { ClanShipNpcId } from './systems/clanShipOperations';
import { projectShipInterior25d } from './systems/shipInterior25d';
import {
  companionResidencePresence, companionTemporaryPatientsV28,
  type CompanionHost, type CompanionPilotId, type CompanionPresence, type CompanionTemporaryPatientV28,
} from './systems/companionResidence';
import styles from './CompanionQuartersScene.module.css';

interface NativeArt {
  src: string; sourceWidth: number; sourceHeight: number;
  alphaBounds: { x: number; y: number; width: number; height: number };
  pivot?: { x: number; y: number };
}
const quarterArt: Partial<Record<string, NativeArt>> = COMPANION_QUARTER_ART;
const pilotArt: Partial<Record<CompanionPilotId, NativeArt>> = {
  ...COMPANION_PILOT_ART,
  ...Object.fromEntries(residentHoundArt.assets.map(asset => [asset.key, asset])),
};

/** Rear galleries are outside the authored walkable floor. They add no hidden
 * obstacle, replace no base service, and are absent until a refit is completed. */
export function companionQuarterSocket(site: 'personal' | 'clan', berth: number) {
  return site === 'personal' ? { x: 600, y: 20, width: 350, height: 180 }
    : { x: 300 + Math.floor(berth / 6) * 410, y: 470, width: 310, height: 210 };
}
export function companionMedicalSocket(site: 'personal' | 'clan', id: string, patientIds: readonly string[] = [id]) {
  // Place the actual patients across the rear gallery, keeping a stable slot
  // for every identity shown together in this room.
  const index = Math.max(0, patientIds.indexOf(id));
  const count = Math.max(1, patientIds.length);
  const first = site === 'personal' ? 310 : 270;
  const last = site === 'personal' ? 890 : 960;
  return { x: count === 1 ? (first + last) / 2 : first + (last - first) * index / (count - 1),
    y: site === 'personal' ? 20 : 470, width: 160,
    labelTop: -(site === 'personal' ? 147 : 168) - 96 };
}
const point = (site: 'personal' | 'clan', x: number, y: number) => site === 'personal'
  ? { x, y: 240 + projectShipInterior25d({ x, y }).y } : { x, y };
const locationLabel = { aboard: 'À bord', medical: 'En soins', mission: 'En mission · retour prévu', missing: 'Absent · quartier conservé', closed: 'Affectation suspendue' };
const NO_SUPPRESSED_AVATARS: readonly string[] = [];

export default memo(function CompanionQuartersScene({ save, site, shipId, roomId, suppressedAvatarIds = NO_SUPPRESSED_AVATARS }: {
  save: SaveGame; site: 'personal' | 'clan'; shipId: ShipId; roomId: string;
  suppressedAvatarIds?: readonly string[];
}) {
  const { entries, temporaryPatients } = useMemo(() => {
    const host: CompanionHost = site === 'personal'
      ? { kind: 'personal', shipId } : { kind: 'clan', shipId: 'avp-predator-mothership' };
    return { entries: companionResidencePresence(save, host),
      temporaryPatients: companionTemporaryPatientsV28(save, host) };
  }, [save, site, shipId]);
  const installedPatients = entries.filter(entry => entry.avatarVisible && entry.location === 'medical' &&
    !isResidentHoundIdV147(entry.id) && entry.avatarRoomId === roomId && !suppressedAvatarIds.includes(entry.id));
  const installedPatientIds = new Set(installedPatients.map(entry => entry.id));
  const patients = [...installedPatients, ...temporaryPatients.filter(entry =>
    entry.avatarRoomId === roomId && !installedPatientIds.has(entry.id) && !suppressedAvatarIds.includes(entry.id))]
    .sort((a, b) => a.id.localeCompare(b.id));
  const trainingRoom = site === 'personal' ? 'training-arena' : 'entrainement';
  const trainees = entries.filter(entry => entry.avatarVisible && entry.serviceAvailable &&
    entry.trainingActiveV24 && entry.avatarRoomId === trainingRoom && !suppressedAvatarIds.includes(entry.id));
  const traineeIds = trainees.map(entry => entry.id);
  const archiveRoom = site === 'personal' ? 'clan-archives' : 'archives';
  const ceremonyGuests = entries.filter(entry => entry.avatarVisible && entry.serviceAvailable && entry.ceremonyActiveV5 &&
    entry.avatarRoomId === archiveRoom && !suppressedAvatarIds.includes(entry.id));
  const ceremonyIds = ceremonyGuests.map(entry => entry.id);
  return <>{entries.filter(entry => entry.quarterVisible && entry.roomId === roomId).map(entry => {
    const socket = companionQuarterSocket(site, entry.installation.berth);
    const position = point(site, socket.x, socket.y);
    const art = quarterArt[entry.installation.module];
    const reservedForCare = entry.location === 'medical' && !isResidentHoundIdV147(entry.id);
    return <div key={`quarter:${entry.id}`} className={styles.quarter} data-companion-module={entry.id} data-companion-hull={shipId}
      data-companion-host-kind={site} data-companion-location={entry.location} data-companion-berth={entry.installation.berth}
      data-companion-module-status={reservedForCare ? 'reserved-during-care' : undefined}
      aria-label={reservedForCare ? `${entry.definition.name} · alcôve réservée pendant les soins` : undefined}
      style={{ left: position.x, top: position.y, zIndex: site === 'personal' ? 30 : 470 }}>
      <span className={styles.gallery} aria-hidden="true" style={{ width: socket.width + 28 }} />
      {art && <NativeBitmap asset={art} width={socket.width} height={socket.height} />}
      {entry.avatarVisible && entry.avatarRoomId === roomId && (entry.location !== 'medical' || isResidentHoundIdV147(entry.id)) &&
        !traineeIds.includes(entry.id) && !ceremonyIds.includes(entry.id) && !suppressedAvatarIds.includes(entry.id) && <ResidentActor entry={entry} site={site} save={save} />}
      {reservedForCare
        ? <div className={styles.reservedLabel} data-companion-reserved-label={entry.id}
          style={{ top: -socket.height - 85 }}>Alcôve réservée</div>
        : <div className={styles.label}><strong>{entry.definition.name}</strong><span>{entry.definition.moduleLabel} · {traineeIds.includes(entry.id)
          ? 'Au cercle d’entraînement' : ceremonyIds.includes(entry.id) ? 'Aux archives · épreuve personnelle' : locationLabel[entry.location]}</span></div>}
    </div>;
  })}
    <CompanionMedicalGalleryV28 key={patients.map(entry => entry.id).join(':')}
      patients={patients} site={site} save={save} />
    {roomId === trainingRoom && trainees.map((entry, index) => {
      const floorY = site === 'personal' ? 490 : 665;
      const position = point(site, (site === 'personal' ? 610 : 650) + index * 160, floorY);
      return <div key={`training:${entry.id}`} className={`${styles.quarter} ${styles.training}`}
        data-companion-training-v24={entry.id}
        style={{ left:position.x, top:position.y, zIndex:floorY + (site === 'personal' ? 20 : 0) }}>
        <ResidentActor entry={entry} site={site} save={save} />
        <div className={styles.label}><strong>{entry.definition.name}</strong>
          <span>{isCadetSparringMentorV25(entry.id) ? 'Mentor · cercle réservé' : 'Exercice en cours'}</span>
        </div>
      </div>;
    })}
    {roomId === archiveRoom && ceremonyGuests.map((entry, index) => {
      const floorY = site === 'personal' ? 450 : 650;
      const position = point(site, (site === 'personal' ? 430 : 450) + index * 330, floorY);
      return <div key={`ceremony:${entry.id}`} className={`${styles.quarter} ${styles.ceremony}`}
        data-companion-ceremony-v5={entry.id}
        style={{ left: position.x, top: position.y, zIndex: floorY + (site === 'personal' ? 20 : 0) }}>
        <ResidentActor entry={entry} site={site} save={save} />
        <div className={styles.label}><strong>{entry.definition.name}</strong><span>Invité à la reconnaissance personnelle</span></div>
      </div>;
    })}
  </>;
});

const MEDICAL_PATIENTS_PER_PAGE_V28 = 5;
function CompanionMedicalGalleryV28({ patients, site, save }: {
  patients: readonly (CompanionPresence | CompanionTemporaryPatientV28)[];
  site: CompanionHost['kind']; save: SaveGame;
}) {
  const [page, setPage] = useState(0);
  const pageCount = Math.ceil(patients.length / MEDICAL_PATIENTS_PER_PAGE_V28);
  const currentPage = Math.max(0, Math.min(page, pageCount - 1));
  const firstPatient = currentPage * MEDICAL_PATIENTS_PER_PAGE_V28;
  const visible = patients.slice(firstPatient, firstPatient + MEDICAL_PATIENTS_PER_PAGE_V28);
  const patientIds = visible.map(entry => entry.id);
  const controls = point(site, 615, site === 'personal' ? 20 : 470);
  return <>
    {pageCount > 1 && <div className={styles.label} role="group" aria-label="Patients de la baie médicale"
      data-companion-medical-pages={pageCount} data-companion-medical-page={currentPage + 1}
      style={{ left: controls.x, top: controls.y - (site === 'personal' ? 147 : 168) - 160,
        zIndex: site === 'personal' ? 32 : 472, width: 620, maxWidth: 620,
        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, pointerEvents: 'auto' }}
      onPointerDown={event => event.stopPropagation()} onPointerUp={event => event.stopPropagation()}
      onKeyDown={event => event.stopPropagation()} onKeyUp={event => event.stopPropagation()}
      onClick={event => event.stopPropagation()}>
      <button type="button" disabled={currentPage === 0} style={{ minHeight: 44 }}
        data-companion-medical-previous aria-label="Voir les patients précédents"
        onClick={event => { event.stopPropagation(); setPage(Math.max(0, currentPage - 1)); }}>
        Précédents
      </button>
      <span aria-live="polite">Patients {firstPatient + 1}–{Math.min(firstPatient + visible.length, patients.length)} sur {patients.length}
        {' · '}groupe {currentPage + 1}/{pageCount}</span>
      <button type="button" disabled={currentPage + 1 === pageCount} style={{ minHeight: 44 }}
        data-companion-medical-next aria-label="Voir les patients suivants"
        onClick={event => { event.stopPropagation(); setPage(Math.min(pageCount - 1, currentPage + 1)); }}>
        Suivants
      </button>
    </div>}
    {visible.map(entry => {
      const socket = companionMedicalSocket(site, entry.id, patientIds), position = point(site, socket.x, socket.y);
      const temporary = !('installation' in entry);
      const status = temporary ? 'Admission temporaire · soins nécessaires' : 'En soins · indisponible';
      return <div key={`medical:${entry.id}`} className={`${styles.quarter} ${styles.medical}`} data-companion-medical={entry.id}
        data-companion-medical-x={socket.x} data-companion-medical-y={socket.y}
        data-companion-medical-admission={temporary ? 'temporary' : undefined}
        style={{ left: position.x, top: position.y, zIndex: site === 'personal' ? 31 : 471 }}>
        <span className={styles.gallery} style={{ width: socket.width }} aria-hidden="true" />
        <ResidentActor entry={entry} site={site} save={save} />
        <div className={styles.label} data-companion-medical-label={entry.id}
          style={{ top: socket.labelTop }} title={`${entry.definition.name} · ${status}`}>
          <strong>{entry.definition.name}</strong><span>{status}</span>
        </div>
      </div>;
    })}

  </>;
}

function NativeBitmap({ asset, width, height }: { asset: NativeArt; width: number; height: number }) {
  const [failed, setFailed] = useState(false);
  const scale = Math.min(width / asset.alphaBounds.width, height / asset.alphaBounds.height);
  const pivot = asset.pivot ?? { x: asset.alphaBounds.x + asset.alphaBounds.width / 2, y: asset.alphaBounds.y + asset.alphaBounds.height - 1 };
  if (failed) return null;
  return <img src={asset.src} alt="" aria-hidden="true" draggable={false} decoding="async" data-companion-art={asset.src}
    onError={() => setFailed(true)} style={{ position: 'absolute', maxWidth: 'none', left: -pivot.x * scale, top: -pivot.y * scale,
      width: asset.sourceWidth * scale, height: asset.sourceHeight * scale, pointerEvents: 'none' }} />;
}

function ResidentActor({ entry, site, save }: {
  entry: Pick<CompanionPresence, 'id' | 'definition' | 'location'>;
  site: CompanionHost['kind']; save: SaveGame;
}) {
  const definition = entry.definition;
  const art = definition.source === 'pilot' ? pilotArt[definition.id as CompanionPilotId] : null;
  const isAcolyte = isAcolyteCandidateV1(definition.id);
  const isApprentice = isNativeApprenticeV3(definition.id);
  const isRare = isRareHuntCompanionV1(definition.id);
  const isKnownYoungBlood = isKnownYoungBloodV1(definition.id);
  const isHistorical = isHistoricalYoungBloodV1(definition.id);
  const hunterLook = isAcolyte || isApprentice || isRare || isKnownYoungBlood || isHistorical || definition.source === 'triad'
    ? acolyteBracerAppearanceV24(companionWardrobeAppearanceV21(expeditionMemberAppearance(definition.id as ExpeditionMemberId),
        isOriginalYautjaWardrobeEligibleV21(definition.id)
          ? companionWardrobeForV21(save.companionResidence, definition.id) : null),
        acolyteBracerForV24(save.companionResidence, definition.id))
    : null;
  if (definition.source === 'pilot' && !art && !isAcolyte && !isApprentice && !isRare && !isKnownYoungBlood && !isHistorical) return null;
  const width = site === 'personal' ? 108 : 120;
  const height = site === 'personal' ? 147 : 168;
  return <div className={styles.resident} data-companion-avatar={entry.id} data-companion-actor-location={entry.location}
    data-companion-motion={definition.source === 'triad' || isAcolyte || isApprentice || isRare || isKnownYoungBlood || isHistorical ? 'existing-rig-idle' : 'static'} role="img" aria-label={`${definition.name} · ${locationLabel[entry.location]}`}>
    <span className={styles.actorShadow} aria-hidden="true" />
    {isAcolyte && <HunterRigPreview appearance={hunterLook ?? acolyteAppearanceV1(definition.id as 'cadet-sable' | 'cadet-cendre')}
      {...acolyteLoadoutV1(definition.id as 'cadet-sable' | 'cadet-cendre')}
      size={width} pose="idle" phase={0} speed={0} facing={1}
      label={definition.name} style={{ position: 'absolute', left: -width / 2,
        top: -width * HUNTER_RIG_CANVAS.groundY / HUNTER_RIG_CANVAS.width }} />}
    {(isApprentice || isRare || isKnownYoungBlood || isHistorical) && <HunterRigPreview appearance={hunterLook ?? expeditionMemberAppearance(definition.id as ExpeditionMemberId)}
      {...expeditionMemberLoadout(definition.id as ExpeditionMemberId)}
      size={width} pose="idle" phase={0} speed={0} facing={1}
      label={definition.name} style={{ position: 'absolute', left: -width / 2,
        top: -width * HUNTER_RIG_CANVAS.groundY / HUNTER_RIG_CANVAS.width }} />}
    {definition.source === 'triad' && <HunterRigPreview appearance={hunterLook ?? expeditionMemberAppearance(definition.id as ExpeditionMemberId)}
      {...expeditionMemberLoadout(definition.id as ExpeditionMemberId)} size={width} pose="idle" phase={0} speed={0} facing={1}
      label={definition.name} style={{ position: 'absolute', left: -width / 2, top: -width * HUNTER_RIG_CANVAS.groundY / HUNTER_RIG_CANVAS.width }} />}
    {definition.source === 'clan' && <HomeworldNpcSpriteV84 npcId={clanShipCrewArtIdentity(definition.id as ClanShipNpcId)} role={CLAN_SHIP_CREW_ART_ROLES[definition.id as ClanShipNpcId]} height={height} facing={-1} />}
    {art && <NativeBitmap asset={art} width={definition.id === 'rhazor' ? 184 : isResidentHoundIdV147(definition.id) ? 160 : 125}
      height={isResidentHoundIdV147(definition.id) ? 108 : height} />}
  </div>;
}
