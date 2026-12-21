import * as T from 'three';

/** Screen-space projection of a true camera-space destination. A ring is
 * reserved for visible targets. A chevron points out of frame or past a
 * vehicle that would hide the target. Range is already on the helm HUD. */
export function destinationMarker(direction:T.Vector3,c:T.PerspectiveCamera,third:boolean,skiff:boolean){
  const px=direction.x*c.projectionMatrix.elements[0];
  const py=direction.y*c.projectionMatrix.elements[5];
  const left=third?.84:.56,top=.67,bottom=third?.57:.42;
  const bound=Math.max(Math.abs(px)/left,py/top,-py/bottom);
  const clipped=bound> -direction.z;
  const depth=clipped?bound:-direction.z;
  const x=depth>1e-8?px/depth:0;
  let y=depth>1e-8?py/depth:top;
  let arrow=clipped,angle=depth>1e-8?Math.atan2(py,px*c.aspect):Math.PI/2;
  const halfWidth=skiff?Math.min(.7,.44/c.aspect):.87;
  // The portrait skiff sits farther along the chase arm, so a smaller
  // vertical exclusion keeps a centred planet directly marked.
  const halfHeight=skiff?.21+.13*T.MathUtils.smoothstep(c.aspect,.65,1.35):.38;
  if(third&&Math.abs(x)<halfWidth&&Math.abs(y)<halfHeight){
    // Leave the steering axis legible. Never pretend that the displaced
    // chevron is the target itself, especially on a portrait viewport.
    arrow=true;
    if(!clipped)angle=y<0?Math.PI/2:-Math.PI/2;
    y=y<0?-halfHeight:halfHeight;
  }
  return {x,y,angle,arrow};
}

export class VoyageMarker {
  private readonly uniforms={place:{value:new T.Vector2()},span:{value:new T.Vector2()},angle:{value:0},arrow:{value:false}};
  private readonly node=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:this.uniforms,transparent:true,depthWrite:false,depthTest:false,
    vertexShader:`
      uniform vec2 place,span;
      varying vec2 p;
      void main(){p=position.xy;gl_Position=vec4(place+p*span,0.,1.);}
    `,
    fragmentShader:`
      varying vec2 p;
      uniform float angle;
      uniform bool arrow;
      float segment(vec2 q,vec2 a,vec2 b){
        vec2 v=b-a;
        return length(q-a-v*clamp(dot(q-a,v)/dot(v,v),0.,1.));
      }
      void main(){
        vec2 a=vec2(cos(angle),sin(angle));
        vec2 q=vec2(dot(a,p),abs(dot(vec2(-a.y,a.x),p)));
        float r=length(p);
        float mark;
        if(arrow){
          mark=segment(q,vec2(.55,0.),vec2(-.04,.42));
          mark=min(mark,segment(q,vec2(.03,0.),vec2(-.30,.24)));
        }else{
          mark=abs(r-.55);
          vec2 b=abs(p);
          float axis=min(b.x,b.y);
          if(axis<.105)mark=segment(vec2(max(b.x,b.y),axis),vec2(.39,0.),vec2(.82,0.));
        }
        vec3 hue=arrow?vec3(1.,.76,.39):vec3(.44,1.,.94);
        float fill=1.-smoothstep(.032,.068,mark);
        float shadow=1.-smoothstep(.078,.135,mark);
        gl_FragColor=vec4(mix(vec3(.01,.04,.055),hue,fill),shadow*.94);
      }
    `,
  }));

  constructor(){this.node.frustumCulled=false;}

  render(r:T.WebGLRenderer,c:T.PerspectiveCamera,direction:T.Vector3,third:boolean,skiff:boolean,height:number){
    const {x,y,angle,arrow}=destinationMarker(direction,c,third,skiff);
    const u=this.uniforms;
    u.place.value.set(x,y);
    u.span.value.set(1/c.aspect,1).multiplyScalar(Math.min(.132,42/height));
    u.arrow.value=arrow;
    u.angle.value=angle;
    r.render(this.node,c);
  }
  dispose(){
    this.node.geometry.dispose();
    this.node.material.dispose();
  }
}
