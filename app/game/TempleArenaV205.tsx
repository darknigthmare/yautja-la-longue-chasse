"use client";
import styles from "./TempleArenaV205.module.css";

/**
 * V205 — R2-M017 : scène jouée des duels qualifiants du Temple (remplace la lecture « grille de cases »).
 * Pure présentation : positions et états viennent du moteur du rite (bloodedTempleV174), sans logique propre.
 * Acteurs : le chasseur, le pisteur (Saar), le garde (Vek), le Kainde Amedha. Les attaques sont annoncées
 * par la posture (charge : ramassé, lueur ; balayage : queue levée), comme dans la fiche de la bible.
 * Silhouettes vectorielles en attendant les sprites Codex (docs/art/v205-prompts-temple.md).
 */
export interface TempleActorV205 { readonly role: "joueur" | "pisteur" | "garde"; readonly column: number; readonly lane: number; readonly name?: string }
export interface TempleArenaV205Props {
  readonly roomName: string;
  readonly player: { readonly column: number; readonly lane: number; readonly carriesWounded: boolean };
  readonly allies: readonly TempleActorV205[];
  readonly mechanism: { readonly column: number; readonly lane: number; readonly done: boolean };
  readonly passageLane: number;
  readonly threat: { readonly lane: number; readonly attack: "charge" | "sweep" | null; readonly opening?: "telegraph" | "covered" | "supported" } | null;
  readonly purge: boolean;
  readonly reducedMotion?: boolean;
}

const X = (column: number) => 70 + column * 120;
const Y = (lane: number) => 190 + lane * 70;
const S = (lane: number) => (lane === 0 ? 0.88 : 1);

function Yautja({ role, carrying }: { role: TempleActorV205["role"]; carrying?: boolean }) {
  const tone = role === "joueur" ? "#e4472f" : role === "pisteur" ? "#4cc6d8" : "#e0a83a";
  return <g className={styles.yautja}>
    <ellipse cx="0" cy="0" rx="22" ry="6" className={styles.shadow} />
    <path d="M-10 0 L-7 -34 L-13 -62 Q0 -74 13 -62 L7 -34 L10 0 Z" className={styles.body} />
    <path d="M-12 -62 Q0 -86 12 -62 Q8 -70 0 -71 Q-8 -70 -12 -62 Z" className={styles.mask} />
    <path d="M-11 -66 Q-20 -50 -18 -36 M11 -66 Q20 -50 18 -38 M-6 -70 Q-12 -48 -10 -40" className={styles.dreads} />
    <circle cx="-4" cy="-68" r="1.6" fill={tone} /><circle cx="2" cy="-70" r="1.6" fill={tone} /><circle cx="7" cy="-68" r="1.6" fill={tone} />
    <rect x="-14" y="-58" width="28" height="3" fill={tone} opacity=".8" />
    {carrying && <path d="M10 -50 Q28 -56 34 -44 L30 -36 Q20 -44 10 -42 Z" className={styles.wounded} />}
  </g>;
}

function Xeno({ attack, opening }: { attack: "charge" | "sweep" | null; opening?: string }) {
  // Le Kainde Amedha fait face au trio (vers la gauche).
  return <g className={styles.xeno} data-attack={attack ?? "none"} data-opening={opening ?? "none"} transform="scale(-1 1)">
    <ellipse cx="0" cy="0" rx="34" ry="7" className={styles.shadow} />
    <g className={styles.xenoBody}>
      <path d="M-34 -18 Q-20 -40 6 -38 Q30 -36 40 -26 Q30 -20 10 -20 L4 0 L-2 0 L0 -18 L-14 -18 L-20 0 L-26 0 Z" className={styles.carapace} />
      <path d="M40 -26 Q60 -30 66 -22 Q56 -18 42 -20 Z" className={styles.carapace} />
      <path d="M-34 -18 Q-60 -26 -78 -12 Q-86 -6 -92 -14" className={styles.tail} />
      <path d="M-8 -38 L-14 -54 M2 -38 L0 -56 M12 -37 L16 -52" className={styles.tubes} />
    </g>
    {opening === "supported" && <circle cx="10" cy="-26" r="34" className={styles.opening} />}
  </g>;
}

export default function TempleArenaV205({ roomName, player, allies, mechanism, passageLane, threat, purge, reducedMotion = false }: TempleArenaV205Props) {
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
    <g transform={`translate(${X(mechanism.column)} ${Y(mechanism.lane)}) scale(${S(mechanism.lane)})`} className={styles.mechanism} data-done={mechanism.done}>
      <rect x="-12" y="-44" width="24" height="44" /><path d={mechanism.done ? "M0 -44 L18 -64" : "M0 -44 L-18 -64"} />
    </g>
    <g transform={`translate(${X(3)} ${Y(passageLane)})`}><ellipse rx="44" ry="12" className={styles.passage} /></g>
    <g transform={`translate(${X(5)} 160)`} className={styles.sas}><rect x="-40" y="-130" width="80" height="130" /><ellipse cx="0" cy="-60" rx="60" ry="70" fill="url(#t205glow)" /></g>
    {threat && <g className={styles.actor} style={{ transform: `translate(${X(4)}px, ${Y(threat.lane)}px) scale(${S(threat.lane)})` }}><Xeno attack={threat.attack} opening={threat.opening} /></g>}
    {allies.map(ally => <g key={ally.role} className={styles.actor} data-temple-actor={ally.role}
      style={{ transform: `translate(${X(ally.column)}px, ${Y(ally.lane)}px) scale(${S(ally.lane)})` }}>
      <Yautja role={ally.role} />{ally.name && <text y="16" className={styles.nameplate}>{ally.name}</text>}</g>)}
    <g className={styles.actor} data-temple-actor="joueur" style={{ transform: `translate(${X(player.column)}px, ${Y(player.lane)}px) scale(${S(player.lane)})` }}>
      <Yautja role="joueur" carrying={player.carriesWounded} /><text y="16" className={styles.nameplate}>Toi</text></g>
    {purge && <rect width="760" height="300" className={styles.purgeLight} />}
  </svg>;
}
