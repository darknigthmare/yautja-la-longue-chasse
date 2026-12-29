import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

test('Web Audio · weather, pilot guidance and trace confirmation share a bounded mix that survives pausing', {
  skip: !process.env.SPEE_QA_CHROMIUM_PATH && 'Set SPEE_QA_CHROMIUM_PATH to run Web Audio in Chromium.',
}, async t => {
  const { chromium } = await import('playwright-core');
  const browser = await chromium.launch({ executablePath: process.env.SPEE_QA_CHROMIUM_PATH,
    args: ['--disable-dev-shm-usage'] });
  t.after(() => browser.close());
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const result = await build({
    stdin: { resolveDir: fileURLToPath(new URL('../', import.meta.url)), contents: `
      export { AudioScene } from './app/game/spee/AudioScene';
      export { createSpeeState } from './app/game/spee/simulation';
    ` },
    write: false, bundle: true, globalName: 'spee', format: 'iife', platform: 'browser',
  });
  await page.setContent('<button id="enable">Son</button>');
  await page.addScriptTag({ content: result.outputFiles[0].text });
  await page.evaluate(() => {
    window.audio = new window.spee.AudioScene();
    document.querySelector('#enable').onclick = () => window.audio.unlock();
  });
  assert.equal(await page.evaluate(() => !!window.audio.context), false);
  await page.click('#enable');
  await page.waitForFunction(() => window.audio.context?.state === 'running');
  const measurements = await page.evaluate(async () => {
    const a = window.audio, c = a.context;
    const s = window.spee.createSpeeState();
    const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
    const meter = c.createAnalyser();
    a.limiter.connect(meter);
    const peak = () => {
      const buf = new Float32Array(meter.fftSize);
      meter.getFloatTimeDomainData(buf);
      return Math.max(...buf.map(Math.abs));
    };
    const active = () => a.voices.reduce((n, voice) => n + voice.voices.size, 0);
    const ground = { districts: [], height: () => 0, pad: { x: 60, z: 0 } };
    function frame(dt = .02) {
      s.time += dt;
      a.render(s, false, dt, ground);
    }
    frame();
    await wait(550);
    const hangar = peak();
    s.phase = 'flight';
    s.ship.y = 25;
    s.auto = true;
    frame(1);
    const right = a.beacon.spatial.pan;
    s.yaw = Math.PI;
    frame(2);
    const left = a.beacon.spatial.pan;
    s.phase = 'foot';
    s.auto = false;
    s.tracker = true;
    frame();
    let detected = 0;
    for (let i=1; i<=3; i++) {
      const last = [...a.feedback.voices][0];
      s.traces = i;
      s.tracker = i < 3;
      frame();
      const now = [...a.feedback.voices][0];
      if (now && now !== last && a.feedback.spatial.pan === 0) detected++;
      frame();
      if ([...a.feedback.voices][0] !== now) throw Error('Repeated detection');
    }
    s.physical = 3*3600 + 55*60 + 14;
    frame();
    const rain = a.precipitation.spatial.gain;
    s.physical += 1.1;
    frame();
    const thunder = a.surroundings.voices.size;
    let voices = active();
    for (let i=0; i<100; i++) {
      s.cloak = !s.cloak;
      frame();
      voices = Math.max(voices, active());
    }
    a.mute();
    await wait(200);
    const muted = peak(), paused = active();
    frame();
    const replay = a.surroundings.voices.size + a.feedback.voices.size;
    s.siteId = 'moon-tranquility';
    s.location = 'moon';
    s.mask = true;
    frame();
    const vacuum = !a.wind.isPlaying() && !a.precipitation.isPlaying() &&
      !a.engine.isPlaying() && a.helmet.isPlaying();
    a.mute();
    const flight={lat:24.3,lon:9.5,time:0,speed:0,altitude:1820,vertical:0,onFoot:false,
      mask:true,cloak:false,thermal:false,auto:false};
    const triggered=[];
    const cue=a.cue.bind(a);
    a.cue=(slot,...args)=>{
      triggered.push([flight.drop?.phase,slot===a.movement?'load':'feedback']);
      cue(slot,...args);
    };
    a.planet(flight,1/60);
    for(const phase of ['release','fall','opening','field']){
      flight.drop={kind:'spear',phase,drive:phase==='fall'?.6:0};
      if(phase==='field'){
        flight.onFoot=true;
        flight.ship={lat:flight.lat,lon:flight.lon,heading:1};
      }
      for(let i=0;i<30;i++)a.planet(flight,1/60);
    }
    const distanceGain=a.engine.spatial.gain;
    a.mute();
    a.planet(flight,1/60);
    a.mute();
    a.cue=cue;
    const winds=[], signs=[];
    const wind=(transport,braking=false,landed=-1,rush=false)=>{
      a.gale({gust:8,fall:0,falling:'snow'},1,[],{rush,focus:{landed,since:45,braking,transport}});
      winds.push(a.wind.desiredLoop?.key);
    };
    wind('pod',false,-1,true);
    wind('parachute');
    wind('parachute',true);
    wind('pod',true);
    wind('heavy',true);
    wind('heavy',true,1);
    a.cue=(slot,...args)=>{
      signs.push(slot===a.movement?'movement':slot===a.feedback?'feedback':'?');
      cue(slot,...args);
    };
    for(const id of ['release','canopy','cargoLand','heavyBrake','podBrake','land','heavyLand','ready'])a.release(id);
    a.dispose();
    a.dispose();
    await wait(60);
    return { winds,signs,triggered,distanceGain,hangar, right, left, detected, rain, thunder, voices, muted, paused, replay, vacuum, state: c.state };
  });
  assert.deepEqual(measurements.winds,['wind','freefallWind','canopyWind','brakingWind','brakingWind','wind']);
  assert.deepEqual(measurements.signs,['feedback',...Array(6).fill('movement'),'feedback']);
  assert.deepEqual(measurements.triggered,[['release','feedback'],['opening','load'],['opening','feedback']]);
  assert.ok(measurements.distanceGain>0&&measurements.distanceGain<.065);
  assert.ok(measurements.hangar > .0005 && measurements.hangar < 1);
  assert.ok(measurements.right > .5 && measurements.left < -.5);
  assert.equal(measurements.detected, 3);
  assert.ok(measurements.rain > .5);
  assert.equal(measurements.thunder, 2);
  assert.ok(measurements.voices <= 16);
  assert.equal(measurements.muted + measurements.paused + measurements.replay, 0);
  assert.ok(measurements.vacuum);
  assert.equal(measurements.state, 'closed');
  assert.deepEqual(errors, []);
  t.diagnostic(JSON.stringify(measurements));
});
