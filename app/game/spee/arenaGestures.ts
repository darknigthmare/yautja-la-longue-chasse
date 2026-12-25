/** How each fighter comes into the light: whole-body angles, laid over the resting stance. Interpreted from the
 * directions of `docs/the-pit/CARRIERE_DE_L_ARENE.md`; no source shows these gestures in motion. */
export type EntryGesture = 'stand' | 'hands' | 'raise' | 'crouch' | 'brace' | 'bow' | 'turn' | 'wrap' | 'stomp' | 'roar';
type Angles = {lean?: number; twist?: number; roll?: number; rx?: number; ry?: number; rz?: number; re?: number; lx?: number; ly?: number; lz?: number; le?: number; hr?: number; kr?: number; hl?: number; kl?: number; head?: number};
export const entryPoses: Record<EntryGesture, Angles> = {
  stand: {lean: -.04, head: -.06, rz: .42, re: .4, lz: -.42, le: .4, hr: -.1, kr: -.12, hl: .2, kl: -.2},
  hands: {lean: -.08, head: -.1, rx: .85, ry: .1, rz: .42, re: 1.05, lx: .85, ly: -.1, lz: -.42, le: 1.05, hr: -.06, kr: -.12, hl: .16, kl: -.2},
  raise: {lean: .06, head: .22, rx: 2.7, rz: .14, re: .16, lx: .1, lz: -.36, le: .4, hr: -.1, kr: -.12, hl: .2, kl: -.2},
  crouch: {lean: -.42, head: .24, rx: .5, ry: -.25, rz: .9, re: .8, lx: .5, ly: .25, lz: -.9, le: .8, hr: .75, kr: -1.05, hl: .15, kl: -.95},
  brace: {lean: -.14, head: -.3, rx: .95, ry: -.75, rz: .1, re: 1.5, lx: .8, ly: .3, lz: -.1, le: 1.2, hr: -.05, kr: -.14, hl: .18, kl: -.22},
  bow: {lean: -.24, head: -.42, rx: .2, rz: .3, re: .5, lx: .2, lz: -.3, le: .5, hr: .05, kr: -.16, hl: .16, kl: -.2},
  turn: {lean: -.08, twist: .95, head: .04, rx: .3, rz: .4, re: .7, lx: .25, lz: -.3, le: .5, hr: -.15, kr: -.2, hl: .3, kl: -.3},
  wrap: {lean: -.16, head: -.2, rx: 1.05, ry: -.5, rz: .12, re: 1.2, lx: 1.05, ly: .5, lz: -.12, le: 1.2, hr: -.05, kr: -.14, hl: .2, kl: -.24},
  stomp: {lean: -.3, head: .2, rx: .4, rz: 1, re: .9, lx: .4, lz: -1, le: .9, hr: .45, kr: -.65, hl: -.1, kl: -.55},
  roar: {lean: .24, head: .46, rx: .42, ry: -.35, rz: 1.15, re: .62, lx: .42, ly: .35, lz: -1.15, le: .62, hr: -.12, kr: -.2, hl: .24, kl: -.26},
};
