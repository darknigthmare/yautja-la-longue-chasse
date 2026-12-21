// Local XYZ imagery. Keys use the shared WMTS row/column order internally.
// No URLs, sidecar scripts or directory names are interpreted as data.
export type PhotoIndex={files:Map<string,File>;levels:number[]};
const maxFiles=65536,maxBytes=4*1024*1024;
export function orthophotos(files:ArrayLike<File>):PhotoIndex{
  const indexed=new Map<string,File>(),levels=new Set<number>();
  for(let i=0;i<files.length;i++){
    const file=files[i];
    const path=(file.webkitRelativePath||file.name).replaceAll('\\','/');
    const tile=/(?:^|\/)(\d{1,2})[-/](\d{1,7})[-/](\d{1,7})\.(?:jpg|jpeg|png|webp)$/i.exec(path);
    if(!tile)continue;
    const z=+tile[1],x=+tile[2],y=+tile[3];
    if(z<3||z>22||x>=2**z||y>=2**z)continue;
    if(file.size>maxBytes)throw RangeError('Orthophoto de plus de 4 Mio');
    if(indexed.size>=maxFiles)throw RangeError('Maximum de 65 536 orthophotos par lot');
    const key=z+'/'+y+'/'+x;
    if(indexed.has(key))throw RangeError('Orthophoto en double · '+z+'/'+x+'/'+y);
    indexed.set(key,file);levels.add(z);
  }
  if(!indexed.size)throw RangeError('Orthophotos XYZ attendues · z/x/y ou z-x-y · JPEG, PNG ou WebP · niveaux 3 à 22');
  return {files:indexed,levels:[...levels].sort((a,b)=>b-a)};
}

function square(w:number,h:number){return w===h&&(w===256||w===512)?w:0;}

// Validate dimensions before any decoder allocates a surface.
export function jpegSide(bytes:Uint8Array){
  if(bytes[0]!==255||bytes[1]!==216)return 0;
  let p=2;
  while(p+8<bytes.length&&bytes[p]===255){
    const tag=bytes[p+1],length=256*bytes[p+2]+bytes[p+3];
    if(length<2||p+2+length>bytes.length)return 0;
    if(tag===192||tag===194)return length>=8&&bytes[p+4]===8?
      square(256*bytes[p+5]+bytes[p+6],256*bytes[p+7]+bytes[p+8]):0;
    p+=length+2;
  }
  return 0;
}

export function photoSide(bytes:Uint8Array){
  if(bytes.length>maxBytes)return 0;
  if(bytes[0]===255)return jpegSide(bytes);
  if(bytes.length<30)return 0;
  const data=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  if(data.getUint32(0)===0x89504e47&&data.getUint32(4)===0x0d0a1a0a&&
      data.getUint32(8)===13&&data.getUint32(12)===0x49484452){
    return square(data.getUint32(16),data.getUint32(20));
  }
  if(data.getUint32(0)!==0x52494646||data.getUint32(8)!==0x57454250||
     data.getUint32(4,true)!==bytes.length-8)return 0;
  const type=data.getUint32(12);
  if(type===0x56503820&&bytes[23]===157&&bytes[24]===1&&bytes[25]===42)
    return square(data.getUint16(26,true)&16383,data.getUint16(28,true)&16383);
  if(type===0x5650384c&&bytes[20]===47){
    const bits=data.getUint32(21,true);
    return square(1+(bits&16383),1+((bits>>>14)&16383));
  }
  if(type===0x56503858&&!(bytes[20]&2)){
    const u24=(p:number)=>data.getUint16(p,true)+65536*bytes[p+2];
    return square(1+u24(24),1+u24(27));
  }
  return 0;
}

export async function readOrthophoto(file:File,signal:AbortSignal){
  signal.throwIfAborted();
  const bytes=new Uint8Array(await file.arrayBuffer());
  signal.throwIfAborted();
  const side=photoSide(bytes);
  if(!side)throw RangeError('Orthophoto attendue en 256 × 256 ou 512 × 512');
  const image=await createImageBitmap(file,{imageOrientation:'none'});
  if(image.width!==side||image.height!==side||signal.aborted){
    image.close();
    throw RangeError('Orthophoto annulée ou de taille incorrecte');
  }
  return image;
}
