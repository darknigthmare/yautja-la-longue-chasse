import fs from "node:fs/promises";
import path from "node:path";
import { desktopBuildPaths, assertDesktopOutputSafety, directoryBytes, assertPackagingSpace, sha256File, stageDesktopRenderer } from "../desktop/build-paths.mjs";
import { fileURLToPath } from "node:url";
import { packager } from "@electron/packager";
import { DESKTOP_VERSION, DESKTOP_RELEASE_TAG } from "../desktop/release.mjs";
import { desktopSourceStamp, cleanDesktopSourceCommit } from "./stamp-desktop-build.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const releaseLabel = DESKTOP_RELEASE_TAG.toUpperCase();
const paths = desktopBuildPaths();
await assertDesktopOutputSafety(paths);
const buildRoot = await fs.realpath(paths.build);
const renderer = paths.renderer;
const sourceCommit = cleanDesktopSourceCommit();
const builtStamp = JSON.parse(await fs.readFile(path.join(buildRoot, "source-stamp.json"), "utf8"));
const currentStamp = await desktopSourceStamp();
if (builtStamp.sourceDigest !== currentStamp.sourceDigest) throw new Error("Desktop renderer is stale: rebuild from the committed sources before packaging.");
await assertPackagingSpace(paths, await directoryBytes(renderer));
const electronZipDir = process.env.YAUTJA_ELECTRON_ZIP_DIR;
if (electronZipDir !== undefined) {
  if (!path.isAbsolute(electronZipDir)) throw new Error("YAUTJA_ELECTRON_ZIP_DIR must be absolute");
  const pkg = JSON.parse(await fs.readFile(path.join(root, "package.json"), "utf8"));
  await fs.access(path.join(electronZipDir, "electron-v" + pkg.devDependencies.electron + "-win32-x64.zip"));
}
await fs.mkdir(paths.release, { recursive: true });
const release = await fs.realpath(paths.release);
await fs.access(path.join(renderer, "index.html"));
await fs.mkdir(buildRoot, { recursive: true });
const stage = await fs.mkdtemp(path.join(buildRoot, "package-"));
try {
// A positive allowlist: no repository, env, art sources, user saves or build tools.
await stageDesktopRenderer(renderer, path.join(stage, "renderer"), root);
for (const name of ["main.mjs", "protocol.mjs", "pit-dlc.mjs", "release.mjs"]) await fs.copyFile(path.join(root, "desktop", name), path.join(stage, name));
await fs.writeFile(path.join(stage, "package.json"), JSON.stringify({
  name: "yautja-la-longue-chasse-pc", productName: "Yautja La Longue Chasse",
  version: DESKTOP_VERSION, author: "Yautja La Longue Chasse - projet de fan", private: true, type: "module", main: "main.mjs",
  description: `Jeu de fan non commercial - edition PC hors ligne ${releaseLabel}`,
}, null, 2));
const pkg = JSON.parse(await fs.readFile(path.join(root, "package.json"), "utf8"));
const directories = await packager({
  dir: stage, out: release, name: "Yautja-La-Longue-Chasse",
  executableName: "Yautja-La-Longue-Chasse", platform: "win32", arch: "x64",
  electronVersion: pkg.devDependencies.electron, asar: true, prune: false,
  ...(paths.output ? { tmpdir: paths.packagerTemp } : {}),
  ...(electronZipDir ? { electronZipDir } : {}),
  overwrite: true, appVersion: DESKTOP_VERSION, buildVersion: DESKTOP_VERSION,
  appCopyright: "Projet de fan non commercial, sans affiliation officielle",
});
const directory = directories[0];
await fs.mkdir(path.join(directory, "DLC", "ThePIT"), { recursive: true });
await fs.writeFile(path.join(directory, "DLC", "ThePIT", "INSTALLATION.txt"),
  "DLC THE PIT\r\n\r\nExtraire chaque dossier pit-<personnage> ici.\r\nExemple : DLC/ThePIT/pit-jungle-hunter/manifest.json\r\nConserver les assets dans le meme dossier que leur manifeste.\r\nDans The PIT, utiliser Actualiser les packs apres un ajout ou un retrait.\r\nUn pack absent, incomplet ou modifie garde son personnage et ses stages indisponibles.\r\nLes sauvegardes et la progression sont conservees.\r\nLes archives des packs sont livrees separement du programme de base.\r\n", "utf8");
const readme = `YAUTJA : LA LONGUE CHASSE - PC ${releaseLabel}\r\n\r\nExtraire TOUT le dossier, puis lancer Yautja-La-Longue-Chasse.exe.\r\nAucun navigateur, Node, serveur ou reseau requis pour jouer.\r\nF11 : plein ecran. Alt : menu PC.\r\nAvant de fermer une chasse : Pause > Suspendre. Ne pas ignorer une alerte de sauvegarde.\r\nSauvegardes : %APPDATA%\\YautjaLaLongueChasse, distinctes du navigateur.\r\nLes exports/imports dans le jeu permettent le transfert leger de campagne ou le transfert integral des archives et du checkpoint.\r\nConserver ce dossier de profil lors d'une mise a jour manuelle.\r\n\r\nVersion de developpement non signee, non commerciale et non certifiee Steam Deck.\r\nLe runtime utilise Electron/Chromium et le moteur React/Canvas du jeu.\r\nContenu et visuels encore en production ; voir le rapprochement des conversations et le dossier ${releaseLabel} dans les sources.\r\nConserver LICENSE et LICENSES.chromium.html avec le programme.\r\n`;
await fs.writeFile(path.join(directory, "LIRE-MOI.txt"), readme + "\r\nDLC THE PIT\r\nLes combattants de base sont deja inclus. Installer chaque personnage supplementaire dans DLC/ThePIT/pit-<personnage>/manifest.json, a cote du programme.\r\nAlt > Jeu > Dossier des DLC The PIT ouvre cet emplacement.\r\nDans The PIT, relancer la detection apres un ajout ou un retrait.\r\nUn pack absent ou invalide garde le personnage et ses stages verrouilles ; la progression est conservee.\r\n", "utf8");
const hashes = {};
for (const name of ["Yautja-La-Longue-Chasse.exe", "resources/app.asar"]) {
  hashes[name] = await sha256File(path.join(directory, name));
}
await fs.writeFile(path.join(release, "manifest-" + DESKTOP_RELEASE_TAG + ".json"), JSON.stringify({
  sourceCommit, sourceDigest: currentStamp.sourceDigest, version: DESKTOP_VERSION, electron: pkg.devDependencies.electron, platform: "win32-x64",
  createdAt: new Date().toISOString(), signed: false, networkRequired: false, hashes,
}, null, 2));
console.log(JSON.stringify({ directory, manifest: path.join(release, "manifest-" + DESKTOP_RELEASE_TAG + ".json"), hashes }, null, 2));

} finally {
  const actualStage = await fs.realpath(stage);
  if (path.dirname(actualStage) !== buildRoot || !path.basename(actualStage).startsWith("package-") || (await fs.lstat(stage)).isSymbolicLink()) {
    throw new Error("Refusing to remove unexpected packaging stage");
  }
  await fs.rm(actualStage, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
