/** Every monument on one picture. SPEE_QA_CHROMIUM_PATH=… SPEE_QA_CAPTURE=<dir> node scripts/qa-spee-monuments.mjs [id,id…] [columns] [size] [pose JSON {yaw,high,zoom,at,far,night}] */
import {mkdir} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {build} from 'esbuild';
import {chromium} from 'playwright-core';
const [names='',columns='4',size='500',pose='{}']=process.argv.slice(2),out=resolve(process.env.SPEE_QA_CAPTURE);await mkdir(out,{recursive:true});
const {outputFiles}=await build({bundle:true,write:false,format:'iife',target:'es2022',stdin:{resolveDir:resolve('app/game/spee'),loader:'ts',contents:`
  import * as T from 'three';import {monuments} from './monumentPlaces.ts';import {monumentModel} from './monumentModels.ts';import {monumentMaterial} from './monumentMason.ts';
  const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});document.body.style.margin='0';document.body.append(r.domElement);r.setScissorTest(true);r.toneMapping=T.ACESFilmicToneMapping;r.shadowMap.enabled=true;
  (window as any).show=(names:string[],columns:number,size:number,o:any)=>{
    const list=names.length?names:monuments.map(m=>m.id),rows=Math.ceil(list.length/columns),report:any={},material=monumentMaterial({value:o.night??0},{value:0});r.setSize(size*columns,size*rows);
    list.forEach((id,n)=>{
      const t=performance.now(),g=monumentModel(id,!o.far),far=monumentModel(id,!!o.far),ms=Math.round(performance.now()-t),b=g.boundingBox!,c=b.getCenter(new T.Vector3()),s=b.getSize(new T.Vector3()).length();
      report[id]=[g.getAttribute('position').count/3,far.getAttribute('position').count/3,ms,b.max.y.toFixed(2),(b.max.x-b.min.x).toFixed(1),(b.max.z-b.min.z).toFixed(1)];
      const scene=new T.Scene(),mesh=new T.Mesh(g,material);mesh.castShadow=mesh.receiveShadow=true;scene.background=new T.Color(o.night?0x0c1118:0x9ab4c8);
      const floor=new T.Mesh(new T.CircleGeometry(s*3,40).rotateX(-Math.PI/2),new T.MeshLambertMaterial({color:0x8a8576}));floor.receiveShadow=true;scene.add(mesh,floor);
      const sun=new T.DirectionalLight(0xfff0dc,o.night?.2:3);sun.position.set(-.55,.8,.75).multiplyScalar(s).add(c);sun.target.position.copy(c);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);const k=sun.shadow.camera;k.left=k.bottom=-s*.6;k.right=k.top=s*.6;k.near=1;k.far=s*3;sun.shadow.bias=-.0006;sun.shadow.normalBias=s*.0004;scene.add(sun,sun.target,new T.HemisphereLight(0xbcd0e0,0x6a6255,o.night?.3:1.4));
      const cam=new T.PerspectiveCamera(32,1,s*.002,s*9),yaw=o.yaw??.5,aim=o.at?new T.Vector3(...o.at):c;cam.position.copy(aim).add(new T.Vector3(Math.sin(yaw),o.high??.25,Math.cos(yaw)).normalize().multiplyScalar(s*1.55/(o.zoom??1)));cam.position.y=Math.max(cam.position.y,1.7);cam.lookAt(aim);
      const x=size*(n%columns),y=size*(rows-1-Math.floor(n/columns));r.setViewport(x,y,size,size);r.setScissor(x,y,size,size);r.render(scene,cam);
    });return report;
  };`}});
const browser=await chromium.launch({executablePath:process.env.SPEE_QA_CHROMIUM_PATH,args:['--disable-dev-shm-usage','--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:2400,height:2000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,900));});
  await page.setContent('<!doctype html><body></body>');await page.addScriptTag({content:outputFiles[0].text});
  const report=await page.evaluate(([n,c,s,o])=>window.show(n,c,s,o),[names?names.split(','):[],+columns,+size,JSON.parse(pose)]);
  if(errors.length)throw new Error(errors.join('\n'));
  await page.locator('canvas').screenshot({path:join(out,'monuments.jpg'),type:'jpeg',quality:90});
  for(const [id,v] of Object.entries(report))console.log(id,'triangles',v[0],'loin',v[1],'ms',v[2],'haut',v[3],'large',v[4],'profond',v[5]);console.log('OK');
}finally{await browser.close();}
