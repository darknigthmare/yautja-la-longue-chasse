/** Every piece of street furniture on one picture, by day and by night.
 * SPEE_QA_CHROMIUM_PATH=… SPEE_QA_CAPTURE=<dir> node scripts/qa-spee-rue.mjs [kind,kind…] [columns] [size] */
import {mkdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
const [names='',columns='6',size='320']=process.argv.slice(2),out=resolve(process.env.SPEE_QA_CAPTURE);await mkdir(out,{recursive:true});
const {outputFiles}=await build({bundle:true,write:false,format:'iife',target:'es2022',stdin:{resolveDir:resolve('app/game/spee'),loader:'ts',contents:`
  import * as T from 'three';import {fittings} from './osmStyles.ts';import {streetModel} from './streetModels.ts';import {StreetFurniture} from './StreetFurniture.ts';
  const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});document.body.style.margin='0';document.body.append(r.domElement);r.setScissorTest(true);r.toneMapping=T.ACESFilmicToneMapping;
  (window as any).show=(names:string[],columns:number,size:number)=>{
    const list=(names.length?names:[...fittings]) as any[],rows=Math.ceil(list.length/columns),street=new StreetFurniture() as any,tri:any={};r.setSize(size*columns,size*rows*2);
    [0,1].forEach(night=>list.forEach((kind,n)=>{
      const scene=new T.Scene(),{body,panes}=streetModel(kind),g=new T.Group();tri[kind]=body.index!.count/3;street.night.value=night;
      const color=new T.Color(kind==='post'?0xe0b010:0xa32a22);
      for(const [geo,mat] of [[body,street.material],[panes,street.panes]])if(geo){const m=new T.InstancedMesh(geo,mat,1);m.setMatrixAt(0,new T.Matrix4());m.setColorAt(0,color);g.add(m);}
      const b=new T.Box3().setFromBufferAttribute(body.getAttribute('position') as any),c=b.getCenter(new T.Vector3()),s=b.getSize(new T.Vector3()).length();
      scene.background=new T.Color(night?0x0c1118:0x9aa6ad);const floor=new T.Mesh(new T.CircleGeometry(s*1.4,40).rotateX(-Math.PI/2),new T.MeshLambertMaterial({color:0x77746c}));scene.add(g,floor);
      const sun=new T.DirectionalLight(0xfff0dc,night?.25:3);sun.position.set(-3,5,4);scene.add(sun,new T.HemisphereLight(0xbcd0e0,0x6a6255,night?.25:1.3));
      const cam=new T.PerspectiveCamera(30,1,.05,200);cam.position.copy(c).add(new T.Vector3(.62,.32,1).normalize().multiplyScalar(s*1.75));cam.lookAt(c);
      const y=size*(rows*2-1-Math.floor(n/columns)-night*rows);r.setViewport(size*(n%columns),y,size,size);r.setScissor(size*(n%columns),y,size,size);r.render(scene,cam);
    }));return tri;
  };`}});
const browser=await chromium.launch({executablePath:process.env.SPEE_QA_CHROMIUM_PATH,args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:2000,height:1400}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,900));});
  await page.setContent('<!doctype html><body></body>');await page.addScriptTag({content:outputFiles[0].text});
  const tri=await page.evaluate(([n,c,s])=>window.show(n,c,s),[names?names.split(','):[],+columns,+size]);
  if(errors.length)throw new Error(errors.join('\n'));
  await page.locator('canvas').screenshot({path:join(out,'rue.jpg'),type:'jpeg',quality:90});console.log('OK',JSON.stringify(tri));
}finally{await browser.close();}
