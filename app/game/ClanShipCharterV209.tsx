import { useState, type CSSProperties } from 'react';
import { CLAN_SHIP_RECRUITS, type ClanShipNpcId, type ClanShipOperationsAction, type ClanShipOperationsState } from './systems/clanShipOperations';
import { charterOf, charterOrder, CREW_REST_LIMIT, type CharterOrder } from './systems/clanShipCharterV209';
import type { ClanShipRoomId } from './systems/clanShipDocking';
import styles from './ClanShipCharterV209.module.css';

function Dial({ id, title, value }: { id: string; title: string; value: number }) {
  return <div className={styles.dial} data-charter-dial={id}>
    <div className={styles.readout}><span>{title}</span><b>{value}/100</b></div>
    <div className={styles.face} role="meter" aria-label={title} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}
      style={{ backgroundImage: `url(/game/interface/v208/clan-charter/${id}.webp)` }}>
      <span style={{ '--edge': `${(107 + (358 * value / 100)) / 512 * 100}%` } as CSSProperties} />
    </div>
  </div>;
}

export default function ClanShipCharterV209({ state, room, available, suspended, navigate, act }: {
  state: ClanShipOperationsState; room: ClanShipRoomId; available: readonly ClanShipNpcId[]; suspended: boolean;
  navigate(room: ClanShipRoomId): void; act(action: ClanShipOperationsAction): boolean;
}) {
  const [chosen, choose] = useState<ClanShipNpcId | null>(null);
  const crew = CLAN_SHIP_RECRUITS.filter(person => state.recruitedNpcIds.includes(person.id));
  const selected = crew.find(person => person.id === chosen) ?? crew[0];
  const charter = charterOf(state);
  const posted = selected && available.includes(selected.id);
  const service = (order: CharterOrder, label: string) => {
    const view = charterOrder(state, order, room, available);
    return <div className={styles.service}><button type="button" disabled={suspended || 'issue' in view}
      onClick={() => act({ type: 'charter-work', order, expectedRevision: state.revision })}>{label}</button>
      {'issue' in view && <small>{view.issue}</small>}</div>;
  };
  const memberPicker = <>{crew.length ? <label className={styles.crew}>Membre du cercle
    <select value={selected?.id ?? ''} onChange={event => choose(event.target.value as ClanShipNpcId)}>
      {crew.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}</select>
  </label> : <p>Aucun membre recruté.</p>}</>;
  if (room === 'hangar') return <section className={styles.panel} aria-label="Service des soutes et de la coque">
    <h3>Service du hangar</h3>
    <p>Vivres {charter.provisions}/100 · Matériaux {charter.materials}/100 · Coque {charter.hull}/100</p>
    {service({kind:'unload'}, 'Décharger le lot du quai · +24 vivres et +16 matériaux')}
    {service({kind:'repair'}, 'Consolider la coque · 12 matériaux pour +20 de condition')}
    <button type="button" disabled={suspended} onClick={() => navigate('conseil')}>Rejoindre la table de charte</button>
  </section>;
  if (room === 'soins') return <section className={styles.panel} aria-label="Relève de quart aux soins"><h3>Relève de quart</h3>
    {memberPicker}{selected && <><p>{posted ? 'À bord' : 'Hors du bord'} · Fatigue {charter.fatigue[selected.id] ?? 0}/100</p>
      {service({kind:'relieve',member:selected.id}, 'Accorder un quart de repos · 4 vivres pour −40 de fatigue')}</>}
    <button type="button" disabled={suspended} onClick={() => navigate('conseil')}>Rejoindre la table de charte</button>
  </section>;
  if (room !== 'conseil') return null;
  return <section className={styles.panel} aria-label="Table de charte du navire collectif" data-charter-table>
    <h3>Table de charte</h3>
    <div className={styles.grid}><Dial id="reserves" title="Vivres" value={charter.provisions}/>
      <Dial id="reserves" title="Matériaux" value={charter.materials}/>
      <Dial id="coque" title="État de la coque" value={charter.hull}/>
      <Dial id="moral" title="Moral de l’équipage" value={charter.morale}/>
    </div>
    {memberPicker}{selected && <div><Dial id="fatigue" title={'Fatigue · '+selected.name} value={charter.fatigue[selected.id] ?? 0}/>
      <small>{!posted ? 'Hors du bord.' : (charter.fatigue[selected.id] ?? 0) >= CREW_REST_LIMIT ? 'Demande une relève avant de repartir.' : 'Apte à la prochaine sortie.'}</small></div>}
    {service({kind:'share'}, 'Partager les rations · 8 vivres pour +15 de moral')}
    <div className={styles.routes}><button type="button" disabled={suspended} onClick={() => navigate('hangar')}>Ravitaillement et réparations au hangar</button>
      <button type="button" disabled={suspended} onClick={() => navigate('soins')}>Relèves aux soins</button></div>
    <details><summary>Conditions de départ</summary><p>Une sortie spatiale engage 8 vivres, l’escorte collective en engage 14. Le bord exige 25 de moral. Le seuil de coque est de 50 pour l’interception et l’escorte collective, 25 pour les autres sorties. À 75 de fatigue, un membre laisse sa place. L’escorte collective réclame les six spécialistes reposés.</p></details>
  </section>;
}
