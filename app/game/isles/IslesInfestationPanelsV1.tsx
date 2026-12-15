"use client";
/** The Isles V1 · mode « Infestation » : la carte du menu (réglages, reprise) et le panneau de jeu (compteur, Semeur,
 * prise, gestation, kit, pisteur, journal, fin de partie). Textes joueur en français ; valeurs lues dans les données. */
import {useState} from "react";
import {ISLES_INFESTATION_RULES_V1, type InfestationSettingsV1} from "./islesInfestationCoreV1";
import type {IslesInfestationHudV1} from "./islesInfestationPlayV1";
import type {IslesInfestationCarnetV1, IslesInfestationRiteSummaryV1} from "./islesInfestationRiteV1";
import styles from "./IslesInfestationV1.module.css";

const R = ISLES_INFESTATION_RULES_V1;
const WEATHER_LABELS: Record<string, string> = {clair: "Clair", pluie: "Pluie", orage: "Orage", brouillard: "Brouillard", neige: "Neige", blizzard: "Blizzard",
  "tempete-de-sable": "Tempête de sable", canicule: "Canicule", cendres: "Cendres", tempete: "Tempête"};
const SEASON_LABELS: Record<string, string> = {printemps: "Printemps", ete: "Été", automne: "Automne", hiver: "Hiver"};
const livesText = (lives: number | null) => lives === null ? "vies illimitées" : lives === 1 ? "une seule vie" : lives + " vies";

/** Ce que le panneau demande à la salle : mener une créature ou la reine, la rendre, mordre, bondir. */
export type IslesInfestationRoomCommandV1 = "creature" | "queen" | "release" | "bite" | "leap";

/** Une partie sauvegardée, vue du menu. */
export interface IslesInfestationSavedSummaryV1 { islandId: string; islandName: string; difficulty: string; minutes: number }

/** La carte du menu des Îles : choix de l'île et des réglages, nouvelle partie ou reprise. */
export function IslesInfestationCardV1({islands, saved, onStart, onRoom, roomCode}: {
  islands: {id: string; name: string}[];
  saved: IslesInfestationSavedSummaryV1 | null;
  onStart: (settings: InfestationSettingsV1, resume: boolean) => void;
  /** La même partie à plusieurs : rejoint la salle `roomCode` (le code saisi plus bas), ou en crée une. */
  onRoom?: (settings: InfestationSettingsV1) => void;
  roomCode?: string | null;
}) {
  const d = R.settings.defaults;
  const [settings, setSettings] = useState<InfestationSettingsV1>(() => ({islandId: islands.find(item => item.id === "halcyon-cay")?.id ?? islands[0]?.id ?? "",
    difficulty: R.difficulty.default as InfestationSettingsV1["difficulty"], seederPace: d.seederPace, population: d.population, hour: d.hour, weather: d.weather, season: d.season}));
  const set = <K extends keyof InfestationSettingsV1>(key: K, value: InfestationSettingsV1[K]) => setSettings(current => ({...current, [key]: value}));
  return <article data-isles-infestation-card>
    <h3>Infestation · le rite du Semis</h3>
    <p>Un engin semeur du clan, largué en capsule, roule sur l’île et pond des œufs de plus en plus vite. On le suit, on ne le touche jamais. Chaque créature garde les traits de son hôte ; la ruche s’étend en résine. Purgez tout ce qui naît avant que la résine ne submerge l’île. Partie sans limite de temps, sauvegardée.</p>
    {saved ? <p className={styles.saved} data-isles-infestation-saved>Partie en cours : {saved.islandName} · {saved.difficulty} · {saved.minutes} min de chasse.</p> : null}
    <div className={styles.form}>
      <label>Île <select value={settings.islandId} data-isles-infestation-island onChange={event => set("islandId", event.target.value)}>
        {islands.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <label>Difficulté <select value={settings.difficulty} data-isles-infestation-difficulty onChange={event => set("difficulty", event.target.value as InfestationSettingsV1["difficulty"])}>
        {Object.entries(R.difficulty.levels).map(([id, level]) => <option key={id} value={id}>{level.label} · {level.eggsPerLay[0]} à {level.eggsPerLay[1]} œufs par largage · {livesText(level.lives)}</option>)}</select></label>
      <label>Rythme du Semeur <select value={settings.seederPace} data-isles-infestation-pace onChange={event => set("seederPace", event.target.value)}>
        {Object.entries(R.seeder.paces).map(([id, pace]) => <option key={id} value={id}>{pace.label}</option>)}</select></label>
      <label>Population <select value={settings.population} data-isles-infestation-population onChange={event => set("population", event.target.value)}>
        {Object.entries(R.settings.populations).map(([id, item]) => <option key={id} value={id}>{item.label}</option>)}</select></label>
      <label>Heure <input type="number" min={0} max={23} value={settings.hour} data-isles-infestation-hour onChange={event => set("hour", Math.max(0, Math.min(23, Number(event.target.value) || 0)))}/></label>
      <label>Météo <select value={settings.weather} data-isles-infestation-weather onChange={event => set("weather", event.target.value)}>
        {R.settings.weathers.map(id => <option key={id} value={id}>{WEATHER_LABELS[id] ?? id}</option>)}</select></label>
      <label>Saison <select value={settings.season} data-isles-infestation-season onChange={event => set("season", event.target.value)}>
        {R.settings.seasons.map(id => <option key={id} value={id}>{SEASON_LABELS[id] ?? id}</option>)}</select></label>
    </div>
    <div className={styles.actions}>
      <button type="button" data-isles-start="infestation" onClick={() => onStart(settings, false)}>{saved ? "Nouvelle partie" : "Lancer le rite"}</button>
      {saved ? <button type="button" data-isles-infestation-resume onClick={() => onStart(settings, true)}>Reprendre la partie</button> : null}
      {onRoom ? <button type="button" data-isles-infestation-room onClick={() => onRoom(settings)}>{roomCode ? "Rejoindre la salle " + roomCode : "Infestation en salle"}</button> : null}
    </div>
    {onRoom ? <p className={styles.saved}>En salle : une seule partie, tenue par le premier entré ; chacun voit son classement, la salle son total. Un joueur peut mener une créature ou la reine. Partie en salle non sauvegardée.</p> : null}
  </article>;
}

const clock = (seconds: number) => Math.floor(seconds / 60) + " min " + String(Math.floor(seconds % 60)).padStart(2, "0") + " s";
const ARROWS = ["↑", "↗", "→", "↘", "↓", "↙", "←", "↖"];
/** Flèche vers un cap (0 = vers le sud de la carte, comme `facing`), tournée avec la caméra. */
const arrow = (heading: number, cameraYaw: number) => ARROWS[((Math.round(((heading - cameraYaw) / (Math.PI * 2)) * 8) % 8) + 8) % 8];

/** Le panneau de jeu du mode. `captions` : sous-titres des sons. */
export function IslesInfestationPanelV1({hud, captions, cameraYaw, onQuit, onRestart, onRoom, rite = null}: {
  hud: IslesInfestationHudV1; captions: string[]; cameraYaw: number; onQuit: () => void; onRestart: () => void;
  /** Ce que le rite clos a laissé au profil (lots I1 + I2) : registre, trophées, cosmétiques, fiches du bestiaire. */
  rite?: IslesInfestationRiteSummaryV1 | null;
  onRoom?: (command: IslesInfestationRoomCommandV1) => void;
}) {
  const c = hud.count;
  return <>
    <aside className={styles.panel} aria-label="Infestation" data-isles-infestation-hud>
      <h3>Infestation · {hud.island} · {hud.difficulty}</h3>
      <p className={styles.count} data-isles-infestation-count={c.total}><b>{c.total}</b> vivants de l’infestation</p>
      <p className={styles.line}>Œufs {c.eggs} · parasites {c.parasites} · hôtes pris {c.carriers} · larves {c.larvae} · adultes {c.adults} · reines {c.queens}</p>
      <p className={styles.line} data-isles-infestation-resin={Math.round(c.resinShare * 100)}>Ruches {c.hives} · résine {Math.round(c.resinShare * 100)} % de l’île · alerte humaine {c.alertLevel} · civils {Math.round(c.civilShare * 100)} %</p>
      <p className={styles.line} data-isles-infestation-seeder={hud.seeder.phase}>{hud.seeder.label}{hud.seeder.distance !== null && hud.seeder.heading !== null
        ? " · " + arrow(hud.seeder.heading, cameraYaw) + " " + Math.round(hud.seeder.distance) + " m" : ""} · réserve {hud.seeder.reserve} œufs</p>
      <p className={styles.line} data-isles-infestation-lives={hud.event ? "aucune" : hud.lives ?? "illimitées"}>Temps {clock(hud.time)} · {hud.event ? "" : (hud.lives === null ? "vies illimitées" : "vies " + hud.lives) + " · "}honneur {hud.honor}</p>
      <label className={styles.meter}>Lance-braise <kbd>Y</kbd> <meter min={0} max={hud.fire.max} value={hud.fire.fuel} low={hud.fire.max * 0.25}/></label>
      <label className={styles.meter} data-isles-infestation-blade={Math.round(hud.wear.blade * 100)}>Lame <span>{Math.round(hud.wear.blade * 100)} %</span> <meter min={0} max={1} value={hud.wear.blade} low={0.35}/></label>
      <label className={styles.meter} data-isles-infestation-armor={Math.round(hud.wear.armor * 100)}>Armure <span>{Math.round(hud.wear.armor * 100)} %</span> <meter min={0} max={1} value={hud.wear.armor} low={0.35}/></label>
      <p className={styles.line} data-isles-infestation-forge={hud.forge ? "on" : "off"}>{hud.forge ? "Au repaire : le lance-braise se recharge, la forge répare." : "Recharge et réparation : au repaire seulement."}</p>
      <p className={styles.line} data-isles-infestation-tracker={hud.tracker.on ? "on" : "off"}>Pisteur <kbd>,</kbd> : {hud.tracker.on ? hud.tracker.summary || "impulsion…" : "éteint"}</p>
      <p className={styles.keys}><kbd>G</kbd> délivrer un hôte · <kbd>Maj</kbd>+<kbd>G</kbd> extraire au médikit · <kbd>E</kbd> frapper / s’arracher</p>
      {hud.room ? <IslesInfestationRoomBoardV1 room={hud.room} onRoom={onRoom}/> : null}
      {hud.log.length ? <ul className={styles.log}>{hud.log.map((line, i) => <li key={i + line}>{line}</li>)}</ul> : null}
      {captions.length ? <p className={styles.captions} aria-live="polite">{captions.join(" · ")}</p> : null}
    </aside>
    {hud.grab ? <p className={styles.alarm} role="alert" data-isles-infestation-grab>Un parasite vous agrippe ! Martelez <kbd>E</kbd> : {hud.grab.taps} / {hud.grab.needed} · {hud.grab.remaining.toFixed(1)} s</p>
      : hud.gestation ? <p className={styles.alarm} role="alert" data-isles-infestation-gestation>Une larve grandit en vous : <kbd>G</kbd> pour vous opérer au médikit · {Math.ceil(hud.gestation.remaining)} s
        {hud.extraction ? " · extraction " + Math.round((1 - hud.extraction.remaining / hud.extraction.total) * 100) + " %" : ""}</p>
      : hud.extraction ? <p className={styles.alarm} data-isles-infestation-extraction>Extraction au médikit : {Math.round((1 - hud.extraction.remaining / hud.extraction.total) * 100)} %</p> : null}
    {hud.outcome ? <div className={styles.end} role="dialog" aria-label="Fin de la partie" data-isles-infestation-outcome={hud.outcome.result}>
      <h2>{hud.outcome.result === "victoire" ? "Victoire" : "Défaite"}</h2>
      <p>{hud.outcome.text}</p>
      <p>Temps {clock(hud.time)} · honneur {hud.honor}</p>
      {rite ? <IslesInfestationRiteReportV1 rite={rite}/> : null}
      <div className={styles.actions}><button type="button" onClick={onRestart}>Rejouer</button><button type="button" onClick={onQuit}>Quitter</button></div>
    </div> : null}
  </>;
}

/** La salle dans le panneau : qui tient la partie, le classement des chasseurs (rivalité), celui des créatures, le total
 * commun (coopération), et les boutons du camp des créatures. */
function IslesInfestationRoomBoardV1({room, onRoom}: {room: NonNullable<IslesInfestationHudV1["room"]>; onRoom?: (command: IslesInfestationRoomCommandV1) => void}) {
  return <section className={styles.room} data-isles-infestation-room={room.host ? "host" : "client"} data-isles-infestation-leading={room.leading ?? "none"}>
    <h4>Salle {room.code} · {room.connected ? room.host ? "vous tenez la partie" : "partie de l’hôte" : "déconnectée"}</h4>
    <p className={styles.line} data-isles-infestation-room-total={room.total.kills}>Ensemble : {room.total.kills} créatures · {room.total.queens} reines · {room.total.hosts} hôtes délivrés · {room.total.points} pts</p>
    <ol className={styles.board}>{room.hunters.map(row => <li key={row.id} data-isles-infestation-rank={row.id} data-self={row.self ? "true" : undefined}>
      {row.rank}. {row.name}{row.self ? " (vous)" : ""} · {row.points} pts · {row.kills} créatures · {row.queens} reines · {row.hosts} hôtes</li>)}</ol>
    {room.creatures.length ? <ol className={styles.board} aria-label="Camp des créatures">{room.creatures.map(row => <li key={row.id} data-isles-infestation-creature-rank={row.id}>
      {row.rank}. {row.name} · {row.points} pts · {row.downed} chasseurs à terre</li>)}</ol> : null}
    {room.notice ? <p className={styles.line} data-isles-infestation-room-notice>{room.notice}</p> : null}
    {onRoom && !room.host ? <div className={styles.actions}>{room.leading
      ? <><button type="button" data-isles-infestation-room-command="bite" onClick={() => onRoom("bite")}>Mordre (<kbd>E</kbd>)</button>
        {room.leading === "creature" ? <button type="button" data-isles-infestation-room-command="leap" onClick={() => onRoom("leap")}>Bondir</button> : null}
        <button type="button" data-isles-infestation-room-command="release" onClick={() => onRoom("release")}>Rendre la créature</button></>
      : <><button type="button" data-isles-infestation-room-command="creature" onClick={() => onRoom("creature")}>Mener une créature</button>
        <button type="button" data-isles-infestation-room-command="queen" onClick={() => onRoom("queen")}>Mener la reine</button></>}</div> : null}
  </section>;
}

const SLOT_LABELS: Record<string, string> = {"blood-mark": "Marque de sang", armor: "Pièce d’armure", mask: "Masque"};
const fr = (value: number) => String(Math.round(value * 100) / 100).replace(".", ",");

/** L'écran de fin détaillé : les lignes du registre (faits et honneur), la difficulté, l'honneur crédité, les trophées partis
 * pour la salle du vaisseau (avec leur provenance), les cosmétiques débloqués et les fiches du bestiaire qui ont grandi. */
export function IslesInfestationRiteReportV1({rite}: {rite: IslesInfestationRiteSummaryV1}) {
  return <section className={styles.rite} aria-label="Bilan du rite" data-isles-infestation-rite={rite.credited ? "credited" : "already"}>
    <h3>Registre du rite</h3>
    {rite.lines.length ? <table className={styles.riteTable}><tbody>{rite.lines.map(line => <tr key={line.id} data-isles-infestation-rite-line={line.id}>
      <th scope="row">{line.label}</th><td>× {line.count}</td><td>{line.honor} honneur</td></tr>)}</tbody>
      <tfoot><tr><th scope="row">Sous-total × difficulté</th><td>{rite.subtotal} × {fr(rite.multiplier)}</td><td data-isles-infestation-rite-honor={rite.honor}><b>+ {rite.honor} honneur</b></td></tr></tfoot></table>
      : <p>Aucun fait au registre.</p>}
    {rite.credited ? null : <p className={styles.line}>Ce rite était déjà clos : rien n’est crédité une seconde fois.</p>}
    {rite.trophies.length ? <><h3>Trophées · {rite.hall}</h3>
      <ul className={styles.log} data-isles-infestation-rite-trophies={rite.trophies.length}>{rite.trophies.map(item => <li key={item.kind}>{item.label} · pris à {item.place}</li>)}</ul></> : null}
    {rite.cosmetics.length ? <><h3>Cosmétiques débloqués</h3>
      <ul className={styles.log} data-isles-infestation-rite-cosmetics={rite.cosmetics.length}>{rite.cosmetics.map(item => <li key={item.id} data-isles-infestation-rite-cosmetic={item.id}>
        <b>{item.label}</b> ({SLOT_LABELS[item.slot] ?? item.slot}) · {item.description}</li>)}</ul>
      <p className={styles.line}>À porter depuis l’armurerie, dans tous les modes des Îles.</p></> : null}
    {rite.bestiary.length ? <><h3>Bestiaire du masque</h3>
      <ul className={styles.log} data-isles-infestation-rite-bestiary={rite.bestiary.length}>{rite.bestiary.map(item => <li key={item.formId}>{item.label} · palier {item.tierLabel}</li>)}</ul></> : null}
  </section>;
}

/** Le carnet du masque (lot I2) : le bestiaire du rite dans le panneau du Bio-mask. Chaque fiche se révèle par paliers
 * (silhouette, lignée, habitudes, maîtrise) en voyant, pistant, tuant la forme et en prenant son crâne. */
export function IslesInfestationCarnetPanelV1({carnet}: {carnet: IslesInfestationCarnetV1}) {
  return <details className={styles.carnet} data-isles-biomask-carnet={carnet.known}>
    <summary>{carnet.title} · {carnet.known}/{carnet.total} · {Math.round(carnet.completion * 100)} %</summary>
    <p className={styles.line}>Paliers : {carnet.tiers.map(tier => tier.label + " (" + tier.at + ")").join(" · ")}</p>
    {carnet.known ? null : <p className={styles.line}>{carnet.empty}</p>}
    <ul className={styles.carnetList}>{carnet.entries.map(entry => <li key={entry.formId} data-isles-carnet-form={entry.formId} data-tier={entry.tier}>
      <b>{entry.label}</b>{entry.tier >= 0 ? " · " + entry.tierLabel : ""}{entry.next !== null ? " · encore " + entry.next + " pt" : " · fiche complète"}
      {entry.tier >= 0 ? <small> · vue {entry.facts.seen} · pistée {entry.facts.tracked} · tuée {entry.facts.killed} · crâne {entry.facts.trophy}</small> : <><br/><small>{entry.text}</small></>}
      {entry.fields.length ? <dl>{entry.fields.map(field => <div key={field.id}><dt>{field.label}</dt><dd>{field.value}</dd></div>)}</dl> : null}
    </li>)}</ul>
  </details>;
}
