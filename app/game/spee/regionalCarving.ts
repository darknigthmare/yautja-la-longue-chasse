import * as T from 'three';
import {clad} from './matter';

type Point=[number,number,number];
type Core=[number,number,number,number];
const {sin,cos,PI}=Math;
const section=(x:number,y:number,z:number,r:number,d:number,n:number,a:number):Point[]=>
  Array.from({length:n},(_,i)=>[x+r*cos(a+2*PI*i/n),y,z-d*sin(a+2*PI*i/n)]);
const paint=new T.Color();

/** One instance buffer per model group. Geometry is cut from
 * planar facets. A luminous vein uses the same draw as the host rock. */
export class Carving{
  private xyz:number[]=[];
  private tint:number[]=[];
  private shine:number[]=[];
  private sequence=0;
  constructor(readonly fine:boolean){}
  private tri(a:Point,b:Point,c:Point,color:number,light:number){
    this.xyz.push(...a,...b,...c);
    paint.setHex(color);
    const v=.93+.088*Math.sin(this.sequence++*14.317);
    for(const p of [a,b,c]){
      const weight=v*Math.min(1.09,.61+Math.max(0,p[1])*.64);
      this.tint.push(paint.r*weight,paint.g*weight,paint.b*weight);
      this.shine.push(light);
    }
  }
  private bands(color:number,rings:Point[][],light=0){
    const first=rings[0],last=rings[rings.length-1],n=first.length;
    for(let i=1;i<rings.length;i++)for(let j=0;j<n;j++){
      const a=rings[i-1],b=rings[i],k=(j+1)%n;
      this.tri(a[j],a[k],b[k],color,light);this.tri(a[j],b[k],b[j],color,light);
    }
    for(let j=1;j<n-1;j++){
      this.tri(first[0],first[j+1],first[j],color,light);this.tri(last[0],last[j],last[j+1],color,light);
    }
  }
  box(c:number,x:number,y:number,z:number,w:number,h:number,d:number,l=0){
    this.bands(c,[section(x,y-h/2,z,w*.7071,d*.7071,4,PI*.25),section(x,y+h/2,z,w*.7071,d*.7071,4,PI*.25)],l);
  }
  pillar(c:number,x:number,z:number,w:number,d:number,bottom:number,top:number,k=.4,drift=0,light=0,turn=0){
    const n=this.fine?7:4;
    this.bands(c,[section(x,bottom,z,w,d,n,turn),section(x+drift,top,z,w*k,d*k,n,turn+.09)],light);
  }
  stone(c:number,x:number,y:number,z:number,w:number,h:number,d:number,l=0){
    const turn=(x*.87+y*25+z)*.7;
    const rings=[section(x,y-h,z,.72*w,.61*d,this.fine?6:4,turn)];
    if(this.fine)rings.push(section(x,y-.07*h,z,w,d,6,turn+.19));
    rings.push(section(x+w*.084,y+h,z,w*.47,d*.56,this.fine?6:4,turn+.43));
    this.bands(c,rings,l);
  }
  /** Parallel transport along a horn, strut or root. The final cross
   * section can taper to a tooth without flipping the faces at its tip. */
  sweep(c:number,path:Core[],l=0){
    const points=path.map(p=>new T.Vector3(p[0],p[1],p[2])),n=this.fine?6:3;
    const east=new T.Vector3(),north=new T.Vector3(),tangent=new T.Vector3();
    const rings=points.map((p,i)=>{
      tangent.subVectors(points[Math.min(i+1,points.length-1)],points[Math.max(0,i-1)]).normalize();
      if(!i||Math.abs(east.dot(tangent))>.97){
        if(Math.abs(tangent.z)<.86)east.set(0,0,1);else east.set(1,0,0);
      }
      east.addScaledVector(tangent,-east.dot(tangent)).normalize();
      north.crossVectors(tangent,east);
      return Array.from({length:n},(_,j):Point=>{
        const a=PI*2*j/n,r=path[i][3];
        return p.clone().addScaledVector(east,r*cos(a)).addScaledVector(north,r*sin(a)).toArray();
      });
    });
    this.bands(c,rings,l);
  }
  build(name:string,grand:boolean){
    const group=new T.Group(),geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(this.xyz,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(this.tint,3));
    geo.setAttribute('vein',new T.Float32BufferAttribute(this.shine,1));
    geo.computeBoundingBox();
    const box=geo.boundingBox!,center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());
    // Dimensions above ground follow the references. Roots run into
    // the actual subsoil to follow local slopes in the instanced mesh.
    geo.translate(-center.x,0,-center.z);
    const top=geo.boundingBox!.max.y;
    geo.scale(1/size.x,1/top,1/size.z);geo.computeVertexNormals();
    const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.89,metalness:.036});
    if(this.fine)clad(m,'pebble',grand?11.2:1.75,.27,.39);
    const shader=m.onBeforeCompile,key=m.customProgramCacheKey(),fine=this.fine;
    m.onBeforeCompile=(s,r)=>{
      if(fine)shader.call(m,s,r);
      s.vertexShader='attribute float vein;varying float vVein;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
        vVein=vein;
        #if defined(USE_INSTANCING_COLOR)
          float drift=instanceColor.b-1.,top=max(0.,position.y);
          // Bend in model space. Variant colour is a stable per-site
          // attribute, independent of visibility or the instance index.
          vec2 bend=vec2(sin(6.*top+17.*drift),cos(4.*top-9.*drift));
          transformed.xz+=top*drift*bend*.31;
          float ridge=sin(21.*position.x+11.*position.z+24.*drift);
          transformed.y+=ridge*top*drift*.51;
        #endif`);
      s.fragmentShader='varying float vVein;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vVein*diffuseColor.rgb;');
    };
    m.customProgramCacheKey=()=>'paysage-'+key;
    group.add(new T.Mesh(geo,m));group.name=name;
    return group;
  }
}
