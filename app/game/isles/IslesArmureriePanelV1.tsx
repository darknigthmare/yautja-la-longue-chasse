"use client";
/** The Isles · panneau de l'armurerie, des échanges entre clans et de l'entretien du vaisseau (Story ISLES-LOT-L, GD3 et GD5).
 * Même présentation que les panneaux de terrain et d'escouade du biomask ; la logique est dans islesArmurerieEchangesV1. */
import type {IslesArmurerieVueV1} from "./islesArmurerieEchangesV1";
import styles from "../IslesModeV1.module.css";

/** Un ordre du panneau, appliqué par le mode à la trame suivante (au repaire seulement). */
export type IslesArmurerieCommandV1 =
  | {type: "equiper"; piece: string}
  | {type: "retirer"; emplacement: string}
  | {type: "fabriquer"; piece: string}
  | {type: "echanger"; clan: string; offre: string}
  | {type: "servir"; clan: string; service: string}
  | {type: "entretenir"}
  /** Parures du rite d'Infestation : portées ou retirées n'importe où (elles n'apportent rien). */
  | {type: "parure-porter"; parure: string}
  | {type: "parure-retirer"; slot: string};

const VOIES: Record<string, string> = {rang: "Armurerie du clan", trophee: "Trophée par trophée", fabrication: "Forge du repaire"};

/** Le panneau : matériaux, pièces par voie d'obtention, clans voisins, vaisseau. */
export function IslesArmureriePanelV1({value, paused, onCommand, onClose}: {value: IslesArmurerieVueV1; paused: boolean; onCommand: (command: IslesArmurerieCommandV1) => void; onClose: () => void}) {
  const m = value.materiaux, off = paused || !value.auRepaire;
  return <section className={styles.fieldPanel} aria-label="Armurerie et échanges" data-isles-armurerie-panel>
    <header><h2>Armurerie et échanges</h2><button type="button" onClick={onClose}>Fermer</button></header>
    <p>Os {m.bone} · cuir {m.leather} · composants {m.components}. Aucune monnaie : les clans échangent des matériaux et se doivent des faveurs.</p>
    {!value.auRepaire && <p role="note">Rejoignez un repaire découvert : la forge, la soute du vaisseau et les émissaires des clans s’y trouvent.</p>}
    <h3>Pièces portées</h3>
    <ul>{value.emplacements.map(slot => <li key={slot.id} data-isles-armurerie-slot={slot.id}>{slot.label} : {slot.portee ?? "rien"}
      {slot.portee && <> <button type="button" disabled={off} onClick={() => onCommand({type: "retirer", emplacement: slot.id})}>Retirer</button></>}</li>)}</ul>
    {(["rang", "trophee", "fabrication"] as const).map(voie => <div key={voie}>
      <h3>{VOIES[voie]}</h3>
      <ul>{value.pieces.filter(piece => piece.voie === voie).map(piece => <li key={piece.id} data-isles-armurerie-piece={piece.id} data-obtenue={piece.obtenue ? "true" : "false"}>
        <b>{piece.label}</b> · {piece.effet}{piece.portee ? " · portée" : ""}
        {piece.texte && <><br/><small>{piece.texte}</small></>}
        {!piece.obtenue && piece.condition && <><br/><small>{piece.condition}</small></>}
        {piece.cout && !piece.obtenue && <><br/><small>Coût : {piece.cout}</small></>}
        <div className={styles.panelButtons}>
          {piece.obtenue && !piece.portee && <button type="button" disabled={off || !piece.peutEquiper} onClick={() => onCommand({type: "equiper", piece: piece.id})}>Porter</button>}
          {piece.voie === "fabrication" && !piece.obtenue && <button type="button" disabled={off || !piece.peutFabriquer} onClick={() => onCommand({type: "fabriquer", piece: piece.id})}>Forger</button>}
        </div>
      </li>)}</ul>
    </div>)}
    {value.parures ? <div data-isles-armurerie-parures>
      <h3>Parures du rite d’Infestation</h3>
      <p><small>{value.parures.note}</small></p>
      <ul>{value.parures.items.map(item => <li key={item.id} data-isles-armurerie-parure={item.id} data-obtenue={item.unlocked ? "true" : "false"}>
        <b>{item.label}</b> · {item.slotLabel}{item.worn ? " · portée" : ""}
        <br/><small>{item.description}</small>
        <br/><small>{item.unlocked ? "Gagnée : " : "À gagner : "}{item.fact}</small>
        <div className={styles.panelButtons}>
          {item.unlocked && !item.worn && <button type="button" disabled={paused} onClick={() => onCommand({type: "parure-porter", parure: item.id})}>Porter</button>}
          {item.worn && <button type="button" disabled={paused} onClick={() => onCommand({type: "parure-retirer", slot: item.slot})}>Retirer</button>}
        </div>
      </li>)}</ul>
    </div> : null}
    <h3>Clans voisins</h3>
    {value.clans.map(clan => <div key={clan.id} data-isles-armurerie-clan={clan.id}>
      <p><b>{clan.nom}</b> · émissaire {clan.emissaire}{clan.ouvert ? " · vous doit " + clan.faveurs + " faveur(s)" : " · " + clan.raison}</p>
      {clan.ouvert && <><small>{clan.coutume}</small>
        <div className={styles.panelButtons}>
          {clan.offres.map(offre => <button type="button" key={offre.id} disabled={off || !offre.peut} title={offre.reste ? undefined : "Revenez demain."}
            onClick={() => onCommand({type: "echanger", clan: clan.id, offre: offre.id})}>{offre.texte} ({offre.reste} aujourd’hui)</button>)}
          {clan.services.map(service => <button type="button" key={service.id} disabled={off || !service.peut}
            onClick={() => onCommand({type: "servir", clan: clan.id, service: service.id})}>{service.label} · {service.faveurs} faveur(s)</button>)}
        </div></>}
    </div>)}
    <h3>Vaisseau</h3>
    <p data-isles-armurerie-vaisseau={value.vaisseau.usure}>Usure {value.vaisseau.usure} / {value.vaisseau.max}{value.vaisseau.immobilise ? " · immobilisé" : value.vaisseau.alerte ? " · entretien à prévoir" : ""}</p>
    <meter min={0} max={value.vaisseau.max} value={value.vaisseau.usure}/>
    <div className={styles.panelButtons}><button type="button" disabled={off || !value.vaisseau.peutEntretenir} onClick={() => onCommand({type: "entretenir"})}>Entretenir : {value.vaisseau.entretien}</button></div>
  </section>;
}
