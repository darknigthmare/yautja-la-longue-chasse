/* eslint-disable @next/next/no-img-element -- Native game assets keep their exact source URLs and bytes. */
import { clanWarConsoleArt, type ClanWarConsoleArtId } from './systems/clanWarConsoleArt';
import styles from './ClanWarConsoleArt.module.css';

interface Props {
  art: ClanWarConsoleArtId;
  className?: string;
  decorative?: boolean;
  caption?: boolean;
}

/** One stationary clan-deck illustration; no interactive control or game entity.
 * Decoration never supplies an accessible name or steals pointer/input ownership. */
export default function ClanWarConsoleArt({ art, className, decorative = false, caption = false }: Props) {
  const entry = clanWarConsoleArt(art);
  if (!entry) return null;
  return (
    <span className={[styles.art, className].filter(Boolean).join(' ')}
      data-clan-console-art={entry.id} aria-hidden={decorative || undefined}>
      <img src={entry.src} width={entry.width} height={entry.height}
        alt={decorative || caption ? '' : entry.label}
        loading="lazy" decoding="async" draggable={false} />
      {caption && !decorative && <span className={styles.caption}>{entry.label}</span>}
    </span>
  );
}
