import * as T from 'three';
import type { PlanetFrame } from './planetFrame.ts';
import { tangent, GroundRing, type Chart } from './planetGrid.ts';
import { soilShader, type ShoreTile } from './planetSoil.ts';
import { GroundCover } from './planetCover.ts';

export class PlanetGround {
  readonly root=new T.Group();
  private chart?:Chart;
  private rings=new Map<number,GroundRing>();
  private material:T.ShaderMaterial;
  private eye=new T.Vector3();
  private cover=new GroundCover();

  constructor(day?:T.Texture,night?:T.Texture,shore?:ShoreTile) {
    this.material=soilShader(this.cover.contacts,this.cover.center,day,night,shore);
    this.root.name='Terre · relief WGS84';
    this.root.matrixAutoUpdate=false;
    this.root.add(this.cover.root);
  }

  update(frame:PlanetFrame,sun:T.Vector3,time=frame.time) {
    const agl=Math.max(0,frame.agl);
    this.root.visible=agl<110000;
    if(!this.root.visible) return;
    const here=tangent(frame.lat,frame.lon);
    const eye=this.eye.setFromMatrixPosition(here.matrix);
    if(this.chart) eye.applyMatrix4(this.chart.inverse);
    // This 3D test also catches jumps to the opposite side of the planet.
    if(!this.chart || eye.lengthSq()>65536**2) {
      this.chart=here;
      eye.set(0,0,0);
    }
    const chart=this.chart;
    this.root.matrix.multiplyMatrices(here.inverse,chart.matrix);
    this.root.matrixWorldNeedsUpdate=true;
    this.cover.update(chart,eye.x,eye.z,agl,time,frame.thermal);
    const scale=Math.max(.5,agl/110,Math.min(agl/30,Math.abs(frame.speed)*.016));
    const fade=T.MathUtils.clamp(agl*6.5,65000,655000);
    const first=Math.floor(Math.log2(scale)),last=Math.ceil(Math.log2(1.42*fade/17));
    const u=this.material.uniforms;
    u.earthBasis.value.copy(chart.matrix);
    u.center.value.set(eye.x,eye.z);
    u.sunlight.value.copy(sun);
    u.hasMap.value=Number(u.earthDay.value!==u.noiseMap.value && !!u.earthDay.value.image);
    u.hasNight.value=Number(u.earthNight.value!==u.noiseMap.value && !!u.earthNight.value.image);
    u.heightScale.value=scale;
    u.clockTime.value=time;
    u.thermal.value=frame.thermal?1:0;
    u.fadeStart.value=fade;
    u.opacity.value=1-T.MathUtils.smoothstep(agl,55000,110000);
    for(const ring of this.rings.values()) ring.mesh.visible=false;
    for(let i=first;i<=last;i++) {
      let ring=this.rings.get(i);
      if(!ring) {
        ring=new GroundRing(2**i,this.material);
        this.root.add(ring.mesh);
        this.rings.set(i,ring);
      }
      ring.mesh.visible=true;
      ring.update(chart,eye.x,eye.z,i===first);
    }
  }

  invalidate(){this.chart=undefined;}

  dispose() {
    this.root.removeFromParent();
    this.material.dispose();
    this.cover.dispose();
    for(const ring of this.rings.values()) ring.geometry.dispose();
    this.rings.clear();
    this.root.clear();
  }
}
