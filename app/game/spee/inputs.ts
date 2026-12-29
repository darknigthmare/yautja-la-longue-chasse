import type {HoundOrder} from './exoHounds';
import type {PartyOrder} from './exoParty';
import {
  GAMEPAD_TUNING_V1, PAD_BUTTON_V1 as pad, freshPadEdgeStateV1, padAxisV1,
  pickPadV1, readPadsV1, stepPadActionsV1,
} from '../systems/gamepadActionsV1';
import type { Action, Controls } from './simulation';
import type { WarCall } from './warSiege';

/** 'space' is free flight between worlds: the great drive and the scanner take the keys that lift a craft in air. */
type Mode = 'war' | 'photo' | 'walk' | 'hunt' | 'flight' | 'space' | 'orbit' | 'paused' | 'transit';
/** On foot on a distant world only. Everywhere else the keys keep their meaning. */
export type HuntCommand = 'blade' | 'heavy' | 'lance' | 'parry' | 'plasma' | 'dodge' | 'scan' | 'capture' | 'heal' | 'veil' | 'book' | 'camp' | 'decoy' | 'leap' | 'trap' | 'sensor' | 'launch' | 'mount' | 'gauntlet' | 'again' | 'hands' | 'rite' | 'rite:method' | 'face' | 'face:drop' | 'posture' | 'posture:next' | 'second:main' | 'second:caster' | 'second:ranged' | HoundCommand | PartyCommand;
type Command = Exclude<Action,'dock'> | 'pause' | 'sweep' | HuntCommand | `war:${WarCall}`;
const huntCommands: readonly string[] = ['blade', 'heavy', 'lance', 'parry', 'plasma', 'dodge', 'scan', 'capture', 'heal', 'veil', 'book', 'camp', 'decoy', 'leap', 'trap', 'sensor', 'launch', 'mount', 'gauntlet', 'again', 'hands', 'rite', 'rite:method', 'face', 'face:drop', 'posture', 'posture:next', 'second:main', 'second:caster', 'second:ranged', 'hound', 'hound:shift', 'hound:heel', 'hound:stay', 'hound:guard', 'hound:seek', 'hound:flush', 'party', 'party:shift', 'party:follow', 'party:guard', 'party:hold', 'party:track', 'party:flank', 'party:regroup', 'party:extract'];
export type HoundCommand = 'hound' | 'hound:shift' | `hound:${HoundOrder}`;
export const isHoundCommand = (action: string): action is HoundCommand => action === 'hound' || action.startsWith('hound:');
export type PartyCommand = 'party' | 'party:shift' | `party:${PartyOrder}`;
export const isPartyCommand = (action: string): action is PartyCommand => action === 'party' || action.startsWith('party:');
export const isHuntCommand = (action: string): action is HuntCommand => huntCommands.includes(action);
const buttons: Record<Exclude<Command,'field' | 'sweep' | HuntCommand | `war:${WarCall}`>, number> = {
  pause: pad.START, back: pad.B, interact: pad.A, jump: pad.X, view: pad.Y,
  tracker:pad.BACK, cloak: pad.LB, thermal: pad.RB, turn: pad.RS, mask: pad.UP, guide: pad.RIGHT, fast: pad.DOWN, recall: pad.LEFT,
};
const shortcuts: Partial<Record<string, Command>> = {
  Escape: 'pause', KeyE: 'interact', KeyX: 'back', KeyR: 'guide', KeyF: 'fast',
  Space: 'jump', KeyV: 'view', KeyB: 'turn', KeyM: 'mask', Semicolon: 'mask',
  KeyN: 'field', KeyP: 'tracker', KeyH: 'recall', KeyT: 'thermal', KeyG: 'cloak',
};
const spaceShortcuts: Partial<Record<string, Command>> = {...shortcuts, Space: 'turn', KeyC: 'sweep'};
const huntButtons = {
  pause: pad.START, interact: pad.A, scan: pad.B, dodge: pad.X, view: pad.Y, veil: pad.LB, thermal: pad.RB,
  plasma: pad.LT, blade: pad.RT, book: pad.BACK, heal: pad.UP, cloak: pad.DOWN, turn: pad.RIGHT, camp: pad.LEFT, decoy: pad.RS,
} satisfies Partial<Record<Command, number>>;
const huntShortcuts: Partial<Record<string, Command>> = {
  Escape: 'pause', KeyE: 'interact', KeyV: 'view', KeyG: 'cloak', KeyB: 'turn', KeyT: 'thermal',
  Digit1: 'heavy', Digit2: 'lance', Digit3: 'parry', Digit4: 'trap', Digit5: 'sensor', Digit6: 'launch', Digit7: 'gauntlet', Digit8: 'again',
  KeyF: 'blade', KeyR: 'plasma', Space: 'dodge', KeyX: 'scan', KeyC: 'veil', KeyH: 'heal', KeyL: 'book', KeyK: 'camp', KeyJ: 'decoy', KeyN: 'leap', KeyU: 'mount', KeyO: 'hands', KeyY: 'hound', KeyI: 'party', KeyP: 'rite', KeyM: 'face', Semicolon: 'face', Digit9: 'posture', Digit0: 'posture:next',
};
/** At war the figures call the squads, and the letters keep the meaning they have on the 2D field wherever a hand is free. */
const warShortcuts: Partial<Record<string, Command>> = {
  Escape: 'pause', KeyF: 'war:blade', KeyR: 'war:plasma', Space: 'war:guard', KeyG: 'war:cloak', KeyT: 'war:thermal', KeyB: 'war:barrage', KeyE: 'war:advance', KeyC: 'war:veil', KeyV: 'war:lane', KeyH: 'war:reserve', KeyX: 'war:retreat',
  Digit1: 'war:squad1', Digit2: 'war:squad2', Digit3: 'war:squad3', Digit4: 'war:squad4',
};
const warButtons = {
  pause: pad.START, 'war:blade': pad.RT, 'war:plasma': pad.LT, 'war:guard': pad.X, 'war:advance': pad.A, 'war:lane': pad.Y, 'war:cloak': pad.LB, 'war:thermal': pad.RB,
  'war:next': pad.UP, 'war:barrage': pad.DOWN, 'war:reserve': pad.LEFT, 'war:veil': pad.RIGHT, 'war:retreat': pad.BACK,
} satisfies Partial<Record<Command, number>>;
export const isWarCall = (action: string): action is `war:${WarCall}` => action.startsWith('war:');
const axes = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyZ', 'KeyQ', 'Comma','Period', 'KeyC', 'ShiftLeft', 'ShiftRight',
  'PageUp', 'PageDown', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
]);
const editing = (target: EventTarget | null) => target instanceof Element &&
  !!target.closest('select, input, textarea, [contenteditable]:not([contenteditable="false"])');
const clamp = (n: number) => Math.max(-1, Math.min(1, n));

/** Edges are dispatched once. Held axes are rates in units/s or radians/s.
 * Pointer deltas are in radians and must only be consumed once per frame. */
export class Inputs {
  private mode: Mode = 'walk';
  private keys = new Set<string>();
  private touch = new Set<string>();
  private listeners = new AbortController();
  private padState = freshPadEdgeStateV1();
  private drag: { id: number; x: number; y: number } | null = null;
  private look = { yaw: 0, pitch: 0 };
  private padHold = false;
  private padBrake = false;
  private padFire = false;
  private padLeap = false;
  private padLeaping = false;
  private padDraw: 'caster' | 'ranged' | undefined;

  constructor(private canvas: HTMLCanvasElement, private onAction: (action: Command) => void) {
    const options = { signal: this.listeners.signal };
    window.addEventListener('keydown', event => {
      if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey ||
          editing(event.target) || (this.mode === 'paused' && event.code !== 'Escape')) return;
      if (event.code === 'Space' && event.target instanceof Element && event.target.closest('button')) return;
      if (!axes.has(event.code) && !this.shortcuts[event.code]) return;
      event.preventDefault();
      if (!event.repeat) this.press(this.keys, event.code);
    }, options);
    window.addEventListener('keyup', e => this.keys.delete(e.code), options);
    window.addEventListener('blur', () => this.reset(), options);
    window.addEventListener('focusin', e => { if (editing(e.target)) this.reset(); }, options);
    canvas.addEventListener('contextmenu', e => { if (this.mode === 'hunt') e.preventDefault(); }, options);
    canvas.addEventListener('pointerdown', e => {
      // The other button closes the guard.
      if (this.mode === 'hunt' && e.button === 2) { this.dispatch('parry'); return; }
      if (this.drag || e.button !== 0 || (this.mode !== 'walk' && this.mode !== 'hunt' && this.mode !== 'war' && this.mode !== 'flight' && this.mode !== 'space' && this.mode !== 'photo')) return;
      this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      canvas.setPointerCapture(e.pointerId);
    }, options);
    canvas.addEventListener('pointermove', e => {
      if (!this.drag || e.pointerId !== this.drag.id) return;
      const sensitivity = Math.PI / Math.max(360, canvas.clientHeight);
      this.look.yaw += (e.clientX - this.drag.x) * sensitivity;
      this.look.pitch += (this.drag.y - e.clientY) * sensitivity;
      this.drag.x = e.clientX;
      this.drag.y = e.clientY;
    }, options);
    const end = (e: PointerEvent) => { if (this.drag?.id === e.pointerId) this.drag = null; };
    canvas.addEventListener('pointerup', end, options);
    canvas.addEventListener('pointercancel', end, options);
    canvas.addEventListener('lostpointercapture', end, options);
  }

  private get shortcuts() { return this.mode === 'war' ? warShortcuts : this.mode === 'hunt' ? huntShortcuts : this.mode === 'space' ? spaceShortcuts : shortcuts; }
  /** The confirm control is still down: a harvest is a held gesture, never an edge. */
  get braking(){return this.padBrake||this.keys.has('Space')||this.touch.has('Space');}
  get secondaryTool(){return this.keys.has('ShiftLeft')||this.keys.has('ShiftRight');}
  get holding() { return this.keys.has('KeyE') || this.touch.has('KeyE') || this.padHold; }

  /** The leap key is still down: the legs load, and in the air the body dives. */
  get leaping() {
    const down = (code: string) => this.keys.has(code) || this.touch.has(code);
    return this.padLeap || (this.mode === 'hunt' ? down('KeyN') || down('Space') && (down('ShiftLeft') || down('ShiftRight')) : this.mode === 'walk' && down('Space'));
  }

  /** The trigger of a distant weapon still held on a hunt: it loads until it is let go. */
  get drawing(): 'caster' | 'ranged' | undefined {
    if (this.mode !== 'hunt') return;
    const down = (code: string) => this.keys.has(code) || this.touch.has(code);
    return down('KeyR') ? 'caster' : down('Digit6') ? 'ranged' : this.padDraw;
  }

  /** Trigger of the ship, in a duel or against a rock. Held, it fires at the rate of the gun. */
  get firing() { return (this.mode === 'flight' || this.mode === 'space') && (this.keys.has('KeyR') || this.touch.has('KeyR') || this.padFire); }

  private reset() {
    this.keys.clear();
    this.touch.clear();
    this.padBrake = this.padHold = this.padFire = this.padLeap = false; this.padDraw = undefined;
    this.padState = freshPadEdgeStateV1();
    if (this.drag && this.canvas.hasPointerCapture(this.drag.id)) this.canvas.releasePointerCapture(this.drag.id);
    this.drag = null;
    this.look = { yaw: 0, pitch: 0 };
  }

  setMode(mode: Mode) {
    if (this.mode === mode) return;
    this.mode = mode;
    this.reset();
  }

  private dispatch(action: Command) {
    if (action !== 'pause' && this.mode === 'paused') return;
    if (action === 'jump' && this.mode !== 'walk') return;
    this.onAction(action);
  }

  private press(source: Set<string>, code: string) {
    if (source.has(code) || (this.mode === 'paused' && code !== 'Escape')) return;
    source.add(code);
    const action = this.shortcuts[code];
    const second = action && (source.has('ShiftLeft') || source.has('ShiftRight')) && ({rite:'rite:method',face:'face:drop',mask:this.mode==='walk'?'face:drop':undefined,scan: 'capture', blade: 'heavy', dodge: 'leap', lance: 'second:main', plasma: 'second:caster', launch: 'second:ranged', hound: 'hound:shift', party: 'party:shift'} as Partial<Record<Command, Command>>)[action];
    if (action) this.dispatch(second || action);
  }

  hold(code: string, down: boolean) {
    if (down) this.press(this.touch, code);
    else this.touch.delete(code);
  }

  // Crossing a gravity boundary must not reset held movement or pad axes.
  read(walkLift=false): Controls {
    const idle = { forward: 0, right: 0, lift: 0, yaw: 0, pitch: 0, sprint: false };
    this.padBrake = this.padHold = this.padFire = this.padLeap = false;
    if (editing(document.activeElement) || document.hidden) return idle;
    const device = pickPadV1(readPadsV1(navigator));
    const frame = stepPadActionsV1<Command>(this.padState, device,
      (this.mode === 'war' ? warButtons : this.mode === 'hunt' ? huntButtons : buttons) as Record<Command, number>);
    this.padState = frame.state;
    // Pause and back win over confirm if two buttons arrive in the same frame.
    const first = frame.pressed.values().next().value;
    // Left stick pressed, the weapon and mask buttons take their second meaning.
    const second = this.mode === 'hunt' && !!device?.buttons[pad.LS]?.pressed && first && ({blade: 'heavy', plasma: 'lance', veil: 'parry', dodge: 'leap', scan: 'trap', thermal: 'sensor', decoy: 'launch', heal: 'mount', book: 'gauntlet', cloak: 'again', turn: 'second:main', camp: 'second:caster', view: 'second:ranged', interact: 'hands', pause: 'hound'} as Partial<Record<Command, Command>>)[first];
    if (second) this.dispatch(second);
    else if (first) this.dispatch(first==='fast'&&this.mode==='walk'?'field':
      first==='tracker'&&(this.mode==='flight'||this.mode==='space')?'field':first==='jump'&&this.mode==='space'?'sweep':first);
    if (this.mode === 'paused' || this.mode === 'transit') return idle;
    this.padHold = this.mode === 'hunt' && frame.held.has('interact');
    // X, with the left stick pressed on a hunt: the same button keeps its hold when the stick is let go.
    this.padLeap = this.mode === 'walk' ? frame.held.has('jump') : this.mode === 'hunt' && frame.held.has('dodge') && (this.padLeaping ||= second === 'leap');
    if (!frame.held.has('dodge')) this.padLeaping = false;
    // The left stick is let go long before the trigger: the first meaning of the button stays.
    if (this.mode !== 'hunt' || !frame.held.has('plasma') && !frame.held.has('decoy')) this.padDraw = undefined;
    else if (second === 'launch') this.padDraw = 'ranged';
    else if (first === 'plasma' && !second) this.padDraw = 'caster';
    this.padFire = (this.mode === 'flight' || this.mode === 'space') && frame.held.has('thermal');
    const held = (code: string) => this.keys.has(code) || this.touch.has(code);
    const axis = (i: number) => this.padState.needsNeutral ? 0 : padAxisV1(device, i, GAMEPAD_TUNING_V1.helmDeadzone);
    const button = (i: number) => !this.padState.needsNeutral && !!device?.buttons[i]?.pressed;
    this.padBrake = button(pad.LT);
    // event.code already maps AZERTY ZQSD onto the physical WASD positions.
    return {
      forward: clamp(Number(held('KeyW') || held('KeyZ')) - Number(held('KeyS')) - axis(1)),
      right: clamp(Number(held('KeyD')) - Number(held('KeyA') || held('KeyQ')) + axis(0)),
      ...((this.mode==='flight'||this.mode==='space')&&(held('Comma')||held('Period'))?{roll:Number(held('Period'))-Number(held('Comma'))}:{}),
      lift: (this.mode === 'walk' && !walkLift) || this.mode === 'war' || this.mode === 'hunt' ? 0 : Number(held('PageUp') || this.mode !== 'space' && held('Space') || button(pad.RT)) - Number(held('PageDown') || this.mode !== 'space' && held('KeyC') || button(pad.LT)),
      sprint: held('ShiftLeft') || held('ShiftRight') || button(pad.LS),
      yaw: 2.4 * clamp(Number(held('ArrowRight')) - Number(held('ArrowLeft')) + axis(2)),
      pitch: 1.8 * clamp(Number(held('ArrowUp')) - Number(held('ArrowDown')) - axis(3)),
    };
  }

  consumeLook() {
    const delta = this.look;
    this.look = { yaw: 0, pitch: 0 };
    return delta;
  }

  dispose() {
    this.listeners.abort();
    this.reset();
  }
}
