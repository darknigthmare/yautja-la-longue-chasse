import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import HunterPieceForgeV146, { type CustomizationApplyV146 } from "../../app/game/HunterPieceForgeV146";
import { HunterRigPreview } from "../../app/game/HunterRigPreview";
import { applyHunterOfficialVariantV181 } from "../../app/game/hunterOfficialVariantsV181";
import { applyHunterMorphologyProfileV185 } from "../../app/game/hunterMorphologyProfilesV185";
import { CLAN_LEADER_TENTACLE_V264 } from "../../app/game/hunterClanLeaderTentacleV266";
import { defaultSave, normalizeSave } from "../../app/game/save";
import { drawTraversalAvatarV246, traversalInspectionAppearanceV260 } from "../../app/game/homeworldTraversalAvatarV246";
import { solveHunterRig, type HunterRigFacing, type HunterRigPose } from "../../app/game/hunterRig";
import type { HunterAppearance, HunterMorphologyProfileIdV185 } from "../../app/game/types";

const query = new URL(location.href).searchParams;
const initialBody = query.get("body") ?? "classic";
const storageKey = "qa:official-arsenal-v266:" + initialBody;
const bodies = ["classic", "elder", "super", "feral", "huntress", "young", "spiked-tail-kenner", "bone-crown-user-reference"] as const;
type Body = typeof bodies[number];
function bodyAppearance(appearance: HunterAppearance, body: string): HunterAppearance {
  if (body === "spiked-tail-kenner" || body === "bone-crown-user-reference")
    return applyHunterMorphologyProfileV185(appearance, body as HunterMorphologyProfileIdV185);
  const morph = (["classic", "elder", "super", "feral", "huntress", "young"] as const).find(id => id === body);
  return { ...appearance, bodyMorphId: morph ?? "classic",
    userVariant: undefined, morphologyProfileIdV185: undefined };
}
function initialSave() {
  const saved = localStorage.getItem(storageKey);
  if (saved) return normalizeSave(JSON.parse(saved));
  const base = defaultSave("2026-12-11T00:00:00.000Z");
  let appearance = bodyAppearance(base.appearance, initialBody);
  if (query.get("seed") === "right") appearance = applyHunterOfficialVariantV181(appearance,
    CLAN_LEADER_TENTACLE_V264.rightReference, CLAN_LEADER_TENTACLE_V264.modelId);
  return normalizeSave({ ...base, appearance: { ...appearance, biomaskId: null, trophyAdornmentId: "none" } });
}
function Fixture() {
  const [save, setSave] = useState(initialSave);
  const [preview, setPreview] = useState<HunterAppearance | null>(null);
  const [commits, setCommits] = useState(0);
  const [body, setBody] = useState<Body>(bodies.find(id => id === initialBody) ?? "classic");
  const [pose, setPose] = useState<HunterRigPose>("idle");
  const [facing, setFacing] = useState<HunterRigFacing>(1);
  const appearance = bodyAppearance(preview ?? save.appearance, body);
  const inspection = traversalInspectionAppearanceV260(appearance);
  const selected = appearance.producedArsenalSelections?.whip === CLAN_LEADER_TENTACLE_V264.modelId;
  const frame = solveHunterRig({ pose, facing, phase: .37, speed: pose === "run" ? 200 : 0 });
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let stopped = false, animation = 0;
    const draw = () => {
      const g = canvas.current?.getContext("2d");
      if (g) { g.clearRect(0, 0, 512, 512); g.save(); g.translate(128, 64);
        drawTraversalAvatarV246(g, { appearance: inspection, armorId: "scout",
          weaponIds: selected ? ["whip"] : [], gearIds: [], maskWorn: false }, frame, true);
        g.restore(); }
      if (!stopped) animation = requestAnimationFrame(draw);
    };
    draw(); return () => { stopped = true; cancelAnimationFrame(animation); };
  }, [inspection, selected, frame]);
  const persist = (apply: CustomizationApplyV146) => {
    const changed = apply(save);
    if (!changed) return false;
    const next = normalizeSave(JSON.parse(JSON.stringify(changed)));
    localStorage.setItem(storageKey, JSON.stringify(next));
    setSave(next); setCommits(value => value + 1); return true;
  };
  return <>
    <h1>Clan Leader · un même tentacule, un poignet explicite</h1>
    <nav>
      <label>Corps <select data-body value={body} onChange={event => setBody(event.target.value as Body)}>
        {bodies.map(id => <option key={id}>{id}</option>)}</select></label>
      <label>Pose <select data-pose value={pose} onChange={event => setPose(event.target.value as HunterRigPose)}>
        {["idle", "run", "climb"].map(id => <option key={id}>{id}</option>)}</select></label>
      <label>Direction <select data-facing value={facing} onChange={event => setFacing(Number(event.target.value) as HunterRigFacing)}>
        <option value={1}>droite</option><option value={-1}>gauche</option></select></label>
    </nav>
    <main data-commits={commits} data-current-body={body} data-current-pose={pose} data-current-facing={facing}>
      <aside><div className="portrait" data-rig-inspection>
        <HunterRigPreview appearance={inspection} armorId="scout" gauntletVariantId="jungle-hunter"
          weaponIds={selected ? ["whip"] : []} gearIds={[]} showArmor={false} showNativeArmor={false}
          showGauntlet gauntletOpen maskWorn={false} pose={pose} phase={.37} facing={facing} rigFrame={frame}
          size="100%" framing="contain" />
        </div><canvas ref={canvas} width={512} height={512} data-traversal-avatar /></aside>
      <section data-real-forge><HunterPieceForgeV146 save={save} onPreview={setPreview} onCommit={persist} /></section>
    </main>
    <output hidden data-saved>{JSON.stringify(save)}</output>
    <output hidden data-preview>{JSON.stringify(preview ?? save.appearance)}</output>
  </>;
}
createRoot(document.getElementById("root")!).render(<Fixture />);
