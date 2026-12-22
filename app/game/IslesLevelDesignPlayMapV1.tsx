import {useEffect, useRef, type RefObject} from "react";
import type {IslesLevelDesignPlayMapPlanV1} from "./isles/islesLevelDesignPlayMapV1";
import styles from "./IslesLevelDesignPlayMapV1.module.css";

/** A glyph of the grid: a stroked path of the data on a 16 × 16 box. */
function Glyph({path}: {path: string}) {
  return <svg className={styles.glyph} viewBox="0 0 16 16" aria-hidden="true"><path d={path}/></svg>;
}

/**
 * Lot AM: the plan of the island under the hunter, beside the map of the archipelago (key M). Draws what
 * islesLevelDesignPlayMapV1 laid out: one glyph per known mark of the grid (perch, alarm, traversal, extraction), the
 * hunter, a legend and the nearest marks by name. `terrain` is the canvas of the map of the archipelago and `extent`
 * its size in metres: the part under the frame is copied behind the glyphs (coarse: the coast only). A mark outside the frame
 * (`hors`, ISLES-LOT-AQ) is drawn on the edge with a dashed outline and its distance. No game rule here.
 */
export function IslesLevelDesignPlayMapV1({plan, terrain, extent, open}: {plan: IslesLevelDesignPlayMapPlanV1;
  terrain?: RefObject<HTMLCanvasElement | null>; extent?: {x: number; z: number}; open: boolean}) {
  const ground = useRef<HTMLCanvasElement>(null);
  const {x, z, cote} = plan.cadre, extentX = extent?.x ?? 0, extentZ = extent?.z ?? 0, sol = plan.sol;
  useEffect(() => {
    const canvas = ground.current, source = terrain?.current, ctx = canvas?.getContext("2d");
    // ISLES-LOT-AS: a whole small land: its land and sea cells read in the world, the coast drawn where land meets sea.
    if (open && canvas && ctx && sol) {
      const n = sol.cellules, w = canvas.width / n, h = canvas.height / n, land = (i: number, j: number) => i >= 0 && j >= 0 && i < n && j < n && sol.masque[j * n + i] === "1";
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const coast = land(i, j) && (!land(i + 1, j) || !land(i - 1, j) || !land(i, j + 1) || !land(i, j - 1)) && i > 0 && j > 0 && i < n - 1 && j < n - 1;
        ctx.fillStyle = coast ? sol.couleurs.cote : land(i, j) ? sol.couleurs.terre : sol.couleurs.mer;
        ctx.fillRect(Math.floor(i * w), Math.floor(j * h), Math.ceil(w), Math.ceil(h));
      }
      return;
    }
    if (!open || !canvas || !ctx || !source || !source.width || !source.height || !extentX || !extentZ) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(source, x / extentX * source.width, z / extentZ * source.height, cote / extentX * source.width, cote / extentZ * source.height, 0, 0, canvas.width, canvas.height);
  }, [open, terrain, x, z, cote, extentX, extentZ, sol]);
  const at = (mark: {u: number; v: number}) => ({left: mark.u * 100 + "%", top: mark.v * 100 + "%"});
  return <aside className={styles.plan} data-isles-grille-carte={plan.island} aria-label={plan.titre}>
    <h3 className={styles.title}>{plan.titre}</h3>
    <div className={styles.frame} data-isles-grille-carte-frame data-isles-grille-cadre={[x, z, cote].map(value => Math.round(value * 10) / 10).join(",")}
      data-isles-grille-terre={plan.terre ? (sol ? "cote" : "cadre") : undefined}>
      <canvas ref={ground} className={styles.ground} width={96} height={96} aria-hidden="true"/>
      <svg className={styles.lines} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {plan.marques.map(mark => mark.ligne && <polyline key={mark.id} data-tone={mark.ton} points={mark.ligne.map(p => p.u * 100 + "," + p.v * 100).join(" ")}/>)}
      </svg>
      {plan.ancres.map((anchor, i) => <i key={i} className={styles.anchor} style={at(anchor)} aria-hidden="true"/>)}
      {plan.marques.map(mark => <span key={mark.id} className={styles.mark} data-isles-grille-marque={mark.rubrique} data-id={mark.id} data-tone={mark.ton} data-off={mark.actif ? undefined : ""}
        data-hors={mark.hors ? "" : undefined} data-cote={mark.hors ? (mark.u > 0.5 ? "est" : "ouest") : undefined}
        style={at(mark)} title={mark.label + (mark.etat ? " · " + mark.etat : "") + (mark.distance ? " · " + mark.distance : "")}><Glyph path={mark.glyphe}/>{mark.numero !== undefined && <b>{mark.numero}</b>}
        {mark.hors && mark.distance && <em>{mark.distance}</em>}</span>)}
      <span className={styles.hunter} data-isles-grille-chasseur data-out={plan.chasseur.dedans ? undefined : ""} style={at(plan.chasseur)} title={plan.chasseur.label}/>
    </div>
    {plan.vide ? <p className={styles.empty}>{plan.vide}</p> : <>
      <ul className={styles.legend} data-isles-grille-legende>
        {plan.legende.map(line => <li key={line.rubrique} data-tone={line.ton}><Glyph path={line.glyphe}/><span>{line.label}</span><em>{line.nombre}</em></li>)}
      </ul>
      <ol className={styles.near} data-isles-grille-proches>
        {plan.proches.map(line => <li key={line.id} data-tone={line.ton}><b>{line.numero}</b><span>{line.texte}</span></li>)}
      </ol>
    </>}
  </aside>;
}
