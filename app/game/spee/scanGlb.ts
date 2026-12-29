import * as T from 'three';

/**
 * Static georeferenced tiles. Unlike the loader for the game's own art,
 * this reader accepts only ranges in a single bounded BIN chunk. No
 * resolver, plugins, scripts, sidecars, or remote/local resource URLs.
 * Coordinates exported by Blender with +Y up are already east/up/south.
 */
export const maxGlbBytes=8*1024**2;
type View={buffer:number;byteLength:number;byteOffset?:number;byteStride?:number};
type Accessor={bufferView:number;byteOffset?:number;type:string;componentType:number;count:number;normalized?:boolean;sparse?:unknown};
type MapRef={index:number;texCoord?:number;extensions?:unknown};
type Material={alphaMode?:string;pbrMetallicRoughness?:{baseColorFactor?:number[];baseColorTexture?:MapRef}};
type Primitive={mode?:number;attributes:Record<string,number>;indices?:number;material?:number;targets?:unknown};
type Model={
  asset:{version:string};extensionsRequired?:string[];
  buffers:{byteLength:number;uri?:string}[];bufferViews:View[];accessors:Accessor[];
  images?:{bufferView:number;mimeType:string;uri?:string}[];textures?:{source:number;sampler?:number}[];
  samplers?:{wrapS?:number;wrapT?:number}[];materials?:Material[];
  scene?:number;scenes:{nodes:number[]}[];
  nodes:{mesh?:number;children?:number[];translation?:number[];rotation?:number[];scale?:number[];matrix?:number[];skin?:number}[];
  meshes:{primitives:Primitive[]}[];skins?:unknown[];animations?:unknown[];
};
const bad=(message='Géométrie GLB invalide'):never=>{throw new RangeError(message+' · relevé glTF 2.0 statique, textures intégrées uniquement.');};
const whole=(v:number,limit:number)=>Number.isInteger(v)&&v>=0&&v<=limit;
const item=<T,>(list:T[]|undefined,i:number):T=>Array.isArray(list)&&whole(i,list.length-1)&&list[i]?list[i]:bad();
const list=(v:unknown,n:number)=>Array.isArray(v)&&v.length===n&&v.every(Number.isFinite);
const pause=()=>new Promise<void>(ok=>setTimeout(ok,0));
const tooLarge='Relevé trop lourd pour une tuile';
const unsupported='Format de relevé incompatible';

function readDocument(data:ArrayBuffer){
  if(data.byteLength<48||data.byteLength>maxGlbBytes)bad();
  const view=new DataView(data),word=(p:number)=>view.getUint32(p,true);
  const bytes=word(12),at=20+bytes;
  if(word(0)!==0x46546c67||word(4)!==2||word(8)!==data.byteLength||word(16)!==0x4e4f534a||
    bytes%4||bytes>262144||at>data.byteLength-8||word(at+4)!==0x004e4942||word(at)+at+8!==data.byteLength||word(at)%4)bad();
  let doc:Model;
  try{doc=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(new Uint8Array(data,20,bytes)));}
  catch{return bad();}
  if(doc?.asset?.version!=='2.0'||doc.animations?.length||doc.skins?.length||
    doc.extensionsRequired!==undefined&&(!Array.isArray(doc.extensionsRequired)||doc.extensionsRequired.some(e=>e!=='KHR_materials_unlit'))||
    !Array.isArray(doc.buffers)||doc.buffers.length!==1||doc.buffers[0]?.uri!==undefined||
    doc.images!==undefined&&(!Array.isArray(doc.images)||doc.images.some(img=>img?.uri!==undefined)))bad(unsupported);
  const length=item(doc.buffers,0).byteLength;
  if(!whole(length,word(at))||word(at)-length>3)bad();
  function range(i:number){
    const part=item(doc.bufferViews,i),start=part.byteOffset??0,size=part.byteLength;
    if(part.buffer!==0||!whole(start,length)||!whole(size,length-start))bad();
    return {start:at+8+start,size,stride:part.byteStride};
  }
  function attribute(i:number,kind:'position'|'indices'|'uv'|'color'){
    const a=item(doc.accessors,i),r=range(a.bufferView);
    const unit=a.componentType,type=a.type,normal=!!a.normalized;
    const index=kind==='indices',floats=unit===5126;
    if(a.sparse!==undefined||!whole(a.count,index?393216:65535)||!a.count)bad();
    if(index?type!=='SCALAR'||![5121,5123,5125].includes(unit)||normal:
      (kind==='position'?type!=='VEC3'||!floats:kind==='uv'?type!=='VEC2':type!=='VEC3'&&type!=='VEC4')||
      (floats?normal:!normal||unit!==5121&&unit!==5123))bad(unsupported);
    const width=unit===5121?1:unit===5123?2:4,lane=type==='SCALAR'?1:type==='VEC2'?2:type==='VEC3'?3:4;
    const row=width*lane,stride=r.stride??row,offset=a.byteOffset??0;
    if(!whole(offset,r.size)||!whole(stride,252)||stride<row||stride%width||(r.start+offset)%width||
      (a.count-1)*stride+row+offset>r.size)bad();
    const scale=normal?width===1?255:65535:1,base=r.start+offset;
    return {count:a.count,read:(n:number,j=0)=>{
      const p=base+n*stride+j*width;
      return floats?view.getFloat32(p,true):(width===1?view.getUint8(p):width===2?view.getUint16(p,true):view.getUint32(p,true))/scale;
    }};
  }
  return {doc,range,attribute};
}

// Never hand a compressed, unbounded bitmap to the browser. COM/APP
// segments in a JPEG may precede the frame dimensions.
function shape(data:ArrayBuffer,start:number,n:number,mime:string){
  if(n<26)return bad();
  const q=new DataView(data,start,n);
  if(mime==='image/png'&&q.getUint32(0)===0x89504e47&&q.getUint32(4)===0x0d0a1a0a&&q.getUint32(8)===13&&q.getUint32(12)===0x49484452)
    return [q.getUint32(16),q.getUint32(20)];
  if(mime==='image/jpeg'&&q.getUint16(0)===0xffd8){
    for(let i=2;i<n-8;){
      if(q.getUint8(i)!==255)break;
      while(i<n-8&&q.getUint8(i)===255)i++;
      const marker=q.getUint8(i++),size=q.getUint16(i);
      if(size<2||size>n-i||marker===218||marker===217)break;
      if([192,193,194].includes(marker)&&size>=8)return [q.getUint16(i+5),q.getUint16(i+3)];
      i+=size;
    }
  }
  return bad('Texture PNG ou JPEG requise');
}

function wrap(v=10497):T.Wrapping{
  return v===10497?T.RepeatWrapping:v===33648?T.MirroredRepeatWrapping:v===33071?T.ClampToEdgeWrapping:bad();
}

export type ScanTile={bytes:number;geometry:T.BufferGeometry;materials:T.MeshBasicMaterial[];dispose:()=>void};
export async function decodeGlbScan(data:ArrayBuffer,stale:()=>boolean=()=>false,textureEdge=2048):Promise<ScanTile|undefined>{
  if(stale())return;
  const {doc,range,attribute}=readDocument(data);
  const parts:{prim:Primitive;world:T.Matrix4;vertices:number;indices:number}[]=[];
  const seen=new Set<number>();
  let total=0,count=0;
  function walk(id:number,parent:T.Matrix4){
    if(seen.has(id)||seen.size>=256)bad();
    seen.add(id);
    const node=item(doc.nodes,id),m=new T.Matrix4();
    if(node.skin!==undefined)bad(unsupported);
    if(node.matrix){
      if(!list(node.matrix,16)||node.matrix[3]||node.matrix[7]||node.matrix[11]||node.matrix[15]!==1||
        node.translation||node.rotation||node.scale)bad();
      m.fromArray(node.matrix);
    }else{
      const p=node.translation??[0,0,0],q=node.rotation??[0,0,0,1],s=node.scale??[1,1,1];
      if(!list(p,3)||!list(q,4)||!list(s,3)||Math.abs(Math.hypot(...q)-1)>.0005)bad();
      m.compose(new T.Vector3().fromArray(p),new T.Quaternion().fromArray(q).normalize(),new T.Vector3().fromArray(s));
    }
    const world=m.premultiply(parent);
    if(!Number.isFinite(world.determinant())||world.determinant()===0)bad();
    if(node.mesh!==undefined){
      const ps=item(doc.meshes,node.mesh).primitives;
      if(!Array.isArray(ps)||ps.length+parts.length>64)bad(tooLarge);
      for(const prim of ps){
        if(!prim?.attributes||prim.targets||(prim.mode??4)!==4)bad(unsupported);
        const vertices=attribute(prim.attributes.POSITION,'position').count;
        const indices=prim.indices===undefined?vertices:attribute(prim.indices,'indices').count;
        if(indices%3||vertices<3||(total+=vertices)>65535||(count+=indices)>393216)bad(tooLarge);
        parts.push({prim,vertices,indices,world});
      }
    }
    if(node.children){
      if(!Array.isArray(node.children))bad();
      for(const i of node.children)walk(i,world);
    }
  }
  const roots=item(doc.scenes,doc.scene??0).nodes;
  if(!Array.isArray(roots))bad();
  const identity=new T.Matrix4();
  for(const id of roots)walk(id,identity);
  if(!total||!count)bad();
  const position=new Float32Array(total*3),color=new Float32Array(total*3),uv=new Float32Array(total*2);
  const indices=new Uint16Array(count);
  const geometry=new T.BufferGeometry(),materials:T.MeshBasicMaterial[]=[];
  const paint=new Map<number,number>(),textures=new Map<number,T.Texture<ImageBitmap>>();
  let pixels=0,bytes=position.byteLength+color.byteLength+indices.byteLength;
  function dispose(){
    geometry.dispose();
    for(const m of materials)m.dispose();
    for(const map of textures.values()){map.dispose();map.image?.close();}
  }
  async function texture(ref:MapRef){
    if(ref.extensions||(ref.texCoord??0)!==0)bad(unsupported);
    const known=textures.get(ref.index);
    if(known)return known;
    if(textures.size>=8)bad(unsupported);
    const t=item(doc.textures,ref.index),img=item(doc.images,t.source);
    const sampler=t.sampler===undefined?undefined:item(doc.samplers,t.sampler);
    const x=wrap(sampler?.wrapS),y=wrap(sampler?.wrapT);
    const {start,size}=range(img.bufferView),mime=img.mimeType;
    const [w,h]=shape(data,start,size,mime);
    if(!w||!h||w>4096||h>4096||w*h>8388608)bad(tooLarge);
    const scale=Math.min(1,textureEdge/Math.max(w,h)),width=Math.max(1,Math.round(w*scale)),height=Math.max(1,Math.round(h*scale));
    if((pixels+=width*height)>textureEdge**2)bad(tooLarge);
    const bitmap=await createImageBitmap(new Blob([new Uint8Array(data,start,size)],{type:mime}),{
      imageOrientation:'none',colorSpaceConversion:'none',premultiplyAlpha:'none',resizeWidth:width,resizeHeight:height,resizeQuality:'high'});
    if(stale()){bitmap.close();return;}
    const map=new T.Texture<ImageBitmap>(bitmap);
    textures.set(ref.index,map);
    map.colorSpace=T.SRGBColorSpace;map.flipY=false;map.needsUpdate=true;
    map.wrapS=x;map.wrapT=y;
    // Include CPU image and GPU allocation with mipmaps.
    bytes+=Math.ceil(width*height*4*7/3);
    return map;
  }
  let published=false;
  try{
    let base=0,offset=0;
    const point=new T.Vector3();
    for(const part of parts){
      if(stale())return;
      const {prim,world,vertices}=part;
      const mat=prim.material===undefined?{}:item(doc.materials,prim.material);
      const pbr=mat.pbrMetallicRoughness,ref=pbr?.baseColorTexture;
      const pos=attribute(prim.attributes.POSITION,'position');
      const c=prim.attributes.COLOR_0===undefined?undefined:attribute(prim.attributes.COLOR_0,'color');
      const tex=ref?attribute(prim.attributes.TEXCOORD_0,'uv'):undefined;
      const factor=pbr?.baseColorFactor??[1,1,1,1];
      if(!list(factor,4)||factor.some(v=>v<0||v>1)||c&&c.count!==vertices||tex&&tex.count!==vertices||
        mat.alphaMode&&mat.alphaMode!=='OPAQUE')bad(unsupported);
      let slot=0;
      if(ref){
        const map=await texture(ref);
        if(!map||stale())return;
        slot=ref.index+1;
      }
      if(!paint.has(slot)){
        paint.set(slot,materials.length);
        materials.push(new T.MeshBasicMaterial({side:T.DoubleSide,alphaHash:true,vertexColors:true,map:textures.get(slot-1)??null}));
      }
      geometry.addGroup(offset,part.indices,paint.get(slot)!);
      for(let i=0;i<vertices;i++){
        if((i+base)%4096===0){await pause();if(stale())return;}
        point.set(pos.read(i),pos.read(i,1),pos.read(i,2)).applyMatrix4(world);
        if(!(point.lengthSq()<=512**2))bad('Point au-delà de 512 m de son origine');
        point.toArray(position,(base+i)*3);
        for(let j=0;j<3;j++){
          const v=c?.read(i,j)??1;
          if(!(v>=0&&v<=1))bad();
          color[(base+i)*3+j]=v*factor[j];
        }
        if(tex)for(let j=0;j<2;j++){
          const v=tex.read(i,j);
          if(!(Math.abs(v)<65536))bad();
          uv[(base+i)*2+j]=v;
        }
      }
      const idx=prim.indices===undefined?undefined:attribute(prim.indices,'indices');
      for(let i=0;i<part.indices;i++){
        if((i+offset)%32768===32767){await pause();if(stale())return;}
        const j=idx?.read(i)??i;
        if(j>=vertices)bad();
        indices[offset+i]=base+j;
      }
      if(world.determinant()<0)for(let i=offset;i<offset+part.indices;i+=3){
        const a=indices[i];indices[i]=indices[i+1];indices[i+1]=a;
      }
      base+=vertices;offset+=part.indices;
    }
    geometry.setAttribute('position',new T.BufferAttribute(position,3));
    geometry.setAttribute('color',new T.BufferAttribute(color,3));
    if(textures.size){geometry.setAttribute('uv',new T.BufferAttribute(uv,2));bytes+=uv.byteLength;}
    geometry.setIndex(new T.BufferAttribute(indices,1));
    geometry.computeBoundingSphere();
    published=true;
    return {geometry,materials,bytes,dispose};
  }finally{if(!published)dispose();}
}
