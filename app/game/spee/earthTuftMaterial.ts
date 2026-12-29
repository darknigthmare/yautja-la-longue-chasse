import * as T from 'three';
import {cellSize} from './grassBlades.ts';
import {Tread} from './earthTufts.ts';

export function tuftMaterial(tread:Tread){
  const u={reach:{value:1},breeze:{value:0},feet:{value:new T.Vector4()},tread:{value:tread.marks}};
  const material=new T.MeshLambertMaterial({side:T.DoubleSide});
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,u);
    shader.vertexShader=`
      uniform float reach,breeze;
      uniform vec4 feet,tread[6];
      attribute vec4 shape,thick;
      attribute vec3 detail,habit;
      varying vec4 blade;
      varying vec3 colourWay;
      float hue(vec2 p){
        vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float lump(vec2 p){
        vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hue(i),hue(i+vec2(1.,0.)),f.x),
          mix(hue(i+vec2(0.,1.)),hue(i+1.),f.x),f.y);
      }
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      // Shift the whole clump by a per-cell offset and wrap it at the
      // edge. The rank and the random bearing do not depend on the eye.
      vec2 place=(fract(position.xy+thick.zw)-.5)*${cellSize};
      vec3 transformed=vec3(place.x,0.,place.y);
      {
        vec3 foot=(instanceMatrix*vec4(transformed,1.)).xyz;
        vec3 seen=(modelMatrix*vec4(foot,1.)).xyz;
        float range=length(seen-cameraPosition),sown=step(1.5,thick.x);
        float t=shape.y,seed=fract(shape.w+thick.z),part=detail.x;
        float stalk=step(.5,part),flower=step(2.5,part);
        vec2 land=foot.xz;
        float district=lump(land*.21);
        float rich=mix(smoothstep(.15,.74,.54*district+.46*lump(land*1.56)),1.,sown);
        // Fade the last possible strand before changing geometry tier.
        float density=mix(1.,.317,smoothstep(3.,6.,range))*
          mix(1.,.24,smoothstep(8.5,13.2,range));
        float kept=min(1.,(thick.x-2.*sown)*mix(.17,1.20,rich))*density*(1.-smoothstep(reach*.52,reach,range));
        float life=smoothstep(0.,mix(.009,.058,density),kept-position.z);
        life*=mix(1.,1.-smoothstep(3.9,5.9,range),stalk);
        life*=mix(1.,step(fract(seed*13.7),habit.y)*(1.-sown),flower);
        float tall=thick.y*life*mix(.5,1.07,rich)*mix(.45+.72*seed,.82+.28*seed,sown);
        tall*=mix(1.,1.36,stalk);
        float a=shape.z+6.2831853*thick.w;
        vec2 spread=vec2(cos(a),sin(a)),axis=vec2(-spread.y,spread.x);
        float gust=lump(land*.17-vec2(breeze*.61,breeze*.24));
        vec2 wind=vec2(.94,.34)*(.09+.65*gust*gust+.052*sin(breeze*4.8+seed*21.));
        vec2 lean=wind+spread*mix(.29+.78*fract(seed*3.7),.12,stalk);
        vec2 away=land-feet.xz;
        float contact=0.;
        if(dot(away,away)<36.&&feet.w>0.){
          for(int i=0;i<6;i++){
            vec2 v=land-tread[i].xz;
            contact=max(contact,tread[i].w*(1.-smoothstep(.007,.088,dot(v,v))));
          }
        }
        float parting=feet.w*(1.-smoothstep(.07,.88,dot(away,away)));
        lean=mix(lean,away/max(.07,length(away))*1.41,parting);
        float bend=min(1.,length(lean)*.77);
        float lift=tall*t*(1.-.39*bend*bend*t)*(1.-.63*contact);
        vec3 offset=vec3(lean.x,0.,lean.y)*tall*t*(.16+.56*t);
        offset.y=lift;
        float halfWidth=(.0032+.0043*fract(seed*7.3))*habit.z;
        halfWidth*=1.+.102*range+.64*smoothstep(6.,14.,range);
        float width=mix(halfWidth*(1.-t*t),.0014,stalk);
        float taper=step(.0001,life)*min(1.,life*3.);
        vec2 margin=axis*(width*shape.x);
        if(part>1.5&&part<4.5){
          float span=mix(.014,.019,flower)*(.64+.61*seed);
          margin+=(axis*detail.y+spread*detail.z)*span;
          offset.y+=.004*step(3.5,part)*abs(shape.x)*life;
        }
        offset.xz+=margin*taper;
        transformed+=transpose(mat3(instanceMatrix))*offset;
        // A folded ribbon has a softer highlight along the rib. Keep
        // diffuse response upward even when viewed through the back.
        vec2 n=spread*(.77-.54*t)-axis*shape.x*.43;
        vNormal=normalize(normalMatrix*vec3(n.x,.62+.42*t,n.y));
        blade=vec4(t,seed,shape.x,part);
        colourWay=vec3(district,habit.x,contact);
      }`);
    shader.fragmentShader=`varying vec4 blade;varying vec3 colourWay;
`+shader.fragmentShader
    .replace('#include <color_fragment>',`
      #include <color_fragment>
      float t=blade.x,seed=blade.y,part=blade.w;
      float straw=step(fract(seed*17.),colourWay.y*.78+.12*colourWay.x);
      float rib=1.-.17*smoothstep(.06,.18,abs(blade.z));
      vec3 green=diffuseColor.rgb*mix(vec3(.58,.68,.49),vec3(1.23,1.17,.77),seed);
      vec3 hay=mix(vec3(.31,.18,.044),vec3(.67,.52,.245),seed);
      diffuseColor.rgb=mix(green,hay,.73*straw);
      if(part>1.5&&part<2.5)diffuseColor.rgb=hay*1.05;
      if(part>2.5&&part<4.5){
        vec3 bloom=mix(vec3(.88,.52,.047),vec3(.93,.88,.68),step(.46,seed));
        if(seed<.14)bloom=vec3(.49,.24,.63);
        diffuseColor.rgb=mix(vec3(.86,.43,.042),bloom,step(3.13,part));
      }
      diffuseColor.rgb*=mix(.31,1.31,smoothstep(0.,1.,t))*
        (.81+.45*colourWay.x)*rib*(1.-colourWay.z*.28);`)
    .replace('#include <normal_fragment_maps>','normal=normalize(vNormal);')
    .replace('#include <lights_fragment_end>',`
      #include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
      float through=pow(max(0.,dot(-geometryViewDir,directLight.direction)),3.);
      reflectedLight.directDiffuse+=directLight.color*diffuseColor.rgb*vec3(.95,1.,.49)*(.04+.39*through)*blade.x;
      #endif`);
  };
  material.customProgramCacheKey=()=>'earth-grass-tufts';
  return {u,material};
}
