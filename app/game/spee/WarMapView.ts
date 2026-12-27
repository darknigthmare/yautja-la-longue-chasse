import * as T from 'three';
import {exoHuntBody} from './exoBestiary';
import {identityOf} from './exoIdentity';
import {makeTerrain, surfaceFrame, type ExoTerrain} from './exoTerrain';
import {pointPlace, warWorld} from './exoWar';
import type {ConquestCampaignV1} from '../systems/clanWarConquestV1';

const ROWS = 150, COLS = 300, SLICE = 2600, W = 768, H = 384, OURS = [150, 214, 96], shades = [[206, 92, 48], [188, 60, 52], [214, 136, 60], [160, 66, 86], [196, 110, 92], [178, 98, 44], [146, 78, 58], [212, 104, 74]];
const spot = (p: {lat: number; lon: number}, r = 1) => { const {up} = surfaceFrame(p); return new T.Vector3(up.x, up.y, up.z).multiplyScalar(r); };

/** The world at stake, turning over the table of the council: its true relief and its own colours, the lands of each region,
 * and a mark for every place that can be fought over. */
export class WarMapView {
  readonly scene = new T.Scene();
  readonly camera = new T.PerspectiveCamera(32, 1, .1, 60);
  private readonly globe = new T.Group();
  private readonly ground = new T.SphereGeometry(1, COLS, ROWS);
  private readonly land: T.Mesh;
  private readonly veil: T.Mesh;
  private readonly marks = new T.Group();
  private readonly beam: T.Mesh;
  /** Directions of the vertices, kept while the ground takes its relief. */
  private readonly rays = this.ground.getAttribute('position').clone() as T.BufferAttribute;
  private terrain?: ExoTerrain;
  private tones: T.Color[][] = [];
  private next = 0;
  private world = '';
  private drawn = '';
  private yaw = .6;
  private tilt = .25;
  private goal: {yaw: number; tilt: number} | null = null;
  private time = 0;

  constructor(private readonly still = false) {
    const n = this.ground.getAttribute('position').count; this.ground.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 3).fill(.05), 3));
    this.land = new T.Mesh(this.ground, new T.MeshStandardMaterial({vertexColors: true, roughness: .9}));
    this.veil = new T.Mesh(new T.SphereGeometry(1.031, 128, 64), new T.MeshBasicMaterial({transparent: true, depthWrite: false, toneMapped: false}));
    const air = new T.Mesh(new T.SphereGeometry(1.13, 96, 48), new T.ShaderMaterial({transparent: true, depthWrite: false, side: T.BackSide, blending: T.AdditiveBlending, vertexShader: 'varying vec3 n,p;void main(){vec4 q=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;p=q.xyz;gl_Position=projectionMatrix*q;}',
      fragmentShader: 'varying vec3 n,p;void main(){float k=pow(clamp(dot(normalize(n),normalize(p)),0.,1.),2.6);gl_FragColor=vec4(vec3(1.,.5,.24)*k*.9,k);}'}));
    const stars = new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(Float32Array.from({length: 2700}, (_, i) => { const a = Math.floor(i / 3), y = 1 - 2 * ((a * .618034) % 1), t = a * 2.399963 + Math.sin(a) * .9, r = Math.sqrt(1 - y * y); return 30 * [Math.cos(t) * r, y, Math.sin(t) * r][i % 3]; }), 3));
    this.beam = new T.Mesh(new T.CylinderGeometry(.004, .016, .55, 10, 1, true).translate(0, .275, 0), new T.MeshBasicMaterial({color: 0xffc070, transparent: true, opacity: .75, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false})); this.beam.visible = false;
    const sun = new T.DirectionalLight(0xffe2bd, 3.4); sun.position.set(-3.2, 2.2, 3.4); const rim = new T.DirectionalLight(0xff6a2c, 1.1); rim.position.set(3, -1, -3);
    this.globe.add(this.land, this.veil, this.marks, this.beam); this.scene.background = new T.Color(0x0b0706); this.scene.add(this.globe, air, sun, rim, new T.HemisphereLight(0x8d7a68, 0x2a1a12, .8), new T.Points(stars, new T.PointsMaterial({color: 0xd8c4a8, size: 1.6, sizeAttenuation: false, transparent: true, opacity: .6})));
  }
  /** Another war, another world: its ground is read again, a slice a picture. */
  show(c: ConquestCampaignV1, chosen?: string) {
    const w = warWorld(c), id = w.system + '/' + w.body;
    if (this.world !== id) {
      this.world = id; const body = exoHuntBody(w)!; this.terrain = makeTerrain(body, undefined, w.system); this.next = 0;
      this.tones = identityOf(body).tones.map(t => t.slice(0, 2).map(k => new T.Color(k)));
    }
    const key = id + c.revision; if (this.drawn !== key) { this.drawn = key; this.borders(c); this.places(c); }
    const p = c.regions.flatMap(r => r.points).find(q => q.id === chosen); this.beam.visible = !!p;
    for (const m of this.marks.children) m.userData.on = m.userData.id === chosen;
    if (p) { const at = pointPlace(p), up = spot(at); this.beam.position.copy(up); this.beam.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), up); this.goal = {yaw: -at.lon * Math.PI / 180, tilt: at.lat * Math.PI / 180 * .8}; } else this.goal = null;
  }
  /** No war against this clan yet: a dark sphere waits. */
  clear() { this.world = this.drawn = ''; this.terrain = undefined; this.goal = null; this.beam.visible = false; this.sweep(); (this.veil.material as T.MeshBasicMaterial).opacity = 0; (this.ground.getAttribute('color') as T.BufferAttribute).array.fill(.05); this.ground.getAttribute('color').needsUpdate = true; }
  private read(end: number) {
    const {terrain: t} = this, p = this.ground.getAttribute('position') as T.BufferAttribute, col = this.ground.getAttribute('color') as T.BufferAttribute, n = this.rays, a = new T.Color(), b = new T.Color(); if (!t) return;
    for (; this.next < Math.min(end, p.count); this.next++) {
      const i = this.next, x = n.getX(i), y = n.getY(i), z = n.getZ(i), r = t.radius, high = t.base(x * r, y * r, z * r, true), w = t.province(x * r, y * r, z * r), from = Math.min(1, Math.floor(w)), k = T.MathUtils.clamp(high / 2200 + .42, 0, 1);
      const s = 1 + T.MathUtils.clamp(high / 2600, -.5, 1) * .04; p.setXYZ(i, x * s, y * s, z * s);
      a.copy(this.tones[from][0]).lerp(this.tones[from + 1][0], w - from); b.copy(this.tones[from][1]).lerp(this.tones[from + 1][1], w - from); a.lerp(b, k).multiplyScalar(.62 + .7 * k); col.setXYZ(i, a.r, a.g, a.b);
    }
    p.needsUpdate = col.needsUpdate = true; if (this.next >= p.count) { for (let n = 0; n < 3; n++) { this.soften(p); this.soften(col); } this.ground.computeVertexNormals(); }
  }
  /** Seen from this far, a hill is lost in its country. */
  private soften(a: T.BufferAttribute) {
    const from = a.array.slice(), row = COLS + 1;
    for (let y = 1; y < ROWS; y++) for (let x = 0; x < row; x++) { const l = y * row + (x ? x - 1 : COLS - 1), r = y * row + (x < COLS ? x + 1 : 1), i = y * row + x; for (let c = 0; c < 3; c++) a.array[i * 3 + c] = .4 * from[i * 3 + c] + .15 * (from[l * 3 + c] + from[r * 3 + c] + from[(i - row) * 3 + c] + from[(i + row) * 3 + c]); }
  }
  /** Every place belongs to the region whose mark is nearest. */
  private borders(c: ConquestCampaignV1) {
    if (typeof document === 'undefined') return;
    const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H; const g = canvas.getContext('2d')!, image = g.createImageData(W, H), owner = new Uint8Array(W * H), wave = (x: number, y: number, z: number) => .06 * Math.sin(x * 9 + y * 5) + .045 * Math.sin(z * 14 - x * 7) + .03 * Math.sin(y * 27 + z * 19);
    const seats = c.regions.flatMap((r, i) => r.points.map(p => ({i, v: spot(pointPlace(p))})));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      // The same turn as the texture of a three sphere: u = 0 looks to -x.
      const a = y / H * Math.PI, o = x / W * Math.PI * 2, s = Math.sin(a), X = -Math.cos(o) * s, Y = Math.cos(a), Z = Math.sin(o) * s, k = wave(X, Y, Z); let best = -2; for (const q of seats) { const d = q.v.x * (X + k) + q.v.y * (Y - k) + q.v.z * (Z + k * .7); if (d > best) { best = d; owner[y * W + x] = q.i; } }
    }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, r = owner[i], region = c.regions[r], held = region.owner === 'player', [R, G, B] = held ? OURS : shades[r % shades.length], edge = [1, W, 2, 2 * W].some(o => owner[(i + o) % (W * H)] !== r), n = i * 4, hatch = held || !region.controlPercent ? 0 : (x + y) % 14 < 14 * region.controlPercent / 100 ? 1 : 0, [u, v, w] = hatch ? OURS : [R, G, B];
      image.data[n] = edge ? 255 : u; image.data[n + 1] = edge ? 214 : v; image.data[n + 2] = edge ? 150 : w; image.data[n + 3] = edge ? 190 : held ? 104 : hatch ? 96 : 78;
    }
    g.putImageData(image, 0, 0); const m = this.veil.material as T.MeshBasicMaterial; m.map?.dispose(); m.map = new T.CanvasTexture(canvas); m.map.colorSpace = T.SRGBColorSpace; m.map.wrapS = T.RepeatWrapping; m.map.anisotropy = 4; m.opacity = 1; m.needsUpdate = true;
  }
  private places(c: ConquestCampaignV1) {
    this.sweep(); const seen = new Map<string, number>();
    for (const r of c.regions) for (const p of r.points) {
      const at = pointPlace(p), here = at.lat + '/' + at.lon, n = seen.get(here) ?? 0; seen.set(here, n + 1); const duel = p.modeId === 'chief-duel', done = p.status === 'done', color = done ? 0xa8e070 : duel ? 0xffe0a0 : 0xff8a4a, size = duel ? .034 : .02;
      const m = new T.Group(), up = spot({lat: at.lat + n * 3.2, lon: at.lon + n * 2.4}, 1.036); m.position.copy(up); m.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), up.clone().normalize()); m.userData = {id: p.id, on: false};
      const flat = new T.MeshBasicMaterial({color, toneMapped: false, transparent: true, opacity: done ? .75 : 1}); m.add(new T.Mesh(new T.RingGeometry(size * .72, size, duel ? 3 : 24), flat), new T.Mesh(new T.CircleGeometry(size * (done ? .5 : .28), 16), flat)); this.marks.add(m);
    }
  }
  private sweep() { for (const m of [...this.marks.children]) { m.traverse(o => { if (o instanceof T.Mesh) { o.geometry.dispose(); (o.material as T.Material).dispose(); } }); m.removeFromParent(); } }
  update(dt: number) {
    this.time += dt; if (this.terrain && this.next < this.ground.getAttribute('position').count) this.read(this.next + SLICE);
    if (this.goal) { const k = this.still ? 1 : 1 - Math.exp(-dt * 3); this.yaw += Math.atan2(Math.sin(this.goal.yaw - this.yaw), Math.cos(this.goal.yaw - this.yaw)) * k; this.tilt += (this.goal.tilt - this.tilt) * k; } else { if (!this.still) this.yaw += dt * .05; this.tilt += (.25 - this.tilt) * (1 - Math.exp(-dt * 2)); }
    this.globe.rotation.set(this.tilt, this.yaw, 0, 'XYZ');
    for (const m of this.marks.children) m.scale.setScalar(m.userData.on ? 1.5 + (this.still ? 0 : .22 * Math.sin(this.time * 5)) : 1);
  }
  render(renderer: T.WebGLRenderer) {
    const size = renderer.getSize(s0), before = {tone: renderer.toneMapping, exposure: renderer.toneMappingExposure}, wide = size.x > 900; this.camera.aspect = size.x / Math.max(1, size.y);
    // The table of orders keeps the left side of a wide screen, the lower half of a narrow one.
    this.camera.fov = 32; this.camera.position.set(0, 0, wide ? 5.1 : Math.max(5.6, 4.4 / this.camera.aspect)); if (wide) this.camera.setViewOffset(size.x, size.y, -size.x * .21, 0, size.x, size.y); else this.camera.setViewOffset(size.x, size.y, 0, size.y * .3, size.x, size.y); this.camera.updateProjectionMatrix();
    try { renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15; renderer.setRenderTarget(null); renderer.autoClear = true; renderer.render(this.scene, this.camera); } finally { renderer.toneMapping = before.tone; renderer.toneMappingExposure = before.exposure; }
  }
  dispose() { this.sweep(); (this.veil.material as T.MeshBasicMaterial).map?.dispose(); this.scene.traverse(o => { const m = o as T.Mesh; if (m.geometry) m.geometry.dispose(); if (m.material) for (const x of [m.material].flat()) x.dispose(); }); }
}
const s0 = new T.Vector2();
