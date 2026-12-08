/** Isolated art review, never a campaign route. All body art and renderers are
 * the real game modules; only positions and demonstration states are fixtures. */
import { drawHuntHoundV1, huntHoundSpriteIdV1, type HuntHoundDrawStateV1 } from "../app/game/huntHoundArtV1";
import { drawHuntFieldGadgetsV1 } from "../app/game/huntFieldGadgetBridgeV1";
import { drawHoundLeashV1, houndCollarOffsetV1 } from "../app/game/houndLeashRenderingV1";
import { drawHuntScoutV1, huntScoutSpriteIdV1 } from "../app/game/huntScoutRenderingV1";
import { drawHuntSupportSpriteV1, HUNT_SUPPORT_ART_V1, type HuntSupportAssetBankV1, type HuntSupportSpriteV1 } from "../app/game/huntSupportArtV1";
import { createHoundLeashV1, stepHoundLeashV1 } from "../app/game/systems/houndLeashV1";
import { createFieldGadgetsV1 } from "../app/game/systems/fieldGadgetsV1";
import { createHuntScoutV1, type HuntScoutKindV1, type HuntScoutStateV1 } from "../app/game/systems/huntScoutV1";

const SCENE_WIDTH = 1376;
const SCENE_HEIGHT = 294;
const FLOOR_Y = 244;
const COLORS = {
  light: { background: "#eee9df", ink: "#25373a", line: "#b3b4aa" },
  dark: { background: "#102026", ink: "#d8e6e2", line: "#40575b" },
};
type Surface = keyof typeof COLORS;

function node<K extends keyof HTMLElementTagNameMap>(tag: K, text = "", parent?: HTMLElement): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  if (text) element.textContent = text;
  parent?.append(element);
  return element;
}
function canvas(parent: HTMLElement, width: number, height: number) {
  const element = node("canvas", "", parent);
  element.width = width; element.height = height;
  const context = element.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Canvas 2D indisponible");
  return { element, context };
}
function alphaDiagnostics(image: HTMLImageElement) {
  const { element, context } = canvas(document.createElement("div"), image.naturalWidth, image.naturalHeight);
  context.drawImage(image, 0, 0);
  const rgba = context.getImageData(0, 0, element.width, element.height).data;
  let transparent = 0, translucent = 0, opaque = 0;
  const red = { visiblePixels: 0, opaquePixels: 0, alphaWeightedPixels: 0 };
  const yellow = { visiblePixels: 0, opaquePixels: 0, alphaWeightedPixels: 0 };
  for (let i = 0; i < rgba.length; i += 4) {
    const r = rgba[i], g = rgba[i + 1], b = rgba[i + 2], a = rgba[i + 3];
    if (a === 0) transparent++;
    else if (a < 255) translucent++;
    else opaque++;
    if (a === 0) continue;
    const diagnostic = r >= 248 && g <= 8 && b <= 8 ? red : r >= 248 && g >= 248 && b <= 8 ? yellow : null;
    if (diagnostic) {
      diagnostic.visiblePixels++;
      if (a > 230) diagnostic.opaquePixels++;
      diagnostic.alphaWeightedPixels += a / 255;
    }
  }
  red.alphaWeightedPixels = Math.round(red.alphaWeightedPixels * 100) / 100;
  yellow.alphaWeightedPixels = Math.round(yellow.alphaWeightedPixels * 100) / 100;
  element.width = element.height = 1;
  return { transparent, translucent, opaque, red, yellow };
}

function scout(kind: HuntScoutKindV1, x: number, y: number, overrides: Partial<HuntScoutStateV1> = {}): HuntScoutStateV1 {
  return { ...createHuntScoutV1(kind, { x, y, facing: 1 }), x, y, phase: "holding", deploymentSerial: 1,
    resource: 0.72, elapsedSeconds: 1, ...overrides };
}
function caption(context: CanvasRenderingContext2D, text: string, x: number, y: number, color: string) {
  context.save(); context.fillStyle = color; context.font = "11px Arial, sans-serif";
  context.textAlign = "center"; context.fillText(text, x, y); context.restore();
}

function drawScene(parent: HTMLElement, surface: Surface, bank: HuntSupportAssetBankV1) {
  const palette = COLORS[surface], article = node("article", "", parent);
  node("h3", `Fond ${surface === "light" ? "clair" : "sombre"} · 1 unité = 1 pixel · chiens : ${surface === "light" ? "vue droite" : "miroir vers la gauche"}`, article);
  const { element, context } = canvas(article, SCENE_WIDTH, SCENE_HEIGHT);
  element.dataset.gameScale = "1";
  context.fillStyle = palette.background; context.fillRect(0, 0, SCENE_WIDTH, SCENE_HEIGHT);
  context.strokeStyle = palette.line; context.lineWidth = 1;
  context.beginPath(); context.moveTo(20, FLOOR_Y + 0.5); context.lineTo(SCENE_WIDTH - 20, FLOOR_Y + 0.5); context.stroke();
  const scoutRows: { label: string; state: HuntScoutStateV1 }[] = [
    { label: "Falconer · droite · 70 px", state: scout("falconer-drone", 95, 65, {
      observations: [{ targetId: "fixture-last-seen", x: 1260, y: 76, observedAt: 0.25, expiresAt: 3 }],
    }) },
    { label: "Falconer · gauche native", state: scout("falconer-drone", 245, 65, { facing: -1 }) },
    { label: "Sorcière · visible · 60 px", state: scout("witch-scout-drone-phg", 395, 65) },
    { label: "Sorcière · camouflage 24 %", state: scout("witch-scout-drone-phg", 550, 65, { cloaked: true, pulseVisualSeconds: 0.18 }) },
    { label: "Animal original · vol A · 108 px", state: scout("clan-wing-scout-original", 750, 65, { elapsedSeconds: 1 }) },
    { label: "Animal original · vol B", state: scout("clan-wing-scout-original", 960, 65, { elapsedSeconds: 1.25 }) },
    { label: "Posé · 59 px", state: scout("clan-wing-scout-original", 1130, 65, { phase: "docked" }) },
  ];
  const draws = scoutRows.map(({ label, state }) => {
    const spriteId = huntScoutSpriteIdV1(bank, state), drawn = drawHuntScoutV1(context, bank, state);
    caption(context, label, state.x, 120, palette.ink);
    return { surface, actor: label, spriteId, drawn };
  });
  caption(context, "Position observée figée", 1260, 120, palette.ink);
  const scoutShadowBlur = context.shadowBlur;
  const field = createFieldGadgetsV1("review-run", "review-mission");
  field.observations = [{ traceId: "fixture-trace", sourceId: "fixture-source", signature: "fixture-signature",
    x: 1260, y: 176, createdAt: 0, observedAt: 0.25, expiresAt: 6 }];
  drawHuntFieldGadgetsV1(context, bank, { elapsed: 1, fieldGadgetsV1: field,
    player: { x: 1200, y: 100, width: 40, height: 90, health: 100, grounded: true, maskOn: true } });
  const gadgetShadowBlur = context.shadowBlur;
  const facing = surface === "light" ? 1 : -1;
  const houndRows: { catalogueId: string; x: number; phase: HuntHoundDrawStateV1["phase"]; clockSeconds: number; label: string }[] = [
    { catalogueId: "tracker-hound-2010", x: 190, phase: "idle", clockSeconds: 0, label: "Repos + chaîne physique" },
    { catalogueId: "tracker-hound-2010", x: 350, phase: "moving", clockSeconds: 0, label: "Foulée A" },
    { catalogueId: "tracker-hound-2010", x: 495, phase: "moving", clockSeconds: 0.125, label: "Foulée B" },
    { catalogueId: "tracker-hound-2010", x: 600, phase: "bite", clockSeconds: 0, label: "Morsure" },
    { catalogueId: "user-preddog-2018", x: 840, phase: "idle", clockSeconds: 0, label: "Repos + chaîne physique" },
    { catalogueId: "user-preddog-2018", x: 970, phase: "moving", clockSeconds: 0, label: "Foulée A" },
    { catalogueId: "user-preddog-2018", x: 1115, phase: "moving", clockSeconds: 0.125, label: "Foulée B" },
    { catalogueId: "user-preddog-2018", x: 1260, phase: "bite", clockSeconds: 0, label: "Morsure" },
  ];
  caption(context, "Tracker — molosse 2010 · hauteur 54 px", 405, 159, palette.ink);
  caption(context, "Molosse Assassin 2018 · hauteur 54 px", 1045, 159, palette.ink);
  for (const row of houndRows) {
    const state: HuntHoundDrawStateV1 = { ...row, y: FLOOR_Y, facing };
    const spriteId = huntHoundSpriteIdV1(bank, row.catalogueId, state), drawn = drawHuntHoundV1(context, bank, row.catalogueId, state);
    caption(context, row.label, row.x, 270, palette.ink);
    draws.push({ surface, actor: `${row.catalogueId}/${row.label}`, spriteId, drawn });
  }
  const floor = [{ x: 0, y: FLOOR_Y + 1, width: SCENE_WIDTH, height: 100 }];
  const chains = [
    { catalogueId: "tracker-hound-2010", x: 190, hand: { x: 40, y: 178 } },
    { catalogueId: "user-preddog-2018", x: 840, hand: { x: 680, y: 178 } },
  ].map(row => {
    const offset = houndCollarOffsetV1(row.catalogueId, facing);
    const collar = { x: row.x + offset.x, y: FLOOR_Y + offset.y };
    const startHand = { x: collar.x - 60, y: row.hand.y };
    let leash = createHoundLeashV1(`review-${row.catalogueId}`, startHand, collar, 220, floor);
    if (!leash) throw new Error("La fixture de chaîne ne peut pas être attachée");
    for (let frame = 0; frame < 120; frame++) leash = stepHoundLeashV1(leash, {
      dt: 1 / 60, hand: { x: startHand.x + (row.hand.x - startHand.x) * Math.min(1, frame / 60), y: row.hand.y }, collar, obstacles: floor,
    });
    const chain = drawHoundLeashV1(context, bank, { x: row.x, y: FLOOR_Y, leashV1: leash }, facing, offset);
    context.strokeStyle = palette.ink; context.lineWidth = 1;
    context.beginPath(); context.moveTo(row.hand.x - 3, row.hand.y); context.lineTo(row.hand.x + 3, row.hand.y);
    context.moveTo(row.hand.x, row.hand.y - 3); context.lineTo(row.hand.x, row.hand.y + 3); context.stroke();
    caption(context, "main QA", row.hand.x, row.hand.y - 9, palette.ink);
    return { surface, catalogueId: row.catalogueId, ...chain, nodeCount: leash.nodes.length, hand: leash.hand, collar: leash.collar };
  });
  return { draws, chains, observationScopes: { surface, scoutShadowBlur, gadgetShadowBlur },
    scale: { surface, canvasWidth: element.width, cssWidth: element.getBoundingClientRect().width, devicePixelRatio: window.devicePixelRatio } };
}

function drawGalleryAsset(parent: HTMLElement, asset: HuntSupportSpriteV1, bank: HuntSupportAssetBankV1) {
  const card = node("article", "", parent); card.className = "asset-card";
  node("h3", asset.id, card);
  const { context } = canvas(card, 312, 154);
  const width = Math.min(136, asset.bounds.width / asset.bounds.height * 124);
  for (const [index, surface] of (["light", "dark"] as const).entries()) {
    context.fillStyle = COLORS[surface].background; context.fillRect(index * 156, 0, 156, 154);
    drawHuntSupportSpriteV1(context, bank, asset.id, index * 156 + 78, 72, { width });
    caption(context, surface === "light" ? "clair" : "sombre", index * 156 + 78, 146, COLORS[surface].ink);
  }
  node("p", `${asset.width} × ${asset.height} · recadrage alpha ${asset.bounds.width} × ${asset.bounds.height}`, card);
}

export async function renderHuntSupportReviewV1() {
  const host = document.querySelector<HTMLElement>("#review");
  if (!host) throw new Error("Conteneur QA absent");
  const bank: HuntSupportAssetBankV1 = {};
  const loaded = await Promise.all(HUNT_SUPPORT_ART_V1.map(async asset => {
    const image = new Image(); image.src = asset.src; await image.decode();
    if (image.naturalWidth !== asset.width || image.naturalHeight !== asset.height) {
      throw new Error(`Dimensions réelles différentes du manifeste : ${asset.id}`);
    }
    bank[asset.id] = image;
    return { id: asset.id, src: asset.src, width: image.naturalWidth, height: image.naturalHeight,
      artStatus: asset.artStatus, alpha: alphaDiagnostics(image) };
  }));
  node("p", `${loaded.length} PNG réels chargés et décodés. Les dimensions et empreintes sont vérifiées par le harnais.`, host).className = "status";
  const scenes = node("section", "", host); scenes.id = "game-scale";
  node("h2", "Rendu à la taille du jeu", scenes);
  node("p", "Scène technique figée : positions synthétiques, renderers du jeu, PNG originaux inchangés. La croix représente uniquement l’ancrage de main du test.", scenes);
  const sceneResults = (["light", "dark"] as const).map(surface => drawScene(scenes, surface, bank));
  const gallery = node("section", "", host); gallery.id = "gallery";
  node("h2", "Galerie des fichiers livrés", gallery);
  node("p", "Chaque dessin apparaît sur fond clair et sombre ; cette galerie ajuste les tailles pour comparer les contours. Les vues gauches des chiens sont des miroirs de rendu, sans pose gauche supplémentaire.", gallery);
  const grid = node("div", "", gallery); grid.className = "asset-grid";
  for (const asset of HUNT_SUPPORT_ART_V1) drawGalleryAsset(grid, asset, bank);
  node("p", "Périmètre : chargement natif, transparence, visibilité et alignement des renderers. Cette scène isolée ne valide ni une campagne complète, ni une fidélité canonique 1:1, ni la qualité artistique par une mesure automatique.", host).className = "scope";
  return { assets: loaded, draws: sceneResults.flatMap(row => row.draws), chains: sceneResults.flatMap(row => row.chains),
    observationScopes: sceneResults.map(row => row.observationScopes), gameScale: sceneResults.map(row => row.scale) };
}
