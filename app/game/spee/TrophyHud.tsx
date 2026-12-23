import {exoSpecies} from './exoBestiary';
import {styleNote, type HangarTrophies} from './exoHuntSession';
import {worldName} from './ExoHuntHud';
import css from './ExoHunt.module.css';

const arms = {blade: 'Lames', plasma: 'Plasma', lance: 'Lance'};

/** The wall seen from the hangar deck. Silent until there is something to hang or read. */
export function TrophyHud({wall}: {wall: HangarTrophies}) {
  const {sight: t, carried, notice} = wall, card = t && exoSpecies(t, t.niche);
  return <div className={css.hud} data-wall-carried={carried} data-wall-hung={wall.hung} data-wall-sight={t?.niche}>
    {t && card && <div className={css.card} data-known>
      <div><strong>{card.name}</strong><span>+{t.value}</span></div>
      <small>{t.niche === 'alpha' ? 'Dominant' : 'Rôdeur'} · {(card.lengthCm / 100).toFixed(1).replace('.', ',')} m</small>
      <small>{styleNote[t.style]} · {arms[t.weapon]}</small>
      <small>{worldName(t)}</small>
    </div>}
    {notice ? <div className={css.deck}><strong role="status" data-tone={notice.tone}>{notice.text}</strong></div> :
      carried > 0 && !wall.near && <div className={css.deck}><small>{carried > 1 ? carried + ' trophées à accrocher' : 'Un trophée à accrocher'} · Mur du fond</small></div>}
  </div>;
}
