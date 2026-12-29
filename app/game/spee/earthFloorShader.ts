/** RGB and occlusion on top, tangent X/Z and roughness below. Both
 * halves have a 32 px gutter on every side. The explicit derivatives
 * come from unwrapped metres, before fract and material branching. */
export const bedsGLSL=`
uniform sampler2D bed0,bed1,bed2;
uniform vec3 bedIds,bedAlpha,bedMetres,bedMean;
varying vec3 bedWeights;
varying vec3 bedAlternatives;
varying vec2 soilLife;
struct FloorSurface {
  vec3 colour;
  vec3 normalRough;
};
FloorSurface bedRead(sampler2D source,vec2 uv,vec2 dx,vec2 dz){
  vec2 stepM=vec2(.90,.45);
  vec2 st=fract(uv)*stepM+vec2(.05,.025);
  vec3 a=textureGrad(source,st,dx*stepM,dz*stepM).rgb;
  vec3 b=textureGrad(source,st+vec2(0.,.5),dx*stepM,dz*stepM).rgb;
  return FloorSurface(a,vec3(2.*b.rg-1.,b.b));
}
void bedMix(sampler2D source,float alpha,float metres,float average,vec2 pos,
            vec2 dx,vec2 dz,float blend,vec3 local,inout vec3 c,inout vec3 n){
  if(alpha<.005)return;
  // Same metric scale in both projections. Rotate the tangent normals
  // back to east/south before mixing across the irregular boundary.
  mat2 r=mat2(-.28,.96,-.96,-.28);
  FloorSurface first=bedRead(source,pos/metres,dx/metres,dz/metres);
  if(blend>.005){
    FloorSurface other=bedRead(source,(r*pos)/metres+vec2(.42,.03),(r*dx)/metres,(r*dz)/metres);
    first.colour=mix(first.colour,other.colour,blend);
    first.normalRough=mix(first.normalRough,vec3(transpose(r)*other.normalRough.xy,other.normalRough.z),blend);
  }
  // Keep the underlying land-cover colour across the fade, preserve
  // the reflectance of naturally dark soil and the detail in the plate.
  float l=dot(local,vec3(.299,.587,.114));
  float lum=dot(first.colour,vec3(.299,.587,.114));
  vec3 tint=first.colour*clamp(l/max(.04,average),.72,1.52);
  vec3 detail=local*clamp(1.+(lum-average)/max(.15,average),.38,1.86);
  c+=mix(detail,tint,.64)*alpha;
  n+=first.normalRough*alpha;
}
`;

export const bedsDetail=`
      // Unfiltered authored paving, moving sea, glacial fronts and
      // resolved survey photos retain their own appearance.
      // The rough canopy of a meadow remains legible beyond the radius
      // of individual leaves. Fade before the 16 m climate rings end.
      float fieldMask=(1.-smoothstep(102.,206.,reach))*(1.-photo)*(1.-shelf)*(1.-masonry)*(1.-stone);
      if(fieldMask>.002&&thermal<.5){
        float patchiness=clamp(.65*bed.r+.24*patchwork.r+.11*fine.r,0.,1.);
        float standing=soilLife.x*fieldMask;
        vec3 moss=mix(vec3(.72,.79,.69),vec3(1.,.98,.86),smoothstep(.26,.65,patchiness));
        // Ochre tips and exposed soil stay in arid sites even after
        // their last blades have been culled by the camera.
        ground*=mix(vec3(1.),moss,standing);
        vec3 ochre=ground*mix(vec3(.86,.64,.53),vec3(1.05,.94,.83),patchiness);
        ground=mix(ground,ochre,soilLife.y*fieldMask);
        float tussock=(bed.r-.5)*.49+(patchwork.r-.5)*.32+(fine.a-.5)*.17;
        ground*=1.+tussock*standing*smoothstep(4.,28.,reach);
      }
      float imprint=(1.-smoothstep(33.,131.,reach))*(1.-smoothstep(.036,.16,length(fwidth(metric))))*
        (1.-.91*photo)*(1.-shelf)*(1.-masonry)*(1.-smoothstep(.14,.41,slope));
      vec2 bedDx=dFdx(metric),bedDz=dFdy(metric);
      if(imprint>.004&&thermal<.5){
        float patchMask=1.-smoothstep(.31,.49,.61*bed.r+.23*fine.r+.16*patchwork.r);
        float blend=smoothstep(.35,.63,.54*bed.r+.46*patchwork.r);
        // Where a secondary ground is resident, expose it gradually
        // through gaps in vegetation. Missing maps keep the base shader.
        vec3 primary=bedWeights*bedAlpha,secondary=bedAlternatives*bedAlpha;
        float exposed=.84*patchMask*dot(secondary,vec3(1.));
        vec3 weight=(1.-exposed)*primary+.84*patchMask*secondary;
        float total=dot(weight,vec3(1.));
        if(total>.005){
          vec3 pigment=vec3(0.),micro=vec3(0.);
          vec2 pos=metric+.15*vec2(patchwork.r-.5,bed.r-.5);
          bedMix(bed0,weight.x,bedMetres.x,bedMean.x,pos,bedDx,bedDz,blend,ground,pigment,micro);
          bedMix(bed1,weight.y,bedMetres.y,bedMean.y,pos,bedDx,bedDz,blend,ground,pigment,micro);
          bedMix(bed2,weight.z,bedMetres.z,bedMean.z,pos,bedDx,bedDz,blend,ground,pigment,micro);
          float strength=min(1.,total)*imprint;
          micro/=total;
          ground=mix(ground,pigment/total,.93*strength);
          vec3 across=normalize(vec3(normal.y,-normal.x,0.));
          vec3 back=normalize(cross(across,normal));
          normal=normalize(normal+(across*micro.x+back*micro.y)*strength*.76);
          gloss=strength*mix(1.,.07,micro.z);
        }
      }`;

export const bedVertex=`
  float code=floor(soilFlags.x*255.+.5),isSand=step(128.,code);
  float id=code-128.*isSand;
  soil=vec3(mix(groundData.y,coarser.w,blend),isSand,soilFlags.y);
  // Lifeless surfaces, parcel crops and masonry keep their colour.
  float green=(id==1.||id==2.||id==3.||id==8.||id==11.||id==12.)?1.:0.;
  float parched=(id==8.||id==9.||id==12.||id==13.)?1.:0.;
  soilLife=vec2(green,parched);
  bedWeights=1.-step(vec3(.5),abs(bedIds-id));
  float other=(id==1.||id==8.||id==12.)?4.:(id==2.||id==3.)?11.:(id==7.||id==9.||id==13.)?14.:-3.;
  bedAlternatives=1.-step(vec3(.5),abs(bedIds-other));`;
