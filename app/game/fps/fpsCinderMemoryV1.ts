import { fpsBossSheetV1 } from "./fpsBossFacingV1";

const pariah = fpsBossSheetV1("boss-volcano-bad-blood");
export const cinderMemories = [
  {
    title: "L’appel dans les cendres",
    sky: "/game/assets/fps/rites-v1/cinder-echo.webp",
    object: "/game/assets/v19/biome-decor/volcano/orn/orn-stolen-clan-beacon-01-single.webp",
    clues: [
      "Un appel de détresse traverse la cendre.",
      "La même impulsion revient, à l’identique.",
      "La balise émet seule. Coupe le relais avant d’approcher.",
    ],
  },
  {
    title: "Le guetteur du pont",
    sky: "/game/assets/v37/tribes/v2/decor-cinder-12-v2--c5169bb8e9d56b70.webp",
    object: pariah?.src,
    clues: [
      "Une silhouette traverse le pont au-dessus des coulées.",
      "Elle se retourne. Trois points apparaissent sur la pierre.",
      "Le tir vient d’en haut. Brise la ligne de vue.",
    ],
  },
  {
    title: "Les trois foyers",
    sky: "/game/assets/fps/rites-v1/cinder-vault.png",
    object: undefined,
    clues: [
      "Un courant s’allume sous le premier pilier.",
      "Le signal passe d’un foyer à l’autre.",
      "Trois circuits alimentent la purge. Coupe les trois consoles.",
    ],
  },
] as const;
export type CinderMemory = typeof cinderMemories[number];
export const memoryLength = 7;
export const observations = [1.25, 3.65, 6.35] as const;

export function cinderMoment(seconds: number) {
  const time = Math.max(0, Math.min(Number.isFinite(seconds) ? seconds : 0, memoryLength));
  return { time, beat: time < 2.3 ? 0 : time < 4.85 ? 1 : 2,
    phase: time < 1.5 ? "link" : time < memoryLength ? "echo" : "end" } as const;
}

type Ctx = CanvasRenderingContext2D;
function light(ctx: Ctx, x: number, y: number, radius: number, color: string) {
  const glow = ctx.createRadialGradient(x, y, 0, x, y, radius);
  glow.addColorStop(0, "#fff6cf"); glow.addColorStop(.14, color); glow.addColorStop(1, color + "00");
  ctx.fillStyle = glow;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

/** Coordinates are measured on the supplied 1942x809 bridge and the new
 * 1672x941 vault. All effects use a single projection, including in portrait. */
export function drawCinderMemory(ctx: Ctx, number: number, seconds: number, reduced: boolean,
  sky: HTMLImageElement, object: HTMLImageElement | undefined) {
  const {width:w, height:h} = ctx.canvas;
  const {time, beat} = cinderMoment(seconds);
  const unit = Math.min(w, h);
  const scale = Math.max(w / sky.naturalWidth, h / sky.naturalHeight);
  const dw = sky.naturalWidth * scale, dh = sky.naturalHeight * scale;
  const left = (w - dw) * (number === 2 ? .595 : .50);
  const top = (h - dh) * (number === 2 ? .68 : .45);
  ctx.drawImage(sky, left, top, dw, dh);

  if (number === 1 && object?.naturalWidth) {
    const height = unit * .51, width = height * object.naturalWidth / object.naturalHeight;
    const x = w * .53, y = h * .46;
    ctx.fillStyle = "#150c0bd1";
    ctx.beginPath(); ctx.ellipse(x, y + height * .305, width * .50, height * .066, 0, 0, 2 * Math.PI); ctx.fill();
    ctx.drawImage(object, x - width * .5, y - height * .68, width, height);
    // Two identical emissions. Freeze one legible ring under reduced motion.
    const pulse = reduced ? .46 : (time % 2.3) / 2.3;
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    light(ctx, x, y, (.055 + .07 * (1 - pulse)) * unit, "#ef661a");
    ctx.lineWidth = Math.max(1, unit * .002);
    for (const delay of [0, .13]) {
      const t = pulse - delay;
      if (t <= 0) continue;
      ctx.globalAlpha = (1-t) ** 2;
      ctx.strokeStyle = "#ffc585"; ctx.beginPath(); ctx.arc(x, y, unit * (.025 + .37 * t), 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  } else if (number === 2 && pariah && object?.naturalWidth === pariah.width && object.naturalHeight === pariah.height) {
    const s = dw / 1942;
    const step = reduced ? 0 : Math.min(1, time / 2.3);
    const cell = pariah.frames[beat === 0 ? (reduced ? 3 : 3 + Math.floor(time*4)%2) : beat === 1 ? 5 : 2];
    const x = left + (1170 - step * 136) * s, y = top + 406 * s;
    const size = 126 * s / pariah.frames[0].feet;
    ctx.fillStyle="#130907ad"; ctx.beginPath(); ctx.ellipse(x,y,60*s,5*s,0,0,Math.PI*2); ctx.fill();
    ctx.drawImage(object,cell.x,cell.y,cell.width,cell.height,x-cell.anchor*size,y-cell.feet*size,cell.width*size,cell.height*size);
    if (beat > 0) {
      const aim = reduced ? 1 : Math.min(1, (time - 2.3) / 1.6);
      const target = { x: w * .64, y: h * .61 };
      ctx.save(); ctx.globalCompositeOperation = "lighter";
      const r = unit * .022;
      for (let i=0;i<3;i++) {
        const a = i * Math.PI * 2 / 3 - Math.PI / 2;
        const spread = r * (1 + (1-aim)*(2+i));
        light(ctx,target.x+Math.cos(a)*spread,target.y+Math.sin(a)*spread,r*.63,"#fc1512");
      }
      if (beat === 2) {
        const strength = reduced ? .65 : Math.min(1, (time - 4.85) * 3);
        ctx.strokeStyle = "#6db3fa"; ctx.lineWidth = unit * .004;
        ctx.beginPath(); ctx.moveTo(x, y - 93*s);
        ctx.lineTo(x + (target.x-x)*strength, y - 93*s + (target.y-y+93*s)*strength); ctx.stroke();
        light(ctx,target.x,target.y,unit * .08 * strength+.01,"#579bea");
      }
      ctx.restore();
    }
  } else if (number === 3) {
    const s = dw / 1672;
    ctx.save(); ctx.translate(left, top); ctx.scale(s, s); ctx.globalCompositeOperation="lighter";
    for (const [i,[x,y,length]] of [[643,422,34],[865,365,45],[1013,450,27]].entries()) {
      if (i > beat) continue;
      ctx.strokeStyle = "#ff4614"; ctx.lineWidth = 6; ctx.lineCap="round";
      ctx.beginPath(); ctx.moveTo(x,y-length); ctx.lineTo(x,y+length); ctx.stroke();
      light(ctx, x, y, i === beat ? 72 : 38, "#f23714");
    }
    ctx.restore();
  }
}
