import test from 'node:test';
import assert from 'node:assert/strict';
import {setImmediate as tick} from 'node:timers/promises';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {deflateSync} from 'node:zlib';
import atlas from '../app/game/spee/data/geoid.json' with {type:'json'};
import {createGeoid,decodeGeoid,undulation,residentGeoid,verticalBytes,releaseGeoid,
  ellipsoidal,orthometric,groundGeo,groundECEF,groundENU,altimetry} from '../app/game/spee/earthDatum.ts';
import {demDetail,groundDetail,withOriginalHeights,selectPlanetDEM,updatePlanetDEM,planetDemStatus,closePlanetDEM} from '../app/game/spee/planetDEM.ts';
import {newFlight,convertSurveyFlight,isPlanetFlight,stepFlight} from '../app/game/spee/planetFlight.ts';
import {enterAtmosphere,leaveAtmosphere,ATMOSPHERE} from '../app/game/spee/pilotTransition.ts';
import {START_JD} from '../app/game/spee/physics.ts';
import {geoToECEF} from '../app/game/spee/geo.ts';

const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const close=(a,b,tol=1e-6)=>assert.ok(Math.abs(a-b)<tol,a+' ≠ '+b);
const {rate,halo,span,columns,rows}=atlas,side=rate*span,width=side+halo*2+1;
const controller=new AbortController();
const read=async id=>readFile(new URL('../public/game/spee/'+atlas.files[id].file,import.meta.url));
const unpack=async(id,signal)=>decodeGeoid(new Blob([await read(id)]),signal);

// Independent double-precision PROJ vgridshift observations. Use
// +multiplier=1, lon lat 0, on us_nga_egm08_25.tif and egm96_15.gtx.
const observations=[
  [90,-140,14.89850,13.60625],
  [-90,140,-30.14997,-29.53385],
  [0,0,17.22508,17.16158],
  [0,179.99999,21.28069,21.15334],
  [0,-179.99999,21.28066,21.15332],
  [43.7,7.4,49.14157,48.51601],
  [47.141,9.521,48.19274,47.10799],
  [27.988,86.9,-28.35705,-28.79524],
  [31.5,35.5,17.91455,19.12705],
  [52.294,4.76,43.34106,43.05548],
  [-17.72,178.06,57.02665,56.20256],
  [-77.91,166.69,-52.36147,-53.34574],
  [4.5,78.5,-106.40189,-106.28980],
  [-4.83,144.1,74.86627,74.43916],
  [35.65,139.753,36.23904,36.33671],
  [-12.76667,-78.35833,4.45687,4.96278],
  [89.99999,15.7,14.89852,13.60625],
  [39.99999,9.9999,45.19422,45.72605],
  [38.3425,11.01,43.57727,43.50333],
  [-14.97,179.9833,49.29196,49.11821],
  [-14.97,-179.991,49.23807,49.07136],
];

test('NGA · 648 secteurs restituent les 37 333 440 hauteurs du modèle EGM2008 au cm',async()=>{
  assert.equal(atlas.files.length,648);
  const bytes=new Int16Array(8640*4321);
  let length=0;
  for(let id=0;id<rows*columns;id++){
    const raw=await read(id),record=atlas.files[id];
    assert.equal(raw.length,record.size);
    assert.equal(digest(raw),record.sha256);
    length+=raw.length;
    const page=await decodeGeoid(new Blob([raw]),controller.signal);
    const x=(id%columns)*side,y=Math.floor(id/columns)*side;
    for(let i=0;i<=side;i++){
      const offset=(i+halo)*width+halo;
      bytes.set(page.subarray(offset,offset+side),(y+i)*8640+x);
    }
  }
  assert.equal(length,16126394);
  assert.equal(digest(new Uint8Array(bytes.buffer)),atlas.egm08cm);
  const baseline=new Int16Array(1440*721);
  // Iterate in the same locality as the 16-page resident cache.
  for(let band=0;band<36;band++)for(let y=0;y<=720;y++)for(let x=band*40;x<band*40+40;x++){
    const lat=90-y/4,lon=x/4-180;
    baseline[1440*y+x]=Math.round(100*residentGeoid(lat,lon,'EGM96'));
    assert.equal(Math.round(100*residentGeoid(lat,lon)),bytes[y*6*8640+x*6]);
  }
  assert.equal(digest(new Uint8Array(baseline.buffer)),atlas.egm96cm);
  assert.equal(verticalBytes().base,16*41*41*4);
  releaseGeoid();
  assert.equal(verticalBytes().base,0);
});

async function settle(world){
  const end=performance.now()+5000;
  while(world.status().loading){assert.ok(performance.now()<end);await tick();}
}
const ship=(lat,lon)=>({lat,lon,agl:14500,onFoot:false,landing:false});
async function install(world,p){
  for(let i=0;i<6;i++){
    world.update(p);
    await settle(world);
    if(!world.status().pending)return;
  }
  assert.fail('chargement du géoïde non borné');
}

test('PROJ · 21 points de contrôle, pôles, dépressions, et longitude déroulée',async t=>{
  const world=createGeoid(unpack);t.after(world.close);
  for(const [lat,lon,egm8,egm6] of observations){
    await install(world,ship(lat,lon));
    for(const λ of [lon,lon-360,lon+720]){
      close(world.sample(lat,λ),egm8,.00501);
      close(world.sample(lat,λ,'EGM96'),egm6,.00501);
    }
    const {bytes,limit,errors}=world.status();
    assert.equal(errors,0);
    assert.ok(bytes<=limit&&limit===4*width**2*2);
  }
  assert.ok(world.status().evicted>0);
  for(const p of [[91,5],[42,NaN],[Infinity,0],[-90.1,70]])assert.throws(()=>world.sample(...p),RangeError);
});

test('Les hauteurs arrivent entre deux trames de vol et restent fixes pendant le posé et la marche',async t=>{
  const world=createGeoid(unpack),p=ship(43.7,7.4);t.after(world.close);
  const old=world.sample(p.lat,p.lon);
  assert.equal(world.update(p),false);
  await settle(world);
  assert.ok(world.status().pending);
  for(const key of ['landing','onFoot']){
    assert.equal(world.update({...p,[key]:true}),false);
    assert.equal(world.sample(p.lat,p.lon),old);
    assert.equal(world.revision(),0);
  }
  assert.ok(world.update(p));
  close(world.sample(p.lat,p.lon),49.14157,.00501);
  assert.equal(world.revision(),1);
  world.update({...p,agl:2000000});
  assert.equal(world.status().bytes,0);
  assert.equal(world.sample(p.lat,p.lon),old);
});

test('Le halo se raccorde à la grille embarquée jusque dans les quatre coins et à 180°',async t=>{
  const world=createGeoid(unpack);t.after(world.close);
  const p=ship(-16,176);
  await install(world,p);
  assert.equal(world.status().tiles,1);
  for(const [lat,lon] of [[-14.97,179.9833],[-14.97,-179.991]]){
    const ref=observations.find(([y,x])=>x===lon&&y===lat)[2];
    const d=Math.max(0,lon<0?lon+180:0)/.25;
    const blend=d*d*(3-2*d);
    close(world.sample(lat,lon),ref+(residentGeoid(lat,lon)-ref)*blend,.00501);
  }
  for(const x of [170,180])for(const y of [-20,-10]){
    for(const d of [0,.25]){
      const lon=x+(x===170?-d:d),lat=y+(y===-20?-d:d);
      close(world.sample(lat-1e-8,lon+1e-8),world.sample(lat+1e-8,lon-1e-8),1e-5);
      if(d)assert.equal(world.sample(lat,lon),residentGeoid(lat,lon));
    }
  }
});

test('Les secteurs tronqués, incohérents, annulés ou démesurés ne remplacent pas le géoïde embarqué',async t=>{
  const size=width*width;
  for(const raw of [Buffer.alloc(size*2-2),Buffer.alloc(size*2+2),Buffer.concat([Buffer.alloc(size),Buffer.alloc(size,123)])]){
    await assert.rejects(decodeGeoid(new Blob([deflateSync(raw)]),controller.signal));
  }
  await assert.rejects(unpack(0,AbortSignal.abort()));
  const p=ship(43,7),world=createGeoid(async()=>new Int16Array(15));
  t.after(world.close);world.update(p,0);await settle(world);
  assert.equal(world.status().errors,1);
  world.update(p,100);
  assert.equal(world.status().reads,1);
  assert.equal(world.sample(p.lat,p.lon),residentGeoid(p.lat,p.lon));
});

test('Hauteur, altitude et déplacement ENU restent distincts au mètre, au cm et sous la mer',()=>{
  for(const [lat,lon] of observations){
    for(const altitude of [-422,0,1.8,4848,120000]){
      const p={lat,lon,altitude},shift=undulation(lat,lon);
      const h=ellipsoidal(p),a=altimetry(p);
      assert.equal(a.h,h.altitude);
      assert.equal(a.n,shift);assert.equal(a.msl,altitude);
      assert.equal(a.minutes,15);
      close(orthometric(h).altitude,altitude);
      const ecef=groundECEF(p);
      assert.deepEqual(ecef,geoToECEF({...p,altitude:altitude+shift}));
      const reverse=groundGeo(ecef,lon);
      close(reverse.lat,lat);close(reverse.lon,lon);close(reverse.altitude,altitude);
      const tip=groundENU({...p,altitude:altitude+1.01},p);
      close(tip.up,1.01);close(Math.hypot(tip.east,tip.north),0);
    }
  }
});

test('SRTM est raccordé à EGM2008, GLO-30 garde sa hauteur, un ancien signet conserve sa garde au sol',()=>{
  const p={lat:43.86,lon:7.38};
  for(const [lat,lon] of [[43.86,7.38],[43.711,7.433],[43.996,7.725]]){
    const raw=demDetail(lat,lon),corrected=groundDetail(lat,lon);
    assert.equal(raw.source,'SRTM3');
    close(raw.height+undulation(lat,lon,'EGM96'),corrected.height+undulation(lat,lon));
    assert.equal(corrected.weight,raw.weight);
  }
  const geo=demDetail(47.141,9.521);
  assert.equal(geo.source,'Copernicus GLO-30');
  assert.deepEqual(groundDetail(47.141,9.521),geo);
  const saved=withOriginalHeights(()=>newFlight(p,START_JD,demDetail(p.lat,p.lon).height+320));
  const before=structuredClone(saved);
  assert.equal(isPlanetFlight(saved),false);
  const updated=convertSurveyFlight(saved);
  assert.ok(isPlanetFlight(updated));
  close(updated.agl,saved.agl);
  assert.deepEqual(saved,before);
  assert.equal(convertSurveyFlight({...saved,altitude:saved.altitude+1}),undefined);
});

test('L’interface à 120 km conserve sa position ECEF et la vitesse à la montée et à la descente',()=>{
  const idle={forward:0,right:0,lift:0,yaw:0,pitch:0,sprint:false};
  for(const [lat,lon] of observations){
    const entry={lat,lon,altitude:ATMOSPHERE,heading:.01,pitch:-.5,roll:.32,east:2053,north:-832,up:-173};
    const s=enterAtmosphere(entry,START_JD);
    close(s.altitude,entry.altitude-undulation(lat,lon));
    assert.deepEqual(groundECEF(s),geoToECEF(entry));
    for(const field of ['east','north','up','lat','lon','altitude'])close(leaveAtmosphere(s)[field],entry[field]);
    stepFlight(s,idle,.04,true);
    assert.ok(ellipsoidal(s).altitude<ATMOSPHERE);
    s.vertical=400;
    const left=stepFlight(s,idle,.1,true);
    assert.ok(left>0&&left<.1);
    const helm=leaveAtmosphere(s);
    close(helm.altitude,ATMOSPHERE,1e-8);
    close(helm.up,400,.001);
    close(helm.east**2+helm.north**2,entry.east**2+entry.north**2,.1);
    assert.equal(stepFlight(s,idle,.1,true),.1);
  }
});

test('Le dossier HGT local distingue SRTM, Copernicus et les hauteurs ellipsoïdales sans changer les octets',async t=>{
  const y=43.7,x=7.4,p=ship(y,x),raw=Buffer.from(new Int16Array(1201**2).fill(200).buffer).swap16();
  const file=new File([raw],'N43E007.hgt');
  t.after(closePlanetDEM);
  let installed;
  for(const [datum,n] of [['EGM96',undulation(y,x,'EGM96')],['EGM2008',undulation(y,x)],['WGS84',0]]){
    selectPlanetDEM([file],datum);
    if(installed!==undefined){
      updatePlanetDEM({...p,onFoot:true});
      assert.equal(groundDetail(y,x).height,installed);
    }
    updatePlanetDEM(p);
    const end=performance.now()+5000;
    while(planetDemStatus().loading){assert.ok(performance.now()<end);await tick();}
    assert.ok(updatePlanetDEM(p));
    assert.equal(demDetail(y,x).height,200);
    installed=groundDetail(y,x).height;
    close(installed,200+n-undulation(y,x));
    assert.equal(planetDemStatus().hgtDatum,datum);
    assert.throws(()=>selectPlanetDEM([file],'alt'),RangeError);
    assert.equal(planetDemStatus().hgtDatum,datum);
    assert.equal(groundDetail(y,x).height,installed);
  }
  closePlanetDEM();
  assert.equal(planetDemStatus().hgtDatum,'EGM96');
});
