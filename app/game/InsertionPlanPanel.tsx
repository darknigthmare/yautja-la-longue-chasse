'use client';

import { shipForId, type ShipId } from './shipCatalogue';
import type { MissionId } from './types';
import { EXPEDITION_CARE_COST, EXPEDITION_MEMBERS, expeditionMember, expeditionMemberIds,
  isExpeditionCrewId, planetInsertionPressure,
  shipSupportsSurfaceInsertion, triadRecommendedForMission, type ExpeditionMemberId,
  type ExpeditionRoster, type PlanetInsertionPlan } from './systems/planetInsertion';
import { SHIP_INSERTION_ENERGY, shipInsertionCharge, type ShipInsertionEnergy } from './systems/shipInsertionEnergy';
import type { CompanionDepartureOfferV29 } from './systems/companionDepartureV29';
import styles from './InsertionPlanPanel.module.css';

interface Props {
  plan: PlanetInsertionPlan;
  missionId: MissionId;
  shipId: ShipId;
  ownerCreatedAt: string;
  roster?: ExpeditionRoster | null;
  clanMarks: number;
  shipEnergy?: ShipInsertionEnergy | null;
  onRecharge: (shipId: ShipId, expectedCharge: number) => void;
  campaignAccess: { allowed: boolean; reason: string };
  busy: boolean;
  boardingIssue: (id: ExpeditionMemberId) => string | null;
  departureFor?: (id: ExpeditionMemberId) => CompanionDepartureOfferV29 | null;
  onPrepare?: (id: ExpeditionMemberId, expectedShipId: ShipId) => void;
  onChange: (plan: PlanetInsertionPlan) => void;
  onRecruit: (id: ExpeditionMemberId) => void;
  onAssign: (id: ExpeditionMemberId, expectedShipId: ShipId) => void;
  onReserve: (id: ExpeditionMemberId, expectedShipId: ShipId) => void;
  onCare: (id: ExpeditionMemberId, expectedAvailability: 'recovering' | 'missing') => void;
}

export default function InsertionPlanPanel({ plan, missionId, shipId, ownerCreatedAt, roster, clanMarks, shipEnergy, onRecharge,
  campaignAccess, busy, boardingIssue, departureFor, onPrepare, onChange, onRecruit, onAssign, onReserve, onCare }: Props) {
  const pressure = planetInsertionPressure(plan);
  const surfaceCapable = shipSupportsSurfaceInsertion(shipId);
  const selected = expeditionMemberIds(plan);
  const departures = new Map(EXPEDITION_MEMBERS.map(member => [member.id, departureFor?.(member.id) ?? null]));
  const blockers = new Map(EXPEDITION_MEMBERS.map(member => {
    const departure = departures.get(member.id);
    return [member.id, departure ? departure.ready ? null : departure.reason : boardingIssue(member.id)];
  }));
  const ready = selected.length === 2 && selected.every(id => !blockers.get(id));
  const choosePartner = (slot: number, raw: string) => {
    const id = expeditionMember(raw)?.id;
    const other = selected[1 - slot];
    if (!id || !other || id === other || blockers.get(id)) return;
    onChange({ ...plan, memberIds: slot === 0 ? [id, other] : [other, id] });
  };
  const ship = shipForId(shipId);
  const charge = shipInsertionCharge(shipEnergy, ownerCreatedAt, shipId);
  const cloakAffordable = charge !== null && charge - SHIP_INSERTION_ENERGY.cloakCost >= SHIP_INSERTION_ENERGY.safetyReserve;
  return <section className={styles.panel} aria-labelledby="insertion-title" data-insertion-plan={`${plan.method}-${plan.team}`}>
    <header><span>Préparation de l’incursion</span><h2 id="insertion-title">Choisir l’approche</h2>
      <p>Vaisseau sélectionné : <strong>{ship.name}</strong></p></header>
    <fieldset disabled={busy} className={styles.choices}>
      <legend>Insertion</legend>
      <label data-selected={plan.method === 'pod'}><input type="radio" name="insertion-method" value="pod"
        checked={plan.method === 'pod'} onChange={() => onChange({ version: 1, method: 'pod', team: plan.team, ...(plan.memberIds ? { memberIds: plan.memberIds } : {}) })} />
        <span><strong>Capsule</strong><small>Signature limitée. Le vaisseau reste en altitude.</small></span></label>
      <label data-selected={plan.method === 'ship'}><input type="radio" name="insertion-method" value="ship"
        checked={plan.method === 'ship'} disabled={!campaignAccess.allowed || !surfaceCapable}
        onChange={() => onChange({ ...plan, method: 'ship' })} />
        <span><strong>Poser le vaisseau</strong><small>{surfaceCapable
          ? 'Débarquement direct. Le bruit et la coque révèlent la zone d’arrivée.'
          : 'Cette coque reste en orbite. Choisis une coque compatible pour te poser.'}</small></span></label>
    </fieldset>
    {plan.method === 'ship' && <fieldset disabled={busy || !campaignAccess.allowed || !surfaceCapable} className={styles.energy}>
      <legend>Camouflage d’approche</legend>
      <label><input type="checkbox" aria-label="Camouflage optique du vaisseau" checked={!!plan.shipCloak}
        disabled={!plan.shipCloak && !cloakAffordable}
        onChange={event => onChange({ ...plan, shipCloak: event.target.checked })} />
        <span><strong>Activer avant la descente</strong><small>La coque est moins visible. Les moteurs et la proximité peuvent encore signaler l’arrivée.</small></span></label>
      <p data-insertion-energy="true" data-charge={charge ?? 'unavailable'} data-after-cloak={cloakAffordable ? charge! - SHIP_INSERTION_ENERGY.cloakCost : 'unavailable'}>
        Énergie auxiliaire : <strong>{charge ?? 'indisponible'} / {SHIP_INSERTION_ENERGY.capacity}</strong>.
        {' '}Un cycle de camouflage consomme {SHIP_INSERTION_ENERGY.cloakCost} ; {SHIP_INSERTION_ENERGY.safetyReserve} restent réservés.
        {plan.shipCloak && cloakAffordable && <> Après l’approche : <strong>{charge! - SHIP_INSERTION_ENERGY.cloakCost} / {SHIP_INSERTION_ENERGY.capacity}</strong>.</>}
      </p>
      {!cloakAffordable && <p className={styles.notice}>Recharge la réserve ou pars sans camouflage. L’arrivée reste possible sans cette option.</p>}
      {charge !== null && charge < SHIP_INSERTION_ENERGY.capacity && <button type="button" className="ghost-button"
        disabled={clanMarks < SHIP_INSERTION_ENERGY.rechargeMarks} onClick={() => onRecharge(shipId, charge)}>
        Recharger le vaisseau · {SHIP_INSERTION_ENERGY.rechargeMarks} marques
      </button>}
      <p>Le cycle est débité au départ confirmé. Passer ou reprendre la cinématique ne consomme rien de plus. Le camouflage se coupe avant le posé pour le débarquement.</p>
    </fieldset>}
    <fieldset disabled={busy} className={styles.choices}>
      <legend>Équipe de chasse</legend>
      <label data-selected={plan.team === 'solo'}><input type="radio" name="insertion-team" value="solo"
        checked={plan.team === 'solo'} onChange={() => onChange({ version: 1, method: plan.method, team: 'solo', ...(plan.shipCloak ? { shipCloak: true } : {}) })} />
        <span><strong>Chasseur seul</strong><small>Approche autonome et empreinte réduite.</small></span></label>
      <label data-selected={plan.team === 'triad'}><input type="radio" name="insertion-team" value="triad"
        checked={plan.team === 'triad'} disabled={!campaignAccess.allowed} onChange={() => onChange({ ...plan, team: 'triad' })} />
        <span><strong>Incursion du trio</strong><small>Ton chasseur et deux partenaires affectés à cette coque. Progression et extraction en groupe.</small></span></label>
    </fieldset>
    {plan.team === 'triad' && campaignAccess.allowed && <fieldset disabled={busy} className={styles.composition}>
      <legend>Composition du trio</legend>
      {selected.map((id, slot) => <label key={slot}>
        {slot === 0 ? 'Premier partenaire' : 'Second partenaire'}
        <select data-expedition-slot={slot + 1} value={id} onChange={event => choosePartner(slot, event.target.value)}>
          {EXPEDITION_MEMBERS.map(member => <option key={member.id} value={member.id}
            disabled={member.id === selected[1 - slot] || !!blockers.get(member.id)}>
            {member.name} · {member.role}
          </option>)}
        </select>
      </label>)}
    </fieldset>}
    {!campaignAccess.allowed && <p className={styles.notice}>{campaignAccess.reason}</p>}
    {triadRecommendedForMission(missionId) && <p className={styles.recommendation}>Le trio est conseillé pour cette cible. Le départ en solo reste possible.</p>}
    <div className={styles.pressure} aria-live="polite" aria-atomic="true">
      <strong>{plan.method === 'ship' ? plan.shipCloak ? 'Signature visuelle atténuée' : 'Zone d’arrivée signalée' : plan.team === 'triad' ? 'Trois signatures de descente' : 'Approche discrète'}</strong>
      <p>{pressure.extraPatrols > 0
        ? `Jusqu’à ${pressure.extraPatrols} ennemis supplémentaires sur des positions praticables, et ${pressure.searchSeconds} secondes de recherche autour de l’insertion.`
        : 'Aucune patrouille ajoutée par l’insertion. Les rencontres habituelles restent présentes.'}</p>
      {plan.method === 'ship' && <p>{plan.shipCloak
        ? 'Le camouflage réduit les patrouilles et l’alerte initiales. Des indices d’arrivée subsistent : éloigne-toi de la zone pour reprendre l’avantage.'
        : 'Les ennemis connaissent le point d’atterrissage. Romps leur ligne de vue et quitte la zone pour reprendre l’avantage.'}</p>}
    </div>
    {campaignAccess.allowed && <div className={styles.roster} aria-label="Préparation des compagnons">
      {EXPEDITION_MEMBERS.map(member => {
        const clanCrew = isExpeditionCrewId(member.id);
        const entry = roster?.members.find(candidate => candidate.id === member.id);
        const assigned = entry?.assignedShipId === shipId;
        const blocker = blockers.get(member.id);
        const departure = departures.get(member.id);
        const unavailable = entry && entry.availability !== 'ready';
        const careAvailability = entry?.availability === 'recovering' || entry?.availability === 'missing'
          ? entry.availability : null;
        const needsCare = careAvailability !== null;
        const careCost = careAvailability ? EXPEDITION_CARE_COST[careAvailability] : 0;
        const canRecruit = departure ? departure.legacy.canRecruit || departure.canRegisterInstalled : !entry;
        const canAssign = departure ? departure.legacy.canAssign : entry && !unavailable && !assigned && !clanCrew;
        const canReserve = departure ? departure.legacy.canReserve : entry?.assignedShipId && !clanCrew;
        const careAvailable = needsCare && (!departure || departure.nextAction?.kind === 'care');
        const preparation = departure?.nextAction?.kind !== 'care' ? departure?.nextAction : null;
        return <article key={member.id} data-expedition-member={member.id} data-availability={entry?.availability ?? 'unrecruited'}
          data-companion-departure-status={departure?.status}
          data-assigned-ship={entry ? entry.assignedShipId ?? 'reserve' : 'unrecruited'}>
          <h3>{member.name}<small>{member.role}</small></h3>
          <p>{departure?.reason ?? (!entry ? member.invitation : entry.availability === 'dead' ? 'Décédé : son dossier est conservé. Aucun soin ni nouveau départ ne le ramène.'
            : entry.availability === 'missing' ? 'Resté sur le terrain. Un rapatriement du clan est nécessaire avant les soins.'
            : entry.availability === 'recovering' ? 'Rapatrié, en attente de soins avant le prochain départ.'
              : assigned ? blocker ?? 'Prêt à embarquer dans le vaisseau sélectionné.' : 'Disponible pour une prochaine affectation.')}</p>
          {entry && <p>{entry.availability === 'dead' ? entry.assignedShipId === null
            ? 'Dossier conservé ; quartier libéré.' : `Ancienne affectation conservée : ${shipForId(entry.assignedShipId).name}.`
            : entry.assignedShipId === null
            ? 'En réserve : recruté, sans affectation à un vaisseau.'
            : `Affecté à : ${shipForId(entry.assignedShipId).name}.`}</p>}
          {assigned && entry?.availability !== 'dead' && <span className={styles.ready}>Affectation confirmée</span>}
          <div className={styles.rosterActions}>
            {canRecruit && <button type="button" className="ghost-button" disabled={busy}
              data-companion-recruit-v29={member.id} onClick={() => onRecruit(member.id)}>
              {clanCrew ? 'Inscrire depuis l’alcôve équipée' : `Recruter ${member.name}`}
            </button>}
            {careAvailable && <button type="button" className="ghost-button" disabled={busy}
              onClick={() => { if (careAvailability) onCare(member.id, careAvailability); }}>
              {entry.availability === 'missing' ? 'Organiser le rapatriement' : 'Rejoindre les soins'} · {careCost} marques au poste
            </button>}
            {canAssign && <button type="button" className="ghost-button" disabled={busy}
              data-companion-assign-v29={member.id}
              onClick={() => onAssign(member.id, shipId)}>
              Affecter au vaisseau
            </button>}
            {canReserve && entry?.assignedShipId && <button type="button" className="ghost-button" disabled={busy}
              data-companion-reserve-v29={member.id}
              onClick={() => onReserve(member.id, entry.assignedShipId!)}>
              {entry.availability === 'dead' ? 'Libérer l’ancienne affectation' : 'Mettre en réserve'}
            </button>}
            {preparation && <button type="button" className="ghost-button" disabled={busy || !onPrepare}
              data-companion-prepare-v29={member.id}
              onClick={() => { if (!busy) onPrepare?.(member.id, shipId); }}>
              {preparation.label}
            </button>}
          </div>
        </article>;
      })}
      {plan.team === 'triad' && !ready && <p className={styles.notice}>Choisis deux partenaires disponibles pour cette coque.</p>}
      <p className={styles.care}>Suis l’étape indiquée pour chaque compagnon. Les installations et les transferts de quartier se confirment au quai.
        {' '}En chasse, donne les ordres de suivi ou d’attente et stabilise un allié avec une charge de médicomp. Rassemble les trois chasseurs au point d’extraction. Solde : {clanMarks} marques.</p>
    </div>}
  </section>;
}
