import type { ShipInteriorPlanV5, BoardingFixtureV5, BoardingRoomV5 } from "./systems/shipInteriorPlanV5";
import { shipBoardingFixtureArtV5, shipBoardingStructureArtV22, type BoardingStructureV22 } from "./shipBoardingInteriorArtV5";
import type { ShipPressureNetworkV8, ShipRoomPressureV8 } from "./systems/shipPressureNetworkV8";

/**
 * Original 2D modular scene illustration in world coordinates. This is not a
 * source film's 1:1 ship interior. Actual climb/collision/hazards are resolved
 * by the native HuntCanvas WorldBlueprint, never by these painted objects.
 */
const COLORS: Record<BoardingRoomV5["kind"], { wall: string; accent: string }> = {
  airlock: { wall: "#101d25", accent: "#79bec0" },
  crew: { wall: "#19252b", accent: "#8eb2a7" },
  corridor: { wall: "#122027", accent: "#719d9b" },
  maintenance: { wall: "#1d242b", accent: "#94aaaf" },
  hangar: { wall: "#171e28", accent: "#d0a977" },
  cargo: { wall: "#18232c", accent: "#acb39f" },
  medbay: { wall: "#193039", accent: "#a1ddce" },
  armory: { wall: "#221e28", accent: "#c89d72" },
  reactor: { wall: "#0f2830", accent: "#8eced5" },
  bridge: { wall: "#142431", accent: "#d1b07b" },
  trophy: { wall: "#2a2022", accent: "#d6a86a" },
  brig: { wall: "#222528", accent: "#cba585" },
  engineering: { wall: "#1b2a2e", accent: "#93b5b7" },
  extraction: { wall: "#122829", accent: "#98cfba" },
};

/** HuntCanvas has already translated to world space. Keep the deck pattern
 * fixed to the hull while scrolling. Return false for the native fallback. */
export function drawShipBoardingStructureV22(
  context: CanvasRenderingContext2D,
  images: Readonly<Partial<Record<string, HTMLImageElement | null>>>,
  target: BoardingStructureV22,
  cameraX: number,
  viewportWidth: number,
): boolean {
  const art = shipBoardingStructureArtV22(target);
  if (!art) return false;
  const image = images[art.src];
  if (!image || image.naturalWidth !== art.sourceWidth || image.naturalHeight !== art.sourceHeight) return false;
  const { x, y, width, height } = target;
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return false;
  if (x + width <= cameraX || x >= cameraX + viewportWidth) return true;
  const src = art.alphaBounds;
  if ("kind" in target) {
    // Anchor the rails at the foot of the climb zone. Only the uppermost
    // segment may be cropped, keeping each rung at its original aspect.
    const scale = width / src.width;
    const stride = src.height * scale;
    for (let bottom = y + height; bottom > y; bottom -= stride) {
      const span = Math.min(stride, bottom - y);
      const crop = span / scale;
      context.drawImage(image, src.x, src.y + src.height - crop, src.width, crop,
        x, bottom - span, width, span);
    }
  } else {
    // The tracking strip ends at floorY. A raised gantry supports feet at
    // its top edge. Both use the measured V22 cross-section, independent
    // of the invisible collision thickness.
    const top = "collision" in target ? y : y + height;
    const first = Math.max(0, Math.floor((cameraX - x) / art.width));
    const end = Math.min(x + width, cameraX + viewportWidth);
    for (let index = first; x + index * art.width < end; index++) {
      const offset = index * art.width;
      const span = Math.min(art.width, width - offset);
      context.drawImage(image, src.x, src.y, src.width * span / art.width, src.height,
        x + offset, top, span, art.height);
    }
  }
  return true;
}

function drawRoom(
  context: CanvasRenderingContext2D,
  room: BoardingRoomV5,
  elapsed: number,
  reducedMotion: boolean,
  air?: ShipRoomPressureV8,
) {
  const scheme = COLORS[room.kind];
  const gradient = context.createLinearGradient(room.startX, 155, room.startX, 615);
  gradient.addColorStop(0, scheme.wall);
  gradient.addColorStop(0.65, "#0b151a");
  gradient.addColorStop(1, "#071015");
  context.fillStyle = gradient;
  context.fillRect(room.startX, 150, room.width, 466);
  context.strokeStyle = scheme.accent + "75";
  context.lineWidth = 6;
  context.strokeRect(room.startX + 8, 166, room.width - 16, 432);

  context.fillStyle = "#050b0e";
  context.fillRect(room.startX + 15, 490, room.width - 30, 114);
  if (air && air.state !== "nominal") {
    const critical=air.state==="critical";
    context.fillStyle=critical?"rgba(150,45,38,.22)":"rgba(147,104,48,.11)";
    context.fillRect(room.startX+12,170,room.width-24,426);
  }
  context.fillStyle = scheme.accent + "35";
  for (let x = room.startX + 30; x < room.startX + room.width - 30; x += 74) {
    context.fillRect(x, 185, 7, 300);
    context.fillRect(x + 24, 182, 38, 6);
  }

  context.save();
  context.globalAlpha = 0.67;
  context.font = "bold 12px monospace";
  context.textAlign = "left";
  context.fillStyle = scheme.accent;
  context.fillText(room.title.toLocaleUpperCase("fr"), room.startX + 22, 214);
  context.font = "10px monospace";
  context.fillText(room.deckLevel + " // " + room.atmosphere, room.startX + 22, 231);
  if (air) {
    context.font="bold 11px monospace";
    context.fillStyle=air.state==="critical"?"#f49d81":
      air.state==="low"?"#f0c482":"#95e4bf";
    context.fillText("PRESSION "+air.pressurePercent+"% · "+
      (air.state==="critical"?"DANGER":air.state==="low"?"DÉPRESSURISÉ":"STABLE"),
      room.startX+22,250);
    context.fillRect(room.startX+22,257,Math.min(room.width-50,134),5);
    context.fillStyle="#1d252a";
    context.fillRect(room.startX+22+Math.min(room.width-50,134)*air.pressure,257,
      Math.min(room.width-50,134)*(1-air.pressure),5);
  }
  context.restore();

  const pulse = reducedMotion ? 0.55 : 0.42 + Math.sin(elapsed * 1.5 + room.startX) * 0.2;
  context.fillStyle = room.resistance === "heavy" ? "rgba(231,102,83," + pulse + ")" :
    "rgba(91,236,198," + pulse + ")";
  context.fillRect(room.startX + room.width / 2 - 28, 173, 56, 6);
}

function fixture(
  context: CanvasRenderingContext2D,
  item: BoardingFixtureV5,
  elapsed: number,
  reducedMotion: boolean,
  sourceImages?: Readonly<Partial<Record<string, HTMLImageElement | null>>>,
) {
  const { x, y, width: w, height: h } = item;
  context.save();
  context.translate(x, y);
  context.fillStyle = "rgba(18,34,41,.82)";
  context.strokeStyle = "#739e9a";
  context.lineWidth = 3;
  const border = () => { context.fillRect(0, 0, w, h); context.strokeRect(0, 0, w, h); };
  const display = (color = "#72d3c7") => {
    context.fillStyle = color;
    context.fillRect(7, 8, Math.max(12, w - 14), Math.max(9, h * 0.35));
    context.fillStyle = "#e0f6ec";
    for (let i = 0; i < 3; i++) context.fillRect(12 + i * 10, h * 0.22, 5, 5);
  };
  const authoredArt = shipBoardingFixtureArtV5(item.kind);
  const loadedArt = authoredArt ? sourceImages?.[authoredArt.path] : null;
  if (loadedArt && loadedArt.naturalWidth > 0 && loadedArt.naturalHeight > 0) {
    // Measured V22 alpha, not full source rectangle. Preserve proportions
    // and keep the original code drawing as the automatic loading fallback.
    const src = authoredArt?.sourceRect ?? {
      x: 0, y: 0, width: loadedArt.naturalWidth, height: loadedArt.naturalHeight,
    };
    const scale = Math.min(w / src.width, h / src.height);
    const outputWidth = src.width * scale;
    const outputHeight = src.height * scale;
    context.globalAlpha = item.kind === "trophy-case" || item.kind === "bone-display" ? 0.88 : 0.94;
    context.drawImage(
      loadedArt, src.x, src.y, src.width, src.height,
      (w - outputWidth) / 2, h - outputHeight, outputWidth, outputHeight,
    );
    context.restore();
    return;
  }
  switch (item.kind) {
    case "bulkhead":
      context.strokeStyle = "#c2a48a";
      context.lineWidth = 7;
      context.beginPath();
      context.moveTo(4, h); context.lineTo(4, 9); context.lineTo(w - 4, 9); context.lineTo(w - 4, h);
      context.stroke();
      context.strokeStyle = "#a0c2b6";
      context.lineWidth = 2;
      context.beginPath(); context.moveTo(14, h); context.lineTo(14, 24); context.lineTo(w - 14, 24); context.lineTo(w - 14, h); context.stroke();
      break;
    case "shuttle":
      context.fillStyle = "#263b42";
      context.beginPath();
      context.moveTo(w * 0.03, h * 0.7);
      context.quadraticCurveTo(w * 0.22, h * 0.2, w * 0.62, h * 0.35);
      context.lineTo(w * 0.98, h * 0.65);
      context.lineTo(w * 0.74, h * 0.94);
      context.lineTo(w * 0.2, h * 0.92);
      context.closePath(); context.fill(); context.stroke();
      context.fillStyle = "#7ec2bf";context.fillRect(w * .47, h * .45, w * .26, h * .16);
      break;
    case "trophy-case": case "bone-display":
      border();
      context.fillStyle = "#bda885";
      for (let i = 0; i < 3; i++) {
        const cx = (w / 4) * (i + 1), cy = 35 + (i % 2) * 10;
        context.beginPath(); context.ellipse(cx, cy, 10, 14, 0, 0, Math.PI * 2); context.fill();
        context.fillRect(cx - 7, cy + 10, 14, 6);
        context.strokeStyle = "#e1c89e";
        context.beginPath(); context.moveTo(cx - 10, cy - 5);
        context.lineTo(cx - 17, cy - 21);
        context.moveTo(cx + 10, cy - 5);context.lineTo(cx + 17, cy - 21);context.stroke();
      }
      break;
    case "cryopod": case "containment-capsule":
      context.fillStyle = "#1a343e"; context.beginPath();
      context.roundRect(2, 0, w - 4, h, [w / 2, w / 2, 10, 10]);context.fill();context.stroke();
      context.fillStyle = "rgba(108,210,207,.24)";
      context.fillRect(8, h * .18, w - 16, h * .56);
      context.fillStyle = "#a5e2d5";
      context.fillRect(w / 2 - 4, 10, 8, 10);
      break;
    case "reactor-core":
      border();
      context.save();
      const p = reducedMotion ? 0.6 : (0.6 + Math.sin(elapsed * 2.8) * 0.25);
      context.globalAlpha = p;
      context.fillStyle = "#63d9d4";context.beginPath();context.ellipse(w / 2, h / 2, w / 3, h / 3, 0, 0, Math.PI * 2);context.fill();
      context.strokeStyle = "#e4c69c";context.lineWidth=7;
      context.beginPath();context.arc(w / 2, h / 2, w / 3 + 8, 0, Math.PI * 2);context.stroke();
      context.restore();
      break;
    case "holo-console": case "sensor": case "pressure-panel":
      border(); display(item.kind === "pressure-panel" ? "#d0b38b" : "#71cbbc"); break;
    case "med-table":
      context.fillStyle = "#829a9a";context.fillRect(0, h * .62, w, 14);
      context.fillRect(10, h * .75, 9, h * .22);
      context.fillRect(w - 19, h * .75, 9, h * .22);
      context.fillStyle = "#2d6c6d";context.fillRect(12, h * .5, w - 24, 13);
      break;
    case "hunting-rack":
      border();
      context.strokeStyle = "#c5ae89";context.lineWidth=5;
      for(let i=0;i<3;i++){const xx=w * (i+1)/4;context.beginPath();context.moveTo(xx,18);context.lineTo(xx+12,h*.7);context.lineTo(xx+7,h*.85);context.stroke()}
      break;
    case "tribal-glyph":
      context.strokeStyle = "#dfbd82";context.lineWidth = 5;context.beginPath();
      context.moveTo(w / 2, 6);context.lineTo(w-7,h-8);context.lineTo(8,h-8);context.closePath();context.stroke();break;
    case "repair-rig":
      border();context.strokeStyle="#c1bba4";context.lineWidth=7;context.beginPath();
      context.moveTo(w*.18,0);context.lineTo(w*.18,h*.5);context.lineTo(w*.5,h*.65);
      context.lineTo(w*.78,h*.5);context.lineTo(w*.78,0);context.stroke();break;
    case "duct":
      context.fillStyle="#3f4e53";context.fillRect(0,h*.3,w,h*.3);
      context.strokeStyle="#89999b";for(let i=0;i<5;i++){context.beginPath();context.moveTo(i*w/5,h*.3);context.lineTo(i*w/5,h*.6);context.stroke()}break;
    case "crew-locker": case "cargo-crate":
      border();context.strokeStyle="#8eaa9b";context.beginPath();context.moveTo(10,10);context.lineTo(w-10,h-10);
      context.moveTo(w-10,10);context.lineTo(10,h-10);context.stroke();break;
    case "emergency-light":
      context.fillStyle = reducedMotion || Math.sin(elapsed * 4) > 0 ? "#da7c65" : "#553634";
      context.fillRect(w / 2 - 8, 2, 16, 16);
      context.shadowBlur=18;context.shadowColor="#ee9072";context.strokeRect(0,0,w,h*.35);break;
  }
  context.restore();
}

export function drawShipBoardingInteriorV5(
  context: CanvasRenderingContext2D,
  plan: ShipInteriorPlanV5,
  cameraX: number,
  cameraY: number,
  elapsed: number,
  viewportWidth: number,
  reducedMotion: boolean,
  sourceImages?: Readonly<Partial<Record<string, HTMLImageElement | null>>>,
  pressure?: ShipPressureNetworkV8,
): void {
  context.save();
  context.translate(-cameraX, -cameraY);
  for (const room of plan.rooms) {
    if (room.startX > cameraX + viewportWidth + 40 ||
        room.startX + room.width < cameraX - 40) continue;
    drawRoom(context, room, elapsed, reducedMotion,
      pressure?.rooms.find(item=>item.roomId===room.id));
  }
  for (const item of plan.fixtures) {
    if (item.x + item.width < cameraX - 40 || item.x > cameraX + viewportWidth + 40) continue;
    fixture(context, item, elapsed, reducedMotion, sourceImages);
  }
  // These are OPEN passages with no invisible collision geometry.
  for (const doorway of plan.doorways) {
    if (doorway.x < cameraX - 40 || doorway.x > cameraX + viewportWidth + 40) continue;
    context.strokeStyle = "#ad9d80";
    context.lineWidth = 7;
    context.beginPath();context.moveTo(doorway.x - 26, 612);
    context.lineTo(doorway.x - 26, 320);context.lineTo(doorway.x + 26, 320);
    context.lineTo(doorway.x + 26, 612);context.stroke();
  }
  context.restore();
}
