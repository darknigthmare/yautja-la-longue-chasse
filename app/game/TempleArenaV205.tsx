"use client";
import styles from "./TempleArenaV205.module.css";

/**
 * V205 — R2-M017 : scène jouée des duels qualifiants du Temple (remplace la lecture « grille de cases »).
 * Pure présentation : positions et états viennent du moteur du rite (bloodedTempleV174), sans logique propre.
 * Acteurs : le chasseur, le pisteur (Saar, aîné observateur
 * de la cohorte selon la bible, pas un pair du chasseur), le garde (Vek), le Kainde Amedha. Les attaques sont annoncées
 * par la posture (charge : ramassé, lueur ; balayage : queue levée), comme dans la fiche de la bible.
 * Les sprites du rite sont référencés dans docs/art/v205-prompts-temple.md.
 */
export interface TempleActorV205 { readonly role: "joueur" | "pisteur" | "garde"; readonly column: number; readonly lane: number; readonly name?: string; readonly pose?: "idle" | "avancer" | "appui" | "frappe" }
export interface TempleArenaV205Props {
  readonly roomName: string;
  readonly player: { readonly column: number; readonly lane: number; readonly carriesWounded: boolean; readonly pose?: "idle" | "avancer" | "garde" | "esquive" | "frappe" | "porter-blessé" };
  readonly allies: readonly TempleActorV205[];
  readonly mechanism: { readonly column: number; readonly lane: number; readonly done: boolean };
  readonly passageLane: number;
  readonly threat: { readonly lane: number; readonly attack: "charge" | "sweep" | null; readonly impact?: boolean; readonly opening?: "telegraph" | "covered" | "supported"; readonly condition?: "touché" | "mort" } | null;
  readonly purge: boolean;
  readonly sealedPassage?: boolean;
  readonly woundedWaiting?: boolean;
  readonly reducedMotion?: boolean;
}

const X = (column: number) => 70 + column * 120;
const Y = (lane: number) => 190 + lane * 70;
const S = (lane: number) => (lane === 0 ? 0.88 : 1);

type PlayerPose = NonNullable<TempleArenaV205Props["player"]["pose"]>;
function Yautja({ role, pose = "idle" }: {
  role: TempleActorV205["role"]; pose?: PlayerPose | "appui" | "blessé-porté";
}) {
  const actor = role === "pisteur" ? "saar" : role === "garde" ? "vek" : "joueur";
  return <g className={styles.yautja}>
    <ellipse rx="22" ry="6" className={styles.shadow} />
    <image href={`/game/temple/v205/${actor}/${pose}.webp`} x="-38" y="-108" width="76" height="112" />
  </g>;
}

function Xeno({ attack, opening, condition, impact }: NonNullable<TempleArenaV205Props["threat"]>) {
  const pose = condition ?? (attack === "charge" ? "charge-annonce" : attack === "sweep" ? "balayage-annonce" : "idle");
  return <g className={styles.xeno} data-impact={impact ? "true" : undefined} data-attack={condition ? "none" : attack ?? "none"} data-opening={opening ?? "none"}>
    <ellipse rx="34" ry="7" className={styles.shadow} />
    <image className={styles.xenoBody} href={`/game/temple/v205/kainde-amedha/${pose}.webp`}
      x="-94" y="-118" width="188" height="126" />
    {opening === "supported" && <circle cx="-10" cy="-26" r="34" className={styles.opening} />}
  </g>;
}

export default function TempleArenaV205({ roomName, player, allies, mechanism, passageLane, threat, purge, sealedPassage = false, woundedWaiting = false, reducedMotion = false }: TempleArenaV205Props) {
  return <svg className={styles.arena} viewBox="0 0 760 300" role="img" aria-label={`Scène du Temple : ${roomName}`}
    data-temple-arena-v205={roomName} data-reduced-motion={reducedMotion ? "true" : "false"} data-purge={purge ? "true" : "false"}>
    <defs>
      <linearGradient id="t205wall" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#0b1210" /><stop offset="1" stopColor="#1d2a24" /></linearGradient>
      <radialGradient id="t205glow" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#ffb35c" stopOpacity=".55" /><stop offset="1" stopColor="#ffb35c" stopOpacity="0" /></radialGradient>
    </defs>
    <rect width="760" height="300" fill="url(#t205wall)" />
    {Array.from({ length: 7 }, (_, i) => <path key={i} d={`M${i * 120 + 10} 40 L${i * 120 + 10} 160`} className={styles.pillar} />)}
    <path d="M0 160 L760 160 L760 300 L0 300 Z" className={styles.floor} />
    <path d="M0 225 L760 225" className={styles.laneLine} />
    {/* Glyphes gravés dans le style du compte à rebours yautja (traits et points), pas d'alphabet humain. */}
    <g className={styles.glyphs}>{Array.from({ length: 12 }, (_, i) => <path key={i} transform={`translate(${30 + i * 62} 18)`}
      d={["M0 0 L0 16 M6 0 L6 8", "M0 8 L12 8 M6 0 L6 16", "M0 0 L12 16 M12 0 L0 16", "M0 16 L6 0 L12 16", "M0 0 L12 0 M0 8 L8 8 M0 16 L12 16", "M6 0 L6 16 M0 4 L12 12"][i % 6]} />)}</g>
    <image href="/game/temple/v205/decor/brasero.webp" x="15" y="95" width="56" height="65" />
    <g transform={`translate(${X(mechanism.column)} ${Y(mechanism.lane)}) scale(${S(mechanism.lane)})`} className={styles.mechanism} data-done={mechanism.done}>
      <image href="/game/temple/v205/decor/levier.webp" x="-34" y="-67" width="68" height="68" transform={mechanism.done ? "scale(-1 1)" : undefined} />
    </g>
    <g transform={`translate(${X(3)} ${Y(passageLane)})`}><image href={`/game/temple/v205/decor/${sealedPassage ? "cloison" : "passage"}.webp`} x="-42" y="-81" width="84" height="84" /></g>
    <g transform={`translate(${X(5)} 160)`} className={styles.sas}><image href="/game/temple/v205/decor/sas.webp" x="-65" y="-128" width="130" height="130" /><ellipse cx="0" cy="-60" rx="60" ry="70" fill="url(#t205glow)" /></g>
    {threat && <g className={styles.actor} style={{ transform: `translate(${X(4)}px, ${Y(threat.lane)}px) scale(${S(threat.lane)})` }}><Xeno {...threat} /></g>}
    {allies.map(ally => <g key={ally.role} className={styles.actor} data-temple-actor={ally.role}
      style={{ transform: `translate(${X(ally.column)}px, ${Y(ally.lane)}px) scale(${S(ally.lane)})` }}>
      <Yautja role={ally.role} pose={ally.pose} />{ally.name && <text y="16" className={styles.nameplate}>{ally.name}</text>}</g>)}
    {woundedWaiting && <g transform={`translate(${X(mechanism.column) + 24} ${Y(mechanism.lane)})`}>
      <Yautja role="pisteur" pose="blessé-porté" />
    </g>}
    <g className={styles.actor} data-temple-actor="joueur" style={{ transform: `translate(${X(player.column)}px, ${Y(player.lane)}px) scale(${S(player.lane)})` }}>
      <Yautja role="joueur" pose={player.carriesWounded ? "porter-blessé" : player.pose} /><text y="16" className={styles.nameplate}>Toi</text></g>
    {purge && <rect width="760" height="300" className={styles.purgeLight} />}
  </svg>;
}
