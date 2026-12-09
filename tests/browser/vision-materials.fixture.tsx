import { createRoot } from "react-dom/client";
import VisionLab from "../../app/dev/vision/vision-lab";
import { createVisionCanvasContext, withVisionSignature, visionCanvasStats, clearVisionCanvasCache, markVisionProcessed } from "../../app/game/visionCanvas";

const surface = (w = 4, h = 2) => {
  const canvas = document.createElement("canvas"); canvas.width = w; canvas.height = h;
  return { canvas, ctx: canvas.getContext("2d", { willReadFrequently: true })! };
};
const pixels = (ctx: CanvasRenderingContext2D) => Array.from(ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height).data);

declare global { interface Window { visionQA: { probe(): Promise<Record<string, unknown>>; stats(): ReturnType<typeof visionCanvasStats> } } }
window.visionQA = {
  stats: visionCanvasStats,
  async probe() {
    clearVisionCanvasCache();
    const source = surface(), target = surface();
    source.ctx.putImageData(new ImageData(new Uint8ClampedArray([
      255,255,255,255, 255,0,0,128, 0,255,0,64, 0,0,0,0,
      0,0,0,255, 0,0,255,255, 200,100,10,255, 20,200,90,255,
    ]), 4, 2), 0, 0);
    const original = pixels(source.ctx);
    const ctx = createVisionCanvasContext(target.ctx, "thermal");
    withVisionSignature(ctx, { material: "vegetation" }, () => ctx.drawImage(source.canvas, 0, 0));
    const cold = pixels(target.ctx);
    target.ctx.clearRect(0, 0, 4, 2);
    withVisionSignature(ctx, { material: "human" }, () => ctx.drawImage(source.canvas, 0, 0));
    const warm = pixels(target.ctx);
    target.ctx.clearRect(0, 0, 4, 2);
    createVisionCanvasContext(target.ctx, "normal").drawImage(source.canvas, 0, 0);
    const restored = pixels(target.ctx);
    const cropped = surface(2, 1), cropCtx = createVisionCanvasContext(cropped.ctx, "thermal");
    cropped.ctx.translate(2, 0); cropped.ctx.scale(-1, 1);
    withVisionSignature(cropCtx, { material: "vegetation" }, () => cropCtx.drawImage(source.canvas, 0, 0, 2, 1, 0, 0, 2, 1));
    const crop = pixels(cropped.ctx);
    const still = new Image(); still.src = source.canvas.toDataURL(); await still.decode();
    const sourceUrl = still.src;
    const cached = createVisionCanvasContext(target.ctx, "electro");
    withVisionSignature(cached, { material: "xenomorph" }, () => { cached.drawImage(still, 0, 0); cached.drawImage(still, 0, 0); });
    const afterCache = visionCanvasStats();
    cached.drawImage(still, 2000, 2000);
    const afterCulling = visionCanvasStats();
    target.ctx.globalCompositeOperation = "destination-in";
    cached.drawImage(still, 2000, 2000);
    const outsideComposite = pixels(target.ctx);
    target.ctx.globalCompositeOperation = "source-over";
    source.ctx.fillStyle = "#ffffff"; source.ctx.fillRect(0, 0, 4, 2);
    const dynamic = createVisionCanvasContext(target.ctx, "thermal");
    target.ctx.clearRect(0, 0, 4, 2); dynamic.drawImage(source.canvas, 0, 0);
    const liveBefore = pixels(target.ctx);
    source.ctx.fillStyle = "#000000"; source.ctx.fillRect(0, 0, 4, 2);
    target.ctx.clearRect(0, 0, 4, 2); dynamic.drawImage(source.canvas, 0, 0);
    const liveAfter = pixels(target.ctx);
    markVisionProcessed(source.canvas, "thermal");
    target.ctx.clearRect(0, 0, 4, 2); dynamic.drawImage(source.canvas, 0, 0);
    const once = pixels(target.ctx);
    return { original, cold, warm, restored, crop, afterCache, afterCulling, outsideComposite, liveBefore, liveAfter, once,
      sourceUnchanged: sourceUrl === still.src, finalStats: visionCanvasStats() };
  },
};
createRoot(document.getElementById("root")!).render(<VisionLab />);
