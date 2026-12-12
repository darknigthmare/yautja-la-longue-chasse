import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { HunterRigPreview } from "../../app/game/HunterRigPreview";
import { drawTraversalAvatarV246, traversalAvatarLayersV246, traversalInspectionAppearanceV260 } from "../../app/game/homeworldTraversalAvatarV246";
import { applyHunterMorphologyProfileV185 } from "../../app/game/hunterMorphologyProfilesV185";
import { CLAN_LEADER_TENTACLE_V265 } from "../../app/game/hunterClanLeaderTentacleV265";
import { hunterBodyPartClipCssV62 } from "../../app/game/hunterHeadArtV62";
import { solveHunterRig, type HunterRigPose } from "../../app/game/hunterRig";
import { DEFAULT_HUNTER_APPEARANCE } from "../../app/game/save";
import type { HunterAppearance, HunterBodyMorphId } from "../../app/game/types";

const query = new URL(location.href).searchParams;
const body = query.get("body") ?? "young", clipVersion = query.get("clip") ?? "after";
type View = { pose: HunterRigPose; phase: number; facing: 1 | -1; mounted: boolean; tentacle: boolean };
const canvasSources = new WeakMap<HTMLCanvasElement, string>();
const nativeDraw = CanvasRenderingContext2D.prototype.drawImage;
let lastDrawSources: string[] = [];
CanvasRenderingContext2D.prototype.drawImage = function (this: CanvasRenderingContext2D, ...args: unknown[]) {
  const image = args[0], source = image instanceof HTMLImageElement ? new URL(image.src).pathname
    : image instanceof HTMLCanvasElement ? canvasSources.get(image) : undefined;
  if (source) canvasSources.set(this.canvas, source);
  if (source && this.canvas.dataset.canvasV266 !== undefined) lastDrawSources.push(source);
  return Reflect.apply(nativeDraw, this, args);
};

function appearanceForView(view: View): HunterAppearance {
  const native: HunterAppearance = { ...DEFAULT_HUNTER_APPEARANCE, biomaskId: null, trophyAdornmentId: "none" };
  const appearance = body.includes("-")
    ? applyHunterMorphologyProfileV185(native, body as "hornhead-life-and-death" | "spiked-tail-kenner")
    : { ...native, bodyMorphId: body as HunterBodyMorphId, morphologyProfileIdV185: undefined };
  return traversalInspectionAppearanceV260({ ...appearance,
    ...(view.tentacle ? { producedArsenalSelections: { whip: CLAN_LEADER_TENTACLE_V265.modelId }, clanLeaderTentacleMountV265: "shoulder-left",
      officialSelectionsV181: { ...appearance.officialSelectionsV181, "epaule-gauche": CLAN_LEADER_TENTACLE_V265.leftShoulderReference } } : {}) });
}

function Fixture() {
  const [view, setView] = useState<View>({ pose: "climb", phase: .42, facing: 1, mounted: false, tentacle: true });
  const [evidence, setEvidence] = useState<unknown>(null), canvas = useRef<HTMLCanvasElement>(null);
  const appearance = appearanceForView(view), frame = solveHunterRig({ pose: view.pose, phase: view.phase, facing: view.facing });
  const weaponIds = view.tentacle ? ["whip" as const] : [];
  useEffect(() => {
    (window as unknown as { setYoungViewV266: typeof setView }).setYoungViewV266 = setView;
    let stopped = false, timer: ReturnType<typeof setTimeout>;
    const appearance = appearanceForView(view), frame = solveHunterRig({ pose: view.pose, phase: view.phase, facing: view.facing });
    const visual = { appearance, armorId: "scout" as const, weaponIds: view.tentacle ? ["whip" as const] : [], gearIds: [],
      inspectionHideEquipmentV260: true, inspectionKeepClanTentacleV265: view.tentacle };
    const draw = () => {
      if (stopped) return;
      const g = canvas.current!.getContext("2d")!;
      lastDrawSources = [];
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 600, 650); g.translate(174, 150);
      const readiness = drawTraversalAvatarV246(g, visual, frame, view.mounted);
      const layers = traversalAvatarLayersV246(visual, frame, view.mounted);
      const tentacleParts = lastDrawSources.filter(src => src.includes("/modular-weapons/clan-leader-tentacle-neca/")).length;
      setEvidence({ body, clipVersion, view, readiness, tentacleParts,
        nativePartClips: ["lower-arm-front", "lower-arm-back", "hand-back"].map(part => ({ part,
          css: hunterBodyPartClipCssV62(appearance.bodyMorphId, part) ?? null,
          canvas: layers.find(layer => layer.id === "body-" + part)?.clip ?? null })),
        layers: layers.map(layer => ({ id: layer.id, src: layer.src, matrix: layer.matrix, clip: layer.clip ?? null,
          userPartSlot: layer.userPartSlot ?? null })) });
      if (readiness.ready < readiness.selected || view.tentacle && tentacleParts !== 7) timer = setTimeout(draw, 80);
    };
    draw(); return () => { stopped = true; clearTimeout(timer); };
  }, [view]);
  return <>
    <style>{`[data-dom-v266] [data-rig-slot^="net-"], [data-dom-v266] [data-piece-zones-v148="fishnet"]{display:none!important}`}</style>
    <h1>Young · enveloppes des membres · {clipVersion === "before" ? "avant V266" : "V266"}</h1>
    <p>{body} · {view.pose} · phase {view.phase} · sens {view.facing} · {view.mounted ? "mains de prise dans les deux rendus" : "mains natives dans les deux rendus"}. Sources artistiques conservées ; fidélité 1:1 non certifiée.</p>
    <main>
      <section className="portrait" data-dom-v266><h2>Mannequin réel · anatomie dégagée</h2>
        <div className="native-dom"><HunterRigPreview appearance={appearance} armorId="scout" weaponIds={weaponIds} gearIds={[]}
          showArmor={false} showNativeArmor={false} showGauntlet={false} maskWorn={false}
          pose={view.pose} phase={view.phase} facing={view.facing} rigFrame={frame}
          rigFrameSource={view.mounted ? "mounted" : "locomotion"} mountedCarry={view.mounted} mountedGripHands={view.mounted}
          size={256} style={{ height: 384, aspectRatio: "auto", padding: 0 }} /></div>
      </section>
      <section className="portrait"><h2>Canvas de traversée réel · anatomie dégagée</h2><canvas ref={canvas} width={600} height={650} data-canvas-v266 /></section>
    </main>
    <output hidden data-evidence>{JSON.stringify(evidence)}</output>
  </>;
}

createRoot(document.getElementById("root")!).render(<Fixture />);
