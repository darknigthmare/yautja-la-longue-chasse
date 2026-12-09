import type { SaveGame } from '../types';
import { inspectClanShipDocking } from './clanShipDocking';
import { shipReceiptV161 } from './shipReceiptV161';
import {
  createSpaceRoutesV159, inspectSpaceRoutesV159, spaceHullForPersonalShipV159,
  type SpaceRoutesStateV159,
} from './spaceRoutesV159';
import { serviceSpaceRouteHullR1C } from './spaceRouteHullR1C';
import {
  installSpaceHullKitR1D, purchaseSpaceHullKitR1D,
  SPACE_HULL_KIT_PRICE_R1D, type SpaceHullKitShipR1D,
} from './spaceHullSupplyR1D';

/** The actual Clan Ship hangar is the sole source of this original repair kit.
 * No global player inventory is bypassed: the kit has its own V159 ship locker
 * and is paid for in the campaign's existing clan marks. */
export type SpaceHullDockActionR1D =
  | {kind:'buy-kit'; expectedPurchaseSerial:number; expectedPriceMarks:number}
  | {kind:'diagnose-hull' | 'install-kit'};
export type SpaceHullDockSaveR1D = Pick<SaveGame,
  'createdAt' | 'profile' | 'prologue' | 'shipAcquisitionV89' | 'clanShipDocking' | 'spaceRoutesV159'>;
export interface SpaceHullDockResultR1D {
  accepted:boolean;
  state:SpaceRoutesStateV159 | null;
  clanMarks:number;
  message:string;
}

/** Pure preparatory transaction; GameClient writes state + marks in ONE write. */
export function actSpaceHullDockServiceR1D(
  save:SpaceHullDockSaveR1D, action:SpaceHullDockActionR1D,
):SpaceHullDockResultR1D {
  const inspected=inspectSpaceRoutesV159(save.spaceRoutesV159,save.createdAt);
  const old=inspected.state;
  const marks=save.profile.clanMarks;
  const refuse=(message:string):SpaceHullDockResultR1D=>({accepted:false,state:old,clanMarks:marks,message});
  if (!action || typeof action !== 'object' ||
      !['buy-kit','diagnose-hull','install-kit'].includes(String(action.kind)))
    return refuse('Commande d’atelier inconnue.');
  if (inspected.status !== 'absent' && inspected.status !== 'valid')
    return refuse('Carnet spatial incompatible. Aucune réparation ni dépense effectuée.');
  const dock=inspectClanShipDocking(save.clanShipDocking,save.createdAt).state;
  const owned=shipReceiptV161(save).receipt;
  if (!dock || dock.status !== 'aboard' || dock.roomId !== 'hangar' ||
      !owned || dock.personalShipId !== owned.shipId)
    return refuse('Rejoignez physiquement le hangar du Clan Ship avec la coque dont les droits sont attestés.');
  if (!Number.isSafeInteger(marks) || marks < 0 || marks > 1_000_000_000)
    return refuse('La réserve de marques de clan est illisible.');
  const state=structuredClone(old ?? createSpaceRoutesV159(save.createdAt));
  if (state.trip) return refuse('Terminez ou sécurisez votre trajet avant toute intervention au hangar du clan.');
  const ship:SpaceHullKitShipR1D={shipId:owned.shipId,instanceId:owned.instanceId};
  const hull=spaceHullForPersonalShipV159(state,{shipId:ship.shipId,instanceId:ship.instanceId,
    owned:true,source:'recu-chantier-v89',reason:null,docked:true});
  if (action.kind === 'buy-kit') {
    if (!Number.isSafeInteger(action.expectedPurchaseSerial) ||
        action.expectedPurchaseSerial !== (state.shipHullSuppliesR1D?.purchaseSerial ?? 0) ||
        action.expectedPriceMarks !== SPACE_HULL_KIT_PRICE_R1D)
      return refuse('Le devis ou le stock de votre casier a changé : vérifiez-le avant de confirmer l’achat.');
    const bought=purchaseSpaceHullKitR1D(state.shipHullSuppliesR1D,save.createdAt,ship,marks);
    if (!bought) return refuse('Casier plein, marques insuffisantes ou fiche de pièces incompatible.');
    state.shipHullSuppliesR1D=bought.supply;
    return {accepted:true,state,clanMarks:bought.clanMarks,
      message:'Kit de réparation payé et rangé dans le casier de la coque. Aucune restauration de blindage avant installation.'};
  }
  if (action.kind === 'diagnose-hull') {
    const inspected=serviceSpaceRouteHullR1C(state.hullConditionsR1C,save.createdAt,ship,'diagnose');
    if (!inspected) return refuse('Une coque réellement endommagée et jamais diagnostiquée est requise.');
    state.hullConditionsR1C=inspected.records;
    return {accepted:true,state,clanMarks:marks,message:inspected.message};
  }
  const installed=installSpaceHullKitR1D(state.shipHullSuppliesR1D,save.createdAt,ship,hull,null);
  if (!installed) return refuse('Kit, diagnostic ou coque compatible manquant ; aucun matériel consommé.');
  state.shipHullSuppliesR1D=installed.supply;
  state.hullConditionsR1C=state.hullConditionsR1C!.map(record =>
    record.hullInstanceId === ship.instanceId ? installed.hull : record);
  return {accepted:true,state,clanMarks:marks,
    message:`Kit ${installed.purchaseId} installé dans le hangar : coque de ${hull!.integrityPercent} % à ${installed.hull.integrityPercent} %. Nouveau diagnostic requis avant autre installation.`};
}
