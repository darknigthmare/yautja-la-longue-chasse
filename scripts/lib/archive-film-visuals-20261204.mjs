/** Runtime-only connections for delivered art. The recovered players and source images stay byte-identical. */
import { readFileSync } from "node:fs";
import { createKokUrsaProfile, KOK_URSA_READER_PORTRAIT_20261205 } from "./kok-ursa-profile-20261205.mjs";
import { PREDATOR2_HARRIGAN_READER_PORTRAIT_20261205 } from "./predator2-harrigan-portrait-20261205.mjs";

export const FILM_STATIC_PORTRAITS_20261204 = Object.freeze([
  Object.freeze({
    id: "city-hunter", packId: "predator-2-1990", label: "City Hunter masqué · adaptation NECA",
    description: "Portrait fixe en garde, avec biomask et lames de poignet.",
    src: "/game/sprites/v44/user-hunters/12136078fe2a5ba66cf19f90f31b58423d3c0eb5b309f1b12c400fa188d2d66d.png",
    width: 1024, height: 1536,
    sha256: "12136078fe2a5ba66cf19f90f31b58423d3c0eb5b309f1b12c400fa188d2d66d",
    sourceStatus: "exact-original-bytes-still-active",
    provenancePath: "production/lost-assets-recovery-20261204/neca-original61-reconciliation.json",
    referenceLabel: "Référence NECA", referenceUrl: "https://necaonline.com/2016/10/predator-2-7-scale-action-figure-ultimate-city-hunter/",
  }),
  Object.freeze({
    id: "oni", packId: "killer-of-killers", label: "Oni · adaptation KOK / PHG",
    description: "Portrait fixe avec armure et fouet segmenté, issu des références KOK et PHG du projet.",
    src: "/game/sprites/v5/film-plates/kok-oni.png", width: 923, height: 1532,
    sha256: "968d395dbb32031759e656a2cef99e159bea67086100244a3da0772079bacb55",
    sourceStatus: "existing-static-bitmap",
    provenancePath: "public/game/sprites/v5/film-plates/manifest.json",
    referenceLabel: "Référence PHG", referenceUrl: "https://forum.predator.illfonic.com/t/oni-predator-is-here/36985",
  }),
  Object.freeze({
    id: "warlord", packId: "killer-of-killers", label: "Warlord · illustration du projet",
    description: "Portrait fixe avec cape de trophées et grande hache.",
    src: "/game/sprites/v5/film-plates/kok-warlord.png", width: 1102, height: 1219,
    sha256: "5c9c973184e52fe425c5548ab1e93a0d83a685ba19440449bb3da2b519d92e8d",
    sourceStatus: "existing-static-bitmap",
    provenancePath: "public/game/sprites/v5/film-plates/manifest.json",
    referenceLabel: "Film d’origine", referenceUrl: "https://www.20thcenturystudios.com/movies/predator-killer-of-killers",
  }),
]);

// Reuse the current source catalogue at preparation time. The serialized
// reader receives only these fixed consultation records, never an actor bank.
export const FILM_STATIC_CANDIDATES_20261205 = Object.freeze([
  {
    id: "fugitive-candidate-20261205", packId: "the-predator-2018",
    manifest: "predator2018SourceRecovery20261205.json",
    sourceId: "predator-2018:recovery-20261205:fugitive-armored",
    commit: "d26f5cfdf66f7c7846e42fbeb671b3dfc3990d37",
    referenceUrl: "https://www.20thcenturystudios.com/movies/the-predator",
  },
].map(input => {
  const catalogue = JSON.parse(readFileSync(new URL("../../app/game/data/" + input.manifest, import.meta.url), "utf8"));
  const source = catalogue.assets.find(asset => asset.id === input.sourceId);
  if (!source || source.kind !== "reference" || source.preferredVersion !== true
    || source.sourceStatus !== "generated-reconstruction-candidate" || source.runtimeUse !== "source-library-review"
    || [source.humanArtValidated, source.canonCertified, source.animationReady, source.rigReady, source.gameplayIntegrated].some(flag => flag !== false)) {
    throw new Error("Film consultation candidate contract changed: " + input.sourceId);
  }
  const repository = "https://github.com/darknigthmare/yautja-la-longue-chasse/blob/" + input.commit + "/";
  return Object.freeze({
    id: input.id, packId: input.packId, sourceIdentityId: source.identityId,
    label: source.label, description: source.sourceNote,
    src: source.src, width: source.width, height: source.height, sha256: source.sha256,
    sourceStatus: source.sourceStatus,
    statusLabel: "Reconstruction générée · candidat statique non validé",
    provenanceCommit: input.commit, provenancePath: source.provenancePath, provenanceUrl: repository + source.provenancePath,
    reviewUrl: repository + source.qaPath, sourceManifestUrl: repository + "app/game/data/" + input.manifest,
    referenceLabel: "Référence studio", referenceUrl: input.referenceUrl,
    limits: Object.freeze([...source.sourceLimits]),
    sourceReferences: Object.freeze(source.sourceReferences.map(reference => typeof reference === "string" ? reference : Object.freeze({ ...reference }))),
    humanArtValidated: false, canonCertified: false, animationReady: false, rigReady: false, gameplayIntegrated: false,
  });
}));

export const FILM_READER_PORTRAITS = Object.freeze([...FILM_STATIC_PORTRAITS_20261204, KOK_URSA_READER_PORTRAIT_20261205, PREDATOR2_HARRIGAN_READER_PORTRAIT_20261205, ...FILM_STATIC_CANDIDATES_20261205]);

/** A DOM-only consultation panel. These stills never enter the combat image banks. */
export function appendFilmStaticPortraits(container, portraits) {
  if (!container || !portraits.length || container.querySelector("[data-archive-film-portraits]")) return;
  const section = document.createElement("section");
  section.dataset.archiveFilmPortraits = portraits[0].packId;
  section.style.cssText = "grid-column:1 / -1;margin:16px 0;padding:14px;border:1px solid #3b4b52;border-radius:10px;background:#0a1013";
  const title = document.createElement("h2"), note = document.createElement("p"), grid = document.createElement("div");
  title.textContent = "Fiches visuelles · portraits fixes";
  note.textContent = "Adaptations graphiques du projet. Fidélité artistique 1:1 non certifiée.";
  grid.style.cssText = "display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,220px),1fr));gap:14px";
  for (const portrait of portraits) {
    const figure = document.createElement("figure"), image = document.createElement("img"), caption = document.createElement("figcaption");
    figure.dataset.archiveFilmPortrait = portrait.id;
    figure.dataset.sourceSha256 = portrait.sha256;
    if (portrait.statusLabel) {
      figure.dataset.sourceStatus = portrait.sourceStatus;
      figure.dataset.sourceIdentity = portrait.sourceIdentityId;
    }
    // KOK's native window keydown maps Tab to the world map, including
    // while a gallery is open. Keep browser link navigation on the published
    // Ursa card; all commands outside it retain their native path.
    if (portrait.packId === "killer-of-killers" && portrait.id === "ursa") figure.addEventListener("keydown", event => {
      if (event.key === "Tab") event.stopPropagation();
    });
    figure.style.cssText = "margin:0;min-width:0;padding:10px;border:1px solid #2d3b41;border-radius:8px;background:#10171a";
    image.src = portrait.src; image.alt = portrait.label;
    image.width = portrait.width; image.height = portrait.height; image.loading = "lazy";
    image.style.cssText = "display:block;width:100%;height:280px;object-fit:contain;object-position:center;background:#080c0f;border-radius:6px";
    const label = document.createElement("h3"), description = document.createElement("p"), links = document.createElement("p");
    label.textContent = portrait.label; description.textContent = portrait.description;
    links.style.cssText = "display:flex;flex-wrap:wrap;gap:12px";
    for (const [text, href] of [
      ["Image source", portrait.src],
      ...(portrait.provenanceCommit === null ? [] : [["Provenance", "https://github.com/darknigthmare/yautja-la-longue-chasse/blob/" + (portrait.provenanceCommit || "55814456bd4751b6a36c6f98aca3b09566f3b978") + "/" + portrait.provenancePath]]),
      [portrait.referenceLabel, portrait.referenceUrl],
      ...(portrait.statusLabel ? [] : (portrait.sourceReferences || []).map(reference => [reference.label, reference.src])),
    ]) {
      const link = document.createElement("a"); link.textContent = text; link.href = href;
      link.target = "_blank"; link.rel = "noopener noreferrer"; link.style.color = "#b3df8b"; links.append(link);
    }
    caption.append(label);
    if (portrait.statusLabel) {
      const status = document.createElement("p"); status.dataset.archiveFilmCandidateStatus = "true";
      status.textContent = portrait.statusLabel; caption.append(status);
    }
    caption.append(description, links);
    if (portrait.provenanceCommit === null) {
      const source = document.createElement("p"), details = document.createElement("details"), summary = document.createElement("summary");
      source.textContent = "Portrait candidat · nouvelle génération";
      details.dataset.provenanceStatus = "source-fingerprint"; details.style.cssText = "font-size:11px;overflow-wrap:anywhere";
      summary.textContent = "Identité et provenance";
      const fingerprint = document.createElement("p"), sourcePath = document.createElement("p");
      fingerprint.textContent = "SHA-256 : " + portrait.sha256; sourcePath.textContent = "Dossier source : " + portrait.provenancePath;
      details.append(summary, fingerprint, sourcePath); caption.append(source, details);
    }
    if (portrait.limits?.length) {
      const details = document.createElement("details"), summary = document.createElement("summary"), list = document.createElement("ul");
      details.dataset.archiveFilmCandidateLimits = portrait.id;
      summary.textContent = "Limites et références de cette reconstruction";
      for (const limit of portrait.limits) { const item = document.createElement("li"); item.textContent = limit; list.append(item); }
      details.append(summary, list);
      const references = document.createElement("ul");
      for (const reference of portrait.sourceReferences || []) {
        const item = document.createElement("li"), link = document.createElement("a");
        link.href = typeof reference === "string" ? reference : reference.src;
        link.textContent = typeof reference === "string" ? reference : reference.label;
        link.target = "_blank"; link.rel = "noopener noreferrer";
        link.style.cssText = "color:#b3df8b;overflow-wrap:anywhere";
        item.append(link); references.append(item);
      }
      for (const [label, href] of [["Revue documentée du candidat", portrait.reviewUrl], ["Manifeste de la source", portrait.sourceManifestUrl]]) {
        const item = document.createElement("li"), link = document.createElement("a");
        link.textContent = label; link.href = href; link.target = "_blank"; link.rel = "noopener noreferrer";
        link.style.color = "#b3df8b"; item.append(link); references.append(item);
      }
      details.append(references); caption.append(details);
    }
    figure.append(image, caption); grid.append(figure);
  }
  section.append(title, note, grid);
  const before = [...container.children].find(child => child.tagName === "H2" || child.classList.contains("galleryitem"));
  container.insertBefore(section, before || null);
}

export const KOK_RECOVERED_VISUALS = Object.freeze([
  {
    "id": "crop_circle",
    "path": "assets/props-v020/crop_circle.png",
    "kind": "props-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "crop_circle",
    "path": "assets/props-v020/crop_circle.svg",
    "kind": "props-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "flak_battery",
    "path": "assets/props-v020/flak_battery.png",
    "kind": "props-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "flak_battery",
    "path": "assets/props-v020/flak_battery.svg",
    "kind": "props-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "japan_bamboo",
    "path": "assets/props-v020/japan_bamboo.png",
    "kind": "props-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "japan_bamboo",
    "path": "assets/props-v020/japan_bamboo.svg",
    "kind": "props-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "japan_torii",
    "path": "assets/props-v020/japan_torii.png",
    "kind": "props-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "japan_torii",
    "path": "assets/props-v020/japan_torii.svg",
    "kind": "props-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "samurai_armor",
    "path": "assets/props-v020/samurai_armor.png",
    "kind": "props-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "samurai_armor",
    "path": "assets/props-v020/samurai_armor.svg",
    "kind": "props-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "scout_ship",
    "path": "assets/props-v020/scout_ship.png",
    "kind": "props-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "scout_ship",
    "path": "assets/props-v020/scout_ship.svg",
    "kind": "props-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "security_drone",
    "path": "assets/props-v020/security_drone.png",
    "kind": "props-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "security_drone",
    "path": "assets/props-v020/security_drone.svg",
    "kind": "props-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "tetrabrachial",
    "path": "assets/props-v020/tetrabrachial.png",
    "kind": "props-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "tetrabrachial",
    "path": "assets/props-v020/tetrabrachial.svg",
    "kind": "props-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "trophy_totem",
    "path": "assets/props-v020/trophy_totem.png",
    "kind": "props-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "trophy_totem",
    "path": "assets/props-v020/trophy_totem.svg",
    "kind": "props-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "viking_longship",
    "path": "assets/props-v020/viking_longship.png",
    "kind": "props-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "viking_longship",
    "path": "assets/props-v020/viking_longship.svg",
    "kind": "props-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "viking_shieldwall",
    "path": "assets/props-v020/viking_shieldwall.png",
    "kind": "props-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "viking_shieldwall",
    "path": "assets/props-v020/viking_shieldwall.svg",
    "kind": "props-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "wildcat",
    "path": "assets/props-v020/wildcat.png",
    "kind": "props-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "wildcat",
    "path": "assets/props-v020/wildcat.svg",
    "kind": "props-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "yautja_banner",
    "path": "assets/props-v020/yautja_banner.png",
    "kind": "props-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "yautja_banner",
    "path": "assets/props-v020/yautja_banner.svg",
    "kind": "props-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "yautja_console",
    "path": "assets/props-v020/yautja_console.png",
    "kind": "props-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "yautja_console",
    "path": "assets/props-v020/yautja_console.svg",
    "kind": "props-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "yautja_sentinel",
    "path": "assets/props-v020/yautja_sentinel.png",
    "kind": "props-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "yautja_sentinel",
    "path": "assets/props-v020/yautja_sentinel.svg",
    "kind": "props-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "arena_weaponrack",
    "path": "assets/sprites-v020/arena_weaponrack.png",
    "kind": "sprites-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "arena_weaponrack",
    "path": "assets/sprites-v020/arena_weaponrack.svg",
    "kind": "sprites-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "cyborg_lash",
    "path": "assets/sprites-v020/cyborg_lash.png",
    "kind": "sprites-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "cyborg_lash",
    "path": "assets/sprites-v020/cyborg_lash.svg",
    "kind": "sprites-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "grendel_shock",
    "path": "assets/sprites-v020/grendel_shock.png",
    "kind": "sprites-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "grendel_shock",
    "path": "assets/sprites-v020/grendel_shock.svg",
    "kind": "sprites-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "hoverbike",
    "path": "assets/sprites-v020/hoverbike.png",
    "kind": "sprites-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "hoverbike",
    "path": "assets/sprites-v020/hoverbike.svg",
    "kind": "sprites-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "kenji_katana",
    "path": "assets/sprites-v020/kenji_katana.png",
    "kind": "sprites-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "kenji_katana",
    "path": "assets/sprites-v020/kenji_katana.svg",
    "kind": "sprites-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "oni_combistick",
    "path": "assets/sprites-v020/oni_combistick.png",
    "kind": "sprites-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "oni_combistick",
    "path": "assets/sprites-v020/oni_combistick.svg",
    "kind": "sprites-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "oni_mine",
    "path": "assets/sprites-v020/oni_mine.png",
    "kind": "sprites-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "oni_mine",
    "path": "assets/sprites-v020/oni_mine.svg",
    "kind": "sprites-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "torres_flintlock",
    "path": "assets/sprites-v020/torres_flintlock.png",
    "kind": "sprites-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "torres_flintlock",
    "path": "assets/sprites-v020/torres_flintlock.svg",
    "kind": "sprites-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "ursa_axe",
    "path": "assets/sprites-v020/ursa_axe.png",
    "kind": "sprites-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "ursa_axe",
    "path": "assets/sprites-v020/ursa_axe.svg",
    "kind": "sprites-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "ursa_shield",
    "path": "assets/sprites-v020/ursa_shield.png",
    "kind": "sprites-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "ursa_shield",
    "path": "assets/sprites-v020/ursa_shield.svg",
    "kind": "sprites-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "warlord_boneaxe",
    "path": "assets/sprites-v020/warlord_boneaxe.png",
    "kind": "sprites-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "warlord_boneaxe",
    "path": "assets/sprites-v020/warlord_boneaxe.svg",
    "kind": "sprites-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "warlord_spear",
    "path": "assets/sprites-v020/warlord_spear.png",
    "kind": "sprites-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "warlord_spear",
    "path": "assets/sprites-v020/warlord_spear.svg",
    "kind": "sprites-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "wildcat_guns",
    "path": "assets/sprites-v020/wildcat_guns.png",
    "kind": "sprites-v020",
    "content": "original-schematic-study"
  },
  {
    "id": "wildcat_guns",
    "path": "assets/sprites-v020/wildcat_guns.svg",
    "kind": "sprites-v020",
    "content": "original-schematic-study"
  }
]);

export function createPredator2Visuals({ state, ctx, playerWeapon, makeImage = () => new Image(), portraits = [], appendPortraits = () => {} }) {
  const actors = ["harrigan", "danny", "leona", "jerry", "keyes", "willie", "city-hunter", "greyback", "snake", "scout", "boar", "stalker", "warrior", "shaman", "lost", "guardian"];
  const equipment = ["smart-disc", "medikit", "biomask", "combistick", "harrigan-shotgun", "wrist-blades", "net-gun", "speargun", "uv-lamp", "nitrogen-projector", "plasma-caster", "flintlock-1715"];
  const scenery = ["bathroom-mirror", "disc-impact", "freezer-pipe", "meat-hook", "medical-tile", "net-projectile", "owlf-nitrogen-tank", "owlf-uv-rig", "predator-blood", "roof-water-pipe", "sewer-ladder", "ship-console", "ship-door", "ship-trophy-rack", "subway-door", "subway-seat", "trophy-skull", "trophy-spine"];
  const images = {};
  for (const [group, ids] of [["sprites", actors], ["props", equipment], ["environment", scenery]]) {
    for (const id of ids) { const image = makeImage(); image.src = `assets/${group}/${id}.svg`; images[id] = image; }
  }
  const ready = image => image?.complete && image.naturalWidth > 0;
  const drawImage = (id, x, y, width, height) => {
    if (!ready(images[id])) return false;
    ctx.drawImage(images[id], x, y, width, height); return true;
  };
  function drawEquipment(width, height) {
    if (state.mode !== "play") return;
    const id = ({ benelli: "harrigan-shotgun", wristblades: "wrist-blades", plasmacaster: "plasma-caster", netgun: "net-gun", speargun: "speargun", combistick: "combistick", smartdisc: "smart-disc", biomask: "biomask", medikit: "medikit" })[playerWeapon().id];
    // The recovered object SVGs are labelled inventory cards, not transparent weapon sprites.
    if (id) drawImage(id, Math.max(8, width - 192), Math.min(72, Math.max(8, height - 80)), 184, 74);
  }
  function illustrateCodex() {
    const card = document.querySelector("#overlay .card");
    if (!card) return;
    const introduction = [...card.children].find(child => child.tagName === "P" && child.textContent.includes("Les visuels sont originaux et schématiques"));
    if (introduction) introduction.textContent = introduction.textContent.replace("Les visuels sont originaux et schématiques", "Les dessins historiques sont originaux et schématiques");
    appendPortraits(card, portraits);
    if (card.querySelector("[data-predator2-recovered-art]")) return;
    const details = document.createElement("details"); details.dataset.predator2RecoveredArt = "v0.2-v0.3";
    const summary = document.createElement("summary"); summary.textContent = "Personnages, équipements et décors — 46 dessins d’origine"; details.append(summary);
    const note = document.createElement("p"); note.className = "muted";
    note.textContent = "16 personnages et 12 objets de V0.2 retrouvés, avec les 18 décors de V0.3. Ce sont les dessins schématiques livrés à l’origine, sans animation ni validation graphique 1:1."; details.append(note);
    const grid = document.createElement("div"); grid.className = "codexGrid";
    for (const [group, ids] of [["sprites", actors], ["props", equipment], ["environment", scenery]]) {
      for (const id of ids) {
        const figure = document.createElement("figure"), image = document.createElement("img"), caption = document.createElement("figcaption");
        image.src = `assets/${group}/${id}.svg`; image.alt = id.replaceAll("-", " "); image.loading = "lazy";
        image.style.cssText = "width:100%;height:160px;object-fit:contain"; caption.textContent = image.alt;
        figure.append(image, caption); grid.append(figure);
      }
    }
    details.append(grid); card.append(details);
  }
  return { drawEquipment, illustrateCodex, assets: images };
}

export function createKokVisuals({ state, ctx, assets, images, animImages, supportImages, bgImages, imgLoad, getRoom, makeImage = () => new Image(), portraits = [], appendPortraits = () => {} }) {
  const supportAnimations = {}, previous = new WeakMap();
  for (const [key, path] of Object.entries(assets?.support || {})) {
    if (!/_(idle|walk|attack|hurt)$/.test(key)) continue;
    const image = makeImage(); image.src = path; supportAnimations[key] = image;
  }
  for (const [key, path] of Object.entries(assets?.backgrounds || {})) if (!bgImages[key]) imgLoad(key, path, bgImages);
  const ready = image => image?.complete && image.naturalWidth > 0;
  function motion(actor) {
    const old = previous.get(actor), time = state.time;
    if (old?.time === time) return old.motion;
    const moving = !!old && Math.abs(actor.x - old.x) > .05;
    const value = actor.hp <= 0 ? "ko" : actor.stun > 0 || (old && actor.hp < old.hp) ? "hurt" : actor.attack > 26 ? "attack" : moving ? "walk" : "idle";
    previous.set(actor, { x: actor.x, hp: actor.hp, time, motion: value }); return value;
  }
  function drawActor(slug, x, feet, animation, size = 116, facingLeft = false) {
    const main = animImages[`${slug}_${animation}`] || animImages[`${slug}_idle`];
    const support = supportAnimations[`${slug}_${animation}`] || supportAnimations[`${slug}_idle`];
    const sheet = ready(main) ? main : ready(support) ? support : null;
    if (sheet) {
      const frameSize = sheet === main ? 192 : 128, count = sheet === main ? 6 : 4;
      // Main actors and supporting characters use different native frame sizes.
      const frame = state.reducedMotion ? 0 : Math.floor(state.time / 7) % count;
      ctx.save();
      if (facingLeft) { ctx.translate(x + size, feet - size); ctx.scale(-1, 1); ctx.drawImage(sheet, frame * frameSize, 0, frameSize, frameSize, 0, 0, size, size); }
      else ctx.drawImage(sheet, frame * frameSize, 0, frameSize, frameSize, x, feet - size, size, size);
      ctx.restore(); return true;
    }
    const image = images[slug] || supportImages[slug];
    if (!ready(image)) return false;
    ctx.save();
    if (facingLeft) { ctx.translate(x + size, feet - size); ctx.scale(-1, 1); ctx.drawImage(image, 0, 0, size, size); }
    else ctx.drawImage(image, x, feet - size, size, size);
    ctx.restore(); return true;
  }
  function enemySlugs(name) {
    // Only actual named identities get named art. Generic guards must not become a protagonist.
    return ({ Grendel: ["grendel"], Oni: ["oni"], Cyborg: ["cyborg"], Warlord: ["warlord"], "Back Biter": ["backbiter"], Ursa: ["ursa"], "Kenji + Kiyoshi": ["kenji", "kiyoshi"], Torres: ["torres"] })[name] || [];
  }
  function drawEnemies() {
    for (const enemy of state.enemies) {
      const slugs = enemySlugs(enemy.name), size = Math.max(88, enemy.h + 30), animation = motion(enemy);
      let drawn = false;
      for (let i = 0; i < slugs.length; i++) {
        // The creature is drawn in profile facing right; frontal humanoid sheets retain their native orientation.
        const facingLeft = slugs[i] === "backbiter" && enemy.x > (state.player?.x ?? enemy.x);
        drawn = drawActor(slugs[i], enemy.x - (size - enemy.w) / 2 + i * 36, enemy.y + 3, animation, size, facingLeft) || drawn;
      }
      if (!drawn) { ctx.fillStyle = enemy.boss ? "#687c5f" : enemy.protected ? "#d0b899" : "#7f514a"; ctx.fillRect(enemy.x, enemy.y - enemy.h, enemy.w, enemy.h); }
      ctx.fillStyle = "#11171a"; ctx.fillRect(enemy.x - 3, enemy.y - enemy.h - 12, enemy.w + 6, 6);
      ctx.fillStyle = enemy.protected ? "#88b9d6" : "#d26b61";
      ctx.fillRect(enemy.x - 3, enemy.y - enemy.h - 12, (enemy.w + 6) * Math.max(0, enemy.hp / enemy.max), 6);
      ctx.fillStyle = "#e5ece8"; ctx.font = "9px sans-serif"; ctx.fillText(enemy.name, enemy.x - 4, enemy.y - enemy.h - 18);
      ctx.fillStyle = enemy.aiState === "engage" ? "#ff927e" : enemy.aiState === "investigate" ? "#e7c66e" : "#9fb5aa";
      ctx.font = "8px sans-serif"; ctx.fillText(enemy.aiState || "patrol", enemy.x - 4, enemy.y + 11);
    }
  }
  function drawCompanions() {
    for (const companion of state.companions) {
      if (companion.flight) continue; // An image of Vandy is not an aircraft sprite.
      drawActor(companion.slug, companion.x - 30, companion.y - 8, motion(companion), 82);
      ctx.fillStyle = "#91c7a0"; ctx.fillRect(companion.x - 20, companion.y - 96, 60 * (companion.hp / companion.max), 3);
    }
  }
  function drawCryo(width, height) {
    const names = ["NARU", "HARRIGAN", "DUTCH", "TÉTRABRACHIAL"], slugs = ["naru", "harrigan", "dutch", null];
    for (let i = 0; i < names.length; i++) {
      const x = 70 + i * (width - 180) / 3;
      ctx.fillStyle = "#0b191c"; ctx.fillRect(x, height - 355, 100, 220);
      ctx.strokeStyle = "#67a69a"; ctx.strokeRect(x, height - 355, 100, 220);
      const image = supportImages[slugs[i]];
      // Cryostasis uses the delivered stills, not an idle/walking animation.
      if (ready(image)) ctx.drawImage(image, x - 15, height - 305, 130, 130);
      else { ctx.fillStyle = "#76948a"; ctx.beginPath(); ctx.arc(x + 50, height - 280, 24, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(x + 28, height - 253, 44, 82); }
      ctx.fillStyle = "#c8ede7"; ctx.font = "11px sans-serif"; ctx.fillText(names[i], x + 7, height - 118);
    }
  }
  function background(theme, fallback) {
    if (/cryo|vault|extended/.test(theme) || getRoom().mode === "reveal") return "cryo_vault";
    if (theme === "japan_garden") return "japan_garden";
    if (theme === "japan_dojo" || theme === "japan_bridge" || theme === "japan_dawn") return "kawakami_day";
    if (/^snow_(keep|palisade|hall|tower|ruins|roofs|gate)$/.test(theme) || theme === "pred_snow_hunt") return "zoran_fortress";
    return fallback(theme);
  }
  function illustrateGallery(recovered) {
    const list = document.querySelector("#galleryList");
    if (!list) return;
    appendPortraits(list, portraits);
    if (list.querySelector("[data-kok-recovered-art]")) return;
    const details = document.createElement("details"); details.dataset.kokRecoveredArt = "through-v0.4";
    details.style.gridColumn = "1 / -1";
    const summary = document.createElement("summary");
    summary.textContent = "Sources retrouvées — 28 études d’objets et de décors"; details.append(summary);
    const note = document.createElement("p");
    note.textContent = "Derniers fichiers d’origine pour ces sujets : 56 PNG/SVG. Ce sont des croquis provisoires ; plusieurs sujets partagent le même pictogramme. Cette consultation ne remplace pas les personnages, véhicules ou équipements jouables et ne valide pas leur fidélité au film."; details.append(note);
    const grid = document.createElement("div"); grid.className = "gallerygrid";
    for (const asset of recovered) {
      const figure = document.createElement("figure"), image = document.createElement("img"), caption = document.createElement("figcaption");
      image.src = asset.path; image.alt = asset.id.replaceAll("_", " "); image.loading = "lazy";
      image.style.cssText = "width:100%;height:160px;object-fit:contain";
      caption.textContent = image.alt + " · " + asset.path.split(".").at(-1).toUpperCase();
      figure.append(image, caption); grid.append(figure);
    }
    details.append(grid); list.append(details);
  }
  return { drawActor, drawEnemies, drawCompanions, drawCryo, enemySlugs, background, motion, supportAnimations, illustrateGallery };
}

export function adaptFilmVisuals(source, id) {
  const portraits = FILM_READER_PORTRAITS.filter(portrait => portrait.packId === id);
  if (id === "the-predator-2018" && (source.includes("const D=window.TP_DATA;") || source.includes("function showCodex(){"))) {
    // showCodex and its menu callback live inside the native IIFE. Insert only
    // the DOM consultation after the new Codex box is attached, before its
    // original Retour handler; no global wrapper or actor function is needed.
    const start = "function showCodex(){";
    const end = "app.append(box);$('#back').onclick=()=>{box.remove();state.screen='menu'}}";
    const startIndex = source.indexOf(start), endIndex = source.indexOf(end, startIndex);
    if (!source.includes("const D=window.TP_DATA;") || source.split(start).length !== 2
      || source.split(end).length !== 2 || endIndex < startIndex || source.includes("archive-film-candidates-20261205")) {
      throw new Error("The Predator 2018 codex insertion point changed");
    }
    const insertion = `app.append(box);/* archive-film-candidates-20261205 */(${appendFilmStaticPortraits.toString()})(box.querySelector('.panel'),${JSON.stringify(portraits)});$('#back').onclick=()=>{box.remove();state.screen='menu'}}`;
    return source.slice(0, endIndex) + insertion + source.slice(endIndex + end.length);
  }
  if (id === "predator-2-1990" && source.includes("window.__predator2={state,DATA}")) {
    if (!source.includes("function draw()") || !source.includes("window.openCodex=()=>")) throw new Error("Predator 2 visual source changed");
    return source + `\n// Delivered art connected without changing the V0.3 simulation or save schema.\nconst archiveP2Visuals = (${createPredator2Visuals.toString()})({state,ctx,playerWeapon,portraits:${JSON.stringify(portraits)},appendPortraits:(${appendFilmStaticPortraits.toString()})});
const archiveP2Draw = draw; draw = () => {archiveP2Draw();archiveP2Visuals.drawEquipment(canvas.clientWidth,canvas.clientHeight)};
const archiveP2Codex = window.openCodex; window.openCodex = () => {archiveP2Codex();archiveP2Visuals.illustrateCodex()};\n`;
  }
  if (id === "killer-of-killers" && source.includes("const CONTENT=") && source.includes("function drawEnemies()")) {
    if (!source.includes("function drawCryo(W,H)") || !source.includes("const ASSET=window.KOK_ASSET_DATA") || !source.includes("function renderIntel()") || !source.includes("function actorSlug()")) throw new Error("Killer of Killers visual source changed");
    return source + `\n// Existing V0.5 actor/support art; no replacements for generic enemies or aircraft.\nconst archiveKokVisuals = (${createKokVisuals.toString()})({state,ctx,assets:ASSET,images,animImages,supportImages,bgImages,imgLoad,getRoom:room,portraits:${JSON.stringify(portraits)},appendPortraits:(${appendFilmStaticPortraits.toString()})});
drawEnemies = archiveKokVisuals.drawEnemies; drawCompanions = archiveKokVisuals.drawCompanions; drawCryo = archiveKokVisuals.drawCryo;
const archiveKokBackground = backgroundForTheme; backgroundForTheme = theme => archiveKokVisuals.background(theme,archiveKokBackground);
const archiveKokGallery = buildGallery; buildGallery = () => {archiveKokGallery();archiveKokVisuals.illustrateGallery(${JSON.stringify(KOK_RECOVERED_VISUALS)})};
const archiveKokUrsaProfile = (${createKokUrsaProfile.toString()})({portrait:${JSON.stringify(KOK_URSA_READER_PORTRAIT_20261205)},getActorSlug:actorSlug,getNativeSrc:()=>images[actorSlug()]?.src||""});
const archiveKokIntel = renderIntel; renderIntel = () => {archiveKokIntel();archiveKokUrsaProfile.refresh()}; archiveKokUrsaProfile.refresh();\n`;
  }
  return source;
}
