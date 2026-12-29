/** Split the two already built pages for the portable game branch.
 * The on-demand media stay untouched. Each compressed fragment is a
 * classic local script, so opening the unzipped folder needs no server. */
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {gunzipSync,gzipSync} from 'node:zlib';

const source=resolve(process.argv[2]||'out/spee');
const destination=resolve(process.argv[3]||'out/spee-portable');
assert.notEqual(source,destination,'Choisir un nouveau répertoire pour les pages compressées.');
await mkdir(join(destination,'Donnees'),{recursive:true});

async function unpack(length,signature){
  const progress=document.getElementById('load-spee');
  try{
    if(window.speeData?.length!==length)throw Error('Archive incomplète.');
    const fragments=window.speeData;
    delete window.speeData;
    // Unpack one short base64 string at a time. Avoid a 40 MiB array
    // of boxed characters on old browsers without fromBase64.
    const bins=[];
    while(fragments.length){
      const base64=fragments.shift();
      if(Uint8Array.fromBase64)bins.push(Uint8Array.fromBase64(base64));
      else{
        const str=atob(base64),bytes=new Uint8Array(str.length);
        for(let i=0;i<str.length;i++)bytes[i]=str.charCodeAt(i);
        bins.push(bytes);
      }
    }
    const body=new Blob(bins).stream().pipeThrough(new DecompressionStream('gzip'));
    bins.length=0;
    const buf=await new Response(body).arrayBuffer();
    if(window.crypto?.subtle){
      const hash=await crypto.subtle.digest('SHA-256',buf);
      if(Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')!==signature)
        throw Error('Fichier endommagé.');
    }
    const script=document.createElement('script');
    script.textContent=new TextDecoder('utf-8',{fatal:true}).decode(buf);
    document.body.appendChild(script);
    script.remove();progress.remove();
  }catch(error){
    progress.setAttribute('role','alert');
    progress.textContent='SPEE · Extrais toute l’archive avec les dossiers Donnees et Medias puis ouvre le fichier dans un navigateur récent. '+error.message;
  }
}

for(const [file,prefix] of [['SPEE.html','Vol'],['SPEE-Carte.html','Terre']]){
  const page=await readFile(join(source,file),'utf8');
  const start=page.indexOf('<script>'),end=page.lastIndexOf('</script>');
  assert.ok(start>0&&end>start&&page.indexOf('</script>',start+8)===end,file);
  const bytes=Buffer.from(page.slice(start+8,end),'utf8');
  const sha=createHash('sha256').update(bytes).digest('hex');
  const packed=gzipSync(bytes,{level:6}).toString('base64');
  const width=2680000,parts=[];
  for(let i=0;i<packed.length;i+=width){
    const path='Donnees/'+prefix+'-'+String(parts.length+1).padStart(2,'0')+'.js';
    await writeFile(join(destination,path),'window.speeData.push("'+packed.slice(i,i+width)+'");\n');
    parts.push('<script src="'+path+'"></script>');
  }
  assert.ok(gunzipSync(Buffer.from(packed,'base64')).equals(bytes));
  const loader='<div id="load-spee" role="status" style="position:fixed;inset:auto 0 0;padding:16px;background:#08222c;color:#b1f5ed;text-align:center;font:15px system-ui;z-index:10000">SPEE · Lecture des données locales…</div>';
  const content=[page.slice(0,start),loader,'<script>window.speeData=[]</script>',...parts,
    '<script>('+String(unpack)+')('+parts.length+',"'+sha+'");</script>',page.slice(end+9)];
  await writeFile(join(destination,file),content.join('\n'));
  console.log(file,parts.length,'fragments',bytes.length,'octets décompressés',sha);
}
