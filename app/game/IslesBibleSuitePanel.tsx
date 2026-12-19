import {useEffect, useState, type CSSProperties} from "react";
import type {IslesBibleSuiteHudV1, IslesBibleSuitePanelViewV1, IslesSuiteQualityV1} from "./isles/islesBibleSuiteUiV1";
import {islesSuiteChronoTextV1, islesSuiteThermalTablesV1} from "./isles/islesBibleSuiteUiV1";
import type {IslesDifficultyIdV1, IslesTextSizeV1, IslesColorModeV1} from "./isles/islesBibleSuiteSettingsV1";
import type {IslesAiPresetIdV1, IslesAiSliderV1} from "./isles/islesAiDifficultyV1";
import styles from "./IslesBibleSuitePanel.module.css";
import {stepIslesHudRadioToastV2, type IslesHudRadioToastV2} from "./isles/hud/islesHudLayoutV2";
import {ISLES_HUD_BIOMASK_V2} from "./isles/hud/islesHudTokensV1";

/** What the player asks of the Bible suite from the screen (IslesModeV1 applies it at its next step). */
export type IslesBibleSuiteCommandV1 =
  | {type: "lairUpgrade"} | {type: "lairService"; service: "heal" | "recharge"}
  | {type: "market"; offer: string; trophies: string[]} | {type: "travel"; point: string}
  | {type: "mission"; id: string}
  | {type: "difficulty"; id: IslesDifficultyIdV1}
  | {type: "accessibility"; patch: Partial<{subtitles: boolean; textSize: IslesTextSizeV1; colorMode: IslesColorModeV1; strongOutlines: boolean; autoRotateCamera: boolean;
      longWindowsSolo: boolean; effects: {shake: number; flashes: number; blur: number}}>}
  | {type: "onboarding"; patch: Partial<{guidedHunt: boolean; tips: boolean}>}
  | {type: "rebind"; action: string; code: string} | {type: "resetBindings"}
  | {type: "quality"; quality: IslesSuiteQualityV1}
  /** Difficulty of the AI (lot J, IA9): a preset, or one slider moved. */
  | {type: "aiDifficulty"; preset?: IslesAiPresetIdV1; slider?: {id: IslesAiSliderV1; value: number}};

type Tab = "repaires" | "marche" | "epreuves" | "missions" | "reglages";
const TABS: {id: Tab; label: string}[] = [{id: "repaires", label: "Repaires"}, {id: "marche", label: "Marché de Mara"}, {id: "epreuves", label: "Épreuves"},
  {id: "missions", label: "Missions des îles"}, {id: "reglages", label: "Réglages"}];
const MEDALS: Record<string, string> = {or: "or", argent: "argent", bronze: "bronze"};
const SERVICES: Record<string, string> = {heal: "Soigner", recharge: "Recharger"};
const TEXT_SIZES: {id: IslesTextSizeV1; label: string}[] = [{id: "petit", label: "Petit"}, {id: "normal", label: "Normal"}, {id: "grand", label: "Grand"}, {id: "tres-grand", label: "Très grand"}];
const COLOR_MODES: {id: IslesColorModeV1; label: string}[] = [{id: "standard", label: "Standard"}, {id: "protanopie", label: "Protanopie"}, {id: "deuteranopie", label: "Deutéranopie"},
  {id: "tritanopie", label: "Tritanopie"}, {id: "monochrome", label: "Monochrome"}];

/** SVG filters remapping the canvas to each colour-blind thermal ramp (luminance → 5-stop ramp); used while thermal vision is on. */
export function IslesSuiteThermalFilters() {
  const modes = ["protanopie", "deuteranopie", "tritanopie", "monochrome"] as const;
  return <svg width={0} height={0} style={{position: "absolute"}} aria-hidden="true"><defs>{modes.map(mode => { const t = islesSuiteThermalTablesV1(mode);
    return <filter id={"isles-suite-thermal-" + mode} key={mode} colorInterpolationFilters="sRGB">
      <feColorMatrix type="matrix" values="0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0 0 0 1 0" />
      <feComponentTransfer><feFuncR type="table" tableValues={t.r} /><feFuncG type="table" tableValues={t.g} /><feFuncB type="table" tableValues={t.b} /></feComponentTransfer>
    </filter>; })}</defs></svg>;
}

/** The gamepad radial menu (LB + Select held, right stick to pick, release to fire). */
function Radial({radial}: {radial: NonNullable<IslesBibleSuiteHudV1["radial"]>}) {
  const n = Math.max(1, radial.entries.length);
  return <div className={styles.radial} role="menu" aria-label="Menu radial" data-isles-suite-radial={radial.pick ?? -1}>
    {radial.entries.map((label, i) => { const a = i / n * Math.PI * 2;
      return <span key={label} role="menuitem" aria-current={radial.pick === i} style={{left: 50 + Math.sin(a) * 38 + "%", top: 50 - Math.cos(a) * 38 + "%"}}>{label}</span>; })}
  </div>;
}

/** The strip of the suite on the HUD: radio banner, subtitle (speaker, gesture, line), objective and hint, trial chrono. */
export function IslesBibleSuiteStrip({hud}: {hud: IslesBibleSuiteHudV1}) {
  const scale = {"--suite-text": String(hud.textScale)} as CSSProperties;
  const t = hud.trial;
  // ISLES-FINITIONS-IA-HUD: the radio line that ends fades out (`radioFadeSeconds`) instead of vanishing.
  const [toast, setToast] = useState<IslesHudRadioToastV2 | null>(null);
  const radio = stepIslesHudRadioToastV2(toast, hud.radio);
  if (radio !== toast) setToast(radio);
  useEffect(() => {
    if (!toast?.leaving) return;
    const id = window.setTimeout(() => setToast(current => current === toast ? null : current), ISLES_HUD_BIOMASK_V2.radioFadeSeconds * 1000);
    return () => window.clearTimeout(id);
  }, [toast]);
  // Recette R2 (13 December 2026): radio, chrono, boss, objective and subtitle stack in one top-centre column between the
  // status panel (left) and the right-hand cards, above the scene caption and the biomask bar, so none covers another.
  return <>
    <div className={styles.stack} data-isles-suite-stack>
    {radio ? <p className={styles.radio} style={{...scale, "--ih-radio-fade": ISLES_HUD_BIOMASK_V2.radioFadeSeconds + "s"} as CSSProperties} aria-live={radio.leaving ? "off" : "polite"}
      data-isles-suite-radio data-isles-suite-radio-leaving={radio.leaving ? "" : undefined}>{radio.text}</p> : null}
    {hud.subtitles && hud.subtitle ? <p className={styles.subtitle} style={scale} aria-live="polite" data-isles-suite-subtitle={hud.subtitle.speaker}>
      <b>{hud.subtitle.speaker}</b>{hud.subtitle.gesture ? <i> ({hud.subtitle.gesture})</i> : null} : {hud.subtitle.text}</p> : null}
    {hud.objective || hud.hint || hud.combatForbidden ? <div className={styles.objective} style={scale} data-isles-suite-objective>
      {hud.objective ? <p><b>Objectif</b> · {hud.objective}</p> : null}
      {hud.hint ? <p className={styles.hint}>{hud.hint}</p> : null}
      {hud.combatForbidden ? <p className={styles.forbidden} data-isles-suite-combat-forbidden>{hud.combatForbidden}</p> : null}
    </div> : null}
    {hud.boss ? <p className={styles.boss} style={scale} data-isles-suite-boss={hud.boss.label}><b>{hud.boss.label}</b> · {hud.boss.phase}
      <meter min={0} max={1} low={0.25} value={hud.boss.health01} /> {Math.round(hud.boss.health01 * 100)} %</p> : null}
    {t ? <p className={styles.chrono} style={scale} data-isles-suite-trial={t.label} data-medal={t.seconds <= t.or ? "or" : t.seconds <= t.argent ? "argent" : t.seconds <= t.bronze ? "bronze" : "none"}>
      {t.label} · <b>{islesSuiteChronoTextV1(t.seconds)}</b> · anneau {Math.min(t.next + 1, t.rings)}/{t.rings} · or {islesSuiteChronoTextV1(t.or)} · argent {islesSuiteChronoTextV1(t.argent)} · bronze {islesSuiteChronoTextV1(t.bronze)}</p> : null}
    </div>
    {hud.radial ? <Radial radial={hud.radial} /> : null}
  </>;
}

/** The « Bible » sub-panel of the suite: lairs, Mara's market, trials, island missions, settings. */
export default function IslesBibleSuitePanel({view, quality, paused, onCommand, onClose}: {view: IslesBibleSuitePanelViewV1; quality: IslesSuiteQualityV1; paused: boolean;
  onCommand: (command: IslesBibleSuiteCommandV1) => void; onClose: () => void}) {
  const [tab, setTab] = useState<Tab>("repaires");
  const [capture, setCapture] = useState<string | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  useEffect(() => {
    if (!capture) return;
    const onKey = (event: KeyboardEvent) => { event.preventDefault(); event.stopPropagation(); if (event.code !== "Escape") onCommand({type: "rebind", action: capture, code: event.code}); setCapture(null); };
    window.addEventListener("keydown", onKey, {capture: true});
    return () => window.removeEventListener("keydown", onKey, {capture: true});
  }, [capture, onCommand]);
  const m = view.materials, s = view.settings, a = s.accessibility;
  return <section className={styles.panel} aria-label="Bible de la chasse" data-isles-suite-panel={tab}>
    <header><h3>Bible de la chasse</h3><button type="button" onClick={onClose} aria-label="Fermer">×</button></header>
    <nav role="tablist">{TABS.map(item => <button type="button" role="tab" key={item.id} aria-selected={tab === item.id} data-isles-suite-tab={item.id} onClick={() => setTab(item.id)}>{item.label}</button>)}</nav>
    <p className={styles.materials} data-isles-suite-materials>Os {m.bone} · cuir {m.leather} · composants {m.components} · fragments {m.fragments}</p>
    {tab === "repaires" ? <div role="tabpanel">
      {view.lair ? <>
        <p><b>{view.lair.name}</b> · niveau {view.lair.level ?? "—"}</p>
        {view.lair.labels.length ? <ul>{view.lair.labels.map(label => <li key={label}>{label}</li>)}</ul> : <p>Aucun service pour l’instant.</p>}
        <div className={styles.row}>{(["heal", "recharge"] as const).map(service => <button type="button" key={service} disabled={paused || !view.lair!.services.includes(service)}
          data-isles-suite-service={service} onClick={() => onCommand({type: "lairService", service})}>{SERVICES[service]}</button>)}</div>
        {view.lair.upgrade.label ? <p>Amélioration : {view.lair.upgrade.label} · coût {view.lair.upgrade.cost}</p> : <p>{view.lair.upgrade.reason}</p>}
        {view.lair.upgrade.label ? <div className={styles.row}><button type="button" disabled={paused || !view.lair.upgrade.ok} data-isles-suite-upgrade onClick={() => onCommand({type: "lairUpgrade"})}>Améliorer</button>
          {view.lair.upgrade.ok ? null : <small>{view.lair.upgrade.reason}</small>}</div> : null}
      </> : <p>Rejoignez un repaire découvert pour ses services et ses améliorations.</p>}
      {view.travel.length ? <><h4>Voies notées</h4><div className={styles.row}>{view.travel.map(point => <button type="button" key={point.id} disabled={paused} data-isles-suite-travel={point.id}
        onClick={() => onCommand({type: "travel", point: point.id})}>{point.name}</button>)}</div></> : null}
    </div> : null}
    {tab === "marche" ? <div role="tabpanel">
      {!view.market.open ? <p>Le marché noir de Mara n’est pas ouvert.</p> : !view.market.atStall ? <p>Mara ne traite qu’à son étal, sur la place de Grayhaven.</p> : <>
        <p>Choisissez les trophées à donner ({picked.length} choisi(s)). Les trophées exceptionnels (boss, légendaires, reliques) ne s’échangent jamais.</p>
        <ul className={styles.picker}>{view.market.tradeable.map(trophy => <li key={trophy.id}><label><input type="checkbox" checked={picked.includes(trophy.id)} data-isles-suite-trophy={trophy.id}
          onChange={event => setPicked(list => event.target.checked ? [...list, trophy.id] : list.filter(id => id !== trophy.id))} /> {trophy.label}</label></li>)}</ul>
        {view.market.tradeable.length ? null : <p>Aucun trophée ordinaire à échanger.</p>}
        <ul>{view.market.offers.map(offer => <li key={offer.id}><button type="button" disabled={paused || !offer.available || picked.length !== offer.price} data-isles-suite-offer={offer.id}
          onClick={() => { onCommand({type: "market", offer: offer.id, trophies: picked}); setPicked([]); }}>{offer.label} · {offer.price} trophée(s)</button>
          {offer.reason ? <small> {offer.reason}</small> : picked.length !== offer.price ? <small> choisir {offer.price} trophée(s)</small> : null}</li>)}</ul>
      </>}
    </div> : null}
    {tab === "epreuves" ? <div role="tabpanel"><ul>{view.trials.map(trial => <li key={trial.id} data-isles-suite-trial-row={trial.id} data-unlocked={trial.unlocked ? "1" : "0"}>
      <b>{trial.label}</b> · {trial.island}{trial.unlocked ? (trial.inWindow ? "" : " · hors de sa fenêtre") : " · verrouillée"}
      <br /><small>{trial.brief}</small>
      <br /><small>or {islesSuiteChronoTextV1(trial.times.or)} · argent {islesSuiteChronoTextV1(trial.times.argent)} · bronze {islesSuiteChronoTextV1(trial.times.bronze)}
        {trial.best !== null ? " · record " + islesSuiteChronoTextV1(trial.best) : ""}{trial.medals.length ? " · médailles : " + trial.medals.map(medal => MEDALS[medal] ?? medal).join(", ") : ""}</small>
    </li>)}</ul><small>G au premier anneau pour commencer une épreuve ouverte.</small></div> : null}
    {tab === "missions" ? <div role="tabpanel">
      <p>{view.missions.island ? "Île : " + view.missions.island : "En mer : aucune mission ici."}{view.missions.active ? " · en cours : " + view.missions.active : ""}</p>
      <ul>{view.missions.list.map(item => <li key={item.id} data-isles-suite-mission={item.id}><b>{item.title}</b> · {item.giver}{item.done ? " · accomplie" : ""}<br /><small>{item.brief}</small>
        {!item.done ? <div className={styles.row}><button type="button" disabled={paused || !item.available} onClick={() => onCommand({type: "mission", id: item.id})}>Accepter</button></div> : null}</li>)}</ul>
      {view.missions.bounties.length ? <><h4>Primes</h4><ul>{view.missions.bounties.map(text => <li key={text}>{text}</li>)}</ul></> : null}
    </div> : null}
    {tab === "reglages" ? <div role="tabpanel" className={styles.settings}>
      <h4>Difficulté</h4>
      {s.rules.map(rule => <label key={rule.id}><input type="radio" name="isles-suite-difficulty" checked={s.difficulty === rule.id} disabled={paused || s.locked || rule.id === "hardcore"}
        onChange={() => onCommand({type: "difficulty", id: rule.id})} /> <b>{rule.label}</b> <small>{rule.text}</small></label>)}
      {s.locked ? <small>Hardcore est fixé à la création de la partie.</small> : <small>Hardcore se choisit seulement en créant une nouvelle partie.</small>}
      <h4>Difficulté de l’IA</h4>
      <div data-isles-ai-difficulty={s.ai.preset}>
        {s.ai.presets.map(preset => <label key={preset.id}><input type="radio" name="isles-ai-preset" checked={s.ai.preset === preset.id} data-isles-ai-preset={preset.id}
          onChange={() => onCommand({type: "aiDifficulty", preset: preset.id})} /> <b>{preset.label}</b> <small>{preset.text}</small></label>)}
        {s.ai.preset === "personnalise" ? <small data-isles-ai-custom>{s.ai.presetLabel} : curseurs réglés à la main.</small> : null}
        {s.ai.sliders.map(slider => <label key={slider.id}>{slider.label} · ×{slider.value.toFixed(2)}
          <input type="range" min={slider.min} max={slider.max} step={slider.step} value={slider.value} data-isles-ai-slider={slider.id}
            onChange={event => onCommand({type: "aiDifficulty", slider: {id: slider.id, value: Number(event.target.value)}})} /></label>)}
        <small>Au-dessus de ×1, le temps de réaction rallonge : l’IA réagit plus tard.</small>
      </div>
      <h4>Accessibilité</h4>
      <label><input type="checkbox" checked={a.subtitles} onChange={event => onCommand({type: "accessibility", patch: {subtitles: event.target.checked}})} /> Sous-titres</label>
      <label>Taille du texte <select value={a.textSize} onChange={event => onCommand({type: "accessibility", patch: {textSize: event.target.value as IslesTextSizeV1}})}>
        {TEXT_SIZES.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
      <label>Couleurs (vision thermique, marqueurs) <select value={a.colorMode} onChange={event => onCommand({type: "accessibility", patch: {colorMode: event.target.value as IslesColorModeV1}})}>
        {COLOR_MODES.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
      {(["shake", "flashes", "blur"] as const).map(effect => <label key={effect}>{({shake: "Secousses", flashes: "Flashs", blur: "Flou"})[effect]} {Math.round(a.effects[effect] * 100)} %
        <input type="range" min={0} max={1} step={0.25} value={a.effects[effect]} onChange={event => onCommand({type: "accessibility", patch: {effects: {...a.effects, [effect]: Number(event.target.value)}}})} /></label>)}
      <label><input type="checkbox" checked={a.strongOutlines} onChange={event => onCommand({type: "accessibility", patch: {strongOutlines: event.target.checked}})} /> Contours renforcés</label>
      <label><input type="checkbox" checked={a.longWindowsSolo} onChange={event => onCommand({type: "accessibility", patch: {longWindowsSolo: event.target.checked}})} /> Fenêtres de temps allongées (solo)</label>
      <h4>Accueil</h4>
      <label><input type="checkbox" checked={s.onboarding.guidedHunt} onChange={event => onCommand({type: "onboarding", patch: {guidedHunt: event.target.checked}})} /> Première chasse guidée</label>
      <label><input type="checkbox" checked={s.onboarding.tips} onChange={event => onCommand({type: "onboarding", patch: {tips: event.target.checked}})} /> Conseils contextuels</label>
      <h4>Qualité graphique</h4>
      <select value={quality} onChange={event => onCommand({type: "quality", quality: event.target.value as IslesSuiteQualityV1})} data-isles-suite-quality>
        <option value="low">Basse (décor de nuit coupé)</option><option value="medium">Moyenne (réduit)</option><option value="high">Haute (complet)</option></select>
      <h4>Touches (clavier · manette)</h4>
      <table className={styles.bindings}><tbody>{s.bindings.map(row => <tr key={row.id}><td>{row.label}</td>
        <td><button type="button" data-isles-suite-rebind={row.id} onClick={() => setCapture(row.id)}>{capture === row.id ? "Appuyez sur une touche…" : row.keys || "—"}</button></td><td>{row.pad || "—"}</td></tr>)}</tbody></table>
      <small>Manette : LB maintenu + bouton pour le combat ; menu radial (LB + Select) : {s.radial.join(", ")}.</small>
      <div className={styles.row}><button type="button" onClick={() => onCommand({type: "resetBindings"})}>Touches par défaut</button></div>
    </div> : null}
  </section>;
}
