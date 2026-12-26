/** Clouds, lands and dust of space, read in one small noise picture. */
export const STAR_NOISE=/* glsl */`
  uniform sampler2D noiseMap;
  float noise3(vec3 p){
    vec2 g=p.xy+vec2(57.,23.)*floor(p.z);
    float t=fract(p.z);
    return mix(texture2D(noiseMap,g/256.).r,texture2D(noiseMap,(g+vec2(57.,23.))/256.).r,t*t*(3.-2.*t));
  }
  float terrain(vec3 p){
    return .52*noise3(p)+.275*noise3(p*2.7)+.145*noise3(p*6.4)+.06*noise3(p*14.);
  }`;
