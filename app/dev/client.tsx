"use client";

import { Component, Suspense, lazy, useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import GameVersionBadge from "../game/GameVersionBadge";
import { DEV_DESTINATIONS, resolveDevDestination, type DevDestination } from "./destinations";
import styles from "./dev-travel.module.css";
import reviewStyles from "./guided-routes.module.css";
import progressStyles from "./progress.module.css";
import GuidedRoutes, { newRouteNotes } from "./guided-routes";
import NativePaths from "./native-paths";
import RecentAdditionsPanel from "./recent-additions-panel";
import type { DevRecentFilters } from "./recent-additions";
import { devSearchMatches } from "./search";

const BibleArtReview = lazy(() => import("./bible-art-review"));
const ProgressPanel = lazy(() => import("./progress-panel"));
const DevTravelSession = lazy(() => import("./session"));
const IslesDevSession = lazy(() => import("./isles-session"));
const LoreCoverageInventoryV5 = lazy(() => import("./lore-inventory"));

const CATEGORIES = [
  { id: "all", label: "Tous les lieux" },
  { id: "exercises", label: "Essais guidés" },
  { id: "hubs", label: "Vaisseau personnel" },
  { id: "clan", label: "Clan Ship" },
  { id: "wolf", label: "Château Wolf" },
  { id: "homeworld", label: "Homeworld" },
  { id: "arrivals", label: "Arrivées planétaires" },
  { id: "missions", label: "Chasses" },
] as const;
type Category = (typeof CATEGORIES)[number]["id"];
const subscribeInteractivity = () => () => {};
const clientInteractivity = () => true;
const serverInteractivity = () => false;

function destinationUrl(id: string | null) {
  const url = new URL(window.location.href);
  if (id) url.searchParams.set("lieu", id);
  else url.searchParams.delete("lieu");
  url.hash = "";
  return url;
}

class SceneBoundary extends Component<{ children: ReactNode; onExit: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    return this.state.failed ? <section className={styles.loading} role="alert">
      <h2>Ce lieu n’a pas pu s’ouvrir.</h2>
      <p>Reviens au choix des lieux pour relancer l’essai. Ta campagne est conservée.</p>
      <button type="button" onClick={this.props.onExit}>Choisir un lieu</button>
    </section> : this.props.children;
  }
}

export default function DevTravelClient({ initialDestinationId = null }: { initialDestinationId?: string | null }) {
  // Server HTML is visible before React can handle its controls. Keep native
  // controls disabled until hydration commits, so an early click is not lost.
  const interactive = useSyncExternalStore(subscribeInteractivity, clientInteractivity, serverInteractivity);
  const [destination, setDestination] = useState<DevDestination | null>(() => resolveDevDestination(initialDestinationId) ?? null);
  const [epoch, setEpoch] = useState(0);
  const [category, setCategory] = useState<Category>("all");
  const [query, setQuery] = useState("");
  // Keep the catalogue filters above the scene switch. Returning with F8 or
  // Lieux restores the filtered cards without touching any campaign storage.
  const [notes, setNotes] = useState(() => ({ ...newRouteNotes("rites"), open: false }));
  const [showArt, setShowArt] = useState(false);
  const [showProgress, setShowProgress] = useState(false);
  const [recentFilters, setRecentFilters] = useState<DevRecentFilters>({ query: "", access: "all" });
  const [notice, setNotice] = useState(() => initialDestinationId && !resolveDevDestination(initialDestinationId)
    ? "Ce point d’arrivée est inconnu. Choisis un lieu dans la liste." : "");
  const [manualLink, setManualLink] = useState("");
  const catalogueHeading = useRef<HTMLHeadingElement>(null);
  // Several catalogue cards open the same native scene. Keep the card that
  // actually launched the session, even on a touch device that never focuses it.
  const lastLaunch = useRef<{ id: string; cardId?: string } | null>(null);

  const launch = (id: string, cardId?: string) => {
    const next = resolveDevDestination(id);
    if (!next) return;
    if (!destination) lastLaunch.current = { id, cardId };
    setDestination(next);
    setEpoch(value => value + 1);
    setNotice("");
    setManualLink("");
    window.history.replaceState(null, "", destinationUrl(id));
    window.scrollTo({ top: 0, behavior: "instant" });
  };

  const back = useCallback(() => {
    setDestination(null);
    setNotice("");
    setManualLink("");
    window.history.replaceState(null, "", destinationUrl(null));
    requestAnimationFrame(() => {
      const origin = lastLaunch.current;
      if (origin?.cardId === "guided-route") {
        const resume = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-route-open]"))
          .find(item => item.dataset.routeOpen === origin.id);
        if (resume) { resume.focus(); return; }
      }
      const button = origin?.cardId
        ? Array.from(document.querySelectorAll<HTMLButtonElement>("[data-dev-recent-launch]"))
          .find(element => element.dataset.devRecentLaunch === origin.id &&
            element.closest<HTMLElement>("[data-dev-recent-card]")?.dataset.devRecentCard === origin.cardId)
        : Array.from(document.querySelectorAll<HTMLButtonElement>("[data-dev-launch]"))
          .find(element => element.dataset.devLaunch === origin?.id);
      (button ?? catalogueHeading.current)?.focus({ preventScroll: false });
    });
  }, []);

  useEffect(() => {
    if (!destination) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "F8" || event.repeat) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      back();
    };
    // Native scenes may trap focus inside their own pause/preparation modal.
    // Capture provides a reliable exit owned solely by this development route.
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [back, destination]);

  const copyLink = async () => {
    if (!destination) return;
    const link = destinationUrl(destination.id).toString();
    try {
      await navigator.clipboard.writeText(link);
      setNotice("Lien copié. Il rouvre ce lieu avec une nouvelle session de test.");
      setManualLink("");
    } catch {
      setManualLink(link);
      setNotice("Sélectionne ce lien pour le copier ou l’ajouter à tes favoris.");
    }
  };

  const visible = DEV_DESTINATIONS.filter(item => (category === "all" || item.category === category)
    && devSearchMatches(query, `${item.label} ${item.description} ${item.id} ${item.walkthrough?.join(" ") ?? ""}`));

  return <main className={styles.root} data-dev-travel data-dev-interactive={interactive}>
    <header className={styles.header}>
      <Link className={styles.brand} href="/" prefetch={false} data-dev-quit>
        <span className={styles.brandMark} aria-hidden="true">Ⅲ</span>
        <span><strong>LA LONGUE CHASSE</strong><small>Retour au jeu</small></span>
      </Link>
      <div className={styles.headerMeta}>
        <span className={styles.devBadge}><i aria-hidden="true" />Mode développement</span>
        <GameVersionBadge compact />
      </div>
    </header>

    {destination ? <>
      <section className={styles.toolbar} aria-label="Navigation des lieux de test">
        <div className={styles.activeLocation}>
          <button className={styles.backButton} type="button" disabled={!interactive} onClick={back} data-dev-back aria-keyshortcuts="F8" title="Choisir un lieu · F8">← Lieux</button>
          <label>Point d’arrivée
            <select value={destination.id} disabled={!interactive} onChange={event => launch(event.target.value)} data-dev-destination>
              {CATEGORIES.filter(item => item.id !== "all").map(group => <optgroup key={group.id} label={group.label}>
                {DEV_DESTINATIONS.filter(item => item.category === group.id).map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
              </optgroup>)}
            </select>
          </label>
        </div>
        <div className={styles.toolbarActions}>
          <button type="button" disabled={!interactive} data-dev-reset onClick={() => { setEpoch(value => value + 1); setNotice("Nouvel essai démarré au point d’arrivée."); }}>Recommencer</button>
          <button type="button" disabled={!interactive} data-dev-copy-link onClick={copyLink}>Copier le lien</button>
          <span className={styles.sessionLabel}>Session temporaire · campagne conservée · F8 : retour aux lieux</span>
        </div>
      </section>
      {notice && <p className={styles.notice} role="status" data-dev-notice>{notice}</p>}
      {manualLink && <label className={styles.manualLink}>Lien direct<input readOnly value={manualLink} onFocus={event => event.currentTarget.select()} /></label>}
      {destination.walkthrough && <details className={styles.walkthrough} data-dev-walkthrough>
        <summary>Étapes à vérifier dans cet essai</summary>
        <ol>{destination.walkthrough.map(step => <li key={step}>{step}</li>)}</ol>
      </details>}
      <div className={styles.scene}>
        <SceneBoundary key={`${destination.id}:${epoch}`} onExit={back}>
          <Suspense fallback={<section className={styles.loading} role="status"><span className={styles.loadingMark} aria-hidden="true">Ⅲ</span><h2>Ouverture du lieu…</h2><p>{destination.label}</p></section>}>
            {destination.kind === "isles" ? <IslesDevSession onExit={back} /> :
              <DevTravelSession destination={destination} onTravel={launch} onExit={back} />}
          </Suspense>
        </SceneBoundary>
      </div>
    </> : <div className={styles.catalogue} data-dev-catalogue>
      <section className={styles.hero}>
        <div>
          <p className={styles.eyebrow}>ACCÈS DIRECT / LIEUX JOUABLES</p>
          <h1 ref={catalogueHeading} tabIndex={-1}>Choisis ton point d’arrivée.</h1>
          <p className={styles.intro}>Teste les ajouts récents ou explore les vaisseaux, Homeworld et les chasses. Les parcours guidés ouvrent une scène jouable et indiquent les gestes à vérifier.</p>
          <p className={styles.intro}><Link href="/dev/face-fx" prefetch={false} data-dev-face-fx>Atelier Visage / VFX / SFX Yautja · comparer les mandibules, lentilles et camouflages</Link></p>
          <p className={styles.intro}><Link href="/dev/vision" prefetch={false} data-dev-vision>Atelier des visions · comparer les sprites, la chaleur et le refroidissement</Link></p>
          <p className={styles.intro}><Link href="/rig-lab#plasmacaster" prefetch={false} data-dev-caster>Plasmacaster · vérifier les appuis, la visée et le recul sur six morphologies</Link></p>
          <p className={styles.intro}><a href="/game/amengi-v1/index.html" data-dev-amengi>Dossier Amengi · vingt personnages, deux campagnes et bible de production</a></p>
        </div>
        <aside className={styles.sessionCard}>
          <span className={styles.sessionIcon} aria-hidden="true">↺</span>
          <strong>Un terrain d’essai à toi.</strong>
          <p>Ta campagne est conservée. Les essais restent temporaires : changer de lieu ou recommencer repart du point d’arrivée.</p>
        </aside>
      </section>
      {notice && <p className={styles.notice} role="status" data-dev-notice>{notice}</p>}
      <GuidedRoutes notes={notes} change={setNotes} launch={launch} disabled={!interactive} />
      <details className={progressStyles.report} data-dev-progress inert={!interactive} open={showProgress}
        onToggle={e=>setShowProgress(e.currentTarget.open)}>
        <summary>Suivi de production · campagne, systèmes et tests</summary>
        {showProgress && <Suspense fallback={<p role="status">Lecture des registres…</p>}><ProgressPanel /></Suspense>}
      </details>
      <details className={reviewStyles.routes} data-dev-art inert={!interactive} open={showArt}
        onToggle={event => setShowArt(event.currentTarget.open)}>
        <summary>Atelier visuel · comparer les propositions de la bible</summary>
        {showArt && <Suspense fallback={<p role="status">Lecture du catalogue…</p>}><BibleArtReview /></Suspense>}
      </details>
      <RecentAdditionsPanel onSelect={launch} disabled={!interactive} filters={recentFilters} onFiltersChange={setRecentFilters} />
      <NativePaths onSelect={launch} disabled={!interactive} />
      <section className={styles.filters} aria-label="Trouver un lieu">
        <div className={styles.categories}>
          {CATEGORIES.map(item => <button key={item.id} type="button" disabled={!interactive} data-dev-category={item.id} aria-pressed={category === item.id} onClick={() => setCategory(item.id)}>{item.label}</button>)}
        </div>
        <label className={styles.search}><span>Rechercher un lieu ou un essai</span><input type="search" value={query} disabled={!interactive} onChange={event => setQuery(event.target.value)} placeholder="Canopée, écurie, M017, marché…" data-dev-search /></label>
      </section>
      <Suspense fallback={<p className={styles.loading} role="status">Inventaire des éléments connus en préparation…</p>}>
        <LoreCoverageInventoryV5 />
      </Suspense>
      <div className={styles.listHeading} id="dev-destinations"><h2>Destinations</h2><span role="status">{visible.length} lieu{visible.length > 1 ? "x" : ""}</span></div>
      <div className={styles.grid}>
        {visible.map(item => <article key={item.id} className={styles.card} data-dev-card={item.id}>
          <div className={styles.cardTop}><span>{CATEGORIES.find(group => group.id === item.category)?.label}</span></div>
          <h3>{item.label}</h3>
          <p>{item.description}</p>
          <button type="button" disabled={!interactive} data-dev-launch={item.id} aria-label={`Entrer : ${item.label}`} onClick={() => launch(item.id)}>Entrer ici <span aria-hidden="true">↗</span></button>
        </article>)}
      </div>
      {!visible.length && <section className={styles.empty}><h3>Aucun lieu ne correspond.</h3><p>Essaie un autre nom ou affiche toutes les destinations.</p><button type="button" disabled={!interactive} onClick={() => { setQuery(""); setCategory("all"); }}>Afficher tous les lieux</button></section>}
      <footer className={styles.footer}><span>Page de test accessible par l’adresse <code>/dev</code>.</span><span>Clavier, souris et commandes tactiles des scènes d’origine.</span></footer>
    </div>}
  </main>;
}
