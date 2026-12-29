import test from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {readFile} from 'node:fs/promises';
import {build} from 'esbuild';
import sharp from 'sharp';

const {outputFiles}=await build({
  stdin:{resolveDir:fileURLToPath(new URL('../app/game/spee/',import.meta.url)),contents:`
    export {default as map} from './data/armorySheets.json';
    export {openRack,rackStyle,rackTile} from './armorySheets';
    import {mains,wrists} from './exoArsenal';
    import {casters,rangeds} from './exoLaunchers';
    export const keys=[...mains.map(m=>'main/'+m.id),...wrists.map(w=>'wrist/'+w.id),
      ...[...casters,...rangeds].map(w=>'shot/'+w.id)];
  `},bundle:true,format:'esm',platform:'node',write:false,
});
const {map,openRack,rackStyle,rackTile,keys}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
const {columns,width,height,sheets}=map;

test('chaque pièce du catalogue a une image transparente à la position annoncée',async()=>{
  const listed=sheets.flatMap(s=>s.keys);
  assert.deepEqual(listed.slice().sort(),keys.slice().sort());
  assert.equal(new Set(listed).size,keys.length);
  assert.equal(sheets.length,4);
  let bytes=0,pixels=0,least=Infinity;
  for(const [index,s] of sheets.entries()){
    const file=await readFile(new URL('../public/game/spee/hunters/'+s.file,import.meta.url));
    const {info,data}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    const rows=Math.ceil(s.keys.length/columns);
    assert.ok(rackStyle['--arsenal-'+index].includes(s.file));
    assert.deepEqual([info.width,info.height],[columns*width,rows*height]);
    assert.ok(Math.max(info.width,info.height)<=2048);
    bytes+=file.length;pixels+=info.width*info.height;
    for(const [i,key] of s.keys.entries()){
      const x0=i%columns*width,y0=Math.floor(i/columns)*height;
      const css=rackTile(index,i);
      const [x,y]=css.backgroundPosition.split(',')[0].split(' ').map(parseFloat);
      assert.equal(Math.round((info.width-width)*x/100),x0,key);
      assert.equal(Math.round((info.height-height)*y/100),y0,key);
      let solid=0,edge=0;
      for(let j=0;j<height;j++)for(let k=0;k<width;k++){
        if(data[4*((y0+j)*info.width+x0+k)+3]<60)continue;
        solid++;
        if(j===0||k===0||j===height-1||k===width-1)edge++;
      }
      least=Math.min(least,solid);
      assert.ok(solid>60,key);
      assert.equal(edge,0,key+' sort du cadre');
    }
  }
  assert.ok(bytes<2*1024*1024&&pixels*4<=32*1024*1024);
  console.log({weapons:listed.length,bytes,decoded:pixels*4,least});
});

test('la consultation des quatre planches ne crée aucun contexte WebGL et peut être fermée pendant le décodage',async t=>{
  const original=globalThis.Image;
  t.after(()=>{if(original)globalThis.Image=original;else delete globalThis.Image;});
  let decodes=0;
  globalThis.Image=class{
    async decode(){
      const page=sheets.find(sheet=>this.src.endsWith(sheet.file));
      this.naturalWidth=width*columns;
      this.naturalHeight=height*Math.ceil(page.keys.length/columns);
      decodes++;
    }
  };
  const draws=[];
  openRack(keys,r=>draws.push(r.size))();
  await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(draws,[]);
  decodes=0;
  const close=openRack(keys,r=>draws.push(r.size));
  await new Promise(resolve=>setImmediate(resolve));
  close();
  assert.equal(decodes,4);
  assert.equal(draws.length,4);
  assert.equal(draws.at(-1),keys.length);
});
