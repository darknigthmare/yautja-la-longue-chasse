"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FIELD_SUPPLY_IDS_V3, type FieldSupplyAmountsV3, type FieldSupplyIdV3 } from "./systems/fieldSupplyV3";
import {
  PLANETARY_CAMP_CARGO_CAPACITY_V1,
  PLANETARY_CAMP_CARGO_LABELS_V1,
  type PlanetaryCampCargoCommandV1,
  type PlanetaryCampReloadAccessV1,
} from "./systems/planetaryCampCargoV1";
import styles from "./PlanetaryCampCargoPanelV1.module.css";

export interface PlanetaryCampCargoPanelV1Props {
  regionName: string;
  runId: string;
  revision: number;
  carried: FieldSupplyAmountsV3;
  stored: FieldSupplyAmountsV3;
  depositLimits: FieldSupplyAmountsV3;
  withdrawLimits: FieldSupplyAmountsV3;
  reload?: PlanetaryCampReloadAccessV1;
  suspended: boolean;
  onTransfer(command: PlanetaryCampCargoCommandV1): boolean;
  onClose(): void;
}

const isAmount = (value: number) => Number.isSafeInteger(value) && value >= 0;
const displayAmount = (value: number) => isAmount(value) ? String(value) : "—";

/** The campaign owner supplies confirmed quantities and commits every transfer.
 * A refused write retains its exact command; this view never predicts stock. */
export default function PlanetaryCampCargoPanelV1({
  regionName, runId, revision, carried, stored, depositLimits, withdrawLimits, reload,
  suspended, onTransfer, onClose,
}: PlanetaryCampCargoPanelV1Props) {
  const [portal, setPortal] = useState<HTMLDivElement | null>(null);
  const [pending, setPending] = useState<PlanetaryCampCargoCommandV1 | null>(null);
  const [notice, setNotice] = useState("La chasse reste en pause pendant la manipulation du dépôt.");
  const pendingRef = useRef<PlanetaryCampCargoCommandV1 | null>(null);
  const dispatching = useRef(false);
  const dialogRef = useRef<HTMLElement>(null);
  const retryRef = useRef<HTMLButtonElement>(null);
  const id = useId();
  const titleId = id + "-title", descriptionId = id + "-description", statusId = id + "-status";

  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const container = document.createElement("div");
    container.dataset.planetaryCampPortalV1 = "true";
    document.body.appendChild(container);
    const frame = window.requestAnimationFrame(() => setPortal(container));
    return () => {
      window.cancelAnimationFrame(frame);
      container.remove();
      if (previous?.isConnected) previous.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    if (!portal || suspended) return;
    const target = pending ? retryRef.current : dialogRef.current;
    target?.focus({ preventScroll: true });
    if (pending) target?.scrollIntoView({ block: "nearest", behavior: "auto" });
  }, [portal, pending, suspended]);

  useEffect(() => {
    if (!portal) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    const buttons = () => Array.from(dialog.querySelectorAll<HTMLElement>(
      'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
    )).filter(element => element.getClientRects().length > 0 && !element.closest("[inert]"));
    const keyDown = (event: KeyboardEvent) => {
      const inside = event.target instanceof Node && dialog.contains(event.target);
      if (suspended && !inside) return;
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (!suspended && !pendingRef.current && !dispatching.current) onClose();
        return;
      }
      if (event.key === "Tab") {
        event.preventDefault();
        event.stopImmediatePropagation();
        const available = buttons();
        if (!available.length) { dialog.focus({ preventScroll: true }); return; }
        const current = available.indexOf(document.activeElement as HTMLElement);
        const next = current < 0 ? (event.shiftKey ? available.length - 1 : 0)
          : (current + (event.shiftKey ? -1 : 1) + available.length) % available.length;
        available[next].focus({ preventScroll: true });
        return;
      }
      // Native button activation remains available, while game shortcuts stay paused.
      if (inside) event.stopImmediatePropagation();
    };
    const keyUp = (event: KeyboardEvent) => {
      if (event.target instanceof Node && dialog.contains(event.target)) event.stopImmediatePropagation();
    };
    const keepFocus = (event: FocusEvent) => {
      if (!suspended && event.target instanceof Node && !dialog.contains(event.target)) {
        (pendingRef.current ? retryRef.current : dialogRef.current)?.focus({ preventScroll: true });
      }
    };
    window.addEventListener("keydown", keyDown, true);
    window.addEventListener("keyup", keyUp, true);
    document.addEventListener("focusin", keepFocus, true);
    return () => {
      window.removeEventListener("keydown", keyDown, true);
      window.removeEventListener("keyup", keyUp, true);
      document.removeEventListener("focusin", keepFocus, true);
    };
  }, [portal, suspended, onClose]);

  const validAmounts = FIELD_SUPPLY_IDS_V3.every(gearId =>
    [carried[gearId], stored[gearId], depositLimits[gearId], withdrawLimits[gearId]].every(isAmount));
  const storedTotal = validAmounts ? FIELD_SUPPLY_IDS_V3.reduce((sum, gearId) => sum + stored[gearId], 0) : 0;
  const validSnapshot = validAmounts && storedTotal <= PLANETARY_CAMP_CARGO_CAPACITY_V1
    && Boolean(runId) && isAmount(revision);
  const blocked = suspended || pending !== null || !validSnapshot;

  const dispatch = (request: PlanetaryCampCargoCommandV1, retry = false) => {
    if (suspended || dispatching.current) return;
    const held = pendingRef.current;
    if (held ? !retry || held !== request : retry) return;
    pendingRef.current = request;
    dispatching.current = true;
    let confirmed = false;
    try { confirmed = onTransfer(request) === true; }
    catch { /* Keep the same request if the confirmation path itself throws. */ }
    finally { dispatching.current = false; }
    if (confirmed) {
      pendingRef.current = null;
      setPending(null);
      setNotice(PLANETARY_CAMP_CARGO_LABELS_V1[request.gearId] + (request.direction === "reload"
        ? " : une dose du camp a rechargé l’outil porté."
        : " : 1 dose " + (request.direction === "deposit" ? "déposée au camp." : "placée dans le cargo scellé.")));
    } else {
      setPending(request);
      setNotice(request.direction === "reload"
        ? "La recharge attend sa confirmation. Réessaie cette même opération avant de reprendre la chasse."
        : "La confirmation du transfert a échoué. Réessaie cette même opération avant de fermer le dépôt.");
    }
  };
  const transfer = (direction: PlanetaryCampCargoCommandV1["direction"], gearId: FieldSupplyIdV3) => {
    if (blocked || pendingRef.current || dispatching.current) return;
    const limit = direction === "reload" ? reload?.reloadLimits[gearId] ?? 0
      : direction === "deposit" ? depositLimits[gearId] : withdrawLimits[gearId];
    const stock = direction === "deposit" ? carried[gearId] : stored[gearId];
    if (limit < 1 || stock < 1 || direction === "reload" && !reload?.allowed
      || direction === "deposit" && storedTotal >= PLANETARY_CAMP_CARGO_CAPACITY_V1) return;
    const request: PlanetaryCampCargoCommandV1 = Object.freeze({
      runId, expectedRevision: revision, direction, gearId, quantity: 1,
    });
    dispatch(request);
  };
  const close = () => {
    if (!suspended && !pendingRef.current && !dispatching.current) onClose();
  };

  if (!portal) return null;
  return createPortal(<div className={styles.overlay}>
    <section ref={dialogRef} className={styles.panel} role="dialog" aria-modal="true"
      tabIndex={-1} aria-labelledby={titleId} aria-describedby={descriptionId}
      data-planetary-camp-cargo-v1 data-run-id={runId} data-revision={revision}
      data-write-pending={pending !== null} data-suspended={suspended}>
      <header className={styles.header}>
        <span className={styles.seal} aria-hidden="true"><i /><i /><i /></span>
        <div className={styles.heading}>
          <p className={styles.eyebrow}>Camp de reconnaissance</p>
          <h2 id={titleId}>Dépôt du camp</h2>
          <p className={styles.region}>{regionName}</p>
        </div>
      </header>

      <p id={descriptionId} className={styles.description}>
        Conserve ici tes doses de traçage et de dissolvant de Wolf.
        Les deux voies de cette région partagent le même dépôt. Une dose déposée
        peut aussi recharger l’outil correspondant que tu portes.
      </p>

      <div className={styles.capacity}>
        <div><strong>Réserves du camp</strong><span data-camp-cargo-capacity>
          {validAmounts ? storedTotal : "—"} / {PLANETARY_CAMP_CARGO_CAPACITY_V1} doses
        </span></div>
        <div className={styles.slots} aria-hidden="true">
          {Array.from({ length: PLANETARY_CAMP_CARGO_CAPACITY_V1 }, (_, index) =>
            <span key={index} data-filled={validAmounts && index < storedTotal} />)}
        </div>
      </div>

      <div className={styles.stocks}>
        {FIELD_SUPPLY_IDS_V3.map(gearId => {
          const depositAvailable = carried[gearId] > 0 && depositLimits[gearId] > 0
            && storedTotal < PLANETARY_CAMP_CARGO_CAPACITY_V1;
          const withdrawAvailable = stored[gearId] > 0 && withdrawLimits[gearId] > 0;
          const reloadAvailable = reload?.allowed === true && reload.reloadLimits[gearId] === 1;
          const equipped = reload?.slotIndexes[gearId] !== null && reload?.slotIndexes[gearId] !== undefined;
          const stockTitle = id + "-" + gearId;
          return <section key={gearId} className={styles.stock} aria-labelledby={stockTitle}
            data-camp-cargo-gear={gearId} data-transfer-pending={pending?.gearId === gearId}>
            <h3 id={stockTitle}>{PLANETARY_CAMP_CARGO_LABELS_V1[gearId]}</h3>
            <dl className={styles.counts}>
              <div><dt>Cargo scellé</dt><dd data-camp-cargo-carried={gearId}>{displayAmount(carried[gearId])}</dd></div>
              <div><dt>Dans ce camp</dt><dd data-camp-cargo-stored={gearId}>{displayAmount(stored[gearId])}</dd></div>
            </dl>
            <div className={styles.transfers}>
              <button type="button" disabled={blocked || !depositAvailable}
                data-camp-cargo-deposit={gearId} onClick={() => transfer("deposit", gearId)}
                aria-label={"Déposer 1 dose · " + PLANETARY_CAMP_CARGO_LABELS_V1[gearId]}>
                Déposer 1
              </button>
              <button type="button" disabled={blocked || !withdrawAvailable}
                data-camp-cargo-withdraw={gearId} onClick={() => transfer("withdraw", gearId)}
                aria-label={"Retirer 1 dose · " + PLANETARY_CAMP_CARGO_LABELS_V1[gearId]}>
                Retirer 1
              </button>
            </div>
            {!blocked && !depositAvailable && <p className={styles.limit}>
              {carried[gearId] < 1 ? "Aucune dose transportée à déposer."
                : storedTotal >= PLANETARY_CAMP_CARGO_CAPACITY_V1 ? "Le dépôt est plein." : "Dépôt indisponible."}
            </p>}
            {!blocked && !withdrawAvailable && <p className={styles.limit}>
              {stored[gearId] < 1 ? "Aucune dose à récupérer dans ce camp." : "Capacité de retour de la mallette atteinte."}
            </p>}
            {reload && <div className={styles.reload} data-camp-reload-service={gearId}>
              <div className={styles.reloadHeading}>
                <span>Outil porté</span>
                <strong aria-label={equipped ? `${reload.charges[gearId]} charges sur ${reload.maxCharges[gearId]}` : "Outil non équipé"}>
                  <span data-camp-reload-charges={gearId}>{equipped ? displayAmount(reload.charges[gearId]) : "—"}</span>
                  {equipped && <> / <span data-camp-reload-max={gearId}>{displayAmount(reload.maxCharges[gearId])}</span></>}
                </strong>
              </div>
              <button type="button" className={styles.reloadButton} disabled={blocked || !reloadAvailable}
                data-camp-cargo-reload={gearId} onClick={() => transfer("reload", gearId)}
                aria-label={"Recharger 1 charge · " + PLANETARY_CAMP_CARGO_LABELS_V1[gearId]}>
                Recharger l’outil · 1 dose
              </button>
              <p className={styles.limit} data-camp-reload-reason={gearId}>
                {reloadAvailable ? "Une dose de ce camp devient une charge utilisable sur le terrain."
                  : reload.reasons[gearId] || reload.reason}
              </p>
            </div>}
          </section>;
        })}
      </div>

      <div className={styles.transport}>
        <h3>Ramener les doses au vaisseau</h3>
        <p>Les doses qui restent dans le cargo scellé sont rapportées par la navette.
          Elles rejoindront alors la mallette du vaisseau.</p>
        <p className={styles.warning}>Un abandon hors navette ou une défaite fait perdre le cargo porté.
          Les doses déjà déposées dans ce camp restent conservées.</p>
      </div>

      <div id={statusId} className={pending ? styles.pending : styles.status}
        role={pending ? "alert" : "status"} aria-live={pending ? "assertive" : "polite"}
        aria-atomic="true" data-camp-cargo-status>
        <p>{suspended ? "Manipulation suspendue. Reviens à la chasse pour accéder au dépôt."
          : !validSnapshot && !pending ? "Le dépôt ne peut pas être consulté pour le moment. Ferme ce panneau puis réessaie."
          : notice}</p>
        {pending && <p className={styles.pendingDetail}>
          À confirmer : {pending.direction === "reload" ? "recharger l’outil avec" : pending.direction === "deposit" ? "déposer" : "retirer"} 1 dose · {PLANETARY_CAMP_CARGO_LABELS_V1[pending.gearId]}.
          {" "}Les compteurs présentent le dernier état confirmé.
        </p>}
      </div>

      <footer className={styles.actions}>
        {pending && <button ref={retryRef} type="button" className={styles.retry}
          disabled={suspended} data-camp-cargo-retry aria-describedby={statusId}
          onClick={() => { const held = pendingRef.current; if (held) dispatch(held, true); }}>
          {pending.direction === "reload" ? "Réessayer la recharge" : "Réessayer le transfert"}
        </button>}
        <button type="button" className={styles.close} disabled={suspended || pending !== null}
          data-camp-cargo-close onClick={close}>Fermer · revenir à la pause</button>
      </footer>
    </section>
  </div>, portal);
}
