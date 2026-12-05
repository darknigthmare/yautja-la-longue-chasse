"use client";

import { useEffect, useRef, useState } from "react";
import { DEFAULT_WAR_RULES_V6 } from "./systems/clanWarBibleV6";
import { CLAN_WAR_COMBAT_ART_V235, CLAN_WAR_FAUNA_ART_V239, CLAN_WAR_TRAVELER_ART_V242, CLAN_WAR_CASUALTY_ART_V243, clanWarTravelerFrameV242, clanWarFaunaFrameV239, resolveCombatArtV235, combatFrameV235, type CombatMotionV235 } from "./systems/clanWarCombatArtV235";
import { CLAN_WAR_DIRECTIONAL_ART_V236, CLAN_WAR_DIRECTIONAL_MOTION_V244 } from "./systems/clanWarDirectionalArtV236";
import { combatShotSemanticV237 } from "./systems/clanWarCombatPresentationV237";
import { gallerySequencePresentationV239 } from "./systems/clanWarArtGalleryPresentationV239";
import styles from "./ClanWarArtGalleryV235.module.css";

const art = CLAN_WAR_COMBAT_ART_V235;
const directional = CLAN_WAR_DIRECTIONAL_ART_V236;
const directionalMotions = CLAN_WAR_DIRECTIONAL_MOTION_V244;
const angleRoles = [...new Set(directional.map(entry => entry.unitId))];
const unitIds = [...new Set(art.entries.map(entry => entry.unitId))].sort();
const animated = new Set(art.entries.filter(entry => entry.frames.length > 1).map(entry => entry.unitId));
const unitFrameCount = new Set([...art.entries.flatMap(entry => entry.frames.map(frame => frame.src)), ...directional.flatMap(entry => entry.frames.map(frame => frame.src)), ...directionalMotions.flatMap(entry => entry.frames.map(frame => frame.src))]).size;
const effectFrameCount = art.effects.reduce((sum, effect) => sum + effect.frames.length, 0);
const faunaFrameCount = new Set(CLAN_WAR_FAUNA_ART_V239.flatMap(entry => entry.frames.map(frame => frame.src))).size;
const labels: Record<CombatMotionV235, string> = { idle: "Garde", walk: "Marche", attack: "Attaque", carry: "Portage", stabilize: "Stabilisation", work: "Travail" };
const convoyLabels: Record<string, string> = { "polar-watch": "Veiller sur le passage", "ice-probe": "Sonder la glace", "ice-brace": "Fixer le support", "carry-patient": "Porter le blessé", "cargo-haul": "Tirer la charge" };
const convoyActions = [...new Map(art.entries.filter(entry => entry.provenance === "generated-v243" || entry.unitId === "W3-U19" && entry.actionSemantic === "cargo-haul").map(entry => [`${entry.unitId}:${entry.facing}:${entry.actionSemantic}`, entry])).keys()].map(key => art.entries.find(entry => `${entry.unitId}:${entry.facing}:${entry.actionSemantic}` === key)!);
const weaponActionsV244 = art.entries.filter(entry => entry.provenance === "generated-v244" && entry.motion === "attack");
const weaponActionLabelsV244: Record<string, string> = { "spear-thrust": "Frapper au combistick", "ranged-shot": "Tirer au speargun", "net-launch": "Lancer le filet", "wrist-slash": "Frapper avec les lames de poignet" };

export default function ClanWarArtGalleryV235() {
  const gallery = useRef<HTMLElement>(null);
  const [visibleUnits, setVisibleUnits] = useState<ReadonlySet<string>>(() => new Set());
  const [tab, setTab] = useState<"units" | "directions" | "weapons" | "effects" | "terrain" | "fauna" | "travelers" | "convoy" | "coverage">("units");
  const [motion, setMotion] = useState<CombatMotionV235>("walk");
  const [paused, setPaused] = useState(false), [time, setTime] = useState(0);
  const [query, setQuery] = useState(""), [background, setBackground] = useState<"dark" | "light">("dark");
  useEffect(() => {
    if (tab !== "units") return;
    const observer = new IntersectionObserver(changes => {
      setVisibleUnits(previous => {
        const next = new Set(previous); let changed = false;
        for (const change of changes) {
          const id = (change.target as HTMLElement).dataset.visualUnit;
          if (!id || next.has(id) === change.isIntersecting) continue;
          changed = true; if (change.isIntersecting) next.add(id); else next.delete(id);
        }
        return changed ? next : previous;
      });
    }, { rootMargin: "160px" });
    gallery.current?.querySelectorAll("[data-visual-unit]").forEach(card => observer.observe(card));
    return () => observer.disconnect();
  }, [tab, query]);
  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0, last = 0;
    const tick = (stamp: number) => {
      if (!document.hidden && stamp - last > 80) { setTime(stamp / 1000); last = stamp; }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick); return () => cancelAnimationFrame(frame);
  }, [paused]);
  const name = (id: string) => DEFAULT_WAR_RULES_V6.units.find(unit => unit.id === id)?.name ?? id;
  const match = (text: string) => text.toLocaleLowerCase("fr").includes(query.toLocaleLowerCase("fr"));
  return <main ref={gallery} className={styles.page} data-background={background}>
    <header className={styles.header}><div><span>YAUTJA · LA LONGUE CHASSE</span><h1>Atelier du clan</h1><p>Unités, effets et décors indépendants des deux champs de bataille.</p></div><a href="/clan-war/rts">Entrer sur le terrain</a></header>
    <div className={styles.counts}><div><b>{unitIds.length}</b><span>rôles · {animated.size} animés</span></div><div><b>{unitFrameCount}</b><span>poses · {directional.length} vues RTS fixes · {directionalMotions.reduce((sum, entry) => sum + entry.frames.length, 0)} poses de marche RTS</span></div><div><b>{art.effects.length}</b><span>effets · {effectFrameCount} images</span></div><div><b>{art.terrain.length}</b><span>décors · {faunaFrameCount} poses de faune · {new Set(CLAN_WAR_TRAVELER_ART_V242.flatMap(item=>item.frames.map(frame=>frame.src))).size} poses de voyageurs · {CLAN_WAR_CASUALTY_ART_V243.length} états du blessé</span></div></div>
    <div className={styles.toolbar}><nav aria-label="Familles de sprites">{([['units','Unités'],['directions','Vues RTS'],['weapons','Gestes des armes'],['effects','Effets'],['terrain','Terrain & décors'],['fauna','Faune'],['travelers','Voyageurs'],['convoy','Gestes du convoi'],['coverage','Couverture']] as const).map(([id,label])=><button type="button" key={id} aria-pressed={tab===id} onClick={()=>setTab(id)}>{label}</button>)}</nav>
      <label className={styles.search}><span>Rechercher</span><input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Nom ou identifiant"/></label>
      <button type="button" onClick={()=>setPaused(!paused)} aria-pressed={paused}>{paused?'Animer':'Figer les poses'}</button><button type="button" onClick={()=>setBackground(background==='dark'?'light':'dark')}>Fond {background==='dark'?'clair':'sombre'}</button>
    </div>
    {tab==='units'&&<><div className={styles.motions}><span>Mouvement demandé</span>{(['idle','walk','attack','carry','stabilize','work'] as const).map(value=><button key={value} type="button" aria-pressed={motion===value} onClick={()=>{setMotion(value);setTime(0);}}>{labels[value]}</button>)}</div>
      <p className={styles.note}>Chaque orientation conserve son équipement. Lorsqu’une action manque, le personnage garde une pose disponible ; l’étiquette indique ce qui est réellement affiché. La fidélité visuelle reste à valider.</p>
      <section className={styles.grid} aria-label="Rôles du clan">{unitIds.filter(id=>match(`${id} ${name(id)}`)).map(id=><article key={id} data-visual-unit={id} className={styles.card}><header><span>{id}</span><h2>{name(id)}</h2><small>{animated.has(id)?'Séquences disponibles':'Deux poses fixes'}</small></header>
        <div className={styles.directions}>{(['left','right'] as const).map(facing=>{
          const entry=resolveCombatArtV235(id,facing,motion,motion==='attack'?combatShotSemanticV237(id):undefined)!;
          const cycle=entry.frames.length/Math.max(1,entry.fps), elapsed=entry.motion==='attack'||entry.motion==='stabilize'?time%Math.max(1,cycle+.6):time;
          const frame=combatFrameV235(entry,elapsed);
          const presentation=gallerySequencePresentationV239(entry), placement=presentation.frames[entry.frames.indexOf(frame)];
          return <div key={facing}><div className={styles.spriteStage}><svg viewBox={presentation.viewBox} role="img" aria-label={`${name(id)}, vers la ${facing==='left'?'gauche':'droite'}`}>
            {visibleUnits.has(id) && <image href={frame.src} x={placement.x} y={placement.y} width={placement.width} height={placement.height}/>}
          </svg></div><span>{facing==='left'?'Gauche':'Droite'} · {entry.frames.length===1?'Pose fixe':labels[entry.motion]}{entry.motion!==motion?' (pose d’attente)':''}</span><a href={frame.src} download>PNG affiché</a></div>;
        })}</div>
        <details><summary>Toutes les poses de ce rôle</summary><div className={styles.downloads}>{art.entries.filter(entry=>entry.unitId===id).flatMap(entry=>entry.frames.map((frame,index)=><a key={`${frame.src}:${entry.motion}:${index}:${entry.provenance}`} href={frame.src} download>{entry.facing==='left'?'G':'D'} · {labels[entry.motion]} {index+1}{entry.actionSemantic ? ` · ${entry.actionSemantic}` : ""}<small>{entry.provenance==='authored-static-native'?'Source existante':entry.provenance?.includes('234')?'Génération V234':entry.provenance?.includes('244')?'Génération V244':entry.provenance?.includes('243')?'Génération V243':entry.provenance?.includes('242')?'Génération V242':entry.provenance?.includes('241')?'Génération V241':entry.provenance?.includes('240')?'Génération V240':entry.provenance?.includes('239')?'Génération V239':entry.provenance?.includes('238')?'Génération V238':entry.provenance?.includes('237')?'Génération V237':entry.provenance?.includes('236')?'Génération V236':'Génération V235'}</small></a>))}</div></details>
      </article>)}</section></>}
    {tab === 'weapons' && <>
      <p className={styles.note}>Préparation, geste et retour de garde du combistick, du speargun, du lance-filet et des lames de poignet. Les deux profils conservent les mêmes mains et le même équipement. Le lancer de filet est une action propre ; il ne remplace pas un tir ordinaire.</p>
      <section className={styles.grid} aria-label="Gestes des armes">{weaponActionsV244.filter(entry => match(`${entry.unitId} ${name(entry.unitId)} ${weaponActionLabelsV244[entry.actionSemantic ?? '']}`)).map(entry => {
        const semantic = entry.actionSemantic ?? '';
        const age = time % (entry.frames.length / Math.max(1, entry.fps) + .6);
        const frame = combatFrameV235(entry, age), presentation = gallerySequencePresentationV239(entry);
        const placement = presentation.frames[entry.frames.indexOf(frame)];
        return <article className={styles.card} key={`${entry.unitId}:${entry.facing}:${semantic}`}>
          <header><span>{entry.unitId} · {entry.facing === 'left' ? 'GAUCHE' : 'DROITE'}</span><h2>{weaponActionLabelsV244[semantic] ?? semantic}</h2><small>{entry.frames.length} poses · {name(entry.unitId)}</small></header>
          <div className={styles.terrainStage}><svg viewBox={presentation.viewBox} role="img" aria-label={`${weaponActionLabelsV244[semantic]} vers la ${entry.facing === 'left' ? 'gauche' : 'droite'}`}>
            <image href={frame.src} x={placement.x} y={placement.y} width={placement.width} height={placement.height}/>
          </svg></div>
          <div className={styles.downloads}>{entry.frames.map((pose, index) => <a href={pose.src} key={pose.src} download>Pose {index + 1}</a>)}</div>
        </article>;
      })}</section>
    </>}
    {tab==='directions'&&<><p className={styles.note}>{directional.length} vues fixes sous huit angles pour {angleRoles.length} rôles. Ces rotations sont des poses d’attente et ne sont pas comptées comme des cycles animés.</p><section className={styles.angleGrid}>{angleRoles.filter(id=>match(`${id} ${name(id)}`)).map(id=><article key={id} className={styles.card}><header><span>{id} · RTS 2,5D</span><h2>{name(id)}</h2><small>Huit orientations dessinées · aucune image retournée automatiquement</small></header><div className={styles.angleViews}>{directional.filter(entry=>entry.unitId===id).map(entry=>{const frame=entry.frames[0];return <figure key={entry.direction}><div className={styles.spriteStage}><img src={frame.src} width={frame.width} height={frame.height} alt={`${name(id)}, orientation ${entry.direction}`} loading="lazy"/></div><figcaption>{entry.direction}<a href={frame.src} download>PNG indépendant</a></figcaption></figure>;})}</div></article>)}</section></>}
    {tab === 'directions' && <>
      <h2>Cycles de marche RTS</h2>
      <p className={styles.note}>Chaque orientation ci-dessous possède quatre phases de marche. Les personnages avancent dans la direction affichée en conservant la lance ou le canon sur leur côté anatomique. Les orientations encore absentes gardent leurs poses disponibles.</p>
      <section className={styles.grid} aria-label="Cycles de marche RTS">{directionalMotions.filter(entry => match(`${entry.unitId} ${name(entry.unitId)} ${entry.direction}`)).map(entry => {
        const frame = entry.frames[Math.floor(time * entry.fps) % entry.frames.length];
        const presentation = gallerySequencePresentationV239(entry), placement = presentation.frames[entry.frames.indexOf(frame)];
        return <article className={styles.card} key={`${entry.unitId}:${entry.direction}`}>
          <header><span>{entry.unitId} · {entry.direction}</span><h2>{name(entry.unitId)}</h2><small>Marche RTS · {entry.frames.length} poses</small></header>
          <div className={styles.terrainStage}><svg viewBox={presentation.viewBox} role="img" aria-label={`${name(entry.unitId)}, marche ${entry.direction}`}>
            <image href={frame.src} x={placement.x} y={placement.y} width={placement.width} height={placement.height}/>
          </svg></div>
          <div className={styles.downloads}>{entry.frames.map((pose, index) => <a href={pose.src} key={pose.src} download>Pose {index + 1}</a>)}</div>
        </article>;
      })}</section>
    </>}
    {tab === 'coverage' && <>
      <p className={styles.note}>Disponibilité réellement utilisée en jeu. Une pose fixe de repli ne valide pas un cycle de garde, et une inspection d’outil ne valide pas une animation d’attaque. Le portage, le soin, la traction et le travail d’artisan sont suivis séparément des attaques. Le blessé escorté possède des états fixes au sol et porté ; les transitions de blessure et les animations de chute restent à produire.</p>
      <div className={styles.coverage}><table><caption>Animations et angles disponibles par rôle</caption>
        <thead><tr><th>Rôle</th><th>Garde G</th><th>Garde D</th><th>Marche G</th><th>Marche D</th><th>Attaque G</th><th>Attaque D</th><th>Soutien G</th><th>Soutien D</th><th>Vues RTS</th></tr></thead>
        <tbody>{unitIds.filter(id => match(`${id} ${name(id)}`)).map(id => <tr key={id}>
          <th>{id}<span>{name(id)}</span></th>
          {(['idle', 'walk', 'attack'] as const).flatMap(action => (['left', 'right'] as const).map(facing => {
            const entry = resolveCombatArtV235(id, facing, action, action === 'attack' ? combatShotSemanticV237(id) : undefined);
            const available = entry?.motion === action && entry.frames.length > 1;
            return <td key={`${action}-${facing}`} data-ready={available}>{available ? `${entry.frames.length} images` : 'À produire'}</td>;
          }))}
          {(['left', 'right'] as const).map(facing => {
            const actions = art.entries.filter(entry => entry.unitId === id && entry.facing === facing && ['carry', 'stabilize', 'work'].includes(entry.motion) && entry.frames.length > 1);
            return <td key={`support-${facing}`} data-ready={actions.length > 0}>{actions.length ? actions.map(entry => `${labels[entry.motion]} · ${entry.frames.length} images`).join(' ; ') : ['W3-U01', 'W3-U05', 'W3-U16', 'W3-U17', 'W3-U18', 'W3-U19', 'W3-U20'].includes(id) ? 'À produire' : 'Sans objet'}</td>;
          })}
          <td data-ready={angleRoles.includes(id)}>{directionalMotions.some(entry => entry.unitId === id) ? `${directionalMotions.filter(entry => entry.unitId === id).length} marches RTS · 8 angles fixes` : angleRoles.includes(id) ? '8 angles fixes' : '2 profils latéraux'}</td>
        </tr>)}</tbody>
      </table></div>
    </>}
    {tab==='effects'&&<><p className={styles.note}>Aperçu en boucle pour examiner les images. Dans les batailles, les impacts, tirs et soins suivent les événements réels.</p><section className={styles.grid}>{art.effects.filter(effect=>match(effect.id)).map(effect=>{
      const frame=effect.frames[Math.floor(time*effect.fps)%effect.frames.length];
      return <article className={styles.card} key={effect.id}><header><span>VFX · {effect.frames.length} IMAGES</span><h2>{effect.id}</h2></header><div className={styles.effectStage}><img src={frame.src} width={frame.width} height={frame.height} alt={effect.id}/></div><div className={styles.downloads}>{effect.frames.map((image,index)=><a key={image.src} href={image.src} download>Image {index+1}</a>)}</div></article>;
    })}</section></>}
    {tab==='fauna'&&<><p className={styles.note}>Proie de sous-bois créée pour la traversée déclenchée par le bruit. Cette adaptation originale ne revendique pas l’identité d’une espèce canonique. Les profils gauche et droit proviennent de sources distinctes ; le mandat utilise le sens de sa trajectoire réelle.</p><section className={styles.grid}>{CLAN_WAR_FAUNA_ART_V239.filter(item=>match(`${item.id} ${item.label??"Proie de sous-bois"}`)).map(item=>{
      const frame=clanWarFaunaFrameV239(item,time), presentation=gallerySequencePresentationV239(item), placement=presentation.frames[item.frames.indexOf(frame)];
      return <article key={`${item.id}-${item.facing}`} className={styles.card}><header><span>FAUNE · {item.frames.length} IMAGES</span><h2>{item.label??"Proie de sous-bois"}</h2><small>Marche vers la {item.facing==="left"?"gauche":"droite"}</small></header><div className={styles.terrainStage}><svg viewBox={presentation.viewBox} role="img" aria-label={`Proie de sous-bois, ${item.facing==="left"?"gauche":"droite"}`}><image href={frame.src} x={placement.x} y={placement.y} width={placement.width} height={placement.height}/></svg></div><div className={styles.downloads}>{item.frames.map((pose,index)=><a key={pose.src} href={pose.src} download>PNG indépendant {index+1}</a>)}</div></article>;
    })}</section></>}
    {tab === "travelers" && <>
      <p className={styles.note}>Deux adultes humains originaux suivent leur propre trajet. Ces silhouettes civiles restent distinctes des rôles de combat et du recrutement. Les mains sont vides ; en jeu, la marche suit le déplacement effectif et une attente conserve une pose fixe.</p>
      <section className={styles.grid} aria-label="Voyageurs autonomes">{CLAN_WAR_TRAVELER_ART_V242.filter(item => match(`${item.id} ${item.label}`)).map(item => {
        const frame = clanWarTravelerFrameV242(item, time), presentation = gallerySequencePresentationV239(item);
        const placement = presentation.frames[item.frames.indexOf(frame)];
        return <article key={`${item.id}-${item.facing}`} className={styles.card}>
          <header><span>VOYAGEUR · {item.frames.length} IMAGES</span><h2>{item.label}</h2><small>Marche vers la {item.facing === "left" ? "gauche" : "droite"} · création du projet</small></header>
          <div className={styles.terrainStage}><svg viewBox={presentation.viewBox} role="img" aria-label={`${item.label}, vers la ${item.facing === "left" ? "gauche" : "droite"}`}>
            <image href={frame.src} x={placement.x} y={placement.y} width={placement.width} height={placement.height}/>
          </svg></div>
          <div className={styles.downloads}>{item.frames.map((pose, index) => <a key={pose.src} href={pose.src} download>PNG indépendant {index + 1}</a>)}</div>
        </article>;
      })}</section>
    </>}
    {tab === "convoy" && <>
      <p className={styles.note}>Le guide sonde la glace avec son arme existante, le porteur fixe le support puis tire l’unique charge. Le blessé U19 conserve sa propre silhouette : un seul U17 le porte, et son état au sol est distinct. Les séquences ci-dessous tournent pour examen ; sur le terrain, elles suivent le travail et le déplacement réels.</p>
      <section className={styles.grid} aria-label="Gestes du convoi">{convoyActions.filter(entry => match(`${entry.unitId} ${name(entry.unitId)} ${convoyLabels[entry.actionSemantic ?? ""]}`)).map(entry => {
        const frame = combatFrameV235(entry, time), semantic = entry.actionSemantic ?? "";
        const patient = semantic === "carry-patient" ? CLAN_WAR_CASUALTY_ART_V243.find(item => item.unitId === "W3-U19" && item.facing === entry.facing && item.state === "carried") : undefined;
        const scale = 100 / entry.referenceBodyHeight, patientScale = patient ? 100 / patient.referenceBodyHeight : 0;
        const placements = entry.frames.map(pose => {
          const x = -pose.pivot[0] * scale, y = -pose.pivot[1] * scale;
          const px = patient && pose.passengerAnchor && patient.supportAnchor ? x + pose.passengerAnchor[0] * scale - patient.supportAnchor[0] * patientScale : 0;
          const py = patient && pose.passengerAnchor && patient.supportAnchor ? y + pose.passengerAnchor[1] * scale - patient.supportAnchor[1] * patientScale : 0;
          return { x, y, width: pose.width * scale, height: pose.height * scale, px, py };
        });
        const at = placements[entry.frames.indexOf(frame)];
        const minX = Math.min(...placements.map(pose => Math.min(pose.x, patient ? pose.px : pose.x))) - 7;
        const minY = Math.min(...placements.map(pose => Math.min(pose.y, patient ? pose.py : pose.y))) - 7;
        const maxX = Math.max(...placements.map(pose => Math.max(pose.x + pose.width, patient ? pose.px + patient.frame.width * patientScale : 0))) + 7;
        const maxY = Math.max(...placements.map(pose => Math.max(pose.y + pose.height, patient ? pose.py + patient.frame.height * patientScale : 0))) + 7;
        return <article className={styles.card} key={`${entry.unitId}:${entry.facing}:${semantic}`}>
          <header><span>{entry.unitId} · {entry.facing === "left" ? "GAUCHE" : "DROITE"}</span><h2>{convoyLabels[semantic] ?? semantic}</h2><small>{entry.frames.length} poses · {name(entry.unitId)}</small></header>
          <div className={styles.terrainStage}><svg viewBox={`${minX} ${minY} ${maxX - minX} ${maxY - minY}`} role="img" aria-label={`${convoyLabels[semantic]} vers la ${entry.facing === "left" ? "gauche" : "droite"}`}>
            {patient && <image href={patient.frame.src} x={at.px} y={at.py} width={patient.frame.width * patientScale} height={patient.frame.height * patientScale}/>}
            <image href={frame.src} x={at.x} y={at.y} width={at.width} height={at.height}/>
          </svg></div>
          <div className={styles.downloads}>{entry.frames.map((pose, index) => <a href={pose.src} key={pose.src} download>Pose {index + 1}</a>)}{patient && <a href={patient.frame.src} download>Passager séparé</a>}</div>
        </article>;
      })}</section>
      <p className={styles.note}>États indépendants du même blessé. Ce sont quatre poses fixes ; aucune transition de blessure n’est comptée comme une animation.</p>
      <section className={styles.grid} aria-label="États du blessé escorté">{CLAN_WAR_CASUALTY_ART_V243.filter(item => match(`${item.unitId} blessé ${item.state === "ground" ? "au sol" : "porté"}`)).map(item => <article className={styles.card} key={`${item.facing}:${item.state}`}>
        <header><span>U19 · {item.facing === "left" ? "GAUCHE" : "DROITE"}</span><h2>{item.state === "ground" ? "Blessé au sol" : "Passager porté"}</h2><small>Même porteur de ravitaillement · pose fixe</small></header>
        <div className={styles.terrainStage}><svg viewBox={`0 0 ${item.frame.width} ${item.frame.height}`} role="img" aria-label={`U19 ${item.state === "ground" ? "au sol" : "porté"}`}><image href={item.frame.src} width={item.frame.width} height={item.frame.height}/></svg></div>
        <a className={styles.download} href={item.frame.src} download>PNG indépendant</a>
      </article>)}</section>
    </>}
    {tab==='terrain'&&<section className={styles.grid}>{art.terrain.filter(item=>match(`${item.id} ${item.label??""}`)).map(item=><article className={styles.card} key={item.id}><header><span>DÉCOR INDÉPENDANT</span><h2>{item.label??item.id}</h2></header><div className={styles.terrainStage}><img src={item.src} width={item.width} height={item.height} alt={item.label??item.id} loading="lazy"/></div><a className={styles.download} href={item.src} download>Télécharger le PNG</a></article>)}</section>}
    <footer>Les fichiers originaux, rectangles de découpe et contrôles de pixels sont conservés avec le projet. Aucun miroir automatique n’est utilisé pour créer l’autre orientation.</footer>
  </main>;
}
