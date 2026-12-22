import { memo } from 'react';
import { cargoAction, nearSpeeder, SPEEDER_FORDS, SPEEDER_QUAYS, speederCentre, speederFord, type HunterSpeeder as Vehicle } from './systems/hunterSpeeder';
import { HOMEWORLD_GEOMETRY_V64 } from './systems/homeworldGeometryV64';
import { HOMEWORLD_PROP_ART_V64 } from './systems/homeworldArtV64';
import type { HomeworldVec2 } from './systems/homeworldCity';
import type { SaveGame } from './types';
import HunterSpeeder from './HunterSpeeder';
import HomeworldNativePropV64 from './HomeworldNativePropV64';
import styles from './SpeederCrossing.module.css';

type Route = readonly HomeworldVec2[];
const projection = HOMEWORLD_GEOMETRY_V64.depthScale;
const metres = HOMEWORLD_GEOMETRY_V64.adultMetres / HOMEWORLD_GEOMETRY_V64.adultHeight;

const QuaysAndFords = memo(function QuaysAndFords({ route, cargo, delivered, returned }: {
  route: Route; cargo: Vehicle['cargo']; delivered: boolean; returned: boolean;
}) {
  return <>
    {Object.values(SPEEDER_QUAYS).map(x => {
      const y = speederCentre(route, x);
      const city = x === SPEEDER_QUAYS.city;
      const waiting = city ? (!delivered && !cargo) || returned : delivered && !returned && !cargo;
      return <div key={x} className={styles.quay} style={{ left: x, top: y * projection }}>
        <HomeworldNativePropV64 id={'speeder-quay-' + x} artId="beacon" art={HOMEWORLD_PROP_ART_V64.beacon} x={city ? -120 : 120} y={-54} heightWorld={90} depth={1} />
        {waiting && <HomeworldNativePropV64 id={'speeder-box-' + x} artId="chest" art={HOMEWORLD_PROP_ART_V64.chest}
          x={city ? 116 : -116} y={-40} heightWorld={28} depth={1} />}
        <span>Quai {x === SPEEDER_QUAYS.city ? 'de la cité' : 'du village'}</span>
      </div>;
    })}
    {SPEEDER_FORDS.map(({ start, end, snag, pass }) => {
      const y = speederCentre(route, snag);
      return <div key={snag} className={styles.ford} style={{ left: start, top: (y - 160) * projection, width: end - start, height: 320 * projection }}>
        <div className={styles.ripples} />
        <HomeworldNativePropV64 id={'speeder-root-' + snag} artId="rock-plant" art={HOMEWORLD_PROP_ART_V64['rock-plant']}
          x={snag - start} y={(160 - 74 * pass) * projection} heightWorld={76} depth={2} />
        <div className={styles.lane} style={{ left: snag - start, top: (160 + 71 * pass) * projection }}>
          {pass === 1 ? '↓' : '↑'}
        </div>
      </div>;
    })}
  </>;
});

/** Quays, fords and vehicle of the marsh causeway. `appearance` is the look worn in the scene. */
export function SpeederCrossing({ s, tick, appearance, armorId, route }: {
  s: Vehicle; tick: number; appearance: SaveGame['appearance']; armorId: SaveGame['loadout']['armorId']; route: Route;
}) {
  return <>
    <QuaysAndFords route={route} cargo={s.cargo} delivered={s.sensorDelivered} returned={s.recordReturned} />
    <div className={styles.vehicle} data-hunter-speeder data-speed={s.speed} data-mounted={s.mounted}
      data-loaded={!!s.cargo} data-trained={s.trained} data-x={s.x}
      style={{ left: s.x, top: s.y * projection, zIndex: Math.round(s.y) }}>
      <HunterSpeeder appearance={appearance} armorId={armorId} facing={s.facing} speed={s.speed} mounted={s.mounted} loaded={!!s.cargo}
        ignition={s.ignition} braking={s.braking} water={!!speederFord(s.x)} tick={tick} />
    </div>
  </>;
}

function pilotHint(s: Vehicle) {
  if (s.ignition < 30) return 'Allumage des stabilisateurs…';
  if (s.braking) return 'Freinage en cours';
  if (!s.trained) {
    if (Math.abs(s.speed) >= 100) return 'Freine maintenant pour valider l’essai';
    return s.x > 1180 ? 'Repars vers la gauche pour refaire l’essai' : 'Essai de freinage · accélère vers la droite';
  }
  const ford = SPEEDER_FORDS.find(f => Math.abs(f.snag - s.x) < 630 && (f.snag - s.x) * s.facing >= -130);
  if (ford) return ford.pass === 1 ? 'Racine · serre en bas ↓' : 'Racine · serre en haut ↑';
  if (speederFord(s.x)) return 'Gué · rejoins la rive pour descendre';
  if (!s.speed && (s.x === SPEEDER_QUAYS.village || s.x === SPEEDER_QUAYS.city)) {
    if (s.cargo === 'sensor' && s.x === SPEEDER_QUAYS.village || s.cargo === 'record' && s.x === SPEEDER_QUAYS.city) return 'Descends pour livrer le colis';
    return s.x === SPEEDER_QUAYS.city ? 'Départ vers le village →' : '← Départ vers la cité';
  }
  if (s.cargo) return s.cargo === 'sensor' ? 'Porte le capteur au quai du village →' : 'Rapporte le relevé au quai de la cité ←';
  return 'Suis la chaussée · évite les racines';
}

/** Riding dashboard, or distance to the parked vehicle when on foot. */
export function SpeederInstruments({ s, actor }: { s: Vehicle; actor: HomeworldVec2 }) {
  const close = nearSpeeder(s, actor);
  const title = s.mounted ? pilotHint(s) : close
    ? cargoAction(s) ?? (s.briefed ? 'Prêt au départ' : 'Approche de la selle · formation locale')
    : `Hunter Speeder · ${Math.round(Math.hypot(s.x - actor.x, s.y - actor.y) * metres)} m ${s.x > actor.x ? '→' : '←'}`;
  return <div className={styles.readout} data-speeder-instruments>
    {s.mounted && <strong>{Math.round(Math.abs(s.speed) * metres * 3.6)} <small>km/h</small></strong>}
    <div>
      <b>{title}</b>
      {(s.mounted || close) && <span>Hunter Speeder · {s.cargo === 'sensor' ? 'Capteur arrimé' : s.cargo === 'record' ? 'Relevé scellé'
        : s.recordReturned ? 'Convoi terminé' : s.sensorDelivered ? 'Capteur livré' : 'Soute libre'}</span>}
    </div>
  </div>;
}
