import {calledAs, duration, units} from './spaceDrive';
import {edgeOf, type Outlook} from './spaceSight';
import {lightYears, type FarSight} from './starfield';

/** Where a direction falls on the glass, from -1 to 1. Null behind the pilot. */
export type Glass = (direction: {x: number; y: number; z: number}) => {x: number; y: number} | null;
type Tag = {root: HTMLElement; name: HTMLElement; range: HTMLElement; eta: HTMLElement; text: string};

/** Names on the glass. They follow the sky at every image, so they are written straight to the page by the
 * one render loop, never by a React pass ten times a second. */
export class SpaceMarks {
  private readonly tags = new Map<string, Tag>();
  private readonly nose = document.createElement('i');
  constructor(private readonly host: HTMLElement) { this.nose.dataset.part = 'nose'; host.append(this.nose); }

  private tag(id: string) {
    let t = this.tags.get(id);
    if (!t) {
      const make = (as: string, parent: HTMLElement) => { const e = document.createElement(as); parent.append(e); return e; };
      const root = make('div', this.host);
      root.dataset.part = 'tag'; root.dataset.spaceMark = id;
      make('i', root);
      const box = make('span', root);
      t = {root, name: make('b', box), range: make('span', box), eta: make('small', box), text: ''};
      this.tags.set(id, t);
    }
    return t;
  }
  private put(e: HTMLElement, at: {x: number; y: number}) {
    e.style.transform = `translate(${((at.x + 1) / 2 * this.host.clientWidth).toFixed(1)}px,${((1 - at.y) / 2 * this.host.clientHeight).toFixed(1)}px)`;
  }
  /** `wave` is the share of the last scan still lit, from 1 to 0: every body it met is named meanwhile. */
  update(view: Outlook | null, glass: Glass, wave: number, named: readonly FarSight[] = []) {
    const shown = new Set<string>(), taken: {x: number; y: number}[] = [], nose = view && glass({x: view.forward.x * 1e12, y: view.forward.y * 1e12, z: view.forward.z * 1e12});
    this.nose.hidden = !nose;
    if (nose) { this.put(this.nose, nose); this.nose.dataset.on = String(!!view.sight || !!view.far); }
    for (const b of view?.all ?? []) {
      const aimed = view!.sight?.id === b.id, near = b.kind === 'signal' || b.kind === 'rock', mark = b.id === view!.target || near;
      if (!aimed && !mark && !(wave > 0 && b.known)) continue;
      const d = Math.hypot(b.offset.x, b.offset.y, b.offset.z), at = glass(b.offset);
      // A world that fills the glass is named at the nose, not at its far centre.
      const inside = !!at && Math.abs(at.x) <= .98 && Math.abs(at.y) <= .96, edge = near && !inside ? edgeOf(view!.forward, view!.up, b.offset, nose) : null;
      const place = edge ?? (aimed && at && nose && Math.hypot(at.x - nose.x, at.y - nose.y) > .16 ? nose : at);
      if (!place || Math.abs(place.x) > .98 || Math.abs(place.y) > .96) continue;
      const t = this.tag(b.id), range = Math.max(0, d - b.radius);
      const text = [calledAs(b), units(range), aimed ? duration(view!.sight!.eta) : ''].join('|');
      if (t.text !== text) {
        t.text = text;
        t.name.textContent = calledAs(b); t.range.textContent = units(range);
        t.eta.textContent = aimed ? 'Arrivée ' + duration(view!.sight!.eta) : '';
      }
      t.root.dataset.edge = String(!!edge);
      if (edge) t.root.style.setProperty('--turn', edge.turn.toFixed(3) + 'rad');
      t.root.dataset.state = aimed ? 'aimed' : mark ? 'target' : 'scan';
      t.root.dataset.side = place.x > .45 ? 'left' : 'right';
      t.root.style.opacity = aimed ? '1' : mark ? '.85' : String(Math.min(.8, wave * 4));
      this.put(t.root, place); taken.push(place);
      shown.add(b.id);
    }
    // Stars are named the same way: the one under the nose, and the nearest while a scan lasts.
    for (const s of [...view?.far ? [view.far] : [], ...wave > 0 ? named : []]) {
      const aimed = s === view!.far, at = glass(s.offset);
      if (!at || Math.abs(at.x) > .98 || Math.abs(at.y) > .96 || shown.has(s.star.id)) continue;
      // A name written over another one tells nothing: the first keeps the place.
      if (!aimed && taken.some(p => Math.abs(p.x - at.x) < .3 && Math.abs(p.y - at.y) < .11)) continue;
      const t = this.tag(s.star.id), text = [s.star.name, lightYears(s.lightYears), aimed ? s.star.category : ''].join('|');
      if (t.text !== text) { t.text = text; [t.name.textContent, t.range.textContent, t.eta.textContent] = text.split('|'); }
      t.root.dataset.edge = 'false'; t.root.dataset.state = aimed ? 'aimed' : 'scan'; t.root.dataset.side = at.x > .45 ? 'left' : 'right';
      t.root.style.opacity = aimed ? '1' : String(Math.min(.8, wave * 4));
      this.put(t.root, at); taken.push(at); shown.add(s.star.id);
    }
    const full = this.tags.size > 90;
    for (const [id, t] of this.tags) {
      t.root.hidden = !shown.has(id);
      if (full && t.root.hidden) { t.root.remove(); this.tags.delete(id); }
    }
  }
  dispose() { this.host.replaceChildren(); this.tags.clear(); }
}
