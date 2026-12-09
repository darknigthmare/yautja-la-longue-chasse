/** Existing native candidate, pinned to its first integrated revision. No combat art is supplied here. */
export const KOK_URSA_READER_PORTRAIT_20261205 = Object.freeze({
  id: "ursa", packId: "killer-of-killers", label: "Ursa · portrait trois quarts · candidat",
  description: "Reconstruction graphique du 5 décembre 2026. Portrait statique de tête et épaules ; fidélité au film et validation artistique humaine ouvertes.",
  src: "/game/dlc-recovery/kok-ursa-20261205/ursa-portrait-three-quarter-candidate.png",
  width: 1402, height: 1122,
  sha256: "dcab6b6d8cd3062fc78b3e94612265cdc545f70db0aa620df22d5c0dc55258bb",
  sourceStatus: "generated-reconstruction-candidate",
  provenancePath: "art-source/kok-ursa-recovery-20261205/generation.json",
  provenanceCommit: "c452d231de2a7b9f6fc230d3723c43e55bad164e",
  referenceLabel: "Galerie officielle du film",
  referenceUrl: "https://www.20thcenturystudios.com/movies/predator-killer-of-killers",
  sourceReferences: Object.freeze([
    Object.freeze({
      label: "Référence 11 · visage et manteau",
      src: "/game/dlc-recovery/kok-ursa-20261205/references/20cs-kok-ursa-still-11.jpeg",
      width: 1300, height: 730,
      sha256: "c6826e067b71796d1610a06ed14e409a2d7dc79882096bf8d8110cfb66cedec2",
    }),
    Object.freeze({
      label: "Référence 7 · profil gauche",
      src: "/game/dlc-recovery/kok-ursa-20261205/references/20cs-kok-ursa-still-7.jpeg",
      width: 1300, height: 730,
      sha256: "f086310383a1d20848c9cd86ad4acf023e3f2323febf9b9fc7c9be9f853779c9",
    }),
  ]),
});

/** Serialized into the prepared KOK reader. Only the Profile DOM is enhanced. */
export function createKokUrsaProfile({ portrait, getActorSlug, getNativeSrc, makeImage = () => new Image() }) {
  let loadState = "idle", panel = null, status = null;
  const originals = new WeakMap();
  function remember(image) {
    if (originals.has(image)) return;
    originals.set(image, image.getAttribute("alt"));
    image.addEventListener("error", () => {
      if (getActorSlug() !== "ursa" || image.getAttribute("src") !== portrait.src) return;
      loadState = "error"; refresh();
    });
  }
  function nativePortrait(image) {
    if (image.getAttribute("src") === portrait.src) image.src = getNativeSrc();
    const alt = originals.get(image);
    if (alt === null) image.removeAttribute("alt"); else if (alt !== undefined) image.setAttribute("alt", alt);
  }
  function sourcePanel(image) {
    if (panel?.isConnected) return;
    panel = document.createElement("section"); panel.dataset.kokUrsaProfileSource = portrait.sha256;
    panel.style.cssText = "margin:10px 0;padding:10px;border:1px solid #536447;border-radius:8px;background:#10171a;overflow-wrap:anywhere";
    const title = document.createElement("h3"), description = document.createElement("p"), links = document.createElement("p");
    title.textContent = "Ursa · portrait candidat"; description.textContent = portrait.description;
    status = document.createElement("p"); status.dataset.kokUrsaProfileStatus = ""; status.setAttribute("aria-live", "polite");
    links.style.cssText = "display:flex;flex-wrap:wrap;gap:8px 12px";
    for (const [label, href] of [
      ["Image originale", portrait.src],
      ...portrait.sourceReferences.map(reference => [reference.label, reference.src]),
      ["Provenance", "https://github.com/darknigthmare/yautja-la-longue-chasse/blob/" + portrait.provenanceCommit + "/" + portrait.provenancePath],
      [portrait.referenceLabel, portrait.referenceUrl],
    ]) {
      const link = document.createElement("a"); link.textContent = label; link.href = href;
      link.target = "_blank"; link.rel = "noopener noreferrer"; link.style.color = "#b3df8b"; links.append(link);
    }
    panel.append(title, description, status, links); image.after(panel);
  }
  function refresh() {
    const image = document.querySelector("#portrait");
    if (!image) return;
    if (getActorSlug() !== "ursa") {
      nativePortrait(image); panel?.remove(); panel = null; status = null; return;
    }
    remember(image); sourcePanel(image);
    if (loadState === "ready") {
      image.src = portrait.src; image.alt = portrait.label;
      panel.dataset.loadState = "ready";
      status.textContent = "Portrait candidat affiché · validation artistique ouverte.";
    } else {
      nativePortrait(image);
      panel.dataset.loadState = loadState === "error" ? "error" : "loading";
      status.textContent = loadState === "error"
        ? "Portrait candidat indisponible · image V0.5 conservée."
        : "Chargement du portrait candidat… Image V0.5 conservée.";
    }
    if (loadState !== "idle") return;
    loadState = "loading";
    const candidate = makeImage();
    candidate.onload = () => { loadState = candidate.naturalWidth > 0 ? "ready" : "error"; refresh(); };
    candidate.onerror = () => { loadState = "error"; refresh(); };
    candidate.src = portrait.src;
  }
  return { refresh };
}
