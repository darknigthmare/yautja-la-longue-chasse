"use client";

/* eslint-disable @next/next/no-img-element */

import { useId, useState } from "react";
import styles from "./HydraHeadArchive.module.css";

const HEADS = {
  morsure: "Morsure",
  feinte: "Feinte",
  bile: "Bile",
} as const;

type HydraHead = keyof typeof HEADS;

const PORTRAITS: Record<HydraHead, { src: string; alt: string }> = {
  morsure: { src: "/game/interface/v211/hydre/morsure.webp", alt: "Gueule ouverte, crocs apparents." },
  feinte: { src: "/game/interface/v211/hydre/feinte.webp", alt: "Tête de profil, cou replié." },
  bile: { src: "/game/interface/v211/hydre/bile.webp", alt: "Bile verte au bord de la mâchoire." },
};

export function HydraBossSignature({ name, phase, bileIncoming }: {
  name: string;
  phase: string;
  bileIncoming: boolean;
}) {
  return <div className={styles.signature} data-bile-incoming={bileIncoming}>
    <div className={styles.signatureArt} aria-hidden="true">
      <img className={styles.skull} src="/game/assets/v15/trophies/trophy-swamp-hydra.webp" alt="" />
      <img className={styles.bile} src={PORTRAITS.bile.src} alt="" />
    </div>
    <div className={styles.signatureText}>
      <strong>{name}</strong>
      <span>{phase}</span>
      {bileIncoming && <span className={styles.warning}>Jet de vase acide</span>}
    </div>
  </div>;
}

export function HydraHeadPlate({ head, value, max }: { head: HydraHead; value: number; max: number }) {
  const limit = Number.isFinite(max) && max > 0 ? max : 1;
  const level = Number.isFinite(value) && Number.isFinite(max) && max > 0 ? Math.min(limit, Math.max(0, value)) : 0;
  const ratio = level / limit;
  return <span className={styles.plate} data-hydra-head={head} role="meter" aria-label={HEADS[head]}
    aria-valuemin={0} aria-valuemax={limit} aria-valuenow={level} aria-valuetext={Math.round(ratio * 100) + " %"}>
    <span className={styles.frame} aria-hidden="true"
      style={{ backgroundImage: `url(/game/interface/v209/hydre/plaque-${head}.webp)` }} />
    <span aria-hidden="true" className={styles.fill}
      style={{ clipPath: `inset(0 ${(1 - ratio) * 100}% 0 0)` }} />
  </span>;
}

function HeadStudy({ head, initial }: { head: HydraHead; initial: number }) {
  const [value, setValue] = useState(initial);
  const id = useId();
  return <div className={styles.study}>
    <img className={styles.portrait} src={PORTRAITS[head].src} alt={PORTRAITS[head].alt}
      width={288} height={288} loading="lazy" decoding="async" />
    <div className={styles.controls}>
      <label htmlFor={id}><span>{HEADS[head]}</span><span>{value} %</span></label>
      <HydraHeadPlate head={head} value={value} max={100} />
      <input id={id} type="range" min={0} max={100} step={1} value={value}
        aria-label={`Aperçu de la jauge · ${HEADS[head]}`} aria-valuetext={value + " %"}
        onChange={event => setValue(event.currentTarget.valueAsNumber)} />
    </div>
  </div>;
}

export function HydraHeadArchive() {
  return <details className={styles.archive} data-hydra-archive>
    <summary>Aperçu des jauges de l’Hydre</summary>
    <p className={styles.instructions}>Observe les trois profils de la matriarche. Règle les jauges pour simuler leur lecture sur le biomask.</p>
    <HeadStudy head="morsure" initial={100} />
    <HeadStudy head="feinte" initial={50} />
    <HeadStudy head="bile" initial={0} />
  </details>;
}
