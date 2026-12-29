import type {SystemPage} from './systemMemory';
import {fingerprint,PAGE_LIMIT} from './systemVolume';

/**
 * Portable expedition with no universe-sized JSON.parse. The first line
 * identifies the format, the second is a regular mission or expedition,
 * then one immutable record per system in strict address order. A running
 * SHA-256 covers the order, contents and header through the last newline.
 */
const format='SPEE-MONDES/1';
const invalid=()=>new Error('Archive des mondes incomplète ou altérée. La partie d’origine est conservée.');
const utf8=new TextEncoder();
const headerLimit=14*1024*1024;
type Visitor=(page:SystemPage)=>void|Promise<void>;
export function isWorldText(text:string){return text.startsWith(format+'\n');}
export async function isWorldFile(file:Blob){return isWorldText(await file.slice(0,32).text());}

async function *records(header:string,pages:AsyncIterable<SystemPage>){
  if(header.includes('\n')||utf8.encode(header).length>headerLimit)throw invalid();
  const first=format+'\n'+header+'\n';
  let chain=await fingerprint(first),last='',n=0;
  yield utf8.encode(first);
  for await(const p of pages){
    const row=JSON.stringify(p)+'\n',bytes=utf8.encode(row);
    if(bytes.length>PAGE_LIMIT+1||p.system<=last)throw invalid();
    last=p.system;n++;
    chain=await fingerprint(chain+row);
    yield bytes;
  }
  yield utf8.encode('!'+n+' '+chain+'\n');
}
export async function worldFile(header:string,pages:AsyncIterable<SystemPage>){
  const stream=records(header,pages);
  // Respect backpressure. Chromium can back the Blob with temporary storage.
  const source=new ReadableStream<Uint8Array>({
    async pull(controller){
      const step=await stream.next();
      if(step.done)controller.close();else controller.enqueue(step.value);
    },
    async cancel(){await stream.return(undefined);}
  });
  return new Response(source,{headers:{'Content-Type':'application/x-spee-worlds'}}).blob();
}
async function *lines(file:Blob){
  const decoder=new TextDecoder('utf-8',{fatal:true});
  let rest='',index=0;
  for(let i=0;i<file.size;i+=131072){
    const part=file.slice(i,i+131072);
    const text=rest+decoder.decode(await part.arrayBuffer(),{stream:i+part.size<file.size});
    let start=0,end;
    while((end=text.indexOf('\n',start))>=0){
      const line=text.slice(start,end);
      if(utf8.encode(line).length>(index===1?headerLimit:PAGE_LIMIT))throw invalid();
      index++;start=end+1;
      yield line;
    }
    rest=text.slice(start);
    if(rest.length>(index===1?headerLimit:PAGE_LIMIT))throw invalid();
  }
  if(rest)throw invalid();
}

export async function readWorldFile(file:Blob,start:(header:string)=>Promise<Visitor>){
  let chain='',last='',n=0,i=0,ended=false,visit:Visitor|undefined;
  for await(const line of lines(file)){
    if(ended)throw invalid();
    if(++i===1){
      if(line!==format)throw invalid();
    }else if(i===2){
      chain=await fingerprint(format+'\n'+line+'\n');
      visit=await start(line);
    }else if(line.startsWith('!')){
      if(line!=='!'+n+' '+chain)throw invalid();
      ended=true;
    }else{
      let page:SystemPage;
      try{page=JSON.parse(line);}catch{throw invalid();}
      if(!visit||!page||typeof page.system!=='string'||page.system<=last||JSON.stringify(page)!==line)throw invalid();
      chain=await fingerprint(chain+line+'\n');
      await visit(page);
      n++;last=page.system;
    }
  }
  if(!ended)throw invalid();
  return {count:n,digest:chain};
}
