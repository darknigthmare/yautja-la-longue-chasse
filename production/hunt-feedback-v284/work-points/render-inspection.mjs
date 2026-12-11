/** Native Canvas inspection only. Exact source pixels plus a technical grid;
 * no source asset is edited and no removal mask is inferred from this figure. */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdirSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {huntCorpseSourceRegistrationV282} from '../../../app/game/systems/huntCorpseSourceMasksV282.ts';
import {huntCorpseSourceWorkPointV284} from '../../../app/game/systems/huntCorpseSourceWorkPointsV284.ts';

const output=dirname(fileURLToPath(import.meta.url)),root=resolve(output,'../../..');
const require=createRequire(import.meta.url);
const runtimeRequire=process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES
  ?createRequire(resolve(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES,'runtime-probe.cjs')):require;
const engine=process.env.HUNT_NODE_CANVAS_MODULE??createRequire(runtimeRequire.resolve('@oai/artifact-tool')).resolve('skia-canvas');
const {Canvas,loadImage}=require(engine);
const sources=[
  {speciesId:'bad-blood-duelist',crop:[135,115,105,76],parts:['mandible'],
    observation:'Lower mandible is hidden by the biomask. This is the lower mask/face contact; no removal polygon.'},
  {speciesId:'xeno-drone',crop:[145,120,80,70],parts:['jaw'],
    observation:'Inner mechanism is not exposed. This is the lower mouth boundary below the dome; no removal polygon.'},
  {speciesId:'weyland-synth',crop:[60,50,100,100],parts:['eye','component'],
    observation:'Eye work uses the near face of the kneeling pose. Component uses the existing V283 torso surface, not a visible internal module.'},
];
const report={version:1,scope:'Native Canvas zoom 8 of exact death-cell pixels and four work contacts.',
  baseCommit:execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),
  limitations:['Technical source-point inspection, not gameplay or human artistic approval.',
    'Contact registration does not expose hidden anatomy or establish a removable source mask.'],sources:[]};
mkdirSync(output,{recursive:true});
for(const config of sources){
  const source=huntCorpseSourceRegistrationV282(config.speciesId);
  const bytes=execFileSync('git',['show','HEAD:public'+source.imageSrc],{cwd:root,maxBuffer:1024*1024});
  const sha256=createHash('sha256').update(bytes).digest('hex');assert.equal(sha256,source.sha256);
  const image=await loadImage(bytes),[sx,sy,sw,sh]=config.crop,zoom=8;
  const canvas=new Canvas(sw*zoom+80,sh*zoom+130);canvas.gpu=false;
  const c=canvas.getContext('2d');c.fillStyle='#182328';c.fillRect(0,0,canvas.width,canvas.height);
  c.imageSmoothingEnabled=false;c.drawImage(image,1280+sx,sy,sw,sh,40,60,sw*zoom,sh*zoom);
  c.font='18px monospace';c.fillStyle='#e7e7d9';c.fillText(`${config.speciesId} death cell — zoom 8`,20,25);
  c.strokeStyle='#92a19835';c.lineWidth=1;c.font='12px monospace';
  for(let x=Math.ceil(sx/10)*10;x<sx+sw;x+=10){const dx=40+(x-sx)*zoom;
    c.beginPath();c.moveTo(dx,60);c.lineTo(dx,60+sh*zoom);c.stroke();c.fillText(String(x),dx-8,53);}
  for(let y=Math.ceil(sy/10)*10;y<sy+sh;y+=10){const dy=60+(y-sy)*zoom;
    c.beginPath();c.moveTo(40,dy);c.lineTo(40+sw*zoom,dy);c.stroke();c.fillText(String(y),7,dy+4);}
  const points=[];
  for(const [index,partId] of config.parts.entries()){
    const point=huntCorpseSourceWorkPointV284(config.speciesId,partId);assert.ok(point);
    const x=40+(point.x-sx+.5)*zoom,y=60+(point.y-sy+.5)*zoom;
    c.strokeStyle='#fc5d93';c.lineWidth=2;c.beginPath();c.arc(x,y,9,0,Math.PI*2);c.stroke();
    c.font='14px monospace';c.fillStyle='#fff';c.fillText(`${partId} (${point.x}, ${point.y})`,
      Math.min(x+15,canvas.width-200),y-13);
    c.fillText(`${partId}: contact source (${point.x}, ${point.y}), pas de masque de retrait`,20,canvas.height-38+index*20);
    points.push({partId,...point});
  }
  const file=config.speciesId+'-work-points.png',png=await canvas.toBuffer('png');
  writeFileSync(resolve(output,file),png);
  report.sources.push({speciesId:config.speciesId,path:source.imageSrc,sha256,points,observation:config.observation,
    inspection:{file,width:canvas.width,height:canvas.height,sha256:createHash('sha256').update(png).digest('hex')}});
}
writeFileSync(resolve(output,'report.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({output,sources:report.sources.length,points:report.sources.reduce((n,s)=>n+s.points.length,0)}));
