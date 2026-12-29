'use client';
import {ToolPanel} from './FieldToolPanel';
import type {ToolDesk} from './fieldBench';
import {useEffect, useRef, useState, type CSSProperties} from 'react';
import {createTrophyWorkshopGame, startTrophyWorkshopGame, stepTrophyWorkshopGame, trophyWorkshopReadyRemaining, trophyWorkshopResult, trophyWorkshopTimingPosition, TROPHY_WORKSHOP_ACTIONS, TROPHY_WORKSHOP_TIMING as T, type TrophyWorkshopInput, type TrophyWorkshopState} from '../systems/trophyWorkshop';
import type {BenchWork} from './ExoBenchView';
import {ritesTuning, type Piece} from './exoRites';
import type {BenchAction, BenchReadout, RitesReadout} from './exoRitesSession';
import hunt from './ExoHunt.module.css';
import council from './ReserveHud.module.css';
import css from './RitesHud.module.css';

const fill = (k: number) => ({'--fill': Math.round(Math.max(0, Math.min(1, k)) * 100) + '%'}) as CSSProperties;
/** At a body: which gesture, and the hold that performs it. */
export function RitesPanel({r, hold, next, method, free}: {method?:()=>void;r: RitesReadout; hold: (down: boolean) => void; next: () => void; /** The skull no longer waits for the hunter. */ free: boolean}) {
  return <div className={hunt.centre + ' ' + css.rites} data-working={!!r.rite?.progress || undefined} data-rites={r.rite?.id ?? 'none'} data-rites-offered={r.offered} data-rites-fear={r.fear}>
    {r.tool&&<div className={css.edge} data-edge={typeof r.tool==='string'?'absent':r.tool.edge}>
      {typeof r.tool==='string'?r.tool:<><button className={css.next} onClick={method} disabled={!!r.rite?.progress}>
        <kbd>Maj P</kbd>{r.tool.method==='quick'?'Rapide':'Soigneux'} · {r.tool.seconds.toFixed(1)} s</button>
        <span>Fil {r.tool.edge}% · {r.tool.mass.toLocaleString('fr',{maximumFractionDigits:1})} kg · {r.tool.volume}/18</span></>}
    </div>}
    {r.rite && typeof r.tool!=='string' && <button className={hunt.take} data-rite-hold aria-label={'Maintenir pour ' + r.rite.name.toLowerCase()} onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); hold(true); }}
      onPointerUp={() => hold(false)} onPointerCancel={() => hold(false)} style={fill(r.rite.progress)}><kbd>E</kbd>{r.rite.progress ? r.rite.name + '…' : 'Maintenir · ' + r.rite.name}</button>}
    {r.anchor && <p className={css.anchor} data-rite-anchor={r.anchor.ready ? 'ready' : 'far'} data-rite-distance={r.anchor.distance.toFixed(1)} data-rite-turn={r.anchor.turn.toFixed(3)}><i style={{'--turn': r.anchor.turn + 'rad'} as CSSProperties}>▲</i>{r.anchor.name + (r.anchor.ready ? ' · Posez le corps ici pour le suspendre' : ' · ' + Math.round(r.anchor.distance) + ' m')}</p>}
    {r.carried && !r.anchor && <p className={css.anchor} data-rite-anchor="none">Aucune prise pour la corde alentour</p>}
    {r.carried && <button className={css.next} data-rite-drop onClick={e => { next(); e.currentTarget.blur(); }}><kbd>P</kbd>Déposer le corps</button>}
    {r.offered > 0 && (r.rite || free) && <button className={css.next} data-rite-next onClick={e => { next(); e.currentTarget.blur(); }}><kbd>P</kbd>{r.rite ? 'Autre geste · ' + r.rite.index + ' / ' + r.rite.count : 'Rites de la dépouille'}</button>}
  </div>;
}

const signs: Record<TrophyWorkshopInput, string> = {left: '←', up: '↑', down: '↓', right: '→', confirm: '●'};
const codes: Record<string, TrophyWorkshopInput> = {ArrowLeft: 'left', KeyQ: 'left', KeyA: 'left', ArrowUp: 'up', KeyZ: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowRight: 'right', KeyD: 'right', Space: 'confirm', Enter: 'confirm', KeyE: 'confirm'};
const says: Record<TrophyWorkshopState['feedback'], string> = {ready: '', good: 'Bon geste', perfect: 'Geste parfait', early: 'Trop tôt', late: 'Trop tard', wrong: 'Mauvais geste', missed: 'Geste manqué'};
/** The bench work of the first game, cue by cue, with the same clock. */
function Work({piece, step, show, done}: {piece: BenchReadout['pieces'][number]; step: 'clean' | 'prepare'; show: (work: BenchWork | null) => void; done: (grade: Piece['quality'] | null) => void}) {
  const [game, setGame] = useState(() => createTrophyWorkshopGame(step, piece.id)), queue = useRef<TrophyWorkshopInput | null>(null), playing = useRef(false), end = useRef(done), rule = TROPHY_WORKSHOP_ACTIONS[step];
  useEffect(() => { end.current = done; playing.current = game.status === 'playing' && game.phase !== 'ready'; }, [done, game.status, game.phase]);
  // The picture follows the clock of the game, and is taken away with it.
  useEffect(() => { show({piece, step, state: game}); }, [show, piece, step, game]);
  useEffect(() => () => show(null), [show]);
  useEffect(() => {
    let live = true, last = performance.now(), frame = 0;
    const tick = (now: number) => { if (!live) return; const dt = Math.min(.1, (now - last) / 1000), input = queue.current; last = now; queue.current = null; setGame(g => stepTrophyWorkshopGame(g, dt, input).state); frame = requestAnimationFrame(tick); };
    frame = requestAnimationFrame(tick);
    const key = (e: KeyboardEvent) => { const input = codes[e.code]; 
      // Outside the work itself, the focused button answers the confirm key.
      if (!input || e.repeat || !playing.current) return; e.preventDefault(); e.stopPropagation(); queue.current = input; };
    window.addEventListener('keydown', key, true);
    return () => { live = false; cancelAnimationFrame(frame); window.removeEventListener('keydown', key, true); };
  }, []);
  const result = trophyWorkshopResult(game), press = (i: TrophyWorkshopInput) => { queue.current = i; };
  return <div className={css.work} data-bench-work={game.status} data-bench-cue={game.phase === 'cue' ? game.sequence[game.cueIndex] : game.phase} data-bench-at={game.cueElapsedSeconds.toFixed(2)}>
    <h3>{ritesTuning.parts[piece.part].name} · {piece.species}</h3>{game.phase === 'ready' && <p>{rule.instruction}</p>}
    <ol>{game.sequence.map((s, i) => <li key={i} data-now={i === game.cueIndex && game.status === 'playing' || undefined} data-done={i < game.cueIndex || undefined}>{signs[s]}</li>)}</ol>
    <div className={css.beat} style={{'--at': trophyWorkshopTimingPosition(game) * 100 + '%', '--from': T.earliestHitSeconds / T.cueTimeoutSeconds * 100 + '%', '--to': (1 - T.latestHitSeconds / T.cueTimeoutSeconds) * 100 + '%', '--best': T.perfectHitSeconds / T.cueTimeoutSeconds * 100 + '%'} as CSSProperties} aria-hidden="true"><i/><b/><em/></div>
    <p role="status">{result ? 'Travail achevé · ' + ritesTuning.quality[result.grade].name : game.status === 'failed' ? 'La pièce est restée intacte · Reprenez le travail' : game.phase === 'countdown' ? 'Prêt dans ' + Math.ceil(trophyWorkshopReadyRemaining(game)) : says[game.feedback] || 'Suivez les signes au moment du trait clair'} · Erreurs {game.mistakes} / {rule.maximumMistakes}</p>
    {game.phase === 'cue' && game.status === 'playing' && <div className={css.pad}>{rule.allowedInputs.map(i => <button key={i} aria-label={i} onPointerDown={() => press(i)}>{signs[i]}</button>)}</div>}
    <div className={council.row}>
      {result ? <button className={council.main} autoFocus onClick={() => end.current(result.grade)}>Poser la pièce</button>
        : game.status === 'failed' ? <button className={council.main} autoFocus onClick={() => setGame(startTrophyWorkshopGame(createTrophyWorkshopGame(step, piece.id)))}>Reprendre</button>
        : game.phase === 'ready' && <button className={council.main} autoFocus onClick={() => setGame(startTrophyWorkshopGame)}>Commencer</button>}
      {!result && <button onClick={() => end.current(null)}>Laisser la pièce</button>}
    </div>
  </div>;
}
const stages = {raw: 'Brute', clean: 'Nettoyée', ready: 'Achevée'};
export function BenchPanel({tools,bench: b, call, show}: {tools?:ToolDesk;bench: BenchReadout; call: (a: BenchAction) => void; show: (work: BenchWork | null) => void}) {
  const [busy, setBusy] = useState<string | null>(null), piece = b.pieces.find(p => p.id === busy);
  return <section className={piece?.step ? css.hands : council.council} role="dialog" aria-label="Atelier des trophées" data-bench={b.pieces.length} data-bench-worn={b.worn} data-bench-respect={b.respect}><div>
    {!piece?.step && <h2>Atelier des trophées</h2>}
    {piece?.step ? <Work key={piece.id + piece.step} piece={piece} step={piece.step} show={show} done={grade => { if (grade) call({type: 'worked', id: piece.id, grade}); setBusy(null); }}/> : <>
      {tools&&<ToolPanel {...tools}/>}
      <p>Nettoyez une pièce, puis préparez-la. Achevée, elle va sur l’étagère, sur votre armure ou chez un autre clan. Respect à bord {b.respect} / {ritesTuning.respectMax} · Portés {b.worn} / {ritesTuning.worn.most}</p>
      {b.pieces.length ? <ul className={css.pieces}>{b.pieces.map(p => <li key={p.id} data-piece={p.part} data-state={p.state} data-worn={p.worn || undefined}>
        <div><strong>{ritesTuning.parts[p.part].name} · {p.species}</strong><span>{ritesTuning.quality[p.quality].name} · {p.worn ? 'Portée' : stages[p.state]}</span></div>
        {p.step && <button onClick={() => setBusy(p.id)}>{p.step === 'clean' ? 'Nettoyer' : 'Préparer'}</button>}
        {p.state === 'ready' && ritesTuning.parts[p.part].worn > 0 && <button aria-pressed={p.worn} onClick={() => call({type: 'wear', id: p.id})}>{p.worn ? 'Ôter' : 'Porter'}</button>}
        {p.state !== 'raw' && !p.known && <button onClick={() => call({type: 'study', id: p.id})}>Étudier</button>}
        {p.state === 'ready' && !p.worn && <button onClick={() => call({type: 'trade', id: p.id})}>Offrir</button>}
      </li>)}</ul> : <p className={council.past}>Rien à travailler. Les crocs, griffes, os et peaux se prélèvent sur les corps, après la chasse.</p>}
      <p className={council.past} role="status">{b.warning || b.notice}</p>
      <div className={council.row}><button className={council.main} autoFocus onClick={() => call({type: 'leave'})}>Quitter l’atelier</button></div></>}
  </div></section>;
}
