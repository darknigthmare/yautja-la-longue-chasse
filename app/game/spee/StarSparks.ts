import * as T from 'three';

const spark = /* glsl */`
  attribute vec3 heading;attribute float born,life,speed;
  uniform float now,scale,grain;varying float fade;varying float heat;
  void main(){
    float age=(now-born)/life;
    fade=age<0.||age>1.?0.:(1.-age)*(1.-age);heat=1.-age;
    vec4 p=modelViewMatrix*vec4(position+heading*speed*(1.-exp(-age*2.2)),1.);
    gl_Position=projectionMatrix*p;
    gl_PointSize=fade>0.?clamp(scale*(speed*.03+3.)*grain/max(.5,-p.z),1.5,60.):0.;
  }`;
const parts = [['position', 3], ['heading', 3], ['born', 1], ['life', 1], ['speed', 1]] as const;

/** Glowing shards of a hit in the void. One ring buffer: a new burst takes the place of the oldest. */
export class StarSparks {
  readonly points: T.Points<T.BufferGeometry, T.ShaderMaterial>;
  private next = 0;
  /** `grain` is the size of a shard against those of a battle between ships. */
  constructor(private readonly most: number, grain = 1) {
    const geometry = new T.BufferGeometry();
    for (const [name, size] of parts)
      geometry.setAttribute(name, new T.BufferAttribute(new Float32Array(most * size).fill(name === 'born' ? -1e4 : name === 'life' ? 1 : 0), size));
    this.points = new T.Points(geometry, new T.ShaderMaterial({
      uniforms: {now: {value: 0}, scale: {value: 800}, grain: {value: grain}}, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: spark,
      fragmentShader: `varying float fade,heat;void main(){float d=length(gl_PointCoord-.5)*2.;
        gl_FragColor=vec4(mix(vec3(1.,.2,.04),vec3(1.,.72,.36),heat*heat*heat)*1.3,fade*smoothstep(1.,0.,d));}`,
    }));
    this.points.frustumCulled = false;
  }
  burst(at: T.Vector3, count: number, speed: number, life: number, now: number) {
    const g = this.points.geometry, a = (n: string) => g.getAttribute(n) as T.BufferAttribute;
    for (let i = 0; i < count; i++) {
      const k = this.next = (this.next + 1) % this.most, y = 1 - 2 * (i + .5) / count, r = Math.sqrt(1 - y * y), t = i * 2.39996 + k;
      const s = .35 + .65 * ((i * 7919 % 101) / 101);
      a('position').setXYZ(k, at.x, at.y, at.z); a('heading').setXYZ(k, r * Math.cos(t), y, r * Math.sin(t));
      a('born').setX(k, now); a('life').setX(k, life * (.5 + s / 2)); a('speed').setX(k, speed * s);
    }
    for (const [n] of parts) a(n).needsUpdate = true;
  }
  tick(now: number, renderer: T.WebGLRenderer, cam: T.PerspectiveCamera) {
    const u = this.points.material.uniforms;
    u.now.value = now; u.scale.value = renderer.domElement.height * cam.projectionMatrix.elements[5] * .5;
  }
}
