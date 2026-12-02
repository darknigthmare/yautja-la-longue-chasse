// Assemble only playable files. Historical archives and QA/installation tools never enter public/.
import { randomUUID } from "node:crypto";
import { mkdir, readFile, readdir, rename, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { attachPreySprites } from "./attach-sprites.mjs";
import { attachPreyProps } from "./attach-props.mjs";
import { attachPreyScenery } from "./attach-scenery.mjs";

const dlc = fileURLToPath(new URL("../", import.meta.url));
const source = join(dlc, "v0.6.0");
const output = resolve(dlc, "../../public/game/dlc/prey-1719");
const files = new Map();
async function collect(directory, relative = "") {
  for (const entry of await readdir(join(directory, relative), { withFileTypes: true })) {
    const name = join(relative, entry.name);
    if (entry.isDirectory()) await collect(directory, name);
    else if (entry.isFile()) files.set(name, await readFile(join(directory, name)));
    else throw new Error("Unexpected DLC resource: " + name);
  }
}
function replaceOnce(sourceText, original, replacement) {
  if (sourceText.split(original).length !== 2) throw new Error("Unexpected PREY source: " + original);
  return sourceText.replace(original, () => replacement);
}
await collect(source, "assets/icons");
await collect(source, "src");
await collect(join(dlc, "runtime"));
if (!files.has(join("src", "prey-sprites.js"))) throw new Error("Missing PREY sprite renderer");

const gameName = join("src", "prey-game-v06.js");
let game = attachPreyProps(attachPreyScenery(attachPreySprites(files.get(gameName).toString())));
for (const version of ["06", "05", "04", "03", "02"]) {
  const key = "'yautja.prey.2022.dlc.v" + version + "'";
  game = replaceOnce(game, key, key + " + saveScope");
}
game = replaceOnce(game, "const SAVE_KEY=", `const owner = new URLSearchParams(location.hash.slice(1)).get("slot");
const saveScope = owner ? ":" + encodeURIComponent(owner) : "";
const SAVE_KEY=`);
// Count delayed gameplay actions on the simulation clock, so menus and host suspension stop them too.
game = replaceOnce(game, "function update(dt){", `const pending = new Set();
function deferAction(action, ms) { pending.add({ action, remaining: ms / 1000, scene: state, step: state.step }); }
function update(dt){
 for (const task of pending) {
   if (task.scene !== state || state.finished || task.step !== state.step) { pending.delete(task); continue; }
   task.remaining -= dt;
   if (task.remaining <= 0) { pending.delete(task); task.action(); }
 }`);
for (const signature of ["()=>stepComplete()", "()=>completeChapter()", "()=>{showToast('Le biomask volé", "()=>{if(currentStep()?.type==="]) {
  const original = "setTimeout(" + signature;
  if (!game.includes(original)) throw new Error("Missing scene timer: " + signature);
  game = game.replaceAll(original, () => "deferAction(" + signature);
}
// A new player spends time in the selector before any chapter exists. Keep its animation loop alive.
game = replaceOnce(game, "drawSceneProps(cam,loc);drawZoneSeparators(cam)", "if(c)drawSceneProps(cam,loc);drawZoneSeparators(cam)");
game = replaceOnce(game, "navigator.getGamepads?.()[0]", "window.PreyInput.currentPad()");
game = replaceOnce(game, "last=now;update(dt);draw();", `last=now;
 if(!document.hidden && !window.PreyInput.paused()){
   const menuOpen=window.PreyInput.overlay();
   window.PreyInput.handlePad();
   if(menuOpen)gamepadLatch.a=!!window.PreyInput.currentPad()?.buttons[0]?.pressed;
   if(!menuOpen && !window.PreyInput.overlay())update(dt);
   draw();
 }`);
game = replaceOnce(game, "addEventListener('keydown',keyDown);", `addEventListener('blur',()=>keys.clear());
addEventListener('prey-1719:pause',event=>{if(event.detail===true)keys.clear()});
addEventListener('keydown',event=>{if(!document.hidden && !window.PreyInput.paused() && !window.PreyInput.menuKeys(event))keyDown(event)});`);
// The mask-loss rule applies to keyboard, gamepad and touch in both distributions.
const visionGuard = "if(campaign==='feral'&&state.flags.maskLost){showToast('Biomask absent : vision thermique indisponible');return}state.vision=!state.vision";
game = replaceOnce(game, 'function useSarii(){', 'function toggleVision(){' + visionGuard + '}\nfunction useSarii(){');
game = replaceOnce(game, 'KeyV:()=>{' + visionGuard + '}', 'KeyV:toggleVision');
game = replaceOnce(game, "[4,'lb',()=>{if(campaign==='feral'&&state.flags.maskLost){showToast('Biomask absent');return}state.vision=!state.vision}]", "[4,'lb',toggleVision]");
game = replaceOnce(game, "if(a==='vision')state.vision=!state.vision", "if(a==='vision')toggleVision()");
files.set(gameName, game);
const template = await readFile(join(source, "JOUER_PREY_DLC_V0_6.html"), "utf8");
let html = replaceOnce(template, ">Chronique 1:1<", ">Chronique de 1719<");
function portraits(names) {
  const images = names.map(name => `<img src="assets/portraits/${name}.webp" alt="" width="230" height="256">`);
  return '<span class="preyPortraits" aria-hidden="true">' + images.join('') + '</span>';
}
for (const [card, names] of [['campaignCard', ['naru', 'taabe']], ['campaignCard pred', ['feral']]]) {
  const article = `<article class="${card}">`;
  html = replaceOnce(html, article, article + portraits(names));
}
const portraitStyle = '<link rel="stylesheet" href="src/prey-portraits.css">';
html = replaceOnce(html, '</head>', portraitStyle + '</head>');
const engine = '<script src="src/prey-game-v06.js"></script>';
files.set("index.html", replaceOnce(html, engine, '<script src="src/prey-input.js"></script><script src="src/prey-scenery.js"></script><script src="src/prey-sprites.js"></script><script src="src/prey-props.js"></script>' + engine));

// Publish the installation descriptor last; simultaneous identical builds may safely replace individual files.
files.set("installed.json", JSON.stringify({ id: "prey-1719", version: "0.6.0", entry: "index.html", saveSchema: 6 }) + "\n");
for (const [relative, content] of files) {
  const path = join(output, relative);
  await mkdir(dirname(path), { recursive: true });
  const temporary = path + "." + randomUUID() + ".tmp";
  await writeFile(temporary, content, { flag: "wx" });
  await rename(temporary, path);
}
console.log("PREY 1719 V0.6 prêt · " + files.size + " fichiers de jeu.");
