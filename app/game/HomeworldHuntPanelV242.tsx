import { HOMEWORLD_REGIONS_V68, type HomeworldRegionIdV68 } from './systems/homeworldRegionsV68';
import { eliteAccessV242, huntContractViewsV242, type HuntContractViewV242, type HuntEnemyV242,
  type HuntPointV242, type HuntsStateV242 } from './systems/homeworldHuntsV242';
import { regionalCombatProfileV243, regionalGuardShapeV243, regionalHazardsV243, regionalShapeContainsV243 } from './systems/homeworldRegionalCombatV243';
import styles from './HomeworldHuntPanelV242.module.css';

export type HuntActionV242 = 'melee' | 'ranged' | 'dodge';
export interface HuntGuideTargetV242 extends HuntPointV242 { zoneId: string; label: string }
const roleLabel = (enemy: HuntEnemyV242) => enemy.role === 'world-boss' ? 'Boss mondial' : enemy.role === 'giant' ? 'Géant' : enemy.role === 'boss' ? 'Dominant' : 'Prédateur';
const attackAnnouncement = (enemy: HuntEnemyV242) => enemy.attack === 'charge' ? 'Charge annoncée' : enemy.attack === 'slam' ? 'Écrasement annoncé' : enemy.attack === 'ring' ? 'Onde circulaire annoncée' : 'Coup de griffes annoncé';
export function huntHudTargetV242(hunts: HuntsStateV242, zoneId: string, player?: HuntPointV242): HuntEnemyV242 | null {
  const enemies = hunts.zones[zoneId]?.enemies ?? [];
  return enemies.filter(enemy => enemy.hp > 0 && enemy.role !== 'guard' && enemy.phase !== 'sealed' &&
    (player ? Math.hypot(enemy.x - player.x, enemy.y - player.y) <= 1650 : !['idle', 'returning'].includes(enemy.phase)))
    .sort((a, b) => player ? Math.hypot(a.x - player.x, a.y - player.y) - Math.hypot(b.x - player.x, b.y - player.y) : b.maxHp - a.maxHp)[0] ?? null;
}
function currentContract(hunts: HuntsStateV242, region: HomeworldRegionIdV68, zoneId: string): HuntContractViewV242 | null {
  const wanted = zoneId.startsWith('elite-') ? `elite-${region}-apex` : zoneId.endsWith('-lower') ? `cave-${region}-guardian` : `cave-${region}-survey`;
  return huntContractViewsV242(hunts, region).find(contract => contract.id === wanted) ?? null;
}
/** Small in-world overlay. The main traversal HUD remains the health/resource owner. */
export function HomeworldHuntHudV242({ hunts, zoneId, region, player, disabled = false, onAction }: {
  hunts: HuntsStateV242; zoneId: string; region: HomeworldRegionIdV68;
  player?: HuntPointV242 & { energy?: number }; disabled?: boolean; onAction?: (action: HuntActionV242) => void;
}) {
  const target = huntHudTargetV242(hunts, zoneId, player), contract = currentContract(hunts, region, zoneId);
  const regional = hunts.zones[zoneId]?.regionalCombatV243 ? regionalCombatProfileV243(region) : null;
  const guarding = target && regional ? regionalGuardShapeV243(target) : null;
  const nearbyHazard = regional && player ? regionalHazardsV243(hunts, zoneId)
    .filter(hazard => hazard.zoneId === zoneId && regionalShapeContainsV243(hazard.shape, player, 110))
    .sort((a, b) => Number(b.phase === 'active') - Number(a.phase === 'active') || a.remaining - b.remaining)[0] : null;
  const actions: { id: HuntActionV242; key: string; label: string; cooldown: number; cost: number }[] = [
    { id: 'melee', key: 'X', label: 'Lames', cooldown: hunts.meleeCooldown, cost: 0 },
    { id: 'ranged', key: 'C', label: 'Plasma', cooldown: hunts.rangedCooldown, cost: 12 },
    { id: 'dodge', key: 'V', label: 'Esquive', cooldown: hunts.dodgeCooldown, cost: 20 },
  ];
  return <section className={styles.hud} aria-label="Grande chasse" data-hunt-hud-v242={zoneId}>
    {target && <div className={styles.boss} data-hunt-boss={target.id}>
      <div className={styles.bossTitle}><strong>{target.label}</strong><span>{roleLabel(target)} · phase {target.phaseIndex}/3</span></div>
      <meter min={0} max={target.maxHp} value={target.hp} aria-label={`Santé de ${target.label}`} />
      <div className={styles.bossState}><span>{Math.ceil(target.hp)} / {target.maxHp}</span>
        <strong data-state={target.phase}>{target.phase === 'windup' ? attackAnnouncement(target) : target.phase === 'strike' ? 'Écarte-toi !'
          : target.phase === 'recovery' ? 'Ouverture · dégâts renforcés' : target.phase === 'returning' ? 'Retour au territoire' : 'En chasse'}</strong></div>
    </div>}
    {regional && (target || nearbyHazard) && <div className={styles.tactics} data-hunt-tactics-v243={region}>
      <span>{regional.label}{guarding ? ' · garde frontale' : ''}</span><small>{regional.counter}</small>
      {nearbyHazard && <strong data-hunt-hazard-v243={nearbyHazard.id} data-phase={nearbyHazard.phase}>
        {nearbyHazard.label} · {nearbyHazard.phase === 'warning' ? 'impact dans ' : 'danger actif · '}{(Math.max(0, nearbyHazard.remaining) / 60).toFixed(1)} s
      </strong>}
    </div>}
    {contract && contract.status !== 'claimed' && <div className={styles.objective} data-hunt-contract={contract.id}>
      <span>{contract.status === 'ready' ? 'Contrat accompli · à rapporter au clan' : contract.label}</span>
      <strong>{contract.status === 'ready' ? 'Rejoins un hall de clan ou la capitale pour consigner la prise.' : contract.steps.find(step => !step.done)?.label}</strong>
    </div>}
    <div className={styles.actions} role="group" aria-label="Actions de combat">
      {actions.map(action => {
        const lowEnergy = (player?.energy ?? 100) < action.cost;
        const commit = regional && action.id !== 'dodge' ? Math.max(hunts.regionalCombatV243?.attackCommitTicks ?? 0, hunts.invulnerableTicks) : 0;
        const cooldown = Math.max(action.cooldown, commit), unavailable = disabled || cooldown > 0 || lowEnergy;
        const secondary = cooldown > 0 ? (commit > action.cooldown ? 'Geste en cours · ' : '') + (cooldown / 60).toFixed(1) + ' s'
          : lowEnergy ? 'Énergie insuffisante' : action.cost ? action.cost + ' énergie' : 'Portée courte';
        return <button key={action.id} type="button" className={styles.action} disabled={!onAction || unavailable}
          onClick={() => onAction?.(action.id)} data-hunt-action={action.id}
          aria-label={`${action.label} (${action.key})${unavailable ? ' · ' + secondary : ''}`}>
          <kbd>{action.key}</kbd><span>{action.label}<small>{secondary}</small></span>
        </button>;
      })}
    </div>
  </section>;
}
function contractDestination(contract: HuntContractViewV242, hunts: HuntsStateV242, zoneId?: string | null): HuntGuideTargetV242 | null {
  if (!zoneId || contract.status !== 'active') return null;
  const zone = hunts.zones[zoneId]; if (!zone) return null;
  const expected = contract.id.endsWith('-survey') ? `cave-${contract.region}-upper` : contract.id.endsWith('-guardian') ? `cave-${contract.region}-lower` : `elite-${contract.region}`;
  if (expected !== zoneId) return null;
  const step = contract.steps.find(value => !value.done); if (!step || step.id === 'enter' || step.id === 'record') return null;
  const role = step.id === 'guards' ? 'guard' : step.id;
  const target = zone.enemies.find(enemy => enemy.role === role && enemy.hp > 0 && enemy.phase !== 'sealed');
  return target ? { x: target.home.x, y: target.home.y, zoneId, label: target.label } : null;
}
/** Accessible contract details live in the journal/pause panel, not over the battle. */
export function HomeworldHuntJournalV242({ hunts, region, zoneId, onGuide }: {
  hunts: HuntsStateV242; region?: HomeworldRegionIdV68; zoneId?: string | null; onGuide?: (target: HuntGuideTargetV242) => void;
}) {
  const contracts = huntContractViewsV242(hunts, region);
  return <section className={styles.journal} aria-label="Contrats des souterrains et territoires élites" data-hunt-journal-v242>
    <header><span className={styles.eyebrow}>Registre de chasse</span><h3>{region ? HOMEWORLD_REGIONS_V68[region].name : 'Souterrains et grandes chasses'}</h3>
      <p>Les objectifs s’accomplissent sur place. Rapporte les prises vivant dans un hall de clan ou à la capitale pour recevoir les récompenses ; un secours ne les consigne pas.</p>
    </header>
    <div className={styles.contracts}>{contracts.map(contract => {
      const completed = contract.steps.filter(step => step.done).length;
      const destination = contractDestination(contract, hunts, zoneId);
      const access = contract.id.startsWith('elite-') ? eliteAccessV242(hunts.progression, contract.region) : null;
      return <article className={styles.contract} key={contract.id} data-hunt-contract={contract.id} data-status={contract.status}>
        <div className={styles.contractHead}><span className={styles.eyebrow}>{contract.id.startsWith('elite-') ? 'Territoire élite' : 'Souterrain'} · {HOMEWORLD_REGIONS_V68[contract.region].clan}</span>
          <span className={styles.status}>{contract.status === 'claimed' ? 'Consigné' : contract.status === 'ready' ? 'À rapporter' : `${completed}/${contract.steps.length}`}</span></div>
        <h4>{contract.label}</h4><p>{contract.description}</p>
        {access && !access.allowed && <p className={styles.locked} data-hunt-access="locked">Accès différé · {access.reason}</p>}
        <ol className={styles.steps}>{contract.steps.map(step => <li key={step.id} data-done={step.done || contract.status === 'claimed'}>
          <span aria-hidden="true">{step.done || contract.status === 'claimed' ? '✓' : '◇'}</span><span>{step.label}</span>
          <span className={styles.srOnly}>{step.done || contract.status === 'claimed' ? 'Accompli' : 'À accomplir'}</span>
        </li>)}</ol>
        <div className={styles.rewards}><strong>{contract.status === 'claimed' ? 'Récompense déjà consignée' : 'Récompense après retour'}</strong>
          <span>{contract.reward.honor} honneur · {contract.reward.marks} marques</span>
          {Object.entries(contract.reward.materials).map(([name, amount]) => <span key={name}>{amount} × {name}</span>)}
          {contract.reward.trophy && <span>{contract.reward.trophy}</span>}
        </div>
        {destination && onGuide && <button className={styles.guide} type="button" onClick={() => onGuide(destination)}>Guider vers {destination.label}</button>}
      </article>;
    })}</div>
    <details className={styles.help}><summary>Techniques de chasse et retours au clan</summary>
      <p><kbd>X</kbd> : lames de poignet. <kbd>C</kbd> : tir plasma dans la direction du chasseur, 12 énergie. <kbd>V</kbd> : esquive dans cette direction, 20 énergie. <kbd>E</kbd> reste réservé aux lieux et aux relevés.</p>
      <p>Les tracés orange annoncent la zone d’une attaque. Une charge suit son axe ; une onde laisse un centre sûr. L’anneau vert marque une récupération où les dominants subissent davantage de dégâts.</p>
      {hunts.regionalCombatV243 && <>
        <p>Une attaque engage brièvement le geste suivant. Les secteurs pleins au bord nervuré indiquent une garde frontale : attaque par le flanc ou pendant la récupération. Chaque nouvelle zone hachurée possède son propre avertissement, puis sa durée de danger ; elle peut subsister après la chute de sa source.</p>
        {region && <p><strong>{regionalCombatProfileV243(region).label}.</strong> {regionalCombatProfileV243(region).counter}</p>}
      </>}
      <p>Les boss mondiaux s’éveillent après la chute du dominant et du géant du territoire pendant la même sortie. Les prises nommées et les contrats sont rémunérés une seule fois ; les prédateurs ordinaires sont plafonnés par région et par sortie.</p>
    </details>
  </section>;
}
export default HomeworldHuntJournalV242;
