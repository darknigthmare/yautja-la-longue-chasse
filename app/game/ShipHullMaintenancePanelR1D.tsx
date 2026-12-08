"use client";

import { useState } from "react";
import type { SaveGame } from "./types";
import { shipReceiptV161 } from "./systems/shipReceiptV161";
import { spaceHullForPersonalShipV159 } from "./systems/spaceRoutesV159";
import {
  hullKitStockR1D, SPACE_HULL_KIT_HISTORY_R1D, SPACE_HULL_KIT_PRICE_R1D,
  SPACE_HULL_KIT_SLOTS_R1D, SPACE_HULL_KIT_GAIN_R1D,
} from "./systems/spaceHullSupplyR1D";
import type { SpaceHullDockActionR1D } from "./systems/spaceHullDockServiceR1D";
import styles from "./ShipHullMaintenancePanelR1D.module.css";

export interface ShipHullMaintenancePanelR1DProps {
  save: SaveGame;
  disabled?: boolean;
  onAction: (action: SpaceHullDockActionR1D) => { accepted:boolean; message:string };
}

/** The player is already in the physical Clan Ship hangar; no global shop
 * button is exposed while flying, visiting another room or being exiled. */
export default function ShipHullMaintenancePanelR1D({
  save, disabled=false, onAction,
}:ShipHullMaintenancePanelR1DProps) {
  const [message,setMessage] = useState("");
  const receipt=shipReceiptV161(save).receipt;
  const ship=receipt ? {shipId:receipt.shipId,instanceId:receipt.instanceId} : null;
  const state=save.spaceRoutesV159;
  const supply=state?.shipHullSuppliesR1D;
  const validSupply=!!ship && (!supply ||
    supply.hullInstanceId===ship.instanceId && supply.shipId===ship.shipId);
  const stock=validSupply ? hullKitStockR1D(supply) : 0;
  const condition=ship ? spaceHullForPersonalShipV159(state,
    {...ship,owned:true,source:'recu-chantier-v89',reason:null,docked:true}) : null;
  const safe=!!ship && validSupply && !state?.trip && save.clanShipDocking?.status==='aboard' &&
    save.clanShipDocking.roomId==='hangar' && save.clanShipDocking.personalShipId===ship.shipId;
  const locked=disabled || !safe;
  const order=(action:SpaceHullDockActionR1D)=>{
    if (locked) return;
    const outcome=onAction(action);
    setMessage(outcome.message);
  };
  return <section className={styles.panel} data-space-hull-maintenance-r1d
    data-hull-service-eligible={safe} aria-label="Atelier de coque au hangar du Clan Ship">
    <div className={styles.top}>
      <span className={styles.eyebrow}>CLAN SHIP / HANGAR / SERVICE DE COQUE</span>
      <h3>Atelier de réparation d'urgence</h3>
      <p>La coque et son casier de pièces restent liés au vaisseau acquis. Pas de soin automatique ni de propriété offerte.</p>
    </div>
    {!safe && <p role="status">Rejoignez réellement le hangar avec votre vaisseau personnel acquis et une route terminée.</p>}
    <div className={styles.metrics}>
      <p><span>Coque</span><strong>{condition ? `${condition.integrityPercent} %` : "Aucune avarie constatée"}</strong></p>
      <p><span>Casier de réparation</span><strong>{stock}/{SPACE_HULL_KIT_SLOTS_R1D}</strong></p>
      <p><span>Marques de clan</span><strong>{save.profile.clanMarks}</strong></p>
    </div>
    {condition && <progress max={100} value={condition.integrityPercent}
      aria-label="Intégrité de la coque réellement observée" />}
    <div className={styles.actions}>
      <button type="button" className={styles.buy}
        disabled={locked || stock>=SPACE_HULL_KIT_SLOTS_R1D ||
          (supply?.purchases.length ?? 0)>=SPACE_HULL_KIT_HISTORY_R1D ||
          save.profile.clanMarks<SPACE_HULL_KIT_PRICE_R1D}
        onClick={()=>order({kind:'buy-kit',
          expectedPurchaseCount:supply?.purchases.length ?? 0,expectedPriceMarks:SPACE_HULL_KIT_PRICE_R1D})}>
        Acquérir un kit · {SPACE_HULL_KIT_PRICE_R1D} marques
      </button>
      {condition && condition.integrityPercent>0 && condition.integrityPercent<100 && !condition.diagnosed && (
        <button type="button" disabled={locked} onClick={()=>order({kind:'diagnose-hull'})}>
          Diagnostiquer la coque
        </button>
      )}
      {condition && condition.diagnosed && condition.integrityPercent>0 && condition.integrityPercent<100 && stock>0 && (
        <button type="button" disabled={locked} onClick={()=>order({kind:'install-kit'})}>
          Installer un kit · jusqu'à +{SPACE_HULL_KIT_GAIN_R1D} points
        </button>
      )}
    </div>
    <p className={styles.hint}>Achat et installation sont deux étapes séparées et enregistrées. Les kits sont des
      éléments originaux du jeu, pas des accessoires attestés par les films. Une coque à 0 % nécessite un
      remorquage ou une récupération encore à développer.</p>
    {message && <p role="status" className={styles.result}>{message}</p>}
  </section>;
}
