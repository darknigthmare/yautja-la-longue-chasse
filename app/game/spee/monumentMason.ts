import * as T from 'three';
import {Morph,type V} from './exoMorph.ts';

/** What the shader of the monuments does with a surface. */
export const MATTER={plain:0,stone:1,metal:2,glass:3} as const;
export type Matter=typeof MATTER[keyof typeof MATTER];
const tint=(hex:number)=>new T.Color(hex);

/** Builds true-size masonry and ironwork in metres: +y up, +z the front, flat faces. */
export class Mason{
  private p:number[]=[];private c:number[]=[];private look:number[]=[];private n:number[]=[];
  private color=tint(0xffffff);private matter:Matter=0;private glow=0;
  readonly fine:boolean;
  constructor(fine=true){this.fine=fine;}
  /** The material of what follows; `glow` lights up at night. */
  use(hex:number,matter:Matter=MATTER.plain,glow=0){this.color=tint(hex);this.matter=matter;this.glow=glow;return this;}
  get triangles(){return this.p.length/9;}
  /** Place reached, for `lay`. */
  get mark(){return this.p.length;}
  tri(a:V,b:V,c:V){
    const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n);
    if(l<1e-9)return;
    for(const q of [a,b,c]){this.p.push(...q);this.n.push(n[0]/l,n[1]/l,n[2]/l);this.c.push(this.color.r,this.color.g,this.color.b);this.look.push(this.matter,this.glow);}
  }
  quad(a:V,b:V,c:V,d:V){this.tri(a,b,c);this.tri(a,c,d);}
  /** A bar of square section between two points. */
  beam(a:V,b:V,w:number,h=w){
    const from=new T.Vector3(...a),to=new T.Vector3(...b),z=to.clone().sub(from).normalize(),x=new T.Vector3(0,1,0).cross(z);
    if(x.lengthSq()<1e-6)x.set(1,0,0);x.normalize();
    const y=z.clone().cross(x),at=(o:T.Vector3,i:number,j:number)=>o.clone().addScaledVector(x,i*w/2).addScaledVector(y,j*h/2).toArray() as V;
    for(const [i,j,k,l] of [[-1,-1,1,-1],[1,-1,1,1],[1,1,-1,1],[-1,1,-1,-1]])this.quad(at(from,k,l),at(to,k,l),at(to,i,j),at(from,i,j));
  }
  /** A block; `top` narrows its upper face. */
  box(x:number,y0:number,y1:number,z:number,w:number,d:number,top=1,topZ=top){
    const r=(k:number,m:number):[number,number][]=>[[x-w/2*k,z-d/2*m],[x+w/2*k,z-d/2*m],[x+w/2*k,z+d/2*m],[x-w/2*k,z+d/2*m]];
    this.prism(r(1,1),y0,y1,r(top,topZ));
  }
  /** Walls and lid over an outline drawn in x and z, whatever its turn. */
  prism(ring:readonly (readonly [number,number])[],y0:number,y1:number,upper=ring){
    const flat=(r:typeof ring)=>r.map(([x,z])=>new T.Vector2(x,z)),clock=T.ShapeUtils.isClockWise(flat(ring));
    ring.forEach((a,i)=>{const j=(i+1)%ring.length,b=ring[j],p:V=[a[0],y0,a[1]],q:V=[b[0],y0,b[1]],s:V=[upper[j][0],y1,upper[j][1]],t:V=[upper[i][0],y1,upper[i][1]];
      if(clock)this.quad(p,q,s,t);else this.quad(q,p,t,s);});
    for(const f of T.ShapeUtils.triangulateShape(flat(upper),[])){
      const [a,b,c]=f.map((i):V=>[upper[i][0],y1,upper[i][1]]),up=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])>0;
      if(up)this.tri(a,b,c);else this.tri(a,c,b);
    }
  }
  /** A turned volume: rows of [radius, height]. */
  lathe(x:number,z:number,rows:readonly (readonly [number,number])[],sides=24){
    const at=(r:number,y:number,j:number):V=>{const a=j/sides*2*Math.PI;return [x+Math.sin(a)*r,y,z+Math.cos(a)*r];};
    for(let i=1;i<rows.length;i++)for(let j=0;j<sides;j++)this.quad(at(...rows[i-1],j),at(...rows[i-1],j+1),at(...rows[i],j+1),at(...rows[i],j));
  }
  /** A wall of `width` centred on x = 0, standing on y = 0, its face on z = 0 and its depth behind, pierced by openings with round, pointed or flat heads. */
  wall(width:number,height:number,depth:number,openings:readonly {x:number;w:number;top:number;foot?:number;head?:'round'|'pointed'|'flat'}[]){
    const s=new T.Shape([[-width/2,0],[width/2,0],[width/2,height],[-width/2,height]].map(([x,y])=>new T.Vector2(x,y)));
    for(const o of openings){
      const foot=o.foot??0,r=o.w/2,path=new T.Path(),steps=this.fine?10:5,pts:[number,number][]=[[o.x-r,Math.max(foot,.02)],[o.x+r,Math.max(foot,.02)]];
      if(o.head==='flat')pts.push([o.x+r,o.top],[o.x-r,o.top]);
      else{const rise=o.head==='pointed'?1.25*r:r;for(let i=0;i<=steps;i++){const a=i/steps*Math.PI,k=o.head==='pointed'?1-Math.abs(1-2*i/steps)**1.7:Math.sin(a);pts.push([o.x+r*(o.head==='pointed'?1-2*i/steps:Math.cos(a)),o.top-rise+k*rise]);}}
      path.setFromPoints(pts.map(([x,y])=>new T.Vector2(x,y)));s.holes.push(path);
    }
    const g=new T.ExtrudeGeometry(s,{depth,bevelEnabled:false}),q=g.getAttribute('position'),v=(i:number):V=>[q.getX(i),q.getY(i),q.getZ(i)-depth];
    for(let i=0;i<q.count;i+=3)this.tri(v(i),v(i+1),v(i+2));
    g.dispose();
  }
  /** Moves what was built since `from`: turned about y by `yaw`, then set down. */
  lay(from:number,x:number,y:number,z:number,yaw=0){return this.apply(from,new T.Matrix4().makeRotationY(yaw).setPosition(x,y,z));}
  apply(from:number,m:T.Matrix4){
    const v=new T.Vector3(),r=new T.Matrix3().getNormalMatrix(m);
    for(let i=from;i<this.p.length;i+=3){
      v.set(this.p[i],this.p[i+1],this.p[i+2]).applyMatrix4(m);this.p[i]=v.x;this.p[i+1]=v.y;this.p[i+2]=v.z;
      v.set(this.n[i],this.n[i+1],this.n[i+2]).applyMatrix3(r).normalize();this.n[i]=v.x;this.n[i+1]=v.y;this.n[i+2]=v.z;
    }
    return this;
  }
  /** Takes in a rounded figure sculpted elsewhere, with its own colours. */
  figure(sculpt:(m:Morph)=>void,detail=this.fine?1:.4){
    const m=new Morph(detail);sculpt(m);
    const g=m.done(),p=g.getAttribute('position'),n=g.getAttribute('normal'),c=g.getAttribute('color'),live=g.getAttribute('live');
    for(const i of g.index!.array){const ao=live.getX(i);this.p.push(p.getX(i),p.getY(i),p.getZ(i));this.n.push(n.getX(i),n.getY(i),n.getZ(i));this.c.push(c.getX(i)*ao,c.getY(i)*ao,c.getZ(i)*ao);this.look.push(this.matter,this.glow);}
    g.dispose();
  }
  done(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(this.n,3));
    g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setAttribute('look',new T.Float32BufferAttribute(this.look,2));
    g.computeBoundingSphere();g.computeBoundingBox();return g;
  }
}

/** Stone laid in courses, rolled iron, glazing: drawn from the place on the monument, so that no picture is loaded. */
export function monumentMaterial(night:{value:number},cold:{value:number}){
  const material=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:60,specular:0x59605f});
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{night,cold});
    shader.vertexShader='attribute vec2 look;varying vec2 looks;varying vec3 spot,facing;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n spot=position;facing=normal;looks=look;');
    shader.fragmentShader=`uniform float night,cold;varying vec2 looks;varying vec3 spot,facing;
float chip(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 h=vec4(0.,1.,57.,58.)+i.x+i.y*57.+i.z*113.;vec4 a=fract(sin(h)*43758.5453),b=fract(sin(h+113.)*43758.5453);vec4 m=mix(a,b,f.z);vec2 k=mix(m.xz,m.yw,f.x);return mix(k.x,k.y,f.y);}
`+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
 float stoneFace=step(abs(looks.x-1.),.2),wide=chip(spot*.21),grain=chip(spot*3.1);
 float seen=1.-smoothstep(.05,.4,max(fwidth(spot.y),length(fwidth(spot.xz))));
 if(cold<.5){
  diffuseColor.rgb*=.86+.2*wide+.1*(grain-.5)*seen;
  if(stoneFace>.5){
   float along=abs(facing.x)>abs(facing.z)?spot.z:spot.x,row=floor(spot.y/.62),line=min(fract(spot.y/.62),1.-fract(spot.y/.62))*.62;
   float bond=fract(along/1.5+.5*mod(row,2.)),post=min(bond,1.-bond)*1.5,upright=1.-step(.6,abs(facing.y));
   diffuseColor.rgb*=1.-.3*seen*upright*(1.-smoothstep(.006,.03,min(line,post)));
   diffuseColor.rgb*=1.+.1*seen*upright*(fract(sin(row*12.9+floor(along/1.5+.5*mod(row,2.))*78.2)*43758.5)-.5);
   // Rain leaves soot under every ledge.
   diffuseColor.rgb*=.9+.1*smoothstep(.2,.7,chip(vec3(spot.x*1.7,spot.y*.12,spot.z*1.7)));
  }
 }`)
      .replace('#include <specularmap_fragment>','float specularStrength=looks.x>2.5?2.4:looks.x>1.5?.55:.05;')
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=vColor.rgb*looks.y*night*(1.-cold);');
  };
  return material;
}
