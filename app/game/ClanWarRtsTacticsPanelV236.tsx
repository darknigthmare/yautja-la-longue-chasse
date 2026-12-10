"use client";

import { warRtsBuildOptionsV236, warRtsStructureActiveV236, type WarRtsStateV236, commandWarRts25dV236 } from './systems/clanWarRtsTacticsV236';
import { getClanWarTerrainV235 } from './systems/clanWarCombatArtV235';
import styles from './ClanWarRtsTacticsPanelV236.module.css';

export type RtsPlanningModeV236 = 'patrol' | 'formation' | 'guard-position' | 'build-structure';
export type RtsBuildIdV236 = 'W3-S01' | 'W3-S06' | 'W3-S07';
export interface RtsPlanningV236 {
  kind: RtsPlanningModeV236; structureId?: RtsBuildIdV236;
  points: { x: number; y: number }[]; facing: number;
  anchor?: { x: number; y: number };
}
type Command = Parameters<typeof commandWarRts25dV236>[1];
interface Props {
  state: WarRtsStateV236; selected: string[]; blocked: boolean;
  onPlan: (kind: RtsPlanningModeV236, structureId?: RtsBuildIdV236) => void;
  onCommand: (command: Command) => boolean;
  onFocus: (point: { x: number; y: number }) => void; onClose: () => void;
}
const phaseLabels = { reserved: 'Kit réservé', fetching: 'Récupération du kit', carrying: 'Acheminement', building: 'Construction', ready: 'En service', destroyed: 'Détruit', cancelled: 'Annulé' };
const orderLabels = { patrol: 'Patrouille', guard: 'Position défensive', formation: 'Mise en formation' };
export default function ClanWarRtsTacticsPanelV236({ state, selected, blocked, onPlan, onCommand, onFocus, onClose }: Props) {
  const live = state.units.filter(unit => selected.includes(unit.id) && unit.side === 'ally' && unit.status === 'active' && unit.hp > 0);
  const selectedIds = live.map(unit => unit.id);
  const options = warRtsBuildOptionsV236(state);
  const orders = state.tacticsV236.orders.filter(order => order.unitIds.some(id => selectedIds.includes(id)));
  const structures = state.tacticsV236.structures.filter(item => item.phase !== 'cancelled');
  const currentStance = live.length && live.every(unit => (state.tacticsV236.stances[unit.id] ?? 'defensive') === (state.tacticsV236.stances[live[0].id] ?? 'defensive')) ? state.tacticsV236.stances[live[0].id] ?? 'defensive' : null;
  return <aside className={styles.panel} aria-label="Ordres tactiques et ouvrages">
    <header><div><span>COMMANDER LE TERRAIN</span><h2>Tactique du clan</h2></div><button type="button" onClick={onClose} aria-label="Fermer la tactique">×</button></header>
    <div className={styles.content}>
      <section><h3>{live.length} combattant{live.length > 1 ? 's' : ''} sélectionné{live.length > 1 ? 's' : ''}</h3>
        <div className={styles.orders}>
          <button type="button" disabled={blocked || !live.length} onClick={() => onPlan('patrol')}><b>Patrouiller</b><span>Choisir deux points. Le groupe surveille le trajet et reprend sa ronde après le combat.</span><kbd>P</kbd></button>
          <button type="button" disabled={blocked || !live.length} onClick={() => onPlan('formation')}><b>Déployer en formation</b><span>Cliquer puis orienter en glissant. Chaque chasseur rejoint sa place.</span></button>
          <button type="button" disabled={blocked || !live.length} onClick={() => onPlan('guard-position')}><b>Défendre une position</b><span>Choisir la position et son orientation. Le détachement revient à son poste.</span><kbd>G</kbd></button>
        </div>
        <h3>Règle d’engagement</h3>
        <div className={styles.stances}>{([
          ['defensive', 'Défensive', 'Réagir sans abandonner la position.'],
          ['aggressive', 'Offensive', 'Engager les adversaires à portée de poursuite.'],
          ['hold-fire', 'Cessez-le-feu', 'Ne pas ouvrir le feu automatiquement.'],
        ] as const).map(([stance, label, title]) => <button key={stance} type="button" title={title} aria-pressed={currentStance === stance} disabled={blocked || !live.length} onClick={() => onCommand({ kind: 'set-stance', unitIds: selectedIds, stance })}>{label}</button>)}</div>
        {orders.length > 0 && <div className={styles.currentOrders}>{orders.map(order => <p key={order.id}><b>{orderLabels[order.kind]}</b> · {order.unitIds.length} chasseurs{order.kind === 'patrol' ? ` · étape ${order.waypointIndex + 1}/${order.points.length}` : ''}</p>)}</div>}
      </section>
      <section><h3>Établir un ouvrage</h3><p className={styles.note}>Le spécialiste récupère le kit au dépôt, l’achemine puis bâtit sur place. L’ouvrage achevé doit être occupé et entretenu pour agir.</p>
        <div className={styles.builds}>{options.map(option => {
          const operator = state.units.find(unit => selectedIds.includes(unit.id) && unit.unitId === option.operatorUnitId);
          const disabled = blocked || !option.available || !operator;
          const art = getClanWarTerrainV235(`${option.structureId}-ready`) ?? getClanWarTerrainV235(option.structureId);
          return <article key={option.structureId}><div className={styles.buildHeading}>{art && <img src={art.src} alt="" width={64} height={64}/>}<div><b>{option.name}</b><span>{option.costRav} RAV · {option.requiredSeconds} s de chantier</span></div></div><p>{option.effect}</p><small>{option.operatorUnitId} requis · entretien {option.upkeepRav} RAV / {option.maintenanceSeconds} s en activité</small>
            <button type="button" disabled={disabled} onClick={() => onPlan('build-structure', option.structureId)}>Placer l’ouvrage</button>
            {disabled && <span className={styles.reason}>{!operator ? `Sélectionnez un spécialiste ${option.operatorUnitId}.` : option.reason}</span>}
          </article>;
        })}</div>
      </section>
      {structures.length > 0 && <section><h3>Ouvrages du mandat · {structures.filter(item => !['destroyed', 'cancelled'].includes(item.phase)).length}/4</h3><div className={styles.sites}>{structures.map(site => {
        const builder = state.units.find(unit => unit.id === site.builderId && unit.status === 'active' && unit.hp > 0);
        const active = warRtsStructureActiveV236(state, site);
        return <article key={site.id} data-destroyed={site.phase === 'destroyed'}><div><b>{site.name}</b><button type="button" onClick={() => onFocus(site)} aria-label={`Localiser ${site.name}`}>Localiser</button></div><p>{site.phase === 'ready' ? active ? 'Position active · occupée et entretenue' : 'En attente d’occupation ou de ravitaillement' : phaseLabels[site.phase]}</p>
          {site.phase === 'building' && <><progress value={site.progress} max={site.requiredSeconds}/><small>{Math.ceil(Math.max(0, site.requiredSeconds - site.progress))} s de travail restantes</small></>}
          {site.phase === 'ready' && <progress aria-label="Intégrité" value={site.hp} max={site.maxHp}/>}
          {!['ready', 'destroyed', 'cancelled'].includes(site.phase) && <><small>{builder ? `Opérateur : ${builder.name}` : 'Opérateur manquant'} · kit {site.kit.state === 'ground' ? 'au sol, récupérable' : site.kit.state === 'carried' ? 'porté' : site.kit.state === 'site' ? 'sur place' : 'au dépôt'}</small><div className={styles.siteActions}><button type="button" disabled={blocked || !live.some(unit => unit.unitId === site.operatorUnitId)} onClick={() => onCommand({ kind: 'resume-build', buildId: site.id, unitIds: selectedIds })}>Affecter la sélection</button><button type="button" disabled={blocked} onClick={() => onCommand({ kind: 'cancel-build', buildId: site.id })}>Annuler</button></div></>}
        </article>;
      })}</div></section>}
    </div>
  </aside>;
}
