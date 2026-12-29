/** Ground of the distant worlds. `rock` is anchored to the world and repeats every 256 m, so
 * each scale below divides 256. The noise is solid: cliffs are never stretched. The turf mask
 * is shared with low growth, which stands where the ground is green. */
export const TURF_GLSL=`
float exoSmooth(sampler2D m,vec3 p){
  // Value noise from the shared random tile, one texel per cell.
  vec3 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
  vec2 a=mod(i.xy+vec2(37.,17.)*i.z,256.),b=a+vec2(37.,17.);
  return mix(textureLod(m,(a+u.xy+.5)/256.,0.).r,textureLod(m,(b+u.xy+.5)/256.,0.).r,u.z);
}
float exoTurf(sampler2D m,vec3 r){
  return smoothstep(.36,.6,.62*exoSmooth(m,r/32.)+.38*exoSmooth(m,r/8.+11.));
}
`;
export const SOIL_GLSL=TURF_GLSL+`
varying float exoDig;
uniform vec3 paveAt,paveEast,paveNorth;uniform float paving;
uniform vec3 turf,looseTint;uniform float turfAmount,wet,loose,ripples;
uniform mat3 exoBasis;varying float exoHigh;
varying vec4 exoBands;vec3 lavaGlow=vec3(0.);
uniform vec3 streamDeep,streamLit;uniform float streamGlow,exoClock;varying float exoStream;float water;vec3 streamShine=vec3(0.);
float soilWet,soilHeight,soilNear,soilRange,wallHeight;vec3 soilUp;
// Four octaves; each one settles to its mean before it gets finer than a pixel.
float soilRelief(vec3 p,float width){
  float r=0.,k=1.,w=.5;
  for(int i=0;i<4;i++){
    r+=w*mix(exoSmooth(grainMap,p*k+float(i)*5.),.5,smoothstep(.35,1.,width*k));
    k*=2.;w*=i==2?.55:.54;
  }
  return r;
}
`;
export const SOIL_COLOR=`
  soilRange=length(vViewPosition);
  soilNear=1.-smoothstep(14.,70.,soilRange);
  float pixelSize=length(fwidth(rock));
  float coarse=soilRelief(rock/16.,pixelSize/16.),fine=soilRelief(rock,pixelSize),grit=soilRelief(rock*8.,pixelSize*8.);
  // Grains and crumbs: only where a pixel is smaller than they are.
  float crumb=.5,grain=.5;
  if(pixelSize<.03)crumb=mix(exoSmooth(grainMap,rock*32.+3.),.5,smoothstep(.3,.95,pixelSize*32.));
  if(pixelSize<.01)grain=mix(exoSmooth(grainMap,rock*96.+9.),.5,smoothstep(.3,.95,pixelSize*96.));
  float micro=.6*crumb+.4*grain;
  // Angle to the vertical of the chart: cliffs are bare rock, flats hold soil.
  soilUp=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);
  float flatness=dot(normalize(vNormal),soilUp);
  float cliff=1.-smoothstep(.76,.93,flatness+.16*(coarse-.5));
  vec3 soilBase=diffuseColor.rgb;
  vec3 earth=soilBase*(.5+.5*coarse+.4*fine+.75*(grit-.5)+1.9*(micro-.5));
  vec3 bare=mix(vec3(dot(soilBase,vec3(.33))),soilBase,.55)*(.42+.62*fine+.5*smoothstep(.42,.62,coarse)+1.1*(micro-.5));
  // Walls: beds of harder and softer rock, cut by gullies that run down the face.
  wallHeight=0.;
  if(cliff>.01){
    vec3 along=rock-exoBasis[1]*exoHigh*.88;
    float bedding=exoHigh/2.4+2.2*coarse,thin=bedding*3.7;
    float bed=mix(exoSmooth(grainMap,vec3(bedding,5.,9.)),.5,smoothstep(.3,1.,pixelSize/2.4));
    float leaf=mix(exoSmooth(grainMap,vec3(thin,31.,3.)),.5,smoothstep(.3,1.,pixelSize/.65));
    float gully=.6*mix(exoSmooth(grainMap,along/8.+7.),.5,smoothstep(.4,1.,pixelSize/8.))+.4*mix(exoSmooth(grainMap,along/2.+3.),.5,smoothstep(.4,1.,pixelSize/2.));
    bare*=(.5+.62*bed+.3*leaf)*(.62+.76*gully);
    bare=mix(bare,bare*vec3(1.2,.97,.78),smoothstep(.5,.72,bed)*.7);
    bare*=1.-.45*smoothstep(.42,.3,gully);
    wallHeight=cliff*(.62*smoothstep(.3,.68,bed)+.12*leaf+.8*gully);
  }
  vec3 c=mix(earth,bare,cliff);
  // Small stones break the surface close to the eye.
  float edge=min(.16,pixelSize*9.);
  float pebble=smoothstep(.72-edge,.8+edge,exoSmooth(grainMap,rock*4.+23.))*soilNear*(1.-cliff)*(1.-smoothstep(.12,.4,pixelSize*4.));
  c=mix(c,bare*(.8+.5*grit),pebble*.8);
  float grown=turfAmount*max(exoTurf(grainMap,rock),.45*turfAmount)*(1.-cliff)*(1.-pebble);
  c=mix(c,turf*(.34+.46*fine+.4*coarse+.7*(grit-.5)+1.7*(micro-.5)),grown*.85);
  float cover=loose*smoothstep(.55,.9,flatness)*smoothstep(.25,.6,coarse*.7+.45*loose+.12*(fine-.5));
  c=mix(c,looseTint*(.82+.2*fine+.1*(grit-.5)),cover);
  // Depth below the original surface, in metres. Stratified rock follows
  // the cut through adjacent tiles. No intact turf covers the fresh face.
  float exposed=smoothstep(.018,.28,exoDig);
  float erosion=exoDig+coarse*.58+fine*.15+grit*.042;
  float layer=mix(.5,exoSmooth(grainMap,vec3(erosion*4.2,32.,48.)),exposed);
  float stratum=(1.-smoothstep(.08,.22,abs(fract(erosion*1.94)-.5)))*(1.-smoothstep(.025,.25,pixelSize));
  vec3 shelf=mix(soilBase,vec3(dot(soilBase,vec3(.32)))*vec3(1.34,1.02,.92),.54+.23*layer);
  shelf*=.18+.50*layer+.33*coarse+.19*stratum+.78*grit+.78*(micro-.5);
  c=mix(c,shelf*(1.-.38*smoothstep(.5,5.,exoDig)),exposed);
  // Hollows fill first when it rains.
  soilWet=wet*(1.-cover)*(1.-.6*cliff);
  float pool=soilWet*(1.-smoothstep(.4,.55,coarse+.3*(fine-.5)))*smoothstep(.93,.985,flatness)*soilNear;
  c*=1.-.42*soilWet;c=mix(c,c*.55,pool);
  float wave=ripples*soilNear*(1.-cliff)*sin((rock.x*.8+rock.z*.6+rock.y*.5+3.*coarse)*5.6+4.*fine);
  soilHeight=(.44*coarse+.1*fine+.03*grit*soilNear+.011*crumb*(1.-smoothstep(.3,.95,pixelSize*32.))+.003*grain*(1.-smoothstep(.3,.95,pixelSize*96.))+.05*pebble*(1.-smoothstep(.004,.016,pixelSize)))*(1.-pool)+.012*wave;
  soilHeight+=exposed*(.04*stratum+.033*layer);
  soilWet=max(soilWet*.35,pool);
  // Paved streets: broad slabs of basalt, dark joints, and the dust that the wind leaves on them.
  if(paving>.5&&exoStream>20.){
    float laid=smoothstep(24.,26.5,exoStream+1.6*(coarse-.5))*(1.-cliff);vec3 l=rock+paveAt;
    vec2 s=vec2(dot(l,paveEast),dot(l,paveNorth))/vec2(3.4,2.1);s.x+=.37*mod(floor(s.y),3.);
    vec2 f=min(fract(s),1.-fract(s))*vec2(3.4,2.1);float far=smoothstep(.12,.7,pixelSize),tone=fract(sin(dot(floor(s),vec2(12.9898,78.233)))*43758.5453);
    float joint=(1.-smoothstep(.012,.03+pixelSize*1.1,min(f.x,f.y)))*(1.-far),dust=smoothstep(.5,.8,coarse+.3*(fine-.5));
    vec3 slab=vec3(.082,.07,.062)*(.72+.5*mix(tone,.5,far))*(.6+.55*fine+.5*(grit-.5)+.9*(micro-.5));
    c=mix(c,mix(mix(slab,slab*.42,joint),c*.8,dust*.6),laid);
    soilHeight=mix(soilHeight,.03*fine+.02*mix(tone,.5,far)-.05*joint+.012*micro,laid*(1.-.6*dust));soilWet=max(soilWet,laid*(1.-joint)*(1.-dust)*.16);
  }
  // A soaked causeway is still stone. Only puddles mirror the full
  // sky. Uniform gloss otherwise hides the edge of the road at speed.
  if(paving>.5)soilWet*=mix(.24,.75,pool);
  // The river: a dark bed, threads of light drawn along the current, a bright and broken edge.
  float bank=abs(exoStream);water=1.-smoothstep(.86,1.02,bank+.14*(fine-.5));
  if(water>0.){
    vec3 run=rock/3.+vec3(.0,.35,.0)*exoClock;
    float slow=mix(exoSmooth(grainMap,rock/9.+vec3(exoClock*.11,0.,exoClock*.07)),.5,smoothstep(.4,1.2,pixelSize/9.));
    float quick=mix(exoSmooth(grainMap,run+slow*1.7),.5,smoothstep(.4,1.2,pixelSize/3.));
    float thread=pow(1.-abs(2.*quick-1.),5.)*(.45+.9*slow);
    float lip=smoothstep(.62,.95,bank)*(.5+.5*fine);
    vec3 body=mix(streamDeep*.34,streamDeep,.25+.75*slow*(1.-.5*bank));
    // Where the bed is shallow the ripples gather the sun into a net of light.
    vec2 netAt=vec2(dot(rock,exoBasis[0]),dot(rock,exoBasis[2]))*1.7;float netFar=smoothstep(.25,.9,pixelSize*1.7);
    float netA=abs(2.*exoSmooth(grainMap,vec3(netAt+slow*1.3,exoClock*.55))-1.),netB=abs(2.*exoSmooth(grainMap,vec3(netAt.yx*1.31+7.+slow,exoClock*.42+9.))-1.);
    float caustic=pow(1.-min(1.,netA+netB),4.)*(1.-netFar)*smoothstep(.12,.55,bank)*(1.-smoothstep(.8,.98,bank));
    body*=1.+1.6*caustic;
    streamShine=water*(streamDeep*(.22+.3*slow)+streamLit*(thread*1.1+lip*.75));
    c=mix(c,body*.2+streamLit*.05*thread+(streamDeep*.7+vec3(.05))*caustic,water);
    soilHeight=mix(soilHeight,.05*quick+.04*slow,water);soilWet=max(soilWet,water*.85);
  }
  // Survey channels of the original atlas. Unlike a blanket palette
  // switch the borders follow the interpolated terrain triangles.
  if(dot(exoBands,vec4(1.))>.008){
    vec4 edges=smoothstep(vec4(.14),vec4(.76),exoBands+.13*(fine-.5));
    float flow=exoSmooth(grainMap,rock/6.+vec3(.13,.01,.05)*exoClock);
    float threads=exoSmooth(grainMap,rock*.54+vec3(flow*2.,.21*exoClock,0.));
    float caustic=pow(clamp(1.-abs(threads*2.-1.),0.,1.),5.);
    vec3 runoff=mix(vec3(.006,.036,.048),vec3(.038,.197,.191),flow)+vec3(.085,.18,.196)*caustic;
    c=mix(c,runoff,edges.x);soilWet=max(soilWet,edges.x*.96);
    soilHeight=mix(soilHeight,flow*.043+threads*.082,edges.x);
    c=mix(c,vec3(.077,.059,.032)*(.61+coarse*.48+grit*.43),edges.y);
    soilWet=max(soilWet,.77*edges.y);soilHeight+=edges.y*.029*fine;
    float heat=smoothstep(.15,.83,threads*.82+coarse*.35+grit*.17-.16);
    c=mix(c,vec3(.04,.023,.021)*(.42+fine),edges.z);
    lavaGlow=edges.z*mix(vec3(.33,.018,.002),vec3(2.74,.424,.032),heat)+edges.z*vec3(1.,.51,.063)*caustic;
    soilHeight+=edges.z*.079*heat;soilWet*=1.-edges.z;
    vec3 frost=mix(vec3(.013,.072,.126),vec3(.224,.427,.514),smoothstep(.19,.89,fine));
    c=mix(c,frost,edges.w);soilWet=max(soilWet,.62*edges.w);
  }
  diffuseColor.rgb=c;
`;
export const SOIL_NORMAL=`
  {
    // Bump from screen derivatives of the same relief that tints the ground.
    vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);
    vec3 r1=cross(sy,normal),r2=cross(normal,sx);
    float det=dot(sx,r1),fade=1.-smoothstep(30.,140.,soilRange);
    float broad=1.-smoothstep(120.,520.,soilRange);
    normal=normalize(abs(det)*normal-sign(det)*((dFdx(soilHeight)*fade+dFdx(wallHeight)*broad)*r1+(dFdy(soilHeight)*fade+dFdy(wallHeight)*broad)*r2));
  }
`;
/** Wet ground mirrors the sky at grazing angles and the key light in the puddles. */
export const SOIL_SHEEN=`
  finishSoak=soilWet;
  if(soilWet>.01){
    vec3 toEye=normalize(vViewPosition),still=normalize(mix(normal,soilUp,.8));
    float grazing=.03+.97*pow(1.-max(0.,dot(still,toEye)),5.);
    vec3 mirror=(vec4(reflect(-toEye,still),0.)*viewMatrix).xyz;
    vec3 glint=directionalLights[0].color*pow(max(0.,dot(reflect(-toEye,still),directionalLights[0].direction)),240.)*exoSunShade;
    outgoingLight+=soilWet*(grazing*mix(exoSky(normalize(vec3(mirror.x,abs(mirror.y),mirror.z))),exoGrey,.8*exoCover)+glint*.5);
  }
  outgoingLight+=lavaGlow;
  // By day the sun drowns most of what the water gives off.
  outgoingLight+=streamShine*streamGlow/(1.+1.4*dot(directionalLights[0].color*exoSunShade+exoGrey,vec3(.33)));
`;
