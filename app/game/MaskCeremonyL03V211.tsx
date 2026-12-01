"use client";
import styles from "./MaskCeremonyL03V211.module.css";

/**
 * V211 — Bible L-03 « La cérémonie du masque » : trois Anciens portent le masque cérémoniel du
 * Quatza-Rij (peau et os, sans visée laser, trois cercles au front) ; le crâne est posé sur l'autel
 * entre les braseros. Après la présentation, les trois cercles (marque d'unité) sont gravés sur l'armure.
 */
export default function MaskCeremonyL03V211({ named }: { named: boolean }) {
  const elder = (x: number) => <g key={x} transform={`translate(${x} 190)`} className={styles.elder}>
    <path d="M-16 0 L-12 -70 L-22 -110 Q0 -132 22 -110 L12 -70 L16 0 Z" className={styles.robe} />
    <path d="M-20 -112 Q0 -150 20 -112 Q12 -98 0 -96 Q-12 -98 -20 -112 Z" className={styles.mask} />
    {[-7, 0, 7].map(dx => <circle key={dx} cx={dx} cy={-126} r="3" className={styles.circle} />)}
  </g>;
  return <figure className={styles.scene} data-mask-ceremony-l03={named ? "named" : "waiting"}>
    <svg viewBox="0 0 600 220" role="img" aria-label="Les Anciens portent le masque cérémoniel du Quatza-Rij devant l'autel">
      <rect width="600" height="220" className={styles.hall} />
      {[90, 510].map(x => <g key={x} transform={`translate(${x} 200)`}><rect x="-10" y="-40" width="20" height="40" className={styles.brazier} /><ellipse cy="-46" rx="16" ry="12" className={styles.fire} /></g>)}
      {[200, 300, 400].map(elder)}
      <g transform="translate(300 205)"><rect x="-40" y="-22" width="80" height="22" className={styles.altar} />
        <path d="M-22 -22 Q0 -52 22 -22 Z" className={styles.skull} /></g>
    </svg>
    <figcaption>{named ? "Les Anciens te nomment membre adulte du clan. Les trois cercles de l’unité sont gravés sur ton armure."
      : "Les Anciens attendent le crâne du Quatza-Rij et le témoignage du trio."}</figcaption>
  </figure>;
}
