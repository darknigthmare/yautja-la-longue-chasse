/* eslint-disable @next/next/no-img-element -- draw the full local PNG at its original aspect ratio */
import { useState } from 'react';
import { HOMEWORLD_REGIONS_V68, type HomeworldRegionIdV68 } from './systems/homeworldRegionsV68';
import type { VillageActivityV70 } from './systems/homeworldVillageActivitiesV70';
import { villageDutyV87 } from './systems/homeworldVillageDutyV87';
import styles from './HomeworldVillageDutyV87.module.css';

type Props = { regionId: HomeworldRegionIdV68; activity: VillageActivityV70; progress: number };

export default function HomeworldVillageDutyV87({ regionId, activity, progress }: Props) {
  const post = villageDutyV87(regionId, activity);
  const [unavailable, setUnavailable] = useState<string | null>(null);
  const total = activity.steps.length;
  const done = Number.isInteger(progress) && progress >= 0 && progress <= total ? progress : 0;
  const instruction = done === total ? activity.completion : `${done + 1}/${total} · ${activity.steps[done]}`;
  if (!post) return <span role="status">{instruction}</span>;

  return <section className={styles.duty} data-village-duty-v87={post.role} data-duty-progress={done}
    data-duty-clan={post.clanId} data-duty-source={post.id}>
    {unavailable !== post.src && <img className={styles.portrait} src={post.src} alt="" draggable={false}
      width={1024} height={1536} decoding="async" onError={() => setUnavailable(post.src)}
      onLoad={event => {
        const image = event.currentTarget;
        if (image.naturalWidth !== 1024 || image.naturalHeight !== 1536) setUnavailable(post.src);
      }} />}
    <div className={styles.orders}>
      <span className={styles.clan}>En service · {HOMEWORLD_REGIONS_V68[regionId].clan}</span>
      <strong>{post.label}</strong>
      <span className={styles.marks} aria-hidden="true">
        {activity.steps.map((step, index) => <i key={step} data-done={index < done} />)}
      </span>
      <span role="status" aria-atomic="true">{instruction}</span>
    </div>
  </section>;
}
