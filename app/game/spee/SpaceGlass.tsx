import {useEffect,useRef} from 'react';
import type {Expedition} from './Expedition';
import css from './SpaceMarks.module.css';

/** The pane over the sky where the names of the worlds are written, image after image. */
export function SpaceGlass({game}:{game:Expedition}){
  const host=useRef<HTMLDivElement>(null);
  useEffect(()=>{game.marks(host.current);return()=>game.marks(null);},[game]);
  return <div ref={host} className={css.glass} aria-hidden="true"/>;
}
