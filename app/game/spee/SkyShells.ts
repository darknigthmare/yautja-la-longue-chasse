import * as T from 'three';
import {airScale,airStrength,auroraHues} from './airLayers';
import {duskExtinction,exoAir} from './exoSky';
import {seedOf,type StarNode} from './starCatalog';
import {STAR_NOISE} from './starNoise';

/** The air of a world seen from any height, layer by layer: haze, high blue band, night clouds, airglow,
 * curtains of light around the poles, then the last thin halo. Everything is found by geometry, nothing is marched. */
export class SkyShells{
  private readonly u={
    noiseMap:{value:null as T.Texture|null},centre:{value:new T.Vector3()},height:{value:1},metres:{value:1},scale:{value:1},sun:{value:new T.Vector3()},axis:{value:new T.Vector3()},
    ray:{value:new T.Vector3()},dusk:{value:new T.Vector3()},mie:{value:.02},haze:{value:1},glow:{value:1},strength:{value:1},
    low:{value:new T.Color()},high:{value:new T.Color()},time:{value:0},gas:{value:0},
  };
  private readonly scene=new T.Scene();
  private readonly mesh=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:this.u,depthTest:false,depthWrite:false,transparent:true,blending:T.CustomBlending,
    blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,
    vertexShader:`
      varying vec3 sky;
      void main(){
        sky=vec3(position.xy/vec2(projectionMatrix[0][0],projectionMatrix[1][1]),-1.)*mat3(viewMatrix);
        gl_Position=vec4(position.xy,0.,1.);
      }`,
    fragmentShader:STAR_NOISE+`
      varying vec3 sky;
      uniform vec3 centre,sun,axis,ray,dusk,low,high;
      uniform float height,metres,scale,mie,haze,glow,strength,time,gas;
      const float PI=3.14159265;
      float rs,least,ground;
      /** Way left to fly inside the sphere that stands h above the ground, in radii. */
      float path(float h){
        float disc=(h-least)*(2.+h+least);
        if(disc<=0.)return 0.;
        float q=sqrt(disc);
        return max(0.,min(q-rs,ground)-max(0.,-q-rs));
      }
      /** Air crossed in a layer, counted in times its own thickness. */
      float layer(float km,float wide){
        float k=1000.*scale/metres,h=km*k,w=wide*k;
        return .3*(path(h+w)-path(h-w))/w+.4*(path(h+w*.5)-path(h-w*.5))/w;
      }
      /** Seen face on a thin layer is lost against the ground: only its slant gives it away. */
      float rim(float m){return m*m/(m+5.);}
      float up(float h,float s,float H){
        float x=(1.+max(0.,h))/H,z=sqrt(x*.5)*s;
        return sqrt(PI*x*.5)*exp(-max(0.,h)/H)*1.128379/(z+sqrt(z*z+1.273240));
      }
      /** Column of air that thins with height, 1 for a straight look up from the ground. */
      float column(float s,float km){
        float H=km*1000.*scale/metres;
        if(s>=0.)return up(height,s,H);
        if(ground<1e8)return max(0.,up(0.,sqrt(max(0.,-least*(2.+least))),H)-up(height,-s,H));
        return max(0.,2.*sqrt(PI*(1.+least)/H*.5)*exp(-least/H)-up(height,-s,H));
      }
      float rnd(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      float waves(vec3 p){return 2.*(noise3(p+40.)-.5)+(noise3(p*2.3+9.)-.5);}
      /** Folded curtains standing on a ring around both magnetic poles, on the night side. */
      float curtain(vec3 p){
        float lat=dot(p,axis),ring=abs(lat);
        if(ring<.8||ring>.985)return 0.;
        float night=smoothstep(.14,-.12,dot(p,sun));
        if(night<=0.)return 0.;
        vec3 q=p*sign(lat);
        float fold=.034*waves(q*11.+time*.02)+.009*waves(q*43.-time*.05),f=0.;
        for(int k=0;k<3;k++){
          float d=(ring-.913-float(k)*.021+fold*(1.+.4*float(k)))/(.0016+.0011*float(k));
          f+=exp(-d*d)*clamp(.5+1.2*waves(q*7.+float(k)*4.+time*.03),0.,1.3);
        }
        float rays=.35+1.1*noise3(q*190.+vec3(0.,time*.7,0.));
        return max(0.,f)*rays*night+.035*night*exp(-pow((ring-.93)/.03,2.));
      }
      void main(){
        vec3 d=normalize(sky),o=-centre,out3=vec3(0.);
        float r=length(o),s=dot(d,o)/r;
        rs=dot(d,o);
        // Lowest height of the line of sight, kept exact close to the ground.
        float side=length(cross(d,o/r));
        least=height-r*s*s/(1.+side);
        ground=s<0.&&least<0.?-rs-sqrt(max(0.,-least*(2.+least))):1e9;
        float near=ground<1e8?ground:max(0.,-rs);
        vec3 foot=normalize(o+d*near);
        float mu=dot(foot,sun),day=smoothstep(-.16,.16,mu),face=dot(d,sun);
        // Haze: the colour of the air by day, burnt by the long way of light at dusk.
        vec3 ext=ray+mie;
        float mass=column(s,8.5),air=mass*haze*strength;
        vec3 veil=1.-exp(-ext*air);
        vec3 lit=day*exp(-(dusk+mie)*.55/(max(0.,mu)+.09));
        float pr=.75*(1.+face*face),pm=.4224/pow(1.5776-1.52*face,1.5);
        out3+=veil*lit*(ray*pr*1.25+mie*min(pm,9.)*.5)/ext;
        float alpha=dot(veil,vec3(1./3.))*(.5+.5*day);
        if(gas<.5){
          // Low on the horizon the thick air swallows the lights that hang above it.
          float clear=glow*strength*exp(-.055*mass);
          vec3 tone=ray/max(ray.r,max(ray.g,ray.b));
          float dawn=exp(-pow((mu+.06)/.13,2.)),night=1.-day;
          // The high band keeps the coldest light and stays lit when the ground is dark.
          float blue=1.-exp(-.05*rim(layer(26.,13.)));
          out3+=haze*strength*blue*mix(vec3(.12,.24,.62),tone*vec3(.35,.45,.8),.4)*(smoothstep(-.24,.1,mu)*.62+.7*dawn);
          float streak=.45+1.1*waves(foot*vec3(130.,34.,90.)+time*.01);
          out3+=haze*strength*(1.-exp(-.07*rim(layer(83.,2.4))))*vec3(.62,.82,1.)*(.05*day+.75*dawn)*clamp(streak,.1,1.);
          // Airglow: a hair of light all around the night.
          out3+=clear*(1.-exp(-.035*rim(layer(96.,4.))))*mix(low,vec3(.6,1.,.55),.5)*(.05+.2*night);
          out3+=clear*(1.-exp(-.03*rim(layer(250.,70.))))*high*(.02+.09*night);
          out3+=haze*strength*(1.-exp(-.02*column(s,240.)))*mix(tone,vec3(.4,.5,1.),.5)*.055*(.3+day);
          // Polar curtains: the same drawing met at rising heights makes standing sheets.
          vec3 sheet=vec3(0.);
          float shift=rnd(gl_FragCoord.xy);
          for(int i=0;i<11;i++){
            float g=(float(i)+shift)/11.,h=(100.+165.*g*g)*1000.*scale/metres,disc=(h-least)*(2.+h+least);
            if(disc<=0.)continue;
            float q=sqrt(disc);
            vec3 hue=mix(low,high,smoothstep(.2,.95,g))*exp(-2.3*g)*(.3+g);
            for(int k=0;k<2;k++){
              float t=k==0?-q-rs:q-rs;
              if(t<=0.||t>ground)continue;
              vec3 p=normalize(o+d*t);
              sheet+=hue*curtain(p)*min(5.,1./max(.12,abs(dot(d,p))));
            }
          }
          out3+=sheet*clear*.34;
        }
        gl_FragColor=vec4(1.-exp(-out3*1.25),alpha);
        #include <colorspace_fragment>
      }`,
  }));
  constructor(noise:T.Texture){this.u.noiseMap.value=noise;this.mesh.frustumCulled=false;this.scene.add(this.mesh);}
  /** centre: from the eye to the world, in its radii. haze goes with the globe, glow also reaches the ground at night. */
  render(renderer:T.WebGLRenderer,cam:T.Camera,b:StarNode,tint:number,centre:T.Vector3,altitude:number,sun:T.Vector3,time:number,haze:number,glow:number){
    const {u}=this,air=exoAir(tint,.3,0),seed=seedOf(b.id),tilt=b.tilt+.16+seed%23/100,turn=seed%628/100,[low,high]=auroraHues(seed);
    u.centre.value.copy(centre);u.height.value=altitude/b.radius;u.metres.value=b.radius;u.scale.value=airScale(b);u.strength.value=airStrength(b);
    u.sun.value.copy(sun);u.axis.value.set(-Math.sin(tilt)*Math.cos(turn),Math.cos(tilt),Math.sin(tilt)*Math.sin(turn));
    u.ray.value.set(...air.rayleigh);u.dusk.value.set(...duskExtinction(air));u.mie.value=air.mie;
    u.low.value.setHex(low);u.high.value.setHex(high);u.time.value=time%3600;u.haze.value=haze;u.glow.value=glow;u.gas.value=Number(b.kind==='gas-giant');
    renderer.render(this.scene,cam);
  }
  dispose(){this.mesh.geometry.dispose();this.mesh.material.dispose();}
}

/** Burning air around the hull, drawn out along the way of the craft. */
export class EntryFire{
  private readonly u={way:{value:new T.Vector3()},heat:{value:0},time:{value:0},still:{value:0}};
  private readonly scene=new T.Scene();
  private readonly mesh=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:this.u,depthTest:false,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec3 sky;varying vec2 at;
      void main(){
        at=position.xy;sky=vec3(position.xy/vec2(projectionMatrix[0][0],projectionMatrix[1][1]),-1.);
        gl_Position=vec4(position.xy,0.,1.);
      }`,
    fragmentShader:`
      varying vec3 sky;varying vec2 at;uniform vec3 way;uniform float heat,time,still;
      float rnd(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      float soft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(rnd(i),rnd(i+vec2(1.,0.)),f.x),mix(rnd(i+vec2(0.,1.)),rnd(i+1.),f.x),f.y);}
      void main(){
        vec3 d=normalize(sky),a=normalize(abs(way.y)<.9?cross(way,vec3(0.,1.,0.)):cross(way,vec3(1.,0.,0.))),b=cross(way,a);
        // Angle from the way ahead, and place around it: the flames run from one end to the other.
        float back=acos(clamp(dot(d,way),-1.,1.));
        vec2 round=normalize(vec2(dot(d,a),dot(d,b))+1e-5);
        float run=time*(still>.5?.6:7.),n=0.;
        n+=soft(vec2(round.x*9.+round.y*3.,back*2.2-run));
        n+=.6*soft(vec2(round.y*23.-round.x*11.,back*3.1-run*1.6));
        float line=pow(max(0.,soft(round*46.+7.)*1.1-.1),5.)*soft(vec2(round.x*61.,back*2.-run*2.2));
        float edge=smoothstep(.25,1.25,length(at*vec2(.8,.95))),flame=smoothstep(.55,1.3,n);
        float power=heat*(edge*(.22+.9*flame)+.16*flame+1.5*line*edge);
        vec3 hue=mix(vec3(1.,.24,.05),vec3(1.,.66,.3),smoothstep(.1,.8,power));
        gl_FragColor=vec4(mix(hue,vec3(.86,.78,1.),.5*smoothstep(.7,1.3,power))*power*.85,1.);
      }`,
  }));
  constructor(){this.mesh.frustumCulled=false;this.scene.add(this.mesh);}
  /** way: direction of travel in the frame of the camera. */
  render(renderer:T.WebGLRenderer,cam:T.Camera,way:T.Vector3,heat:number,time:number,still:boolean){
    this.u.way.value.copy(way);this.u.heat.value=heat;this.u.time.value=time%600;this.u.still.value=Number(still);
    renderer.render(this.scene,cam);
  }
  dispose(){this.mesh.geometry.dispose();this.mesh.material.dispose();}
}
