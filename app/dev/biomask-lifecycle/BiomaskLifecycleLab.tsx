"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createModularHunterCanvasRenderer } from "../../game/HuntCanvas";
import { defaultSave } from "../../game/save";
import { GameAudio } from "../../game/sound";
import type { HunterBodyMorphId, Loadout } from "../../game/types";
import { createVisionCanvasContext, withVisionSignature } from "../../game/visionCanvas";
import { type VisionMode, VISION_MODES } from "../../game/visionMaterials";
import { biomaskVisionLabelV1, biomaskVisionModeV1 } from "../../game/biomaskVisionV1";
import { biomaskLifecycleSfxV1, drawBiomaskOpticDamageV1, sampleBiomaskPresentationV1 } from "../../game/biomaskPresentationV1";
import {
  biomaskConditionLabelV1, biomaskOnlineV1, biomaskWornV1, commandBiomaskV1, createBiomaskLifecycleV1,
  damageBiomaskV1, normalizeBiomaskLifecycleV1, stepBiomaskV1,
  type BiomaskCommandV1, type BiomaskContextV1, type BiomaskLifecycleV1, type BiomaskResultV1,
} from "../../game/systems/biomaskLifecycleV1";

const MORPHS: readonly HunterBodyMorphId[] = ["classic", "elder", "super", "feral", "huntress", "young"];
const LABELS: Record<HunterBodyMorphId, string> = { classic: "Classique", elder: "Ancien", super: "Super Predator",
  feral: "Feral", huntress: "Chasseuse", young: "Jeune" };
// The game requires two equipped slots even for an observer inspection.
// showEquipment:false suppresses their loading and drawing in the compositor.
const LOADOUT: Loadout = { ...defaultSave("2026-12-10T00:00:00.000Z").loadout,
  armorId: "scout", weaponIds: ["wristblades", "plasma-caster"] };
const STORAGE_KEY = "yautja-biomask-lifecycle-lab-v1";
interface LabSnapshot {
  ready: boolean; elapsed: number; paused: boolean; facing: -1 | 1; stage: string; online: boolean; worn: boolean;
  mask: BiomaskLifecycleV1 | null; vision: string; missingAssets: readonly string[];
  events: readonly string[]; soundCues: readonly string[]; message: string;
}
const INITIAL: LabSnapshot = { ready: false, elapsed: 0, paused: true, facing: 1, stage: "Chargement", online: true,
  worn: true, mask: null, vision: "thermal", missingAssets: [], events: [], soundCues: [], message: "Chargement des pièces du jeu…" };
type LabAction = { command(type: BiomaskCommandV1['type']): void; advance(seconds: number): void;
  pause(): void; turn(): void; damage(amount: number): void; reset(): void; save(): void; restore(): void; sound(): void;
  vision(mode: VisionMode): void };

/** Review surface for the production compositor and lifecycle reducer. This
 * does not grant equipment, modify campaign saves or run an actual hunt. */
export default function BiomaskLifecycleLab({ initialMorph = "classic", initialMaskId = "jungle" }: {
  initialMorph?: HunterBodyMorphId; initialMaskId?: "jungle" | "feral" | "wolf";
} = {}) {
  const [morph, setMorph] = useState<HunterBodyMorphId>(initialMorph);
  const [maskId, setMaskId] = useState<"jungle" | "feral" | "wolf">(initialMaskId);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [step, setStep] = useState("0.10"), [snapshot, setSnapshot] = useState<LabSnapshot>(INITIAL);
  const [soundEnabled, setSoundEnabled] = useState(false), [selectedVision, setSelectedVision] = useState<VisionMode>("thermal");
  const host = useRef<HTMLDivElement>(null), sight = useRef<HTMLCanvasElement>(null), actions = useRef<LabAction | null>(null);
  const appearance = useMemo(() => ({ ...defaultSave("2026-12-10T00:00:00.000Z").appearance,
    userVariant: undefined, bodyMorphId: morph, headStyleId: "reference" as const, biomaskId: maskId,
    trophyAdornmentId: "none" as const, producedArsenalSelections: undefined, piecesV146: undefined,
  }), [morph, maskId]);
  const resetConfiguration = () => { setSnapshot(INITIAL); setSoundEnabled(false); setSelectedVision("thermal"); };

  useEffect(() => {
    let active = true, request = 0, renderer: Awaited<ReturnType<typeof createModularHunterCanvasRenderer>> | undefined;
    let mask = createBiomaskLifecycleV1(maskId)!, elapsed = 0, paused = true, facing: -1 | 1 = 1;
    let vision: VisionMode = "thermal", audio: GameAudio | undefined, audioEnabled = false;
    let message = "Essai prêt. Le masque appartient à cette seule scène.", flashAt: number | undefined;
    const events: string[] = [], soundCues: string[] = [];
    const context = (): BiomaskContextV1 => ({ alive: true, grounded: true,
      x: (renderer?.footAnchor.x ?? .5) * (renderer?.canvas.width ?? 384),
      y: (renderer?.footAnchor.y ?? 436 / 512) * (renderer?.canvas.height ?? 512), facing,
      dropPosition: { x: 192 + 24 * facing, y: (renderer?.footAnchor.y ?? 436 / 512) * 512 } });
    const paint = () => {
      if (!active || !renderer) return;
      renderer.render({ seconds: elapsed, paused, pose: "idle", phase: 0, facing, biomaskV1: mask, maskFlashAt: flashAt });
      const online = biomaskOnlineV1(mask), mode = biomaskVisionModeV1(vision, mask, appearance);
      const raw = sight.current?.getContext("2d");
      if (raw) {
        raw.clearRect(0, 0, 560, 160); const ctx = createVisionCanvasContext(raw, mode);
        for (const [i, signature, color] of [
          [0, { material: "vegetation" as const, heat: .12 }, "#3e6343"],
          [1, { material: "human" as const, heat: .82 }, "#bfa67d"],
          [2, { material: "metal" as const, heat: .1 }, "#839494"],
          [3, { material: "technology" as const, heat: .34, electrical: .9, predtech: 1 }, "#6e9a98"],
        ] as const) withVisionSignature(ctx, signature, () => { ctx.fillStyle = color; ctx.fillRect(8 + i * 139, 8, 131, 116); });
        raw.font = "12px system-ui"; raw.fillStyle = "#c2d2c8"; raw.textAlign = "center";
        ["Végétation froide", "Chaleur biologique", "Métal froid", "Capteur actif"].forEach((label, i) => raw.fillText(label, 73 + i * 139, 145));
        if (online) drawBiomaskOpticDamageV1(raw, { width: 560, height: 126, condition: mask.condition, elapsed, reducedMotion });
      }
      setSnapshot({ ready: true, elapsed, paused, facing, stage: sampleBiomaskPresentationV1(mask)?.label ?? biomaskConditionLabelV1(mask),
        online, worn: biomaskWornV1(mask), mask: structuredClone(mask), vision: mode, missingAssets: renderer.missingAssets,
        events: [...events], soundCues: [...soundCues], message });
    };
    const accept = (result: BiomaskResultV1) => {
      mask = result.state;
      if (!result.accepted) message = `Action refusée : ${result.reason}.`;
      for (const event of result.events) {
        events.push(event.type); if (events.length > 40) events.shift();
        if (event.type === "boot") flashAt = elapsed;
        const cue = biomaskLifecycleSfxV1(event);
        if (cue) { soundCues.push(cue); if (soundCues.length > 40) soundCues.shift(); if (audioEnabled) audio?.playSfx(cue); }
      }
      paint();
    };
    const advance = (delta: number) => {
      if (!Number.isFinite(delta) || delta <= 0 || delta > 5) return;
      elapsed += delta; accept(stepBiomaskV1(mask, delta, context()));
    };
    actions.current = {
      command(type) { message = "Manipulation du même masque."; accept(commandBiomaskV1(mask, { type }, context())); },
      advance,
      pause() { paused = !paused; audio?.setPaused(paused); paint(); },
      turn() { facing = facing === 1 ? -1 : 1; paint(); },
      damage(amount) { message = "Impact de diagnostic sur le masque porté."; accept(damageBiomaskV1(mask, { amount, hit: "head" }, context())); },
      reset() { mask = createBiomaskLifecycleV1(maskId)!; elapsed = 0; events.length = 0; soundCues.length = 0; flashAt = undefined; message = "Nouvel essai, condition initiale 100 %."; paint(); },
      save() {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(mask)); message = "État de cet essai archivé."; }
        catch { message = "L’archivage de l’essai a été refusé par le navigateur."; } paint();
      },
      restore() {
        try { const restored = normalizeBiomaskLifecycleV1(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null"), maskId);
          if (restored) { mask = restored; message = "État repris sans réparer ni créer de masque."; }
          else message = "Aucun essai compatible à reprendre.";
        } catch { message = "L’essai enregistré est indisponible."; } paint();
      },
      sound() { audioEnabled = !audioEnabled; setSoundEnabled(audioEnabled);
        if (audioEnabled) { audio ??= new GameAudio(); audio.setMasterVolume(.45); audio.setMuted(false); audio.setPaused(false); void audio.unlock(); }
        else audio?.setMuted(true); },
      vision(mode) { vision = mode; setSelectedVision(mode); paint(); },
    };
    void createModularHunterCanvasRenderer({ appearance, loadout: LOADOUT, reducedMotion, showEquipment: false }).then(value => {
      if (!active) { value.dispose(); return; }
      renderer = value; value.canvas.dataset.biomaskActor = "true"; value.canvas.dataset.morph = morph; value.canvas.dataset.mask = maskId;
      value.canvas.setAttribute("aria-label", "Chasseur sans équipement avec le biomask sélectionné");
      host.current?.replaceChildren(value.canvas); paint();
      let previous = performance.now();
      const loop = (now: number) => { if (!active) return; const delta = Math.min(.05, Math.max(0, (now - previous) / 1000)); previous = now;
        if (!paused) advance(delta); request = requestAnimationFrame(loop); };
      request = requestAnimationFrame(loop);
    }).catch(error => { if (active) setSnapshot({ ...INITIAL, message: `Chargement impossible : ${String(error)}` }); });
    return () => { active = false; cancelAnimationFrame(request); renderer?.dispose(); audio?.dispose(); actions.current = null; };
  }, [appearance, maskId, morph, reducedMotion]);

  return <main className="biomask-lab" data-biomask-lab data-ready={snapshot.ready} data-bare-inspection="true">
    <style>{CSS}</style>
    <header><p className="eyebrow">YAUTJA · ATELIER DE DÉVELOPPEMENT</p><h1>Le biomask, du visage au terrain</h1>
      <p>Essai du rendu et des règles du jeu. Les gestes suivent le même objet ; l’armure et les armes sont déposées pour lire les appuis.</p></header>
    <nav aria-label="Configuration du chasseur">
      <label>Gabarit<select data-qa-morph value={morph} onChange={event => { if (event.target.value === morph) return; resetConfiguration(); setMorph(event.target.value as HunterBodyMorphId); }}>{MORPHS.map(id => <option key={id} value={id}>{LABELS[id]}</option>)}</select></label>
      <label>Biomask<select data-qa-mask value={maskId} onChange={event => { if (event.target.value === maskId) return; resetConfiguration(); setMaskId(event.target.value as typeof maskId); }}><option value="jungle">Jungle Hunter</option><option value="feral">Feral · demi-masque</option><option value="wolf">Wolf</option></select></label>
      <button data-qa-facing onClick={() => actions.current?.turn()}>Vue {snapshot.facing === 1 ? "droite" : "gauche"}</button>
      <label className="check"><input type="checkbox" data-qa-reduced checked={reducedMotion} onChange={event => { resetConfiguration(); setReducedMotion(event.target.checked); }} />Mouvements réduits</label>
      <button data-qa-sound onClick={() => actions.current?.sound()} aria-pressed={soundEnabled}>{soundEnabled ? "Sons activés" : "Activer les sons"}</button>
    </nav>
    <div className="bench"><section className="actor-panel"><div className="actor" ref={host} /><div className="actor-label"><span>ANATOMIE + MASQUE</span><strong>{LABELS[morph]}</strong><span>Ressources natives du jeu</span></div></section>
      <section className="controls"><div className="status"><span className={snapshot.online ? "led online" : "led"} /><div><p>{snapshot.online ? "CAPTEURS EN LIGNE" : "CAPTEURS DÉCONNECTÉS"}</p><h2>{snapshot.stage}</h2></div><b>{snapshot.mask?.condition ?? 100}<small> %</small></b></div>
        <div className="condition"><i style={{ width: `${snapshot.mask?.condition ?? 100}%` }} /></div>
        <p className="message" role="status">{snapshot.message}</p>
        <div className="buttons"><button data-qa-remove onClick={() => actions.current?.command("remove")}>Retirer et ranger</button><button data-qa-equip onClick={() => actions.current?.command("equip")}>Remettre</button><button data-qa-drop onClick={() => actions.current?.command("drop")}>Déposer au sol</button><button data-qa-recover onClick={() => actions.current?.command("recover")}>Récupérer</button></div>
        <section className="time"><button data-qa-pause onClick={() => actions.current?.pause()}>{snapshot.paused ? "Lire l’animation" : "Mettre en pause"}</button><label>Pas de simulation (secondes)<input data-qa-step type="number" min="0.01" max="5" step="0.01" value={step} onChange={event => setStep(event.target.value)} /></label><button data-qa-advance onClick={() => actions.current?.advance(Number(step))}>Avancer d’un pas</button><output>{snapshot.elapsed.toFixed(2)} s</output></section>
        <section className="vision"><div className="vision-title"><h3>Lecture des matières</h3><select aria-label="Vision sélectionnée" data-qa-vision value={selectedVision} onChange={event => actions.current?.vision(event.target.value as VisionMode)}>{VISION_MODES.map(mode => <option key={mode.id} value={mode.id}>{mode.label}</option>)}</select></div><canvas ref={sight} data-qa-sight width={560} height={160} /><p>{biomaskVisionLabelV1(snapshot.vision as Parameters<typeof biomaskVisionLabelV1>[0], snapshot.online)} · Échantillons de comparaison, sans scène de chasse simulée.</p></section>
        <details open><summary>Chocs et reprise de l’essai</summary><div className="buttons"><button data-qa-hit onClick={() => actions.current?.damage(45)}>Impact sur la tête −45</button><button data-qa-break onClick={() => actions.current?.damage(100)}>Panne critique</button><button data-qa-save onClick={() => actions.current?.save()}>Archiver l’essai</button><button data-qa-restore onClick={() => actions.current?.restore()}>Reprendre l’essai</button><button data-qa-reset onClick={() => actions.current?.reset()}>Nouvel essai</button></div><p>Ces commandes de diagnostic n’altèrent pas la campagne. Un masque hors service reste récupérable et ne redevient pas neuf à la reprise.</p></details>
      </section></div>
    {snapshot.missingAssets.length > 0 && <p className="error" role="alert">{snapshot.missingAssets.length} ressources indisponibles : le rendu n’est pas qualifié.</p>}
    <section className="receipt"><div><h3>Derniers événements</h3><p data-qa-events>{snapshot.events.slice(-10).join(" → ") || "Masque porté · état initial"}</p></div><p>Durées adaptées au jeu. Sons de synthèse originaux. Les sprites existants et ce contrôle technique ne constituent pas une certification artistique 1:1.</p></section>
    <details className="diagnostic"><summary>État technique de l’essai</summary><pre data-qa-snapshot>{JSON.stringify(snapshot, null, 2)}</pre></details>
  </main>;
}

const CSS = `
.biomask-lab{box-sizing:border-box;max-width:1220px;margin:0 auto;padding:32px 28px;color:#dfe9e2;font:14px/1.5 system-ui;background:#0a1512;min-height:100vh}.biomask-lab *{box-sizing:border-box}.biomask-lab header{border-bottom:1px solid #2d4940;padding-bottom:18px;margin-bottom:20px}.biomask-lab .eyebrow{font-size:11px;letter-spacing:.18em;color:#9ebba7}.biomask-lab h1{font-size:32px;line-height:1.15;font-weight:600;letter-spacing:-.03em;margin:8px 0 12px}.biomask-lab header>p:last-child{max-width:840px;color:#acbfb4;margin-bottom:0}.biomask-lab nav{display:flex;align-items:end;gap:12px;flex-wrap:wrap;margin-bottom:20px}.biomask-lab label{display:flex;flex-direction:column;gap:5px;font-size:12px;color:#b5c8bc}.biomask-lab button,.biomask-lab select,.biomask-lab input[type=number]{background:#173025;color:#e5eee7;border:1px solid #527361;border-radius:4px;padding:8px 11px;font:inherit}.biomask-lab button{cursor:pointer}.biomask-lab button:hover{background:#294b38;border-color:#94b992}.biomask-lab button:focus-visible,.biomask-lab select:focus-visible,.biomask-lab input:focus-visible{outline:2px solid #b9d886;outline-offset:3px}.biomask-lab .check{flex-direction:row;align-items:center;min-height:38px}.biomask-lab .bench{display:grid;grid-template-columns:390px minmax(0,1fr);gap:28px}.biomask-lab .actor-panel{background:radial-gradient(ellipse at 50% 35%,#263d2e,#101d17 70%);border:1px solid #35503f;border-radius:5px;overflow:hidden;position:relative;align-self:start}.biomask-lab .actor{height:512px;display:grid;place-items:center}.biomask-lab .actor canvas{width:384px;height:512px;display:block}.biomask-lab .actor-label{position:absolute;left:16px;right:16px;bottom:15px;display:flex;justify-content:space-between;align-items:center;font-size:10px;color:#8da796;letter-spacing:.06em}.biomask-lab .actor-label strong{font-size:12px;color:#d5e5d7}.biomask-lab .controls{min-width:0}.biomask-lab .status{display:flex;gap:12px;align-items:center}.biomask-lab .status p{color:#8faaa0;letter-spacing:.1em;font-size:10px;margin:0}.biomask-lab h2{font-size:21px;font-weight:500;line-height:1.3;margin:4px 0}.biomask-lab .status>b{font-size:32px;margin-left:auto;font-weight:400;font-variant-numeric:tabular-nums}.biomask-lab small{font-size:14px;color:#93a99c}.biomask-lab .led{width:9px;height:9px;background:#a6795a;border-radius:50%;flex:none}.biomask-lab .led.online{background:#b4cf7c}.biomask-lab .condition{height:4px;background:#263a2e;margin-top:12px}.biomask-lab .condition i{display:block;height:4px;background:#a3bc73}.biomask-lab .message{min-height:21px;color:#a6bfad;font-size:12px}.biomask-lab .buttons{display:flex;gap:7px;flex-wrap:wrap}.biomask-lab .buttons button{font-size:12px}.biomask-lab .time{margin:18px 0;padding:14px 0;border-top:1px solid #2d4537;border-bottom:1px solid #2d4537;display:flex;gap:9px;align-items:end;flex-wrap:wrap}.biomask-lab .time button{font-size:12px}.biomask-lab .time label{font-size:10px}.biomask-lab .time input{width:85px}.biomask-lab .time output{font-variant-numeric:tabular-nums;font-size:12px;padding-bottom:8px;color:#a3b9a7}.biomask-lab .vision-title{display:flex;justify-content:space-between;align-items:center}.biomask-lab h3{font-weight:500;font-size:14px;margin:7px 0}.biomask-lab .vision select{font-size:11px;padding:5px}.biomask-lab .vision canvas{width:100%;height:auto;display:block;margin-top:10px}.biomask-lab .vision p,.biomask-lab details p{font-size:11px;color:#95ad9d}.biomask-lab details{margin-top:17px;border-top:1px solid #2c4235;padding-top:12px}.biomask-lab summary{cursor:pointer;color:#c1d0c3;font-size:12px;margin-bottom:10px}.biomask-lab .receipt{margin-top:24px;padding-top:16px;border-top:1px solid #2d4437;display:grid;grid-template-columns:1.1fr 1fr;gap:26px}.biomask-lab .receipt p{font-size:11px;color:#9bb3a1}.biomask-lab .receipt>p{margin-top:10px}.biomask-lab pre{max-height:300px;overflow:auto;white-space:pre-wrap;font-size:10px;background:#07110c;padding:12px}.biomask-lab .error{background:#43291d;padding:12px;color:#f1c698}.biomask-lab .diagnostic{margin-top:10px}@media(max-width:940px){.biomask-lab .bench{grid-template-columns:minmax(0,1fr)}.biomask-lab .actor-panel{width:390px;max-width:100%;margin:auto}.biomask-lab .receipt{grid-template-columns:1fr;gap:0}}@media(max-width:450px){.biomask-lab{padding:20px 14px}.biomask-lab h1{font-size:27px}.biomask-lab .actor{height:460px;overflow:hidden}.biomask-lab .actor canvas{width:345px;height:460px}.biomask-lab .actor-label{font-size:8px;left:8px;right:8px}.biomask-lab .actor-label strong{font-size:10px}}
`;
