// Both orbital cameras sample the same cloud field and the same map seams.
export const earthSampling = `
float noise(vec2 p) { return texture2D(noiseMap, (p+.5)/256.).r; }

float cloudField(vec2 uv) {
  vec2 p = uv;
  vec2 warp = vec2(noise(p*vec2(16.,11.)),noise(p*vec2(32.,18.)+52.));
  p += vec2(.032,.016)*(warp-.5);
  p.y += .035*sin(p.x*PI*8. + p.y*7.) + .009*sin(p.x*PI*20.);
  float a = noise(p*vec2(32.,26.));
  float b = noise(p*vec2(64.,48.));
  p += vec2(a,b)*.008;
  float c = a*.33 + b*.24 + noise(p*vec2(128.,110.))*.17
           + noise(p*vec2(256.,220.))*.13 + noise(p*vec2(512.,420.))*.08
           + noise(p*vec2(1024.,690.))*.05;
  float belts = .055*cos(uv.y*PI*8.);
  return smoothstep(.49,.785,c + belts) * smoothstep(0.,.09,min(uv.y,1.-uv.y));
}

float clouds(vec2 uv) {
  uv.x = fract(uv.x - cloudOffset);
  float cover = cloudField(uv);
  if (uv.x < .92) return cover;
  return mix(cover,cloudField(uv-vec2(1.,0.)),smoothstep(.92,1.,uv.x));
}

// Derivatives use the shortest wrap at 180° to avoid a blurred vertical line.
vec3 earthSample(sampler2D source, vec2 uv) {
  vec2 dx = dFdx(uv), dy = dFdy(uv);
  dx.x -= floor(dx.x+.5);
  dy.x -= floor(dy.x+.5);
  return textureGrad(source,uv,dx,dy).rgb;
}
`;
