import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import sharp from 'sharp';
import {homeworldSceneSsrV78} from './helpers/homeworld-scene-ssr-v78.mjs';

const qa=homeworldSceneSsrV78(),load=id=>qa.load('app/game/systems/'+id+'.ts');
const native=load('homeworldNativeArchitectureV81'),back=load('homeworldBackdropV81'),world=load('homeworldWorldV77');
const stone=load('homeworldFoundationStoneV90');
const art=native.HOMEWORLD_NATIVE_CATALOGUE_V81.assets['basalt-city-foundation'].art;
const bytes=fs.readFileSync('public'+art.src),dataUrl='data:image/png;base64,'+bytes.toString('base64');
const pattern=qa.render('app/game/HomeworldFoundationStoneV90.tsx',{id:'contact-stone'});
const raster=async(body,{x=0,y=0,width=160,height=160}={})=>sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${x} ${y} ${width} ${height}"><defs>${pattern.replaceAll(art.src,dataUrl)}</defs>${body}</svg>`)).ensureAlpha().raw().toBuffer({resolveWithObject:true});

test('the unchanged native rock sample composites exactly onto its opaque structural support',async()=>{
 assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),art.sha256);
 const crop=stone.HOMEWORLD_FOUNDATION_STONE_CROP_V90;
 const {data,info}=await sharp(bytes).extract({left:crop.x,top:crop.y,width:crop.width,height:crop.height}).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 const colours=new Set();let translucent=0;
 for(let i=0;i<data.length;i+=info.channels){if(data[i+3]!==255)translucent++;colours.add(data.subarray(i,i+3).toString('hex'));}
 assert(translucent>0,'exercise the retained native source alpha instead of assuming every rock pixel is opaque');
 assert(colours.size>100,'the backing must contain measured native rock detail');
 const paint=stone.homeworldFoundationStonePaintV90(art);
 assert.equal(paint.width/crop.width,paint.height/crop.height,'rock cells retain a uniform native scale');
 assert.equal((pattern.match(/<image\b/g)??[]).length,4,'a mirrored pair on each axis joins the same edge pixels');
 assert(!pattern.includes('skew(')&&!pattern.includes('rotate('));
 // The independent reference uses one native PNG and the opaque support,
 // without a pattern, repetition or mirroring. Both use the same SVG raster
 // engine, so native PNG decoding and sampling are not mistaken for defects.
 const width=crop.width*2,height=crop.height*2,viewBox=`0 0 ${paint.width*2} ${paint.height*2}`;
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${viewBox}"><defs>${pattern.replaceAll(art.src,dataUrl)}</defs><rect width="${paint.width*2}" height="${paint.height*2}" fill="url(#contact-stone)"/></svg>`;
 const referenceSvg=`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${viewBox}"><rect width="${paint.width*2}" height="${paint.height*2}" fill="#363029"/><svg width="${paint.width}" height="${paint.height}" viewBox="${crop.x} ${crop.y} ${crop.width} ${crop.height}" preserveAspectRatio="xMinYMin meet" overflow="hidden"><image href="${dataUrl}" width="${art.sourceWidth}" height="${art.sourceHeight}"/></svg></svg>`;
 const [actual,reference]=await Promise.all([sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer({resolveWithObject:true}),sharp(Buffer.from(referenceSvg)).ensureAlpha().raw().toBuffer({resolveWithObject:true})]);
 assert.equal(actual.info.width,width);assert.equal(actual.info.height,height);
 assert.equal(reference.info.width,width);assert.equal(reference.info.height,height);
 for(let y=0;y<crop.height;y++)for(let x=0;x<crop.width;x++){
  const output=(y*width+x)*actual.info.channels;
  assert.equal(actual.data[output+3],255,'the structural composite must be opaque');
  assert.equal(reference.data[output+3],255);
  for(let channel=0;channel<3;channel++){
   const expected=reference.data[output+channel];
   assert(Math.abs(actual.data[output+channel]-expected)<=1,JSON.stringify({x,y,channel,actual:actual.data[output+channel],expected}));
  }
 }

});

test('the repeated stone stays opaque and textured across native-cell seams and beyond the old 525u vertical row',async()=>{
 const {data,info}=await raster('<rect x="-30" y="480" width="160" height="160" fill="url(#contact-stone)"/>',{x:-30,y:480,width:160,height:160});
 const colours=new Set();
 for(let i=0;i<data.length;i+=info.channels){assert.equal(data[i+3],255);colours.add(data.subarray(i,i+3).toString('hex'));}
 assert(colours.size>100,'a flat colour must not replace the visible masonry');
});

test('real horizontal, oblique and high-storey faces retain rock immediately below their measured paving edge',async()=>{
 let sampled=0,sloped=false,high=false;
 for(const level of world.HOMEWORLD_LEVELS_V77){
  const faces=back.HOMEWORLD_EXPOSED_EDGES_V81[level.id].flatMap(edge=>back.homeworldFoundationFacesV81(edge,[level.id]));
  const candidates=faces.filter(face=>Math.abs(face.top[1].x-face.top[0].x)>90&&Math.min(face.polygon[2].y-face.top[1].y,face.polygon[3].y-face.top[0].y)>30);
  const selected=[candidates.find(face=>Math.abs(face.top[1].y-face.top[0].y)<1),candidates.find(face=>Math.abs(face.top[1].y-face.top[0].y)>20)].filter(Boolean);
  for(const face of new Set(selected)){
   const [a,b]=face.top,middle=(a.x+b.x)/2,top=(a.y+b.y)/2;
   const body=`<polygon points="${face.polygon.map(p=>p.x+','+p.y).join(' ')}" fill="url(#contact-stone)"/>`;
   const {data,info}=await raster(body,{x:middle-32,y:Math.floor(top)-48,width:64,height:112});
   for(const offset of [-15,-5,5,15]){
    const x=middle+offset+.5,edgeY=a.y+(b.y-a.y)*(x-a.x)/(b.x-a.x);
    const ix=32+offset,iy=Math.ceil(edgeY-(Math.floor(top)-48))+3,index=(iy*info.width+ix)*info.channels;
    assert.equal(data[index+3],255,level.id+' '+face.id+' lost its wall at the pavement');
    assert.notDeepEqual([...data.subarray(index,index+3)],[28,21,16],'the former flat black gutter must contain rock');
   }
   sampled++;sloped ||= Math.abs(b.y-a.y)>20;high ||= level.id==='+2';
  }
  const html=qa.render('app/game/HomeworldBackdropV81.tsx',{camera:{x:-3000,y:-3000,viewWidth:18000,viewHeight:14000},levelId:level.id,paintedLevels:[level.id],seconds:0,reducedMotion:true});
  assert(html.includes('data-homeworld-opaque-stone-pattern-v90="true"'));
  for(const tag of html.matchAll(/<polygon[^>]*data-homeworld-connected-foundation="[^"]+"[^>]*>/g)){
   assert(tag[0].includes('data-homeworld-stone-backing-v90="true"'));
   assert(tag[0].includes('-foundation-stone-'+level.id+')'));
  }
 }
 assert(sampled>=8&&sloped&&high,'exercise the real city rather than one synthetic rectangle');
});
