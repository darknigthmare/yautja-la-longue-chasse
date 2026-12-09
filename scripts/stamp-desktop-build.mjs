import fs from "node:fs/promises";
import { createReadStream, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { desktopBuildPaths, assertDesktopOutputSafety, directoryBytes, assertFreeBytes } from "../desktop/build-paths.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const PREY_DLC_PATHS = [
  "dlc/prey-2022/v0.6.0/JOUER_PREY_DLC_V0_6.html",
  "dlc/prey-2022/v0.6.0/src", "dlc/prey-2022/v0.6.0/assets/icons",
  "dlc/prey-2022/runtime", "dlc/prey-2022/tools/prepare-runtime.mjs", "dlc/prey-2022/tools/attach-sprites.mjs", "dlc/prey-2022/tools/attach-scenery.mjs", "dlc/prey-2022/tools/attach-props.mjs",
];
// Generated film players are ignored by Git; stamp their actual inputs, including recovered image overlays.
const archiveCatalogue = JSON.parse(readFileSync(new URL("../app/game/data/archiveDlcCatalogue.json", import.meta.url), "utf8"));
const FILM_DLC_SOURCE_PATHS = archiveCatalogue.flatMap(pack => [pack.sourceRoot, ...(pack.assetOverlays ?? []).map(overlay => overlay.sourceRoot)]);
const DLC_PREPARATION_PATHS = ["scripts/prepare-installed-dlc.mjs", "scripts/prepare-archive-dlc-runtime.mjs",
  "scripts/lib/archive-film-visuals-20261204.mjs", "scripts/lib/avp-film-visuals-20261204.mjs",
  "scripts/prepare-pit-dlc-web.mjs", "desktop/pit-dlc.mjs", "content/the-pit", "dlc/the-pit/packs"];
export const DESKTOP_SOURCE_PATHS = [...new Set([...PREY_DLC_PATHS, ...FILM_DLC_SOURCE_PATHS, ...DLC_PREPARATION_PATHS,
  "app", "desktop", "public", "package.json", "package-lock.json", "tsconfig.json", "scripts/stamp-desktop-build.mjs", "scripts/package-desktop.mjs", "scripts/archive-desktop.mjs"])];
const sha256 = file => new Promise((resolve, reject) => { const hash = createHash("sha256"); const stream = createReadStream(file); stream.on("data",chunk=>hash.update(chunk)); stream.on("error",reject); stream.on("end",()=>resolve(hash.digest("hex"))); });
export async function desktopSourceStamp() {
  const listed = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard", "--", ...DESKTOP_SOURCE_PATHS], { cwd: root, encoding: "utf8" });
  const names = [...new Set(listed.split("\0").filter(Boolean))].sort();
  const files = []; let cursor = 0;
  await Promise.all(Array.from({length:8},async()=>{
    while(cursor<names.length){const name=names[cursor++];const file=path.join(root,name);try{const stat=await fs.stat(file);if(stat.isFile())files.push({path:name,sha256:await sha256(file)});}catch(error){if(error.code!=="ENOENT")throw error;}}
  }));
  files.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
  return { schemaVersion: 1, sourceDigest: createHash("sha256").update(JSON.stringify(files)).digest("hex"), files };
}
export function cleanDesktopSourceCommit() {
  const dirty = execFileSync("git", ["status", "--porcelain", "--untracked-files=all", "--", ...DESKTOP_SOURCE_PATHS], {cwd:root,encoding:"utf8"});
  if(dirty.trim())throw new Error("Commit the desktop sources before packaging a release; working tree differs from HEAD.");
  return execFileSync("git",["rev-parse","HEAD"],{cwd:root,encoding:"utf8"}).trim();
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const paths = desktopBuildPaths();
  await assertDesktopOutputSafety(paths);
  const before=process.argv.includes("--before");
  if (before) await assertFreeBytes(paths.build, await directoryBytes(path.join(root, "public"), { followLinks: true }) + 256 * 1024 * 1024, "Desktop renderer build");
  const stamp=await desktopSourceStamp();
  if(!before){const initial=JSON.parse(await fs.readFile(path.join(paths.build,"source-before.json"),"utf8"));if(initial.sourceDigest!==stamp.sourceDigest)throw new Error("Desktop sources changed during build; rebuild before packaging.");}
  const destination=path.join(paths.build,before?"source-before.json":"source-stamp.json");await fs.mkdir(path.dirname(destination),{recursive:true});await fs.writeFile(destination,JSON.stringify(stamp,null,2)+"\n");
  console.log(JSON.stringify({sourceDigest:stamp.sourceDigest,files:stamp.files.length}));
}
