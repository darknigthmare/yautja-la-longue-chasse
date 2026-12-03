export function decodePng(buffer,inflate){
  const bytes=new Uint8Array(buffer.buffer,buffer.byteOffset,buffer.byteLength);
  if(bytes[0]!==137||String.fromCharCode(...bytes.slice(1,4))!=='PNG')throw Error('Expected PNG');
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength), blocks=[];
  let w=0,h=0,type=-1,channels=0,palette,alpha;
  for(let pos=8;pos<bytes.length;){
    const length=view.getUint32(pos), tag=String.fromCharCode(...bytes.subarray(pos+4,pos+8));
    const chunk=bytes.subarray(pos+8,pos+8+length);pos+=12+length;
    if(tag==='IHDR'){
      w=view.getUint32(16);h=view.getUint32(20);type=chunk[9];
      channels=({0:1,2:3,3:1,4:2,6:4})[type];
      if(chunk[8]!==8||chunk[10]||chunk[11]||chunk[12]||!channels)throw Error('Unsupported PNG layout');
    } else if(tag==='IDAT')blocks.push(chunk);
    else if(tag==='PLTE')palette=chunk;
    else if(tag==='tRNS')alpha=chunk;
    else if(tag==='IEND')break;
  }
  const compressed=new Uint8Array(blocks.reduce((n,c)=>n+c.length,0));let at=0;
  for(const block of blocks){compressed.set(block,at);at+=block.length;}
  const filtered=inflate(compressed), stride=w*channels;
  if(filtered.length!==h*(stride+1))throw Error('Truncated register texture');
  const raws=new Uint8Array(h*stride), p=new Uint8Array(w*h*4);
  function paeth(a,b,c){
    const est=a+b-c, da=Math.abs(est-a),db=Math.abs(est-b),dc=Math.abs(est-c);
    return da<=db&&da<=dc?a:db<=dc?b:c;
  }
  for(let y=0;y<h;y++){
    const filter=filtered[y*(stride+1)];if(filter>4)throw Error('Unexpected PNG filter');
    for(let k=0;k<stride;k++){
      const i=y*stride+k, left=k>=channels?raws[i-channels]:0;
      const up=y?raws[i-stride]:0, ul=y&&k>=channels?raws[i-stride-channels]:0;
      const delta=filter===1?left:filter===2?up:filter===3?(left+up)>>1:filter===4?paeth(left,up,ul):0;
      raws[i]=filtered[y*(stride+1)+1+k]+delta;
    }
  }
  if(type===6)return {w,h,p:raws};
  for(let i=0;i<w*h;i++){
    const a=channels*i,j=4*i, n=raws[a];
    if(type===3){p[j]=palette[n*3];p[j+1]=palette[n*3+1];p[j+2]=palette[n*3+2];p[j+3]=alpha?.[n]??255;}
    else {p[j]=n;p[j+1]=type===2?raws[a+1]:n;p[j+2]=type===2?raws[a+2]:n;p[j+3]=type===4?raws[a+1]:255;}
  }return {w,h,p};
}

export function encodeRgba(image,deflate) {
  const {w,h,p}=image, stride=w*4, raw=new Uint8Array(h*(stride+1));
  for(let y=0;y<h;y++){
    const offset=y*(stride+1), src=y*stride; raw[offset]=1;
    for(let k=0;k<stride;k++) raw[offset+1+k]=p[src+k]-(k>=4?p[src+k-4]:0);
  }
  const compressed=deflate(raw), bytes=new Uint8Array(compressed.length+57);
  bytes.set([137,80,78,71,13,10,26,10]);
  const view=new DataView(bytes.buffer);
  const crcTable=new Uint32Array(256);
  for(let n=0;n<256;n++){
    let c=n;for(let i=0;i<8;i++)c=c&1?0xedb88320^(c>>>1):c>>>1;
    crcTable[n]=c;
  }
  let pos=8;
  function chunk(type,data){
    view.setUint32(pos,data.length);pos+=4;
    let crc=0xffffffff;
    for(const char of type){
      const b=char.charCodeAt(0);bytes[pos++]=b;crc=crcTable[(crc^b)&255]^(crc>>>8);
    }
    bytes.set(data,pos);pos+=data.length;
    for(const b of data)crc=crcTable[(crc^b)&255]^(crc>>>8);
    view.setUint32(pos,~crc);pos+=4;
  }
  const ihdr=new Uint8Array(13), header=new DataView(ihdr.buffer);
  header.setUint32(0,w);header.setUint32(4,h);ihdr[8]=8;ihdr[9]=6;
  chunk('IHDR',ihdr);chunk('IDAT',compressed);chunk('IEND',new Uint8Array(0));return bytes;
}
