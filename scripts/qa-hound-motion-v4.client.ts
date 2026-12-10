import { drawHuntHoundV1, huntHoundCollarMetadataOffsetV4, huntHoundCollarRotationV4, huntHoundSpriteIdV1, type HuntHoundDrawStateV1 } from "../app/game/huntHoundArtV1";
import { huntHoundPoseV4, stepHuntHoundMotionV4, type HuntHoundMotionV4, type HuntHoundTrackingPresentationV4 } from "../app/game/huntHoundMotionV4";
import { HUNT_SUPPORT_ART_V1, type HuntSupportAssetBankV1 } from "../app/game/huntSupportArtV1";
import { drawHoundLeashV1 } from "../app/game/houndLeashRenderingV1";
import { createHoundLeashV1, stepHoundLeashV1 } from "../app/game/systems/houndLeashV1";

const WIDTH = 1184;
const identities = [
  { catalogueId: "tracker-hound-2010", label: "Tracker · 2010" },
  { catalogueId: "user-preddog-2018", label: "Chien yautja · 2018" },
] as const;
const poses: { phase: HuntHoundDrawStateV1["phase"]; gaitDistance: number; label: string }[] = [
  { phase: "idle", gaitDistance: 0, label: "Repos" },
  { phase: "moving", gaitDistance: 0, label: "Foulée A" },
  { phase: "moving", gaitDistance: 36, label: "Foulée B" },
  { phase: "bite", gaitDistance: 36, label: "Morsure" },
  { phase: "tracking", gaitDistance: 36, label: "Pistage" },
  { phase: "alert", gaitDistance: 36, label: "Alerte" },
  { phase: "incapacitated", gaitDistance: 36, label: "Incapacité" },
  { phase: "dead", gaitDistance: 36, label: "Mort" },
];

function node<K extends keyof HTMLElementTagNameMap>(tag: K, text: string, parent: HTMLElement): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag); element.textContent = text; parent.append(element); return element;
}
function surface(parent: HTMLElement, height: number) {
  const canvas = node("canvas", "", parent); canvas.width = WIDTH; canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas unavailable");
  return { canvas, context };
}

async function loadBank(): Promise<HuntSupportAssetBankV1> {
  const bank: HuntSupportAssetBankV1 = {};
  await Promise.all(HUNT_SUPPORT_ART_V1.filter(asset => asset.id.includes("hound-") || asset.id === "hound-collar" || asset.id.startsWith("chain-")).map(asset => new Promise<void>((resolve, reject) => {
    const image = new Image(); image.onload = () => { bank[asset.id] = image; resolve(); };
    image.onerror = () => reject(new Error(`Missing PNG: ${asset.id}`)); image.src = asset.src;
  })));
  return bank;
}

export async function renderHoundMotionReviewV4() {
  const parent = document.getElementById("review");
  if (!parent) throw new Error("Missing review root");
  const bank = await loadBank(), draws: object[] = [];
  for (const [theme, facing] of [["light", 1], ["dark", -1]] as const) {
    node("h2", theme === "light" ? "Vue native droite · fond clair" : "Miroir gauche · fond sombre", parent);
    const { canvas, context } = surface(parent, 276);
    const dark = theme === "dark", ink = dark ? "#e2e7dd" : "#243d35";
    context.fillStyle = dark ? "#18231f" : "#eef0e8"; context.fillRect(0, 0, WIDTH, 276);
    identities.forEach((identity, row) => {
      const ground = 114 + row * 136;
      context.font = "600 12px Arial"; context.textAlign = "left"; context.fillStyle = ink;
      context.fillText(identity.label, 14, ground - 92);
      poses.forEach((pose, column) => {
        const x = 74 + column * 148;
        context.strokeStyle = dark ? "#426557" : "#b3c5b7"; context.lineWidth = 1;
        context.beginPath(); context.moveTo(x - 64, ground + 0.5); context.lineTo(x + 64, ground + 0.5); context.stroke();
        const state = { ...pose, x, y: ground, facing };
        const spriteId = huntHoundSpriteIdV1(bank, identity.catalogueId, state);
        const drawn = drawHuntHoundV1(context, bank, identity.catalogueId, state);
        const collar = huntHoundCollarMetadataOffsetV4(identity.catalogueId, state);
        if (collar) {
          context.fillStyle = dark ? "#90cfb2" : "#317f62"; context.beginPath();
          context.arc(x + collar.x, ground + collar.y, 1.6, 0, Math.PI * 2); context.fill();
        }
        context.fillStyle = ink; context.font = "11px Arial"; context.textAlign = "center";
        context.fillText(pose.label, x, ground + 17);
        draws.push({ theme, facing, catalogueId: identity.catalogueId, phase: pose.phase, gaitDistance: pose.gaitDistance, spriteId, drawn, collar });
      });
    });
    if (canvas.getBoundingClientRect().width !== WIDTH) throw new Error("Native-scale canvas was resized");
  }
  node("h2", "Ordres contrôlés · même renderer, chaîne réelle", parent);
  const controls = node("div", "", parent); controls.className = "controls";
  const { context: live } = surface(parent, 190);
  const status = node("p", "", parent); status.id = "live-status";
  let generation = 0, tracking: HuntHoundTrackingPresentationV4 = "idle", dead = false, incapacitated = false;
  let facing: -1 | 1 = 1;
  let motion: HuntHoundMotionV4[] = [];
  let liveResult: object[] = [];
  function reset() {
    generation++; tracking = "idle"; dead = false; incapacitated = false; facing = 1;
    motion = identities.map((identity, index) => stepHuntHoundMotionV4(null, { houndId: `${identity.catalogueId}-${generation}`,
      x: 280 + index * 580, y: 138, deltaSeconds: 0, dead: false })!);
  }
  function drawLive() {
    live.fillStyle = "#d8e1d7"; live.fillRect(0, 0, WIDTH, 190);
    live.fillStyle = "#b6c8b7"; live.fillRect(0, 138, WIDTH, 52);
    liveResult = identities.map((identity, index) => {
      const current = motion[index], phase = huntHoundPoseV4({ motion: current, trackingPhase: tracking });
      const state = { x: current.x, y: current.y, phase, facing, gaitDistance: current.distance };
      const drawn = drawHuntHoundV1(live, bank, identity.catalogueId, state);
      const offset = huntHoundCollarMetadataOffsetV4(identity.catalogueId, state)!;
      const collar = { x: state.x + offset.x, y: state.y + offset.y };
      const hand = { x: current.x - 75, y: 77 };
      const floor = [{ x: 0, y: 139, width: WIDTH, height: 100 }];
      const startHand = { x: collar.x - 55, y: collar.y - 20 };
      let leash = createHoundLeashV1(current.houndId, startHand, collar, 220, floor);
      if (!leash) throw new Error("Fixture chain could not attach");
      for (let frame = 0; frame < 60; frame++) leash = stepHoundLeashV1(leash, { dt: 1 / 60, hand, collar, obstacles: floor });
      const collarRotation = huntHoundCollarRotationV4(identity.catalogueId, state)!;
      const chain = drawHoundLeashV1(live, bank, { ...state, leashV1: leash }, facing, offset, collarRotation);
      live.fillStyle = "#2e5042"; live.font = "12px Arial"; live.textAlign = "center";
      live.fillText(`${identity.label} · ${phase} · ${Math.round(current.distance)} px parcourus`, current.x - 25, 173);
      live.beginPath(); live.arc(hand.x, hand.y, 3, 0, Math.PI * 2); live.fill();
      return { catalogueId: identity.catalogueId, phase, spriteId: huntHoundSpriteIdV1(bank, identity.catalogueId, state),
        drawn, facing, collarRotation, distance: current.distance, collar, physicalCollar: leash.collar, ...chain, dead: current.dead };
    });
    status.textContent = JSON.stringify(liveResult.map((entry) => {
      const row = entry as { phase: string; distance: number }; return { phase: row.phase, distance: row.distance };
    }));
  }
  const actions = [
    ["Avancer 24 px", "walk"], ["Pister à l’arrêt", "sniff"], ["Piste bloquée", "alert"],
    ["Incapacité", "down"], ["Mort", "dead"], ["Reprendre l’ordre", "stale"], ["Miroir", "mirror"], ["Nouveau scénario", "reset"],
  ] as const;
  for (const [label, action] of actions) {
    const button = node("button", label, controls);
    button.addEventListener("click", () => {
      if (action === "reset") reset();
      else if (action === "mirror") facing = facing === 1 ? -1 : 1;
      else {
        tracking = action === "sniff" ? "sniffing" : action === "alert" ? "blocked" : "following";
        dead = action === "dead"; incapacitated = action === "down";
        motion = motion.map(current => stepHuntHoundMotionV4(current, { houndId: current.houndId,
          x: current.x + (action === "walk" ? 24 : 0), y: current.y, deltaSeconds: 0.1, dead, incapacitated })!);
      }
      drawLive();
    });
  }
  reset(); drawLive();
  return { draws, getLive: () => liveResult, loadedAssets: Object.keys(bank), devicePixelRatio: window.devicePixelRatio };
}
