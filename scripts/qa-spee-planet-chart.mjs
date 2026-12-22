/** Offline, isolated interaction check using the production component and CSS. */
import assert from 'node:assert/strict';
import { readFile,mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright-core';
import { build } from 'esbuild';

const name='blue-marble-200405.jpg';
const data=await readFile('public/game/spee/earth/'+name);
const here={jd:2461148.7083333335,lat:43.735143,lon:7.422074,heading:.76,target:null};
const {outputFiles}=await build({
  stdin:{loader:'tsx',resolveDir:process.cwd(),contents:`
    import {createRoot} from 'react-dom/client';
    import {PlanetChart} from './app/game/spee/PlanetChart';
    import css from './app/game/spee/SpeeMode.module.css';
    const root=createRoot(document.getElementById('qa'));
    let id=0;
    window.chart=here=>root.render(<main className={css.root}><PlanetChart key={++id} here={here}
      onGo={p=>window.go=p} onClose={()=>window.closedChart=true}/></main>);
    window.chart(${JSON.stringify(here)});
  `},
  bundle:true,write:false,jsx:'automatic',outfile:'chart.js',minify:true,target:'es2022',
  define:{'process.env.NODE_ENV':'"production"',SPEE_EMBEDDED:JSON.stringify({[name]:'data:image/jpeg;base64,'+data.toString('base64')})},
});
const file=ext=>outputFiles.find(f=>f.path.endsWith(ext)).text;
const browser=await chromium.launch({executablePath:process.env.SPEE_QA_CHROMIUM_PATH});
try {
  const page=await browser.newPage({offline:true,hasTouch:true,viewport:{width:1366,height:768}});
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('request',req=>{if(/^https?:/.test(req.url())) errors.push(req.url());});
  await page.setContent('<!doctype html><html lang="fr"><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:0}</style></head><body><div id="qa"></div></body></html>');
  await page.addStyleTag({content:file('.css')});
  await page.addScriptTag({content:file('.js')});
  const get=part=>page.getByTestId(part?'planet-chart-'+part:'planet-chart');
  const map=get('map'),go=get('go'),lat=get('lat'),lon=get('lon');
  await map.waitFor();
  await map.evaluate(async el=>{
    const img=new Image();
    img.src=getComputedStyle(el).backgroundImage.slice(5,-2);
    await img.decode();
    if(img.naturalWidth!==2048) throw Error('Fond de carte absent');
  });
  const dir=process.env.SPEE_QA_CAPTURE;
  if(dir) await mkdir(dir,{recursive:true});
  for(const [width,height] of [[1366,768],[390,844],[844,390]]) {
    await page.setViewportSize({width,height});
    await page.getByRole('button',{name:'Finnmark'}).tap();
    assert.ok(Math.abs(+await lat.inputValue()-69.036)<.00001);
    assert.ok(Math.abs(+await lon.inputValue()-23.587489)<.00001);
    if(dir) await page.screenshot({path:join(dir,'finnmark-'+width+'.png')});
    await page.getByRole('button',{name:'Polynésie'}).tap();
    const box=await map.boundingBox();
    assert.ok(Math.abs(box.width/box.height-2)<.01,JSON.stringify(box));
    const sizes=await get('').evaluate(el=>[el.scrollHeight,el.clientHeight,el.scrollWidth,el.clientWidth]);
    console.log(width+'×'+height,box,sizes);
    if(dir) await page.screenshot({path:join(dir,'planet-chart-'+width+'.png')});
    assert.ok(sizes[0]<=sizes[1]+1&&sizes[2]<=sizes[3]+1);
    assert.ok((await go.boundingBox()).height>=40);
    await page.getByRole('button',{name:'Léman'}).tap();
    assert.match(await get('summary').innerText(),/372 m · Survol/);
    const rect=await get('bank').boundingBox();
    assert.ok(rect.y+rect.height<=height);
    await get('bank').tap();
    assert.match(await get('summary').innerText(),/Terre/);
    assert.ok(await get('').getByText(/Aire à/).isVisible());
    const ready=page.locator('canvas[data-ready=true]');
    await ready.waitFor();
    assert.ok(await ready.evaluate(el=>{
      const a=el.getContext('2d').getImageData(0,0,el.width,el.height).data;
      let wet=0,dry=0;
      for(let i=0;i<a.length;i+=4){if(a[i+2]>a[i+1])wet++;else dry++;}
      return wet>100&&dry>100;
    }));
    if(dir)await page.screenshot({path:join(dir,'planet-rive-'+width+'.png')});
    await page.getByLabel('Rapprocher la vue').tap();
    await ready.waitFor();
    await page.getByLabel('Élargir la vue').tap();
    await ready.waitFor();
    assert.ok((await get('').evaluate(el=>el.scrollHeight))<=height+1);
    const previous=await lon.inputValue();
    await map.press('ArrowRight');
    assert.ok(+await lon.inputValue()>+previous);
    await get('zoom').tap();
    await map.tap({position:{x:box.width/4,y:box.height/2}});
    assert.ok(Math.abs(+await lat.inputValue())<1.2);
    assert.ok(Math.abs(+await lon.inputValue()+90)<1.2);
  }
  await lat.fill('91');
  assert.ok(await go.isDisabled());
  await lat.fill('0');
  await lon.fill('-160,5');
  assert.match(await get('summary').innerText(),/Océan/);
  await page.getByRole('button',{name:'Inverser le signe de la longitude'}).tap();
  assert.equal(await lon.inputValue(),'160,5');
  await page.getByLabel('Centrer sur ma position').tap();
  assert.ok(await go.isDisabled());
  await page.getByRole('button',{name:'Himalaya'}).tap();
  assert.match(await get('summary').innerText(),/Terre/);
  await page.evaluate(()=>window.chart({jd:2461120,lat:30,lon:178,heading:1,target:{lat:33,lon:-175}}));
  await page.waitForFunction(()=>document.querySelector('#planet-chart-lon').value==='-175');
  const line=await get('path').getAttribute('d');
  assert.equal(line.match(/M/g).length,2);
  assert.match(line,/L360 .*M0 /);
  await go.tap();
  assert.deepEqual(await page.evaluate(()=>window.go),{lat:33,lon:-175});
  await get('close').tap();
  assert.equal(await page.evaluate(()=>window.closedChart),true);
  assert.deepEqual(errors,[]);
} finally { await browser.close(); }
