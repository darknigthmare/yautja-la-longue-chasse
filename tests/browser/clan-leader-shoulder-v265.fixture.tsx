import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import HunterPieceForgeV146, { type CustomizationApplyV146 } from "../../app/game/HunterPieceForgeV146";
import { HunterRigPreview } from "../../app/game/HunterRigPreview";
import { drawTraversalAvatarV246, traversalAvatarLayersV246, traversalInspectionAppearanceV260 } from "../../app/game/homeworldTraversalAvatarV246";
import { applyHunterMorphologyProfileV185 } from "../../app/game/hunterMorphologyProfilesV185";
import { producedArsenalVisualFor } from "../../app/game/producedArsenal";
import { mountedHunterCarryLayers } from "../../app/game/hunterMountedCarry";
import { CLAN_LEADER_TENTACLE_V264 } from "../../app/game/hunterClanLeaderTentacleV264";
import { clanLeaderShoulderMountV265 } from "../../app/game/hunterClanLeaderTentacleV265";
import { solveHunterRig, type HunterRigPose } from "../../app/game/hunterRig";
import { retargetUserHunterRigFrame } from "../../app/game/userHunterVariants";
import { defaultSave, normalizeSave } from "../../app/game/save";
import type { HunterAppearance, HunterBodyMorphId } from "../../app/game/types";

const body = new URL(location.href).searchParams.get("body") ?? "classic";
const storageKey = `qa:clan-leader-shoulder-v265:${body}`;
type DrawRecord = { src: string; matrix: number[] };
const sources = new WeakMap<HTMLCanvasElement, string>();
const drawImage = CanvasRenderingContext2D.prototype.drawImage;
// Observe the actual output of the production painter, including its material canvases.
CanvasRenderingContext2D.prototype.drawImage = function (this: CanvasRenderingContext2D, ...args: unknown[]) {
  const source = args[0], src = source instanceof HTMLImageElement ? new URL(source.src).pathname
    : source instanceof HTMLCanvasElement ? sources.get(source) : undefined;
  if (src) sources.set(this.canvas, src);
  if (src && this.canvas.dataset.traversalCanvasV265 !== undefined) {
    const records = (window as unknown as { traversalDrawsV265: DrawRecord[] }).traversalDrawsV265;
    records.push({ src, matrix: Array.from(this.getTransform().toFloat64Array()) });
  }
  return Reflect.apply(drawImage, this, args);
};

function initialSave() {
  const saved = localStorage.getItem(storageKey); if (saved) return normalizeSave(JSON.parse(saved));
  const base = defaultSave("2026-12-11T00:00:00.000Z");
  const appearance = body.includes("-") ? applyHunterMorphologyProfileV185(base.appearance, body as "hornhead-life-and-death" | "spiked-tail-kenner")
    : { ...base.appearance, bodyMorphId: body as HunterBodyMorphId, morphologyProfileIdV185: undefined };
  return normalizeSave({ ...base, appearance: { ...appearance, biomaskId: null, trophyAdornmentId: "none" } });
}

function Fixture() {
  const [save, setSave] = useState(initialSave), [preview, setPreview] = useState<HunterAppearance | null>(null);
  const [view, setView] = useState({ pose: "idle" as HunterRigPose, phase: .42, facing: 1 as 1 | -1, mounted: false });
  const [commits, setCommits] = useState(0), [evidence, setEvidence] = useState<unknown>(null);
  const canvas = useRef<HTMLCanvasElement>(null), appearance = preview ?? save.appearance;
  const inspection = traversalInspectionAppearanceV260(appearance);
  const weaponIds = appearance.producedArsenalSelections?.whip === CLAN_LEADER_TENTACLE_V264.modelId ? ["whip" as const] : [];
  const persist = (apply: CustomizationApplyV146) => {
    const changed = apply(save); if (!changed) return false;
    const next = normalizeSave(JSON.parse(JSON.stringify(changed)));
    localStorage.setItem(storageKey, JSON.stringify(next)); setSave(next); setCommits(v => v + 1); return true;
  };
  useEffect(() => {
    const inspection = traversalInspectionAppearanceV260(appearance);
    const weaponIds = appearance.producedArsenalSelections?.whip === CLAN_LEADER_TENTACLE_V264.modelId ? ["whip" as const] : [];
    const frame = solveHunterRig({ pose: view.pose, phase: view.phase, facing: view.facing });
    (window as unknown as { setShoulderViewV265: typeof setView }).setShoulderViewV265 = setView;
    let stopped = false, timer: ReturnType<typeof setTimeout>;
    const g = canvas.current!.getContext("2d")!;
    const draw = () => {
      if (stopped) return;
      (window as unknown as { traversalDrawsV265: DrawRecord[] }).traversalDrawsV265 = [];
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 512, 768); g.translate(128, 180);
      const visual = { appearance: inspection, armorId: "scout" as const, weaponIds, gearIds: [],
        inspectionHideEquipmentV260: true, inspectionKeepClanTentacleV265: true };
      const readiness = drawTraversalAvatarV246(g, visual, frame, view.mounted);
      const layers = traversalAvatarLayersV246(visual, frame, view.mounted);
      const selected = producedArsenalVisualFor(appearance, "whip");
      const actual = retargetUserHunterRigFrame(inspection, frame);
      const mount = clanLeaderShoulderMountV265(appearance, selected, actual);
      const owner = mount?.ownerBone, socket = mount?.socket;
      const draws = (window as unknown as { traversalDrawsV265: DrawRecord[] }).traversalDrawsV265;
      setEvidence({ body, view, readiness, owner, socket, mount, selected: selected?.registration,
        unarmored: layers.every(layer => layer.tentacleV264 || layer.userPartSlot || layer.id.startsWith("body-") || layer.id.startsWith("dread-")),
        layers: layers.filter(layer => layer.tentacleV264).map(layer => ({ id: layer.id, bone: layer.bone, matrix: layer.matrix })),
        carried: mountedHunterCarryLayers(appearance, weaponIds, actual).map(layer => layer.assetId),
        draws });
      const awaitingTentacle = weaponIds.length && mount
        && draws.filter(draw => draw.src.includes("/modular-weapons/clan-leader-tentacle-neca/")).length !== 7;
      if (readiness.ready < readiness.selected || awaitingTentacle) timer = setTimeout(draw, 100);
    };
    draw(); return () => { stopped = true; clearTimeout(timer); };
  }, [appearance, view]); // The real source decoders determine when the frame is complete.
  return <>
    <style>{`[data-rig-inspection] [data-rig-slot^="net-"], [data-rig-inspection] [data-piece-zones-v148="fishnet"] { display:none !important; }`}</style>
    <h1>Clan Leader · même tentacule, fixations au haut du plastron</h1>
    <p>{body} · {view.pose} · sens {view.facing} · {view.mounted ? "monté" : "au sol"}. {appearance.clanLeaderTentacleMountV265 ?? appearance.clanLeaderTentacleMountV264 ?? "poignet historique"} · Sept pièces du même master. Placement 2D sans logement ajouté ; fidélité 1:1 non certifiée.</p>
    <main data-commits={commits}>
      <section className="probes">
        <div className="portrait" data-rig-inspection>
          <h2>Mannequin · anatomie dégagée</h2>
          <HunterRigPreview appearance={inspection} armorId="scout" weaponIds={weaponIds} gearIds={[]} showArmor={false}
            showNativeArmor={false} showGauntlet={!appearance.clanLeaderTentacleMountV265} gauntletOpen maskWorn={false} pose={view.pose} phase={view.phase}
            facing={view.facing} mountedCarry={view.mounted} size="100%" framing="contain" />
        </div>
        <div className="portrait"><h2>Canvas réel · anatomie dégagée</h2><canvas ref={canvas} width={512} height={768} data-traversal-canvas-v265 /></div>
      </section>
      <section data-real-forge><HunterPieceForgeV146 save={save} onPreview={setPreview} onCommit={persist} /></section>
    </main>
    <output hidden data-saved>{JSON.stringify(save)}</output><output hidden data-preview>{JSON.stringify(appearance)}</output>
    <output hidden data-evidence>{JSON.stringify(evidence)}</output><output hidden data-storage-key>{storageKey}</output>
  </>;
}

createRoot(document.getElementById("root")!).render(<Fixture />);
