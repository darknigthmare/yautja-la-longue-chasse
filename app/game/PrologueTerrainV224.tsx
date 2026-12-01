import type { CSSProperties, Ref } from 'react';
import type { PrologueLayoutV219 } from './systems/originPrologueLayoutsV219';
import {
  prologueHazardActiveV219, prologueObjectAtV219, prologuePatrolPosV219,
  type PrologueRunV219,
} from './systems/originProloguesV219';

const directory = '/game/prologue/v224/';

function frame(name: string, index: number, count: number): CSSProperties {
  return {
    position: 'absolute', inset: 0, pointerEvents: 'none',
    backgroundImage: `url("${directory}${name}.webp")`, backgroundRepeat: 'no-repeat',
    backgroundSize: `${count * 100}% 100%`,
    backgroundPosition: `${count <= 1 ? 0 : (index * 100) / (count - 1)}% center`,
  };
}

function patrolFacing(layout: PrologueLayoutV219, id: string, turn: number) {
  const position = prologuePatrolPosV219(layout, id, turn);
  const next = prologuePatrolPosV219(layout, id, turn + 1);
  if (!position || !next) return 2;
  if (next[0] !== position[0]) return next[0] > position[0] ? 1 : 3;
  return next[1] < position[1] ? 0 : 2;
}

export default function PrologueTerrainV224({ id, layout, run, required, label, gridRef, showAllObjects = false }: {
  id: string;
  layout: PrologueLayoutV219;
  run: PrologueRunV219;
  required: string[];
  label: string;
  gridRef?: Ref<HTMLDivElement>;
  showAllObjects?: boolean;
}) {
  const objectKeys = Object.keys(layout.objects);
  const patrols = Object.keys(layout.patrols ?? {}).filter(key => !run.disabled.includes(key));
  return <div style={{
    position: 'relative', width: '100%', maxWidth: 640, aspectRatio: '640 / 352',
    background: `#222526 url("${directory}${id}-fond.webp") center / 100% 100% no-repeat`,
  }}>
    <div ref={gridRef} tabIndex={0} role="grid" aria-label={label} style={{
      position: 'absolute', inset: '27.272727% 0 0', display: 'grid',
      gridTemplateColumns: `repeat(${layout.rows[0].length}, 1fr)`,
      gridTemplateRows: `repeat(${layout.rows.length}, 1fr)`,
    }}>
      {layout.rows.flatMap((row, y) => [...row].map((cell, x) => {
        const me = run.x === x && run.y === y;
        const obj = prologueObjectAtV219(layout, x, y);
        const showObject = obj && !run.done.includes(obj) && (showAllObjects || required.includes(obj) || layout.objects[obj].forbidden);
        const patrol = patrols.find(key => {
          const pos = prologuePatrolPosV219(layout, key, run.turn);
          return pos && pos[0] === x && pos[1] === y;
        });
        const hazard = cell === '~' && prologueHazardActiveV219(layout, x, run.turn);
        const gate = cell === '=' || cell === '+';
        const state = gate ? (run.opened.includes(cell) ? 'Passage ouvert' : 'Passage fermé')
          : cell === '~' ? (hazard ? 'Danger actif' : 'Danger au repos')
          : cell === 'G' ? 'Arrivée' : cell === '#' ? 'Obstacle' : '';
        const title = [me && 'Chasseur', patrol && layout.patrols?.[patrol].label, showObject && layout.objects[obj].label, state].filter(Boolean).join(' · ');
        return <span key={x + '-' + y} role="gridcell" aria-label={title || 'Sol'} title={title || undefined}
          style={{ display: 'grid', placeItems: 'center', position: 'relative' }}>
          {cell === '~' && <span aria-hidden="true" style={frame('hazard-' + id, hazard ? 1 : 0, 2)} />}
          {gate && <span aria-hidden="true" style={frame('passages-etats', (cell === '+' ? 2 : 0) + Number(run.opened.includes(cell)), 4)} />}
          {showObject && <span aria-hidden="true" style={frame(id + '-props', objectKeys.indexOf(obj), objectKeys.length)} />}
          {patrol && <span aria-hidden="true" style={frame('mobile-' + id + '-' + patrol, patrolFacing(layout, patrol, run.turn), 4)} />}
          {me && <span aria-hidden="true" style={{ zIndex: 1, color: '#fff5c4', background: '#101916ce', borderRadius: '50%', lineHeight: 1, padding: '.1em .15em' }}>◉</span>}
        </span>;
      }))}
    </div>
  </div>;
}
