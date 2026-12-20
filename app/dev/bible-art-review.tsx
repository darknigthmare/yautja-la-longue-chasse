"use client";

import { useEffect, useRef, useState } from "react";
import catalogue from "./bible-art-candidates.json";
import styles from "./guided-routes.module.css";

const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const byHash = new Map(catalogue.map(row => [row.hash, row]));
const families = [["PLA", "Planètes"], ["TRO", "Trophées"], ["HUD", "Biomasque"], ["UI", "Interface"], ["ILL", "Illustrations"]];

export default function BibleArtReview() {
  const [query, setQuery] = useState("");
  const [family, setFamily] = useState("");
  const [watch, setWatch] = useState(false);
  const [selection, select] = useState("");
  const [local, setLocal] = useState<{hash: string; url: string} | null>(null);
  const [message, setMessage] = useState("");
  const request = useRef(0);
  useEffect(() => () => { if (local) URL.revokeObjectURL(local.url); }, [local]);
  useEffect(() => () => { request.current++; }, []);

  const needle = fold(query.trim());
  const rows = catalogue.filter(row => (!watch || row.watch) && row.id.startsWith(family)
    && fold(row.id + " " + row.title + " " + row.file + " " + (row.ref ?? "")).includes(needle));
  const row = rows.find(r => r.hash === selection) ?? rows[0];

  async function inspect(file: File) {
    const serial = ++request.current;
    setLocal(null);
    setMessage("Vérification en cours…");
    if (file.size > 16 * 1024 * 1024 || !/\.webp$/i.test(file.name)) {
      setMessage("Choisis un fichier WebP du lot, de 16 Mo au plus.");
      return;
    }
    try {
      const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
      if (serial !== request.current) return;
      const hash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
      const match = byHash.get(hash);
      if (!match) {
        setMessage("Empreinte inconnue. Vérifie le fichier et sa révision.");
        return;
      }
      setQuery("");
      setFamily("");
      setWatch(false);
      select(hash);
      setLocal({hash, url: URL.createObjectURL(file)});
      setMessage(match.id + " · lot " + match.pr + " · empreinte vérifiée");
    } catch {
      if (serial === request.current) setMessage("Lecture impossible. Utilise une page HTTPS ou localhost et un fichier accessible.");
    }
  }

  return <section className={styles.review} data-dev-bible-art>
    <p>Compare la ressource actuelle à une proposition de la bible. Choisis un WebP du dépôt pour retrouver sa fiche par empreinte. Il reste sur cet appareil et ne remplace aucun fichier du jeu.</p>
    <div className={styles.bar}>
      <label>Rechercher
        <input type="search" value={query} placeholder="PLA-12, Nivalis…" onChange={event => setQuery(event.target.value)} />
      </label>
      <label>Famille
        <select value={family} onChange={event => setFamily(event.target.value)}>
          <option value="">Toutes</option>
          {families.map(([id, title]) => <option key={id} value={id}>{title}</option>)}
        </select>
      </label>
      <button type="button" aria-pressed={watch} onClick={() => setWatch(!watch)}>Points de vigilance</button>
    </div>
    <p role="status">{rows.length} / {catalogue.length} propositions · {rows.filter(r => r.ref).length} avec contrepartie</p>
    {row ? <>
      <label>Proposition et lot
        <select value={row.hash} onChange={event => select(event.target.value)} data-art-choice>
          {rows.map(item => <option key={item.hash} value={item.hash}>{item.id} · {item.title} · #{item.pr}</option>)}
        </select>
      </label>
      <p><code>{row.file}</code></p>
      {row.watch && <p>{row.id === "HUD-05" ? "Signes décoratifs sans traduction attestée." : "Point de vigilance signalé dans la relecture du lot."}</p>}
      <div className={styles.pair}>
        <figure><figcaption>Jeu actuel</figcaption>
          {row.ref ? <picture><img key={row.ref} src={row.ref} alt={row.title + " dans le jeu"} /></picture> : <p>Aucune contrepartie déclarée.</p>}
        </figure>
        <figure><figcaption>Proposition · #{row.pr}</figcaption>
          {local?.hash === row.hash ? <picture><img src={local.url} alt={row.title + " dans le lot"} /></picture> : <p>Ouvre le WebP indiqué plus haut.</p>}
        </figure>
      </div>
    </> : <p>Aucun résultat. Change les filtres ou ouvre une image pour retrouver sa fiche.</p>}
    <label>Ouvrir un WebP local
      <input type="file" accept=".webp,image/webp" onChange={event => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (file) void inspect(file);
      }} />
    </label>
    <p role="status" data-art-message>{message}</p>
    {local && <button type="button" onClick={() => { setLocal(null); setMessage(""); }}>Oublier l’image locale</button>}
    <p>Pour annoter toute la série, exécute <code>node art-source/review-openai-bible-v1.mjs</code> dans le dépôt complet puis ouvre <code>outputs/revue-bible-v1.html</code>. Exporte tes notes avant de fermer.</p>
  </section>;
}
