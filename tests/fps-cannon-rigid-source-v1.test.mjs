import assert from 'node:assert/strict';
import test from 'node:test';
import {build} from 'esbuild';
import sharp from 'sharp';
const bundle=await build({stdin:{contents:`export * from './app/game/fps/fpsCannonRigidSourceV1.ts';export * from './app/game/fps/fpsArsenalV1.ts';`,resolveDir:process.cwd(),loader:'ts'},bundle:true,write:false,platform:'node',format:'esm',logLevel:'silent'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const appearance={bodyMorphId:'classic',armorStyleId:'classic',presetId:'jungle-hunter'};
const entries=[null,'jungle-plasmacaster','city-plasma-caster'].map(modelId=>m.resolveFpsArsenalItemV1({kind:'weapon',id:'plasma-caster',modelId},appearance).visuals[0]);
const formats=[[1280,720],[390,608],[390,844],[780,1688]];
const aims=[{x:.5,y:.44},{x:.5,y:.5},{x:.72,y:.39}];

test('rigid source fit keeps native identity, true target, uniform aspect and upright native top',()=>{
 for(const visual of entries)for(const[width,height]of formats)for(const aimNormalized of aims){
  const before=JSON.stringify(visual),p=m.resolveFpsCannonRigidSourceV1(visual,{width,height,aimNormalized});assert.ok(p);
  assert.equal(JSON.stringify(visual),before);assert.equal(p.src,visual.src);assert.equal(p.sourceVisualId,visual.id);assert.equal(p.povArtId,null);assert.equal(p.requiresNewPovArt,true);assert.equal(p.presentation,'rigid-native-source-study');assert.equal(p.drawable,true);
  const e=p.sourcePoint(0,0),x=p.sourcePoint(1,0),y=p.sourcePoint(0,1),ux={x:x.x-e.x,y:x.y-e.y},uy={x:y.x-e.x,y:y.y-e.y};
  assert.ok(Math.abs(Math.hypot(ux.x,ux.y)-Math.hypot(uy.x,uy.y))<1e-10,'one uniform fit, never a stretched lateral homography');
  assert.ok(Math.abs(ux.x*uy.x+ux.y*uy.y)<1e-10,'source axes stay perpendicular');
  const r=p.visibleAxisStartPixels,mu=p.muzzlePixels,t=p.aimPixels,dx=mu.x-r.x,dy=mu.y-r.y;
  assert.ok(Math.abs(dx*(t.y-r.y)-dy*(t.x-r.x))/Math.hypot(dx,dy)<1e-9,'drawn source axis reaches the actual host firing point');
  assert.ok(Math.abs(p.rotationRadians)<Math.PI/2,'a left-facing source is explicitly mirrored, never turned upside down');
  assert.ok(p.anchorPixels.x<0,'only the barrel/housing enters from the screen edge');
  assert.ok(mu.x>0&&mu.x<width&&mu.y>0&&mu.y<height,'the real native mouth remains onscreen in the qualified authored sector');
 }
});

test('cropped front source and the drawn axis segment have actual source pixels, not a dummy line alone',async()=>{
 for(const visual of entries){const p=m.resolveFpsCannonRigidSourceV1(visual,{width:390,height:844,aimNormalized:{x:.5,y:.44}});
  const {data,info}=await sharp('public'+visual.src).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const point=p.visibleAxisStart,alpha=data[(Math.round(point.y)*info.width+Math.round(point.x))*4+3];assert.ok(alpha>=200,visual.id+' axis start must lie on visible source material');
  const[x,y,w,h]=p.crop;assert.ok(x>=0&&y>=0&&x+w<=visual.width&&y+h<=visual.height);
  const q=p.clipSource.map(v=>p.sourcePoint(v.x,v.y)),area=Math.abs(q.reduce((sum,v,i)=>{const n=q[(i+1)%q.length];return sum+v.x*n.y-v.y*n.x;},0))/2;
  assert.ok(area<390*844*.08,'source footprint remains peripheral instead of covering the HUD/world');
 }
});

test('uninspected source identities and invalid viewports remain explicit unsupported values',()=>{
 assert.equal(m.resolveFpsCannonRigidSourceV1({...entries[0],id:'different-cannon'},{width:1280,height:720,aimNormalized:{x:.5,y:.44}}),null);
 assert.equal(m.resolveFpsCannonRigidSourceV1({...entries[0],registration:{...entries[0].registration,anchor:'hand-grip'}},{width:1280,height:720,aimNormalized:{x:.5,y:.44}}),null);
 for(const input of [{width:0,height:720,aimNormalized:{x:.5,y:.44}},{width:390,height:NaN,aimNormalized:{x:.5,y:.44}},{width:390,height:844,aimNormalized:{x:Infinity,y:.4}}])assert.equal(m.resolveFpsCannonRigidSourceV1(entries[0],input),null);
});
