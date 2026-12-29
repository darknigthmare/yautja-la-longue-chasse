import * as T from 'three';
import type {FloraUniforms} from './exoFlora';
import {MATTER_GLSL, matterTexture} from './matter';

/** Instance values that pose and dress one individual. */
export const LIVE_SLOTS = {
  /** Stride phase, amplitude of the walk, head pitch (or lunge of a plant), opening of the jaw. */
  gait: 4,
  /** Agitation, crouch, own seed, warning light. */
  mood: 4,
  /** Pattern, repeats per metre, depth, 1 when the body stands upright. */
  mark: 4,
  /** Second colour, then how many times larger than a beast the grain of the skin is. */
  tone: 4,
} as const;

/** The skeleton lives in the vertices. Nothing is posed on the processor. */
const LIVE_GLSL = `
attribute vec4 live,rig,joint,gait,mood,mark,tone;
uniform float exoClock,exoGust;
varying vec4 vLive,vMark,vTone;varying vec3 hide,vScar;varying float vWarn;
vec3 liveX(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(v.x,c*v.y-s*v.z,s*v.y+c*v.z);}
vec3 liveZ(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(c*v.x-s*v.y,s*v.x+c*v.y,v.z);}
vec3 liveAxis(vec3 v,vec3 k,float a){float c=cos(a);return v*c+cross(k,v)*sin(a)+k*dot(k,v)*(1.-c);}
void livePose(inout vec3 p,inout vec3 n){
  float w=rig.z,k=rig.w,beat=gait.x+rig.y;vec3 at=joint.xyz,nape=vec3(0.,joint.w,live.w);
  float drop=mood.y;
  if(rig.x<.5)p+=n*.007*sin(exoClock*1.7+mood.z*6.);
  else if(rig.x<1.5){
    // Forward while it lifts, back while it carries: the sole holds the ground.
    float a=gait.y*k*sin(beat);
    p=at+liveX(p-at,a);n=liveX(n,a);
    p.y+=gait.y*at.y*.2*w*w*max(0.,cos(beat));
    drop*=1.-w;
  }else if(rig.x<2.5){
    float s=k*w*w*(.55*sin(beat*.5-w*2.2)*(.35+gait.y)+.1*sin(exoClock*1.1+mood.z*9.-w*2.)+.5*mood.x*sin(exoClock*10.-w*4.));
    p.x+=s;p.y+=k*w*w*mood.x*.3;
  }else if(rig.x<4.5){
    if(gait.w<-.5)p=nape;
    if(rig.x>3.5){p=at+liveX(p-at,-gait.w*k);n=liveX(n,-gait.w*k);w=1.;}
    p=nape+liveX(p-nape,gait.z*w);n=liveX(n,gait.z*w);
  }else if(rig.x<5.5){
    float a=k*(.12+gait.y*(.72*sin(gait.x-w*.9)+.1));
    p=at+liveZ(p-at,a*(.55+.45*w));n=liveZ(n,a);
  }else if(rig.x<7.5){
    float d=w*w*k,wind=.35+min(2.,exoGust*.1);
    p.x+=d*(.11*wind*sin(exoClock*1.35+rig.y+mood.z*9.)+mood.x*.42*sin(exoClock*8.5+rig.y*2.7-w*5.));
    p.z+=d*(.09*wind*cos(exoClock*1.1+rig.y*1.7+mood.z*7.)+mood.x*.34*cos(exoClock*7.3+rig.y*1.9-w*4.));
    if(rig.x>6.5){
      vec3 o=vec3(sin(rig.y),0.,-cos(rig.y));float a=gait.w*k;
      p=at+liveAxis(p-at,vec3(-o.z,0.,o.x),-a);n=liveAxis(n,vec3(-o.z,0.,o.x),-a);w=1.;
    }
    p.z-=gait.z*w*w;p.y-=abs(gait.z)*.22*w*w;drop*=w;
  }else if(rig.x<8.5){
    float a=.62*gait.y*k*sin(beat)+mood.x*rig.w;
    p=at+liveX(p-at,a*(.7+.3*w));n=liveX(n,a);
  }else p.x+=k*sin(gait.x-w*7.)*(.3+.7*gait.y)*smoothstep(0.,.22,w);
  p.y-=drop;
}
`;

/** Skin, plate, leaf, bark and cloth of every catalogued being, in one shader. */
/** Up in the crowns, what grows between the eye and the hunter opens, and stays as a frame at the edges. */
const CROWN = `if(exoCrown>0.){float crownGrain=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
      if(vViewPosition.z<exoCrown*mix(2.7,4.3,crownGrain)*(1.-smoothstep(.5,1.05,length(vViewPosition.xy)/max(.1,vViewPosition.z))))discard;}`;
export function livingMaterial(uniforms: FloraUniforms, open = false) {
  const m = new T.MeshLambertMaterial({vertexColors: true, side: open ? T.DoubleSide : T.FrontSide});
  // Inside the carrier the key is a lamp. There is no atmospheric pass
  // to insert the cloud visibility function into this program.
  if(uniforms.indoorLight)m.customProgramCacheKey=()=> 'ward-living-1';
  m.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms, {mMap: {value: matterTexture()}});
    shader.vertexShader = 'varying vec3 hideOut;\n' + LIVE_GLSL + shader.vertexShader.replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
      vec3 liveAt=position;hideOut=normal;livePose(liveAt,objectNormal);
      vLive=live;vMark=mark;vTone=tone;vWarn=mood.w;vScar=vec3(position.x,position.y,position.z-live.w)/max(.2,joint.w);
      hide=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz))/tone.w;`)
      .replace('#include <begin_vertex>', 'vec3 transformed=liveAt;');
    shader.fragmentShader = `${uniforms.indoorLight?'const float exoSunShade=1.;':''}
      ${MATTER_GLSL}
      varying vec3 hideOut;varying vec4 vLive,vMark,vTone;varying vec3 hide,vScar;varying float vWarn;uniform sampler2D grainMap;uniform float wet,loose;uniform vec3 looseTint;
      float hideHeight,hideGloss,hideThin;
      float hideNoise(vec3 p){
        vec3 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
        vec2 a=mod(i.xy+vec2(37.,17.)*i.z,256.),b=a+vec2(37.,17.);
        return mix(textureLod(grainMap,(a+u.xy+.5)/256.,0.).r,textureLod(grainMap,(b+u.xy+.5)/256.,0.).r,u.z);
      }
      /** Healed wounds of a named beast, on its flanks and shoulders: three claw lines, burns, punctures. */
      vec3 hideScar(vec3 coat,float code,float rough){
        float cuts=mod(code,4.),burns=mod(floor(code/4.),4.),holes=floor(code/16.),side=vScar.x>0.?1.:0.;
        vec2 q=vScar.zy+.02*(rough-.5);
        for(float i=0.;i<3.;i++){
          vec2 at=vec2(.2+.34*i+.1*side,.86-.1*mod(i+side,2.));
          if(i<cuts){
            vec2 d=q-at;d=vec2(d.x*.82+d.y*.57,d.y*.82-d.x*.57);
            float inside=1.-smoothstep(.12,.19,abs(d.y)),line=abs(mod(d.x+.035,.07)-.035)/(.35+.65*inside);
            float cut=(1.-smoothstep(.007,.013,line))*step(abs(d.x),.1)*inside,rim=(1.-smoothstep(.012,.026,line))*step(abs(d.x),.105)*inside;
            coat=mix(mix(coat,vec3(.62,.36,.32),.75*rim),vec3(.86,.66,.6),cut);
          }
          if(i<burns){
            float d=length((q-at-vec2(.16,-.12))*vec2(1.,1.15))+.09*(hideNoise(vScar*13.+i)-.5);
            float core=1.-smoothstep(.05,.1,d),rim=smoothstep(.07,.1,d)*(1.-smoothstep(.1,.14,d));
            coat=mix(coat,vec3(.035,.026,.024),core*.94);coat=mix(coat,vec3(.55,.24,.17),rim*.8);
          }
          if(i<holes){
            float d=length(q-at-vec2(.17,.1));
            coat=mix(coat,vec3(.74,.5,.44),(1.-smoothstep(.028,.05,d))*.9);coat=mix(coat,vec3(.08,.02,.02),1.-smoothstep(.012,.024,d));
          }
        }
        return coat;
      }
      /** How much of the second colour lies here. */
      float hideMark(vec3 q,vec2 plane,float wide,float up){
        float k=vMark.x;
        if(k<.5)return .25*wide;
        if(k<1.5)return smoothstep(.45,.62,.5+.5*sin(q.z*6.2+wide*5.))*smoothstep(.5,.85,up);
        if(k<2.5){
          vec2 c=plane*vMark.y*1.5,i=floor(c),f=fract(c)-.5;float r=textureLod(grainMap,(i+.5)/256.,0.).r,s=textureLod(grainMap,(i+vec2(91.,37.)+.5)/256.,0.).r;
          float d=length(f-.36*vec2(r-.5,s-.5))-.1-.2*r;return (1.-smoothstep(-.03,.05,d))*(.35+.65*smoothstep(-.16,-.07,d))*smoothstep(.35,.7,up);
        }
        if(k<3.5)return 1.-smoothstep(.02,.1,abs(hideNoise(q*2.3)-.5));
        if(k<4.5)return smoothstep(.72,.95,up+.16*(wide-.5));
        if(k<5.5)return smoothstep(.4,.6,.5+.5*sin(q.z*6.+abs(q.x)*9.+wide*1.4))*smoothstep(.4,.8,up);
        if(k<6.5)return smoothstep(.42,.6,hideNoise(q*1.4+1.8*vec3(wide)));
        return 1.-smoothstep(.0,.055,abs(hideNoise(q*1.5+3.)-.5));
      }
      uniform float exoCrown;
    ` + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      ${CROWN}
      float hideFar=length(vViewPosition)/vTone.w,hideNear=1.-smoothstep(5.,20.,hideFar),kind=vLive.y,up=vLive.x;
      vec3 hideFace=abs(normalize(cross(dFdx(hide),dFdy(hide)))),coat=diffuseColor.rgb,upright=vMark.w>.5?hide.xzy:hide;
      vec2 hidePlane=hideFace.x>max(hideFace.y,hideFace.z)?hide.zy:hideFace.y>hideFace.z?hide.xz:hide.xy;
      float hideWide=hideNoise(hide*3.+7.),hideMid=hideNoise(hide*11.),hideFine=.5,hideCell=.55;
      float glowLine=0.,glowEmber=0.,hideCave=1.,hidePolish=0.;
      if(hideNear>0.)hideFine=hideNoise(hide*46.);
      // Folds and pads of hide below, gravel along the back; horn and plate have the grain of bone; machines are of metal.
      bool skinned=kind<.5||kind>7.5&&kind<8.5,horned=kind>.5&&kind<1.5||kind>5.5&&kind<6.5,alloy=kind>9.5&&kind<10.5;
      if(skinned||horned||alloy){
        vec3 out3=normalize(hideOut);float slim=vMark.w>.5&&vMark.w<1.5?2.3:1.;float rough=skinned?smoothstep(.52,.86,up+.5*(hideWide-.5))*step(kind,.5):0.;
        vec4 g=mLook(hide,out3,skinned?0.:horned?4.:2.,(skinned?1.9:horned?3.2:.9)*slim,(skinned?.95*(1.-.5*rough):horned?.5:.6)/slim);
        // Wide folds under the grain: they still read when the pads no longer do.
        vec4 fold=mLook(hide.yzx+.31,out3.yzx,skinned?0.:4.,.46*slim*slim,(skinned?1.5:.5)/slim);
        if(rough>0.)g=mix(g,mLook(hide,out3,1.,2.1*slim,1.2*rough/slim),rough*.8);
        hideCave=mix(1.,smoothstep(.3,.76,g.z),.35+.65*hideNear)*mix(1.,smoothstep(.34,.74,fold.z),slim>1.?.45:.8);hidePolish=g.w-.5;hideCell=g.z;
      }
      hideThin=0.;hideGloss=.05;hideHeight=0.;
      if(kind>10.5){
        // Volcanic glass: black, polished, with the heat still running in its fractures.
        float seam=1.-smoothstep(.0,.02,abs(hideNoise(hide*vec3(1.7,.8,1.7)+3.)-.5)),fine=1.-smoothstep(.0,.03,abs(hideNoise(hide*2.3+hideWide)-.5));
        coat*=(.7+.8*hideWide)*(.4+.6*up);glowEmber=(seam*(.4+.6*hideMid)+.35*fine*hideNear)*smoothstep(.95,.35,up)*vMark.w;hideHeight=(.02*hideWide-.01*seam)*hideNear;hideGloss=.38;
      }else if(kind>9.5){
        // Weathered metal: long stains under the edges, rust where the paint has gone, bright scratches.
        float run=hideNoise(hide*vec3(5.,.7,5.)),worn=smoothstep(.46,.86,hideNoise(hide*1.1+3.)*.5+hideWide*.25+hideMid*.2+run*.12)*(kind>10.1?.14:1.),nick=hideNear*smoothstep(.7,.85,hideNoise(hide*vec3(70.,5.,70.)));
        coat*=(.62+.55*run+.18*hideFine*hideNear);coat=mix(coat,vec3(.24,.115,.055)*(.5+.9*hideMid),.7*worn);coat*=(.42+.58*up);
        hideHeight=(.004*worn*hideFine+.0015*hideFine)*hideNear;hideGloss=.32*(1.-.85*worn)+.2*nick;
      }else if(kind>8.5){
        // Bare rock: beds, pits and cracks; lichen on what faces the sky.
        float slab=hideNoise(hide*vec3(1.3,2.6,1.3)+5.),pit=smoothstep(.42,.12,hideNoise(hide*7.+2.)),crack=1.-smoothstep(.0,.05,abs(hideNoise(hide*vec3(1.9,1.3,1.9)+9.)-.5));
        coat*=(.5+.5*slab+.42*hideMid+.3*(hideFine-.5)*hideNear)*(1.-.3*pit)*(1.-.5*crack*(.4+.6*hideNear))*(.4+.62*up);
        float lichen=smoothstep(.55,.7,hideWide)*smoothstep(.35,.8,dot(normalize(vNormal),normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz))+.4);
        coat=mix(coat,vTone.rgb*(.5+.6*hideFine),.4*lichen*step(.02,vTone.g-vTone.r));
        hideHeight=(.022*slab+.014*hideMid+.004*hideFine-.012*crack-.008*pit)*hideNear;hideGloss=.02;
      }else if(kind<.5||kind>5.5&&kind<6.5||kind>7.5){
        float drawn=hideMark(upright*vMark.y,hidePlane,hideWide,up);
        if(vMark.x>6.5&&kind<.5){glowLine=drawn*.5*(.6+.4*vWarn);coat*=1.-.4*drawn;}else coat=mix(coat,vTone.rgb,drawn*vMark.z);
        if(kind<.5&&vMark.w>.004&&vMark.w<.5)coat=hideScar(coat,floor(vMark.w*130.+.5),hideMid);
        if(kind<.5)coat=mix(coat,vec3(dot(coat,vec3(.33)))*vec3(1.4,1.28,1.1)+.03,.45*(1.-smoothstep(.5,.78,up)));
        float peel=0.;
        if(kind<.5&&vMark.w>1.5){
          // The hide opens from the neck to the tail: red muscle in long fibres, pale fat and thin white sheaths.
          float edge=mix(-1.2,3.6,clamp(vMark.w-2.,0.,1.))-vScar.z+.34*(hideWide-.5)+.2*(hideMid-.5);peel=smoothstep(-.02,.03,edge);
          float fine=1.-smoothstep(.2,.75,length(fwidth(hide*vec3(26.,26.,4.)))),fibre=mix(.5,hideNoise(hide*vec3(26.,26.,4.)),fine),sheath=smoothstep(.62,.78,hideNoise(hide*vec3(9.,9.,2.4)+5.)),fat=smoothstep(.6,.74,hideNoise(hide*3.4+11.));
          vec3 meat=mix(vec3(.2,.016,.014),vec3(.5,.075,.05),fibre);meat=mix(meat,vec3(.52,.36,.29),.38*sheath);meat=mix(meat,vec3(.6,.42,.22),.42*fat*up);
          coat=mix(coat,vec3(.78,.62,.5),(1.-peel)*smoothstep(-.12,-.02,edge)*.8);coat=mix(coat,meat*1.12,peel);
        }
        coat*=1.22*(.62+.36*hideMid+.24*hideFine*hideNear)*(.5+.5*up);
        hideHeight=.007*hideMid*hideNear;mSlope*=1.-peel;hideCave=mix(hideCave,1.,peel);hideGloss=clamp(.055-.1*hidePolish,.012,.12)*(1.-peel)+.16*peel;
        // A plate is worn along its rim and carries growth rings.
        if(kind>5.5&&kind<6.5){float ring=hideNoise(vec3(up*26.,hideWide*2.,1.));coat*=.72+.5*ring;hideHeight=(.006*ring+.004*hideFine)*hideNear;hideGloss=.22;}
        if(kind>7.5){coat*=1.08;hideGloss=.5;hideHeight*=.6;}
      }else if(kind<1.5){coat*=1.25*(.5+.55*hideMid+.2*hideFine*hideNear)*(.45+.55*up);hideGloss=.16;hideHeight=.004*hideFine*hideNear;}
      else if(kind<2.5){coat*=1.4*(.5+.6*hideNoise(hide*vec3(60.,9.,60.)))*(.4+.7*up);hideThin=.5;}
      else if(kind<4.5){
        float vein=hideNoise(hide*vec3(34.,7.,34.));
        coat=mix(coat,vTone.rgb,.4*smoothstep(.45,.8,hideWide)*vMark.z);
        coat*=1.3*(.66+.5*hideWide)*(.8+.35*mix(.5,vein,hideNear))*up;
        hideThin=1.;hideGloss=.08+.16*wet;
      }else if(kind<5.5){
        float ridge=hideNoise(hide*vec3(17.,2.6,17.)),crack=smoothstep(.0,.14,abs(hideNoise(hide*vec3(7.,1.6,7.)+9.)-.5));
        coat*=1.35*(.45+.6*ridge+.3*hideFine*hideNear)*(.5+.5*crack)*up;hideHeight=(.016*ridge+.014*crack)*hideNear;hideGloss=.03;
      }else if(kind<7.5){
        // Woven thread, crossed, with a darker hem.
        vec2 th=hidePlane*115.;float seen=hideNear*(1.-smoothstep(.4,1.4,length(fwidth(th)))),weave=.5+.5*sin(th.x)*sin(th.y);
        coat*=(.7+.4*hideWide)*(1.-.28*seen*(1.-weave))*(.45+.55*up);hideHeight=.0012*weave*seen;hideGloss=.02;
      }
      coat*=.42+.66*hideCave;hideGloss*=.35+.65*hideCave;
      vec3 hideUp=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);
      if(kind>1.5&&kind<5.5||kind>8.5)coat=mix(coat,looseTint*(.8+.25*hideFine),.75*loose*smoothstep(.25,.8,dot(normalize(vNormal),hideUp)));
      diffuseColor.rgb=coat*(1.-.28*wet);hideGloss=hideGloss*(vTone.w>1.5?.4:1.)+.25*wet*max(step(kind,1.5),step(8.5,kind));
      totalEmissiveRadiance+=vColor.rgb*vLive.z*(.55+.45*vWarn)+vTone.rgb*glowLine+vec3(1.3,.36,.06)*glowEmber;`)
      .replace('#include <normal_fragment_maps>', `{
      if(kind>2.5&&kind<3.5)normal=normalize(vNormal);
      vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);
      float det=dot(sx,r1);
      vec2 lean=vTone.w*vec2(dot(mSlope,dFdx(hide)),dot(mSlope,dFdy(hide)))+vec2(dFdx(hideHeight),dFdy(hideHeight));
      normal=normalize(abs(det)*normal-sign(det)*(lean.x*r1+lean.y*r2));
    }`)
      .replace('#include <opaque_fragment>', `
      #if NUM_DIR_LIGHTS > 0
      {
        vec3 toEye=normalize(vViewPosition),key=directionalLights[0].direction,between=normalize(toEye+key);
        float rim=pow(1.-max(0.,dot(normal,toEye)),4.);
        outgoingLight+=directionalLights[0].color*exoSunShade*hideGloss*(pow(max(0.,dot(normal,between)),26.)+.12*rim);
        // Light through a leaf, a fin or a crest when the sun stands behind it.
        outgoingLight+=diffuseColor.rgb*directionalLights[0].color*exoSunShade*hideThin*.3*pow(max(0.,dot(-toEye,key)),2.);
      }
      #endif
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'exo-living-' + open;
  return m;
}
/** The same pose for the shadow pass. */
export function livingShade(uniforms: FloraUniforms) {
  const m = new T.MeshDepthMaterial();
  m.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = LIVE_GLSL + shader.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position,liveN=vec3(0.);livePose(transformed,liveN);vLive=live;vMark=mark;vTone=tone;vWarn=0.;hide=position;');
  };
  m.customProgramCacheKey = () => 'exo-living-shade';
  return m;
}
/** A body read by its heat: hot where the flesh is thick, cooler along its edges. */
/** The film of the living looks through the hide, down to the ribs and the beat under them. */
export function livingHeat(uniforms: FloraUniforms, film: 'heat' | 'current' | 'living' = 'heat') {
  // Out of the fog, and so out of the lens: these colours are its own.
  const own = film !== 'heat', m = new T.MeshBasicMaterial({side: T.DoubleSide, fog: !own});
  m.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = 'varying float vHeat,vFar;varying vec3 vViewPosition;\n' + LIVE_GLSL + shader.vertexShader
      .replace('#include <begin_vertex>', 'vec3 transformed=position,liveN=normal;livePose(transformed,liveN);vLive=live;vMark=mark;vTone=tone;vWarn=0.;hide=position;')
      .replace('#include <project_vertex>', `#include <project_vertex>
      vFar=length(mvPosition.xyz);vViewPosition=-mvPosition.xyz;
      vec3 heatNormal=normalize((modelViewMatrix*instanceMatrix*vec4(liveN,0.)).xyz);
      vHeat=abs(dot(heatNormal,normalize(-mvPosition.xyz)))*(rig.x>.5&&rig.x<2.5?1.-.45*rig.z:1.)*(live.y>.5&&live.y<2.5?.3:1.);`);
    shader.fragmentShader = 'varying float vHeat,vFar;varying vec3 vViewPosition;varying vec3 hide;varying vec4 vMark;uniform float exoClock,exoCrown;\n' + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      ${CROWN}
      diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.42,.1,.3)+vec3(.02,0.,.07),diffuseColor.rgb,smoothstep(.12,.92,vHeat));${film === 'living' ? `
      // Ribs, spine and the beat under them, through a hide that no longer stops the eye.
      float along=mix(hide.z,hide.y,step(.99,vMark.w))*15.,rib=smoothstep(.5,.95,sin(along))*smoothstep(.3,.75,vHeat);
      float spine=(1.-smoothstep(.012,.05,abs(hide.x)))*smoothstep(.25,.6,vHeat),beat=pow(.5+.5*sin(exoClock*5.2),4.);
      diffuseColor.rgb=diffuseColor.rgb*(.42+.25*(1.-vHeat)+.95*max(rib,spine))+vec3(1.,.62,.3)*pow(vHeat,9.)*(.1+.3*beat);` : ''}${own ? `
      diffuseColor.rgb=mix(diffuseColor.rgb,${film === 'living' ? 'vec3(.14,.17,.03)' : 'vec3(.008,.06,.058)'},smoothstep(${film === 'living' ? '80.,150.' : '42.,84.'},vFar)*.94);` : ''}`);
  };
  m.customProgramCacheKey = () => 'exo-living-' + film;
  return m;
}
