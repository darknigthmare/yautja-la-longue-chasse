import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { resolve, dirname } from "node:path";

// Deterministic format export only. Source art is generated with image_gen;
// this script preserves its colors/alpha and does not invent mask geometry.
function createMaskPngCodec() {
  const fail=m=>{throw new Error(m)};
  const u32=(b,p)=>((b[p]*0x1000000)+(b[p+1]<<16)+(b[p+2]<<8)+b[p+3])>>>0;
  const put32=(b,p,n)=>{b[p]=n>>>24;b[p+1]=n>>>16;b[p+2]=n>>>8;b[p+3]=n};
  const table=Uint32Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0});
  const crc32=b=>{let c=0xffffffff;for(const v of b)c=table[(c^v)&255]^(c>>>8);return(c^0xffffffff)>>>0};
  const adler32=b=>{let a=1,s=0;for(let p=0;p<b.length;){const e=Math.min(p+5552,b.length);while(p<e){a+=b[p++];s+=a}a%=65521;s%=65521}return((s<<16)|a)>>>0};
  const concat=arrays=>{const out=new Uint8Array(arrays.reduce((n,a)=>n+a.length,0));let p=0;for(const a of arrays){out.set(a,p);p+=a.length}return out};
  function huffman(lengths){
    const count=new Uint16Array(16),next=new Uint16Array(16);let max=0;
    for(const n of lengths){if(n>15)fail("Invalid code length");if(n){count[n]++;max=Math.max(max,n)}}
    if(!max)return{table:new Uint32Array(1),max:0};
    let remaining=1,code=0;for(let n=1;n<=15;n++){remaining=(remaining<<1)-count[n];if(remaining<0)fail("Oversubscribed tree");code=(code+count[n-1])<<1;next[n]=code}
    const table=new Uint32Array(1<<max);
    for(let symbol=0;symbol<lengths.length;symbol++){const n=lengths[symbol];if(!n)continue;let c=next[n]++,reverse=0;for(let k=0;k<n;k++){reverse=(reverse<<1)|(c&1);c>>>=1}for(let j=reverse;j<table.length;j+=1<<n)table[j]=(n<<16)|symbol}
    return{table,max};
  }
  function inflateZlib(input,expected){
    if(input.length<6||(input[0]&15)!==8||input[0]>>>4>7||((input[0]<<8)+input[1])%31||(input[1]&32))fail("Bad zlib header");
    const out=new Uint8Array(expected),end=input.length-4;let pos=2,bits=0,bc=0,op=0;
    const fill=n=>{while(bc<n&&pos<end){bits|=input[pos++]<<bc;bc+=8}};
    const read=n=>{fill(n);if(bc<n)fail("Truncated deflate");const v=bits&((1<<n)-1);bits>>>=n;bc-=n;return v};
    const symbol=t=>{if(!t.max)fail("Empty Huffman");fill(t.max);const e=t.table[bits&((1<<t.max)-1)],n=e>>>16;if(!n||n>bc)fail("Invalid Huffman");bits>>>=n;bc-=n;return e&65535};
    const lb=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258],le=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0];
    const db=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577],de=[0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13];
    let last=0,blocks=0;do{
      if(++blocks>100000)fail("Too many blocks");last=read(1);const type=read(2);
      if(type===0){read(bc%8);const n=read(16),inv=read(16);if((n^inv)!==65535||op+n>out.length)fail("Invalid stored block");for(let i=0;i<n;i++)out[op++]=read(8);continue}
      let lit,dist;
      if(type===1){lit=huffman(Uint8Array.from({length:288},(_,i)=>i<=143?8:i<=255?9:i<=279?7:8));dist=huffman(new Uint8Array(32).fill(5))}
      else if(type===2){
        const nl=read(5)+257,nd=read(5)+1,nc=read(4)+4;if(nl>286)fail("Reserved literal codes");
        const order=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15],cl=new Uint8Array(19);
        for(let i=0;i<nc;i++)cl[order[i]]=read(3);
        const ct=huffman(cl),lengths=new Uint8Array(nl+nd);let at=0;
        while(at<lengths.length){const s=symbol(ct);if(s<=15){lengths[at++]=s;continue}let count,value=0;
          if(s===16){if(!at)fail("Repeat without predecessor");count=read(2)+3;value=lengths[at-1]}
          else if(s===17)count=read(3)+3;else if(s===18)count=read(7)+11;else fail("Invalid lengths");
          if(at+count>lengths.length)fail("Repeat overflow");lengths.fill(value,at,at+count);at+=count;
        }if(!lengths[256])fail("Missing end code");lit=huffman(lengths.subarray(0,nl));dist=huffman(lengths.subarray(nl));
      }else fail("Reserved block");
      for(;;){const s=symbol(lit);if(s===256)break;if(s<256){if(op>=out.length)fail("Output overflow");out[op++]=s;continue}if(s>285)fail("Bad length");const i=s-257,n=lb[i]+read(le[i]),ds=symbol(dist);if(ds>29)fail("Bad distance");const distance=db[ds]+read(de[ds]);if(distance>op||op+n>out.length)fail("Bad back-reference");for(let j=0;j<n;j++){out[op]=out[op-distance];op++}}
    }while(!last);
    if(op!==expected)fail("Length mismatch");if(adler32(out)!==u32(input,input.length-4))fail("Adler mismatch");return out;
  }
  function decodePNG(source){
    const b=source instanceof Uint8Array?source:Uint8Array.fromBase64(source.replace(/^data:image\/png;base64,/,"").replace(/\s+/g,""));
    if([137,80,78,71,13,10,26,10].some((v,i)=>b[i]!==v))fail("Not PNG");
    let width,height,depth,type,interlace,seenEnd=false;const chunks=[];
    for(let p=8;p+12<=b.length;){const n=u32(b,p);if(p+n+12>b.length)fail("Truncated chunk");const name=String.fromCharCode(...b.subarray(p+4,p+8)),d=b.subarray(p+8,p+8+n);if(crc32(b.subarray(p+4,p+8+n))!==u32(b,p+8+n))fail("CRC mismatch "+name);
      if(name==="IHDR"){if(width||n!==13)fail("Invalid IHDR");width=u32(d,0);height=u32(d,4);depth=d[8];type=d[9];interlace=d[12];if(d[10]||d[11])fail("Unsupported PNG")}
      else if(name==="IDAT")chunks.push(d);else if(name==="IEND"){seenEnd=true;break}p+=n+12;
    }
    if(!seenEnd||!width||!height||width*height>16777216||depth!==8||type!==6||interlace!==0||!chunks.length)fail("Requires RGBA8 noninterlaced PNG");
    const stride=width*4,scan=inflateZlib(concat(chunks),(stride+1)*height),raw=new Uint8Array(stride*height);let input=0;
    for(let y=0;y<height;y++){const f=scan[input++];if(f>4)fail("Bad filter");for(let x=0;x<stride;x++){const at=y*stride+x,l=x>=4?raw[at-4]:0,u=y?raw[at-stride]:0,ul=y&&x>=4?raw[at-stride-4]:0;let pr=0;if(f===1)pr=l;else if(f===2)pr=u;else if(f===3)pr=(l+u)>>>1;else if(f===4){const p=l+u-ul,a=Math.abs(p-l),b=Math.abs(p-u),c=Math.abs(p-ul);pr=a<=b&&a<=c?l:b<=c?u:ul}raw[at]=(scan[input++]+pr)&255}}
    return{width,height,data:raw};
  }
  function alphaStats(im,threshold=1){let minX=im.width,minY=im.height,maxX=-1,maxY=-1,visible=0,opaque=0,partial=0;for(let y=0;y<im.height;y++)for(let x=0;x<im.width;x++){const a=im.data[(y*im.width+x)*4+3];if(a===255)opaque++;else if(a)partial++;if(a<threshold)continue;visible++;minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y)}return{width:im.width,height:im.height,visible,opaque,partial,transparent:im.width*im.height-opaque-partial,box:visible?{x:minX,y:minY,width:maxX-minX+1,height:maxY-minY+1}:null}}
  function normalizeAtHeight(im,height=192,padding=2,alphaThreshold=16){
    if(!Number.isInteger(height)||height<1||height>4096||!Number.isInteger(padding)||padding<0||padding*2>=height)fail("Bad output dimensions");
    const bounds=alphaStats(im,alphaThreshold).box;if(!bounds)fail("Empty image");
    const drawH=height-padding*2,drawW=Math.max(1,Math.round(bounds.width*drawH/bounds.height)),width=drawW+padding*2,data=new Uint8Array(width*height*4),sxScale=drawW/bounds.width,syScale=drawH/bounds.height;
    for(let dy=0;dy<drawH;dy++){const y0=bounds.y+dy/syScale,y1=Math.min(bounds.y+bounds.height,bounds.y+(dy+1)/syScale);
      for(let dx=0;dx<drawW;dx++){const x0=bounds.x+dx/sxScale,x1=Math.min(bounds.x+bounds.width,bounds.x+(dx+1)/sxScale);let a=0,r=0,g=0,b=0;
        for(let sy=Math.floor(y0);sy<Math.ceil(y1);sy++){const wy=Math.max(0,Math.min(y1,sy+1)-Math.max(y0,sy));
          for(let sx=Math.floor(x0);sx<Math.ceil(x1);sx++){const w=wy*Math.max(0,Math.min(x1,sx+1)-Math.max(x0,sx)),p=(sy*im.width+sx)*4,al=im.data[p+3]*w;a+=al;r+=im.data[p]*al;g+=im.data[p+1]*al;b+=im.data[p+2]*al}}
        const q=((dy+padding)*width+dx+padding)*4;if(a>0){data[q]=Math.round(r/a);data[q+1]=Math.round(g/a);data[q+2]=Math.round(b/a);data[q+3]=Math.round(a/((x1-x0)*(y1-y0)))}
      }
    }return{width,height,data,sourceBox:bounds,contentRect:{x:padding,y:padding,width:drawW,height:drawH},sourceToOutput:{scaleX:sxScale,scaleY:syScale,translateX:padding-bounds.x*sxScale,translateY:padding-bounds.y*syScale}};
  }
  function encodePNG(im){const{width,height,data}=im;if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||data.length!==width*height*4)fail("Invalid RGBA");
    const raw=new Uint8Array((width*4+1)*height);for(let y=0;y<height;y++)raw.set(data.subarray(y*width*4,(y+1)*width*4),y*(width*4+1)+1);
    const nblocks=Math.ceil(raw.length/65535),z=new Uint8Array(raw.length+nblocks*5+6);z[0]=0x78;z[1]=0x01;let p=2;
    for(let at=0;at<raw.length;){const n=Math.min(65535,raw.length-at),iv=n^65535;z[p++]=at+n===raw.length?1:0;z[p++]=n&255;z[p++]=n>>>8;z[p++]=iv&255;z[p++]=iv>>>8;z.set(raw.subarray(at,at+n),p);p+=n;at+=n}put32(z,p,adler32(raw));
    const chunk=(name,body)=>{const a=new Uint8Array(body.length+12);put32(a,0,body.length);for(let i=0;i<4;i++)a[4+i]=name.charCodeAt(i);a.set(body,8);put32(a,body.length+8,crc32(a.subarray(4,body.length+8)));return a};
    const ihdr=new Uint8Array(13);put32(ihdr,0,width);put32(ihdr,4,height);ihdr[8]=8;ihdr[9]=6;
    return concat([Uint8Array.of(137,80,78,71,13,10,26,10),chunk("IHDR",ihdr),chunk("IDAT",z),chunk("IEND",new Uint8Array())]);
  }
  return{decodePNG,encodePNG,alphaStats,normalizeAtHeight,crc32};
}

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const manifestPath = resolve(root, "production/biomasks-editions/reprise-20261209/manifest.json");
const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
const png = createMaskPngCodec();
const write = process.argv.includes("--write");
const gitBlob = bytes => createHash("sha1").update("blob " + bytes.length + "\0").update(bytes).digest("hex");
for (const asset of manifest.assets) {
  const sourceBytes = await readFile(resolve(root, asset.master.path));
  if (gitBlob(sourceBytes) !== asset.master.gitBlob) throw new Error(asset.id + ": source master changed");
  const source = png.decodePNG(sourceBytes);
  const output = png.normalizeAtHeight(source, 192, 2, 16);
  const bytes = png.encodePNG(output);
  if (gitBlob(bytes) !== asset.export.gitBlob) throw new Error(asset.id + ": export fingerprint mismatch");
  const decoded = png.decodePNG(bytes);
  if (decoded.width !== asset.export.width || decoded.height !== asset.export.height ||
      png.crc32(decoded.data) !== asset.export.crc32RGBA) throw new Error(asset.id + ": decoded output mismatch");
  const destination = resolve(root, asset.export.path);
  if (write) await writeFile(destination, bytes);
  else {
    const actual = await readFile(destination);
    if (gitBlob(actual) !== asset.export.gitBlob) throw new Error(asset.id + ": saved export differs");
  }
  console.log(asset.id + ": " + output.width + "x" + output.height + ", transparent PNG export verified");
}
