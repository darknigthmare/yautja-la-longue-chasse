// The same resident geometry serves every instance. One workgroup handles
// one transform. The argument buffer and compacted triangles stay on the GPU.
export const surfaceShader=`
struct View {
  clip:mat4x4f, eye:vec4f, sun:vec4f, fill:vec4f, keyRGB:vec4f, fillRGB:vec4f, sky:vec4f, ground:vec4f
}
struct Point { pos:vec4f, normal:vec4f, tint:vec4f }
struct Item { world:mat4x4f, tint:vec4f, range:vec4u }
struct Args { vertices:u32, count:atomic<u32>, firstVertex:u32, firstInstance:u32 }
@group(0) @binding(0) var<uniform> view:View;
@group(0) @binding(1) var<storage,read> vertices:array<Point>;
@group(0) @binding(2) var<storage,read> items:array<Item>;
@group(0) @binding(3) var<storage,read> indices:array<u32>;
@group(0) @binding(4) var<storage,read_write> args:Args;
@group(0) @binding(5) var<storage,read_write> triangles:array<vec4u>;
@group(0) @binding(6) var<storage,read> visible:array<vec4u>;

// Match the distant tree vertex transform including the radial fade and wind.
fn point(p:vec3f,item:Item)->vec4f{
  var local=p;
  if(item.range.z==1u){
    local.x+=.028*p.y*p.y*item.tint.w;
    local*=1.-smoothstep(171.,224.,distance(view.eye.xyz,item.world[3].xyz));
  }
  return view.clip*item.world*vec4f(local,1.);
}
// Keep any triangle that can intersect the OpenGL frustum. Hardware clips
// straddling triangles after conversion to WebGPU's [0,1] depth range.
fn outside(p:vec4f)->u32{
  return select(0u,1u,p.x< -p.w) | select(0u,2u,p.x>p.w) |
    select(0u,4u,p.y< -p.w) | select(0u,8u,p.y>p.w) |
    select(0u,16u,p.z< -p.w) | select(0u,32u,p.z>p.w);
}
@compute @workgroup_size(64)
fn gather(@builtin(workgroup_id) id:vec3u,@builtin(local_invocation_index) lane:u32){
  let item=items[id.x];
  let end=item.range.x+item.range.y;
  for(var first=item.range.x+lane*3u;first<end;first+=192u){
    let a=indices[first];
    let b=indices[first+1u];
    let c=indices[first+2u];
    let p=point(vertices[a].pos.xyz,item);
    let q=point(vertices[b].pos.xyz,item);
    let r=point(vertices[c].pos.xyz,item);
    if((outside(p)&outside(q)&outside(r))!=0u){continue;}
    let slot=atomicAdd(&args.count,1u);
    triangles[slot]=vec4u(a,b,c,id.x);
  }
}
struct Vertex {
  @builtin(position) pos:vec4f, @location(0) normal:vec3f, @location(1) tint:vec3f,
  @location(2) @interpolate(flat) flags:u32
}
@vertex
fn surface(@builtin(vertex_index) v:u32,@builtin(instance_index) i:u32)->Vertex{
  let tri=visible[i];
  let item=items[tri.w];
  let corner=vertices[tri[v]];
  let p=point(corner.pos.xyz,item);
  // All supported transformations are orthogonal with non-uniform scale.
  let axes=mat3x3f(item.world[0].xyz,item.world[1].xyz,item.world[2].xyz);
  let length2=vec3f(dot(axes[0],axes[0]),dot(axes[1],axes[1]),dot(axes[2],axes[2]));
  let n=axes*(corner.normal.xyz/max(vec3f(1e-14),length2));
  var tint=corner.tint.xyz;
  if(item.range.z!=1u||corner.normal.w>.5){tint*=item.tint.rgb;}
  return Vertex(vec4f(p.xy,.5*(p.z+p.w),p.w),normalize(n),tint,item.range.w);
}
struct Layer { @location(0) color:vec4f, @location(1) depth:vec4f }
@fragment
fn illuminate(in:Vertex,@builtin(front_facing) front:bool)->Layer{
  if(!front&&(in.flags&1073741824u)==0u){discard;}
  let n=normalize(select(-in.normal,in.normal,front));
  let light=mix(view.ground.rgb,view.sky.rgb,.5+.5*n.y)
    +view.keyRGB.rgb*max(0.,dot(n,view.sun.xyz))
    +view.fillRGB.rgb*max(0.,dot(n,view.fill.xyz));
  let emission=vec3f(vec3u(in.flags,in.flags>>10u,in.flags>>20u)&vec3u(1023u))/1023.;
  let rgb=max(vec3f(0.),in.tint*light*.31830988618+emission);
  // Preserve dark colours in RGBA8. Tone mapping and fog belong to WebGL.
  // A 24-bit depth difference is exact for z >= .5. Zero marks empty
  // sky. Opaque alpha avoids premultiplication of the packed bytes.
  let bits=min(16777215u,u32(round((1.-in.pos.z)*16777216.)));
  let packed=vec3u(bits&255u,(bits>>8u)&255u,bits>>16u);
  return Layer(vec4f(sqrt(rgb/(1.+rgb)),1.),vec4f(vec3f(packed)/255.,1.));
}`;

// A conventional depth test still runs against the terrain, detailed
// foreground, ship and particles. Depth occupies the right half of the atlas.
export const surfaceFragment=`
uniform sampler2D layer;
uniform vec2 viewport;
uniform vec2 coefficients;
#include <fog_pars_fragment>
void main(){
  ivec2 pixel=ivec2(gl_FragCoord.x,viewport.y-gl_FragCoord.y);
  vec3 bits=round(texelFetch(layer,pixel+ivec2(viewport.x,0),0).rgb*255.);
  float packedZ=dot(bits,vec3(1.,256.,65536.));
  if(packedZ==0.)discard;
  float depth=1.-packedZ/16777216.;
  vec4 c=texelFetch(layer,pixel,0);
  gl_FragDepth=depth;
  vec3 sq=c.rgb*c.rgb;
  gl_FragColor=vec4(sq/max(vec3(.001),1.-sq),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #ifdef USE_FOG
    float distanceM=coefficients.y/(depth*2.-1.+coefficients.x);
    float amount=1.-exp(-fogDensity*fogDensity*distanceM*distanceM);
    gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,amount);
  #endif
}`;
