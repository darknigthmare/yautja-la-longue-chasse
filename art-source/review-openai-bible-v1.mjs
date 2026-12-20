/**
 * Revue locale des cinq lots d'art livrés les 19 et 20 décembre.
 *
 * Depuis un dépôt complet avec art-source/ et public/game/ sur disque
 *   node art-source/review-openai-bible-v1.mjs --check
 *   node art-source/review-openai-bible-v1.mjs
 * Ouvrir outputs/revue-bible-v1.html depuis le disque, sans le déplacer.
 * Aucun serveur, téléchargement ou changement du jeu. Les images restent
 * dans leurs répertoires. Les notes de session peuvent être exportées en JSON.
 *
 * Le SHA-256 du WebP fait foi pour chaque proposition. Les manifestes donnent
 * le chemin de la contrepartie sans son empreinte. Celle-ci est donc mesurée
 * sur la copie locale et conservée pour identifier la version comparée.
 */
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { lstat, mkdir, readFile, realpath, rename, writeFile } from "node:fs/promises";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const batches = [
  [394, "pilote", 50], [395, "trophees", 60], [396, "hud-ui", 60],
  [397, "planetes", 60], [398, "illustrations", 51],
];
const families = { HUD: "Biomasque", UI: "Interface", PLA: "Planètes", TRO: "Trophées", ILL: "Illustrations" };
const watch = new Set([
  "HUD-05", "HUD-08", "HUD-46", "UI-18", "TRO-14", "TRO-33", "TRO-46",
  "PLA-15", "PLA-33", "PLA-46", "PLA-58", "PLA-65", "PLA-70",
  "ILL-08", "ILL-20", "ILL-31", "ILL-41",
]);

async function readLocal(file) {
  const full = join(root, file);
  assert.equal(await realpath(full), full, "Lien symbolique interdit pour " + file);
  assert.ok((await lstat(full)).isFile(), file);
  return readFile(full);
}

async function fingerprint(file) {
  const bytes = await readLocal(file);
  assert.ok(bytes.length > 12, file);
  if (file.endsWith(".webp")) {
    assert.equal(bytes.toString("ascii", 0, 4), "RIFF", file);
    assert.equal(bytes.toString("ascii", 8, 12), "WEBP", file);
    assert.equal(bytes.readUInt32LE(4) + 8, bytes.length, file);
  } else if (file.endsWith(".png")) {
    assert.equal(bytes.toString("hex", 0, 8), "89504e470d0a1a0a", file);
  } else {
    assert.match(bytes.toString("utf8"), /<svg\b/, file);
  }
  return createHash("sha256").update(bytes).digest("hex");
}

async function catalogue() {
  const rows = [], references = new Map(), hashes = new Set(), ids = new Set();
  for (const [pr, name, count] of batches) {
    const dir = "art-source/openai-bible-" + name + "-v1/";
    const data = JSON.parse((await readLocal(dir + "provenance.json")).toString("utf8"));
    const records = data.files
      ? Object.entries(data.files).map(([id, entry]) => ({ ...entry, id }))
      : data.images ?? data.items;
    assert.equal(records.length, count, dir);
    assert.equal(new Set(records.map(r => r.id)).size, count, dir);
    for (const r of records) {
      const { id, title, size, background, bibleRefs, counterpartOf: ref } = r;
      assert.match(id, /^(HUD|UI|PLA|TRO|ILL)-\d{2}$/);
      assert.ok(typeof title === "string" && title.trim() && Array.isArray(bibleRefs) &&
        bibleRefs.length && bibleRefs.every(s => typeof s === "string" && s.trim()), id);
      assert.ok(["transparent", "opaque"].includes(background), id);
      const local = r.file.startsWith(dir) ? r.file.slice(dir.length) : r.file;
      assert.match(local, /^[a-z]+\/[A-Z]{2,3}-\d{2}\.webp$/);
      assert.equal(local.split("/")[1], id + ".webp", id);
      const file = dir + local;
      const hash = await fingerprint(file);
      assert.equal(hash, r.webpSha256 ?? r.sha256Webp, file);
      assert.ok(!hashes.has(hash), "Image en double " + file);
      hashes.add(hash);
      if (ref != null) {
        assert.match(ref, /^public\/game\/(?:[\w-]+\/)+[\w.-]+\.(?:webp|png|svg)$/);
        if (!references.has(ref)) references.set(ref, await fingerprint(ref));
      }
      const pilot = pr === 394 && (id.startsWith("ILL-") || id === "HUD-06");
      if (ids.has(id)) assert.ok(pr === 398 && /^ILL-(?:0[1-9]|10)$/.test(id), id);
      ids.add(id);
      rows.push({ id, title, pr, file, hash, size, background, bibleRefs, ref, refHash: references.get(ref),
        family: families[id.split("-")[0]], pilot, watch: !pilot && watch.has(id) });
    }
  }
  assert.equal(ids.size, 271);
  assert.equal(references.size, 169);
  assert.equal(rows.filter(r => r.ref).length, 173);
  assert.ok(!ids.has("ILL-33"), "Revoir le statut du visuel ILL-33");
  return rows.sort((a, b) => a.id.localeCompare(b.id) || b.pr - a.pr);
}

function review() {
  const $ = id => document.getElementById(id);
  const rows = JSON.parse($("catalogue").textContent);
  const notes = new Map();
  const key = r => r.pr + "/" + r.id;
  const normalize = s => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  let visible = [], current;
  function showImage(id, path, title, size) {
    const img = $(id), status = $(id + "Info");
    img.hidden = !path;
    status.textContent = path ? "Lecture…" : "Aucune contrepartie déclarée";
    if (!path) {
      img.removeAttribute("src");
      return;
    }
    img.alt = title;
    img.onload = () => {
      const actual = img.naturalWidth + "x" + img.naturalHeight;
      status.textContent = size && actual !== size ? actual + " · dimensions attendues " + size : actual;
    };
    img.onerror = () => { status.textContent = "Image inaccessible sur ce disque"; };
    img.src = "../" + path;
  }
  function display() {
    current = visible[$("items").selectedIndex];
    $("details").hidden = !current;
    $("back").disabled = !current || current === visible[0];
    $("next").disabled = !current || current === visible.at(-1);
    $("total").textContent = current ? ($("items").selectedIndex + 1) + " / " + visible.length : "Aucun résultat";
    if (!current) return;
    const r = current;
    const other = rows.find(v => v !== r && (r.id === v.id ||
      (r.id === "HUD-06" && v.id === "HUD-12") || (r.id === "HUD-12" && v.id === "HUD-06")));
    $("compare").disabled = !other;
    if (!other) $("compare").checked = false;
    const variant = $("compare").checked ? other : null;
    const ref = variant?.file ?? r.ref;
    $("heading").textContent = r.id + " · " + r.title;
    $("category").textContent = r.family + " · #" + r.pr + " · " +
      (r.background === "opaque" ? "Fond opaque" : "Fond transparent") + " · " +
      (r.pilot ? "Ancienne proposition" : r.watch ? "Point de vigilance" : "À examiner");
    $("warning").textContent = r.id === "HUD-05" ? "Glyphes décoratifs, sans valeur de traduction." :
      r.pilot ? "Une version plus récente est disponible pour comparaison." :
      r.watch ? "Consulter les réserves de la relecture du lot." : "";
    $("referenceTitle").textContent = variant ? variant.id + " · #" + variant.pr : "Ressource référencée en jeu";
    showImage("candidate", r.file, r.title, r.size);
    showImage("reference", ref, variant?.title ?? "Contrepartie de " + r.title, variant?.size);
    $("source").textContent = r.file;
    $("path").textContent = ref ?? "—";
    $("hash").textContent = r.hash;
    $("readme").href = "../" + r.file.split("/").slice(0, 2).join("/") + "/README.md";
    $("bible").replaceChildren(...r.bibleRefs.map(s => {
      const li = document.createElement("li"); li.textContent = s; return li;
    }));
    $("note").value = notes.get(key(r)) ?? "";
  }
  function filter() {
    const terms = normalize($("search").value).split(/\s+/);
    const mode = $("state").value;
    visible = rows.filter(r => (!$("family").value || r.family === $("family").value) &&
      (!mode || (mode === "missing" ? !r.ref : mode === "paired" ? r.ref : r[mode])) &&
      terms.every(term => normalize([r.id, r.pr, r.title, r.ref, ...r.bibleRefs].join(" ")).includes(term)));
    $("items").replaceChildren(...visible.map(r =>
      new Option(r.id + " · " + r.title + " · #" + r.pr, key(r))));
    $("items").selectedIndex = Math.max(0, visible.indexOf(current));
    display();
  }
  for (const name of new Set(rows.map(r => r.family))) $("family").add(new Option(name, name));
  $("search").oninput = filter;
  $("state").onchange = $("family").onchange = filter;
  $("items").onchange = $("compare").onchange = display;
  $("back").onclick = () => { $("items").selectedIndex--; display(); };
  $("next").onclick = () => { $("items").selectedIndex++; display(); };
  $("grid").onchange = () => $("pair").classList.toggle("grid", $("grid").checked);
  $("note").oninput = e => {
    const value = e.target.value;
    if (value.trim()) notes.set(key(current), value); else notes.delete(key(current));
    $("download").disabled = !notes.size;
    $("download").textContent = "Exporter les notes (" + notes.size + ")";
  };
  $("download").onclick = () => {
    const output = rows.filter(r => notes.has(key(r))).map(r => ({
      id: r.id, pr: r.pr, source: r.file, sha256: r.hash, counterpartOf: r.ref ?? null,
      localCounterpartSha256: r.refHash ?? null, note: notes.get(key(r)),
    }));
    const anchor = document.createElement("a");
    anchor.download = "revue-bible-v1.json";
    anchor.href = URL.createObjectURL(new Blob([JSON.stringify(output, null, 2)], { type: "application/json" }));
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(anchor.href), 5000);
  };
  filter();
}

function html(rows) {
  const json = JSON.stringify(rows).replaceAll("<", "\\u003c");
  return `<!doctype html>
<html lang="fr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src file:; base-uri 'none'; form-action 'none'">
<title>La Longue Chasse · Revue des visuels</title>
<style>
*{box-sizing:border-box}body{color-scheme:dark;margin:auto;max-width:1700px;padding:2vw;background:#101414;color:#ede8df;font:16px/1.45 system-ui}
h1,h2,p{margin:0 0 .45rem}h1{font-size:clamp(1.4rem,3vw,2.4rem)}h2{font-size:1.35rem}
small,footer,figcaption{color:#abbbba}a,strong,#category,#warning{color:#ffc480}
main{display:grid;grid-template-columns:minmax(14rem,24%) minmax(0,1fr);gap:2vw;margin:1.25rem 0}
input,button,select,textarea{font:inherit;border:1px solid #57665f;background:#171e1c;padding:.45rem;color:inherit;accent-color:#ffc480}
button{cursor:pointer}button:disabled{opacity:.55;cursor:default}
:focus-visible{outline:2px solid #ffc480}nav>*{margin-bottom:.55rem;width:100%}nav label,nav input,textarea{display:block;width:100%}
option{padding:.25rem}option:checked,button:enabled:hover{background:#e5ad6a;color:#161812}
.bar{display:flex;align-items:center;gap:.8rem;flex-wrap:wrap;margin-bottom:.75rem}
#pair{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1rem}
figure{margin:0}figure>div{height:clamp(16rem,43vh,37rem);display:grid;place-items:center;background:#090c0c}
.grid figure>div{background:repeating-conic-gradient(#394342 0 25%,#232c2b 0 50%) 0/24px 24px}
img{width:100%;height:100%;min-height:0;object-fit:contain;max-height:clamp(16rem,43vh,37rem)}
code,li{overflow-wrap:anywhere}code{font-size:.8rem}details{margin:.65rem 0}
footer{border-top:1px solid #49534d;padding-top:.75rem}
@media(max-width:850px){main{grid-template-columns:minmax(0,1fr)}#items{height:8rem}}
@media(max-width:540px){#pair{grid-template-columns:minmax(0,1fr)}body{padding:1rem}}
</style></head>
<body>
<header><h1>La Longue Chasse · Revue des visuels</h1>
<p>281 propositions · 271 identifiants · 169 ressources en jeu référencées</p>
<small>Les variantes du pilote restent consultables. ILL-33 manque dans le lot livré. Les notes ne modifient ni les fichiers du jeu ni les choix artistiques.</small></header>
<main><nav aria-label="Propositions">
<label>Rechercher<input id="search" type="search" placeholder="Nom, identifiant, source…"></label>
<select id="family" aria-label="Famille"><option value="">Toutes les familles</option></select>
<select id="state" aria-label="Vue"><option value="">Toutes les propositions</option><option value="watch">Points de vigilance</option><option value="pilot">Anciennes propositions</option><option value="paired">Avec contrepartie</option><option value="missing">Sans contrepartie</option></select>
<select id="items" size="18" aria-label="Choisir le visuel"></select>
<button id="download" disabled>Exporter les notes (0)</button>
<small>Les notes restent dans cet onglet jusqu’au rechargement. Exportez-les avant de fermer.</small>
</nav>
<section>
<div class="bar"><button id="back">Précédent</button><button id="next">Suivant</button><output id="total" aria-live="polite"></output>
<label><input id="grid" type="checkbox" checked> Damier</label><label><input id="compare" type="checkbox"> Comparer les versions</label></div>
<div id="details"><h2 id="heading"></h2><p id="category"></p><p id="warning"></p>
<div id="pair" class="grid">
<figure><figcaption>Proposition · <span id="candidateInfo"></span></figcaption><div><img id="candidate" alt=""></div><code id="source"></code></figure>
<figure><figcaption><span id="referenceTitle"></span> · <span id="referenceInfo"></span></figcaption><div><img id="reference" alt=""></div><code id="path"></code></figure>
</div>
<details><summary>Sources de la Bible et empreinte</summary><ul id="bible"></ul><code id="hash"></code></details>
<p><a id="readme" target="_blank" rel="noopener noreferrer">Lire la fiche de relecture du lot</a></p>
<label>Note pour cette proposition<textarea rows="3" id="note"></textarea></label>
</div></section></main>
<footer>Les chemins des contreparties viennent des manifestes. Le cadrage, l’alpha et la lisibilité à l’échelle de la scène restent à valider avant toute intégration.</footer>
<script type="application/json" id="catalogue">${json}</script>
<script>(${review.toString()})();</script>
</body></html>`;
}

const args = process.argv.slice(2);
assert.ok(!args.length || (args.length === 1 && args[0] === "--check"),
  "Utilisation : node art-source/review-openai-bible-v1.mjs [--check]");
const rows = await catalogue();
const index = rows.map(({id,pr,title,file,hash,ref,watch}) => ({
  id, pr, title, file, hash, ref: ref?.slice(6) ?? null, watch,
})).sort((a,b) => a.pr - b.pr || a.id.localeCompare(b.id));
assert.equal((await readLocal("app/dev/bible-art-candidates.json")).toString("utf8"),
  JSON.stringify(index,null,2) + "\n", "Catalogue de l’atelier différent des fichiers livrés");
console.log(rows.length + " empreintes WebP confirmées · 169 contreparties locales identifiées");
if (!args.length) {
  const out = join(root, "outputs");
  await mkdir(out, { recursive: true });
  assert.equal(await realpath(out), out);
  const target = join(out, "revue-bible-v1.html");
  const temp = target + "." + randomUUID();
  await writeFile(temp, html(rows), { flag: "wx" });
  await rename(temp, target);
  console.log("Ouvrir " + relative(root, target) + " depuis le disque.");
}
