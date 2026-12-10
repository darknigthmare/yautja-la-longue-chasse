"use client";

import { useId, useLayoutEffect, useRef } from "react";
import { MIMICRY_CLIPS_V275, MAX_MIMICRY_TRAPS_V275, type MimicryClipIdV275,
  type MimicryPlacementV275, type MimicryTriggerV275 } from "../systems/mimicryTrapsV275";
import { normalizeMimicryProgramV275, updateMimicryProgramV275,
  type MimicryProgramV275, type MimicryProgrammableGearV275 } from "../systems/mimicryProgramV275";
import { huntDeviceBlockerLabelV276, type HuntDeviceReadoutV276,
  type HuntDeviceActionV276 } from "../systems/huntDeviceRecoveryV276";
import styles from "./HuntMimicryControlsV275.module.css";

export interface HuntMimicryControlsV275Props {
  value: MimicryProgramV275;
  onChange(next: MimicryProgramV275): void;
  availableClipIds: readonly string[];
  activeDeviceCount: number;
  disabled?: boolean;
  onPreview?: (clipId: MimicryClipIdV275) => void;
  previewClipIdV277?: MimicryClipIdV275 | null;
  previewStatusV277?: string | null;
  programPersistence?: "campaign" | "session" | "failed";
  persistenceStatusV276?: string | null;
  onRetryPersistenceV276?: () => void;
  deployedDevices?: readonly HuntDeviceReadoutV276[];
  onDeviceAction?: (deviceId: string, action: HuntDeviceActionV276) => void;
}

const triggers: readonly { id: MimicryTriggerV275; label: string; detail: string }[] = [
  { id: "proximity", label: "Proximité", detail: "La voix se déclenche lorsqu’une proie s’approche." },
  { id: "armed", label: "À l’armement", detail: "Un appel retentit dès que le dispositif est prêt." },
  { id: "repeat", label: "Appels répétés", detail: "Des appels espacés attirent les proies vers le dispositif." },
];
const placements: readonly { id: MimicryPlacementV275; label: string }[] = [
  { id: "throw", label: "Lancer" }, { id: "ground", label: "Poser au sol" }, { id: "corpse", label: "Fixer au corps" },
];

/** Embedded in the existing pause dialog; no extra modal or independent focus trap. */
export default function HuntMimicryControlsV275({ value, onChange, availableClipIds, activeDeviceCount,
  disabled = false, onPreview, previewClipIdV277 = null, previewStatusV277, programPersistence = "session", persistenceStatusV276, onRetryPersistenceV276,
  deployedDevices, onDeviceAction }: HuntMimicryControlsV275Props) {
  const prefix = useId();
  const deployedRef = useRef<HTMLElement>(null);
  const deployedHeadingRef = useRef<HTMLHeadingElement>(null);
  const pendingDeviceFocusRef = useRef<{ id: string; index: number; button: HTMLButtonElement } | null>(null);
  const program = normalizeMimicryProgramV275(value, availableClipIds);
  const availableVoices = MIMICRY_CLIPS_V275.filter(clip => !clip.requiresCapture || availableClipIds.includes(clip.id));
  const count = Number.isFinite(activeDeviceCount) ? Math.max(0, Math.trunc(activeDeviceCount)) : 0;
  const devices = [
    { id: "audio-decoy" as const, label: "Leurre sonore", subtitle: "Détourner la patrouille" },
    { id: "snare" as const, label: "Piège de capture", subtitle: "Retenir une proie" },
  ];
  const change = (gearId: MimicryProgrammableGearV275, patch: Parameters<typeof updateMimicryProgramV275>[2]) => {
    if (!disabled) onChange(updateMimicryProgramV275(program, gearId, patch, availableClipIds));
  };
  const cycleVoice = (gearId: MimicryProgrammableGearV275, direction: -1 | 1) => {
    const index = availableVoices.findIndex(clip => clip.id === program[gearId].clipId);
    const next = availableVoices[(Math.max(0, index) + direction + availableVoices.length) % availableVoices.length];
    if (next) change(gearId, { clipId: next.id });
  };
  // A removed device must not drop keyboard/pad focus onto the page body. Do
  // not steal focus if the player moved it elsewhere while a result was pending.
  useLayoutEffect(() => {
    const pending = pendingDeviceFocusRef.current;
    pendingDeviceFocusRef.current = null;
    if (!pending || deployedDevices?.some(device => device.id === pending.id)) return;
    const section = deployedRef.current;
    if (!section) return;
    const active = section.ownerDocument.activeElement;
    if (active !== section.ownerDocument.body && active !== pending.button) return;
    const cards = section.querySelectorAll<HTMLElement>("[data-deployed-device]");
    const next = cards[Math.min(pending.index, cards.length - 1)]?.querySelector<HTMLButtonElement>("button:not(:disabled)");
    (next ?? deployedHeadingRef.current)?.focus();
  }, [deployedDevices]);

  return <section className={styles.panel} aria-labelledby={`${prefix}-title`} data-hunt-mimicry-v275>
    <header className={styles.header}>
      <div>
        <p className={styles.eyebrow}>Biomask · Mémoire vocale</p>
        <h3 id={`${prefix}-title`}>Programmer les pièges</h3>
      </div>
      <span className={styles.count} aria-label={`${count} dispositifs actifs sur ${MAX_MIMICRY_TRAPS_V275} maximum`}>
        <span aria-hidden="true" className={styles.statusLight} />{count} / {MAX_MIMICRY_TRAPS_V275} actifs
      </span>
    </header>
    <p className={styles.intro}>Chaque dispositif conserve la voix choisie à son déploiement. Ces réglages s’appliquent aux prochains lancers et poses.</p>
    {onPreview && <p className={styles.previewStatus} role="status" data-mimicry-preview-v277>
      {previewStatusV277 ?? "Écoute la voix dans le biomasque avant de déployer le dispositif."}
    </p>}
    <p className={styles.persistence} role={persistenceStatusV276 || programPersistence === "failed" ? "alert" : undefined} data-mimicry-persistence={programPersistence}>
      {persistenceStatusV276 ?? (programPersistence === "campaign" ? "Réglages mémorisés pour les prochaines chasses."
        : programPersistence === "failed" ? "Enregistrement refusé. Tes derniers réglages sauvegardés sont conservés."
        : "Réglages conservés dans le point de sauvegarde de cette chasse.")}
    </p>
    {persistenceStatusV276 && onRetryPersistenceV276 && <div className={styles.persistenceActions}>
      <button type="button" disabled={disabled} onClick={() => { if (!disabled) onRetryPersistenceV276(); }}>
        Réessayer l’enregistrement des pièges
      </button>
    </div>}
    <div className={styles.devices}>
      {devices.map(device => {
        const selected = program[device.id];
        const mode = triggers.find(item => item.id === selected.trigger)!;
        return <fieldset key={device.id} className={styles.device} disabled={disabled} data-mimicry-gear={device.id}>
          <legend>{device.label}</legend>
          <p className={styles.subtitle}>{device.subtitle}</p>
          <div className={styles.voiceRow}>
            <label htmlFor={`${prefix}-${device.id}-voice`}>Voix mémorisée</label>
            <div className={styles.voiceSelect}>
              <select id={`${prefix}-${device.id}-voice`} value={selected.clipId}
                aria-describedby={`${prefix}-${device.id}-capture`}
                onChange={event => change(device.id, { clipId: event.currentTarget.value as MimicryClipIdV275 })}>
                {MIMICRY_CLIPS_V275.map(clip => {
                  const locked = clip.requiresCapture && !availableClipIds.includes(clip.id);
                  return <option key={clip.id} value={clip.id} disabled={locked}>
                    {locked ? "🔒 " : ""}{clip.label}{locked ? " · non capturée" : ""}
                  </option>;
                })}
              </select>
              {onPreview && <button type="button" className={styles.preview}
                aria-label={`${previewClipIdV277 === selected.clipId ? "Arrêter l’écoute" : "Écouter la voix"} du ${device.label.toLocaleLowerCase("fr")}`}
                aria-pressed={previewClipIdV277 === selected.clipId}
                onClick={() => { if (!disabled) onPreview(selected.clipId); }}>
                <span aria-hidden="true">{previewClipIdV277 === selected.clipId ? "□" : "▷"}</span><span>{previewClipIdV277 === selected.clipId ? "Arrêter" : "Écouter"}</span>
              </button>}
            </div>
            <div className={styles.voiceCycle} role="group" aria-label={`Choisir la voix du ${device.label.toLocaleLowerCase("fr")}`}>
              <button type="button" aria-label={`Voix précédente pour le ${device.label.toLocaleLowerCase("fr")}`}
                aria-controls={`${prefix}-${device.id}-voice`} disabled={disabled || availableVoices.length < 2}
                onClick={() => cycleVoice(device.id, -1)}><span aria-hidden="true">‹ </span>Précédente</button>
              <button type="button" aria-label={`Voix suivante pour le ${device.label.toLocaleLowerCase("fr")}`}
                aria-controls={`${prefix}-${device.id}-voice`} disabled={disabled || availableVoices.length < 2}
                onClick={() => cycleVoice(device.id, 1)}>Suivante<span aria-hidden="true"> ›</span></button>
            </div>
            <span className={styles.voiceAnnouncement} role="status">Voix choisie : {availableVoices.find(clip => clip.id === selected.clipId)?.label}</span>
            <span id={`${prefix}-${device.id}-capture`} className={styles.captureHint}>Captures du Congo : fréquence A pour La relève, B pour La pirogue et Le guetteur.</span>
          </div>
          <div className={styles.controlGroup} role="group" aria-labelledby={`${prefix}-${device.id}-trigger`}>
            <span id={`${prefix}-${device.id}-trigger`} className={styles.label}>Déclenchement sonore</span>
            <div className={styles.segments}>
              {triggers.map(item => <button key={item.id} type="button" aria-pressed={selected.trigger === item.id}
                onClick={() => change(device.id, { trigger: item.id })}>{item.label}</button>)}
            </div>
            <p className={styles.modeDetail}>{mode.detail}</p>
          </div>
          <div className={styles.controlGroup} role="group" aria-labelledby={`${prefix}-${device.id}-placement`}>
            <span id={`${prefix}-${device.id}-placement`} className={styles.label}>Déploiement</span>
            <div className={styles.segments}>
              {placements.filter(item => device.id === "audio-decoy" || item.id !== "corpse").map(item =>
                <button key={item.id} type="button" aria-pressed={selected.placement === item.id}
                  onClick={() => change(device.id, { placement: item.id })}>{item.label}</button>)}
            </div>
          </div>
          {selected.placement === "corpse" && <p className={styles.attachmentHint}>Approche un corps accessible pour y fixer le leurre. La voix proviendra du corps.</p>}
          {device.id === "snare" && <p className={styles.attachmentHint}>Le piège retient une seule proie au contact. La voix choisie accompagne sa fermeture.</p>}
        </fieldset>;
      })}
    </div>
    {deployedDevices && <section ref={deployedRef} className={styles.deployed} aria-labelledby={`${prefix}-deployed`} data-hunt-devices-v276>
      <h4 ref={deployedHeadingRef} tabIndex={-1} id={`${prefix}-deployed`}>Dispositifs sur le terrain</h4>
      <p className={styles.deployedHint}>Approche un dispositif pour le manipuler. Un appareil intact rend une charge ; un appareil déclenché peut seulement être neutralisé.</p>
      {deployedDevices.length === 0 ? <p className={styles.emptyDevices}>Aucun dispositif déployé.</p> : <ul className={styles.deployedList}>
        {deployedDevices.slice(0, MAX_MIMICRY_TRAPS_V275).map((device, index) => <li key={device.id}
          className={styles.deployedDevice} data-deployed-device={device.id}>
          <div className={styles.deployedSummary}>
            <strong>{device.label} <span>· {index + 1}</span></strong>
            <span className={styles.deviceStatus}>{device.phaseLabel} · {Math.max(0, Math.ceil(device.remainingSeconds))} s</span>
          </div>
          {device.clipLabel && <p className={styles.frozenVoice}>Voix du dispositif · {device.clipLabel}</p>}
          <p id={`${prefix}-device-${index}-reason`} className={styles.deviceReason}>{huntDeviceBlockerLabelV276(device.recoverBlocker)}</p>
          <div className={styles.deviceActions}>
            <button type="button" disabled={disabled || !onDeviceAction || !device.canRecover}
              aria-describedby={`${prefix}-device-${index}-reason`}
              aria-label={`Récupérer ${device.label.toLocaleLowerCase("fr")} ${index + 1}`}
              onClick={event => { if (!disabled && device.canRecover && onDeviceAction) {
                pendingDeviceFocusRef.current = { id: device.id, index, button: event.currentTarget };
                onDeviceAction(device.id, "recover");
              } }}>Récupérer · +1 charge</button>
            <button type="button" disabled={disabled || !onDeviceAction || !device.canNeutralize}
              aria-describedby={device.neutralizeBlocker ? `${prefix}-device-${index}-reason` : undefined}
              aria-label={`Neutraliser ${device.label.toLocaleLowerCase("fr")} ${index + 1}`}
              onClick={event => { if (!disabled && device.canNeutralize && onDeviceAction) {
                pendingDeviceFocusRef.current = { id: device.id, index, button: event.currentTarget };
                onDeviceAction(device.id, "neutralize");
              } }}>Neutraliser</button>
          </div>
        </li>)}
      </ul>}
    </section>}
    {count >= MAX_MIMICRY_TRAPS_V275 && <p className={styles.capacity} role="status">Limite de dispositifs atteinte. Récupère ou neutralise un appareil accessible, ou attends sa désactivation.</p>}
  </section>;
}
