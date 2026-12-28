import * as T from 'three';

/** The two breathing hoses of the mask, from its left temple to the nape. They let go one after the other with a jet of gas, then hang under the locks.
 * Part of the clock of the mask spent on them: the plate itself only moves afterwards. */
export const HOSES = .3;
const RINGS = 15, SIDES = 8, TAU = Math.PI * 2, {clamp, smoothstep, lerp} = T.MathUtils, v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
type Line = {socket: T.Vector3; nape: T.Vector3; hang: T.Vector3; r: number; /** Moment of the clock when it comes off. */ at: number};
/** In the space of the skull, eyes at y .112. */
const LINES: Line[] = [
  {socket: v(-.128, .132, -.05), nape: v(-.058, .035, .118), hang: v(-.152, -.105, .012), r: .0125, at: .11},
  {socket: v(-.108, .04, -.068), nape: v(-.046, -.004, .112), hang: v(-.128, -.15, .03), r: .0108, at: .21},
];
/** How far hose `i` has come loose, 0 plugged and 1 hanging. */
export const loose = (i: number, off: number) => smoothstep(off, LINES[i].at, LINES[i].at + .1);
/** Where the hand that pulls them goes, in the space of the skull, and how much it is at it. */
export function pull(off: number, out: T.Vector3) {
  const [a, b] = LINES, second = smoothstep(off, a.at + .05, b.at - .01), l = second > .5 ? b : a, gone = smoothstep(off, l.at, l.at + .06);
  out.lerpVectors(a.socket, b.socket, second); out.x -= .045 + .09 * gone * (1 - (second > .5 ? 0 : second)); out.y -= .03 * gone; return smoothstep(off, .02, .09) * (1 - smoothstep(off, b.at + .05, HOSES + .04));
}

export class MaskHoses {
  readonly root = new T.Group();
  private readonly geometry = new T.BufferGeometry();
  private readonly gas: T.Points<T.BufferGeometry, T.ShaderMaterial>;
  private was = -1;
  constructor(rubber: T.Material) {
    const n = LINES.length * (RINGS + 1) * (SIDES + 1), index: number[] = [];
    for (let l = 0; l < LINES.length; l++) for (let i = 0; i < RINGS; i++) for (let k = 0; k < SIDES; k++) { const a = l * (RINGS + 1) * (SIDES + 1) + i * (SIDES + 1) + k, b = a + SIDES + 1; index.push(a, b, a + 1, b, b + 1, a + 1); }
    for (const name of ['position', 'normal']) this.geometry.setAttribute(name, new T.BufferAttribute(new Float32Array(n * 3), 3)); this.geometry.setAttribute('uv', new T.BufferAttribute(new Float32Array(n * 2), 2)); this.geometry.setIndex(index);
    const mesh = new T.Mesh(this.geometry, rubber); mesh.name = 'mask-hoses'; mesh.castShadow = true; mesh.frustumCulled = false;
    const grains = new T.BufferGeometry(), seeds = new Float32Array(44 * 3); for (let i = 0; i < 44; i++) seeds.set([i % 2, (i * .618) % 1, (i * .755) % 1], i * 3); grains.setAttribute('position', new T.BufferAttribute(seeds, 3));
    // Cold gas under pressure: thin and fast at the socket, wide and pale a hand further.
    this.gas = new T.Points(grains, new T.ShaderMaterial({transparent: true, depthWrite: false, uniforms: {off: {value: 0}, ends: {value: LINES.map(l => l.socket)}, starts: {value: LINES.map(l => l.at)}},
      vertexShader: `uniform float off;uniform vec3 ends[2];uniform float starts[2];varying float a;void main(){int i=int(position.x+.5);float s=position.y,q=position.z,t=(off-starts[i])*9.-s*.55,k=clamp(t/.75,0.,1.);
        vec3 p=ends[i]+vec3(-(.03+.26*q)*sqrt(k),.1*k*k+(s-.5)*.13*k,(fract(s*7.3+q)-.5)*.17*k-.05*k);a=step(0.,t)*(1.-k)*(1.-k)*.95;vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=a>0.?(.02+.11*k)*projectionMatrix[1][1]*460./max(.2,-m.z):0.;}`,
      fragmentShader: 'varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(.82,.87,.88),a*pow(max(0.,1.-r),1.6));}'}));
    this.gas.name = 'mask-gas'; this.gas.frustumCulled = false; this.gas.visible = false; this.root.add(mesh, this.gas); this.set(0);
  }
  /** Follows the clock of the mask; costs nothing while it stands still. */
  set(off: number) {
    if (off === this.was) return; this.was = off;
    const p = this.geometry.getAttribute('position') as T.BufferAttribute, normal = this.geometry.getAttribute('normal') as T.BufferAttribute, uv = this.geometry.getAttribute('uv') as T.BufferAttribute; let n = 0;
    LINES.forEach((l, index) => {
      // The end springs away from the socket before it falls.
      const k = loose(index, off), kick = Math.sin(Math.PI * k), end = l.socket.clone().lerp(l.hang, k * k); end.x -= .07 * kick; end.z += .02 * kick;
      const slack = l.nape.distanceTo(end), out = v(-1, lerp(.12, -.5, k), lerp(.35, .1, k)).normalize(), curve = new T.CubicBezierCurve3(end, end.clone().addScaledVector(out, clamp(.17 - slack * .3, .05, .12)), l.nape.clone().add(v(-.085, lerp(-.01, -.06, k), -.004)), l.nape), frames = curve.computeFrenetFrames(RINGS), at = v(0, 0, 0), side = v(0, 0, 0);
      for (let i = 0; i <= RINGS; i++) {
        const t = i / RINGS, r = l.r * (i < 2 ? 1.5 : 1 + .1 * (i % 2)); curve.getPointAt(t, at);
        for (let j = 0; j <= SIDES; j++, n++) { const a = j / SIDES * TAU; side.copy(frames.normals[i]).multiplyScalar(-Math.cos(a)).addScaledVector(frames.binormals[i], Math.sin(a)); normal.setXYZ(n, side.x, side.y, side.z); p.setXYZ(n, at.x + side.x * r, at.y + side.y * r, at.z + side.z * r); uv.setXY(n, t * 3, j / SIDES); }
      }
    });
    p.needsUpdate = normal.needsUpdate = uv.needsUpdate = true; const g = this.gas; g.material.uniforms.off.value = off; g.visible = off > LINES[0].at && off < .46;
  }
}
