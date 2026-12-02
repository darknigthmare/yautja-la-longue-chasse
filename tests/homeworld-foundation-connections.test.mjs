import test from 'node:test';
import assert from 'node:assert/strict';
import {homeworldSceneSsrV78} from './helpers/homeworld-scene-ssr-v78.mjs';

const qa=homeworldSceneSsrV78(),load=name=>qa.load('app/game/systems/'+name+'.ts');
const {homeworldFoundationFaces:faces}=load('homeworldFoundationFaces');
const rectangle=(left,top,right,bottom)=>({polygon:[{x:left,y:top},{x:right,y:top},{x:right,y:bottom},{x:left,y:bottom}]});
const edge={id:'fixture',a:{x:0,y:100},b:{x:100,y:100}};
const close=(a,b)=>assert(Math.abs(a-b)<1e-6,`${a} != ${b}`);
const yAt=(a,b,x)=>a.y+(b.y-a.y)*(x-a.x)/(b.x-a.x);
const inside=(point,polygon)=>{
 let result=false;
 for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
  const a=polygon[i],b=polygon[j];
  if((a.y>point.y)!==(b.y>point.y)&&point.x<(b.x-a.x)*(point.y-a.y)/(b.y-a.y)+a.x)result=!result;
 }
 return result;
};

test('a foundation stays attached to its own edge and stops at the first floor without reappearing below it',()=>{
 assert.deepEqual(faces(edge,[],300)[0].polygon,[edge.a,edge.b,{x:100,y:400},{x:0,y:400}]);
 const own=rectangle(-10,0,110,100),front=rectangle(-10,180,110,260);
 assert.deepEqual(faces(edge,[own],300)[0].polygon,faces(edge,[],300)[0].polygon,'the owning deck boundary does not hide its own wall');
 const clipped=faces(edge,[own,front],300);assert.equal(clipped.length,1);
 assert.deepEqual(clipped[0].polygon,[edge.a,edge.b,{x:100,y:180},{x:0,y:180}]);
 assert.deepEqual(faces(edge,[rectangle(-10,90,110,150)],300),[],'an already hidden upper edge cannot emit a lower strip');
 assert.deepEqual(faces({...edge,b:{x:0,y:200}},[],300),[],'a zero-width side creates no false face');
});

test('paving corners, slopes and crossings cut exact shared endpoints without pinholes',()=>{
 const slope={polygon:[{x:25,y:150},{x:75,y:200},{x:75,y:280},{x:25,y:230}]};
 const result=faces(edge,[slope],300);assert.equal(result.length,3);
 assert.deepEqual(result[1].polygon,[{x:25,y:100},{x:75,y:100},{x:75,y:200},{x:25,y:150}]);
 const rising={polygon:[{x:0,y:160},{x:100,y:260},{x:100,y:330},{x:0,y:230}]};
 const falling={polygon:[{x:0,y:260},{x:100,y:160},{x:100,y:230},{x:0,y:330}]};
 const crossed=faces(edge,[rising,falling],300);
 const left=crossed.find(face=>face.top[1].x===50);
 const right=crossed.find(face=>face.top[0].x===50);
 assert(left&&right,'the active first boundary switches at the actual crossing');
 close(left.polygon[2].y,210);close(right.polygon[3].y,210);
 const reverse=faces({...edge,a:edge.b,b:edge.a},[slope],300);
 assert(reverse.every(face=>face.top[0].x>face.top[1].x),'native edge orientation remains stable');
 const hairline=faces({id:'small',a:{x:0,y:100},b:{x:.5,y:100}},[],300);
 assert.equal(hairline.length,1,'a sub-two-unit exposed joint must not become a sky hole');
});

test('union extraction retains a narrow exposed joint without inventing a wall on a shared interior seam',()=>{
 const back=load('homeworldBackdropV81');
 const grounds=[{id:'rear',levelId:'0',...rectangle(0,0,100,100)},{id:'front',levelId:'0',...rectangle(0,90,99.5,110)}];
 const edges=back.homeworldExposedEdgesV81('0',grounds);
 assert(edges.some(edge=>edge.a.y===100&&edge.b.y===100&&Math.abs(edge.a.x-edge.b.x)===.5),'the half-unit exposed end must remain covered');
 assert(!edges.some(edge=>edge.a.y===100&&edge.b.y===100&&Math.min(edge.a.x,edge.b.x)<99.5),'overlapping floor interiors do not get a false wall');
});

test('wall depth follows the physical next storey rather than increasing with absolute elevation',()=>{
 const world=load('homeworldWorldV77'),back=load('homeworldBackdropV81');
 assert.deepEqual(Object.fromEntries(world.HOMEWORLD_LEVELS_V77.map(level=>[level.id,back.homeworldFoundationDepthV81(level.id)])),{
  '0':360,'+1':520,'+2':560,'-1A':360,'-1B':360,'-1C':300,
 });
});

test('real foundations on all six floors and vertical journeys never intersect a painted deck or restart below it',()=>{
 const world=load('homeworldWorldV77'),urban=load('homeworldUrbanLayoutV78'),geometry=load('homeworldGeometryV64'),back=load('homeworldBackdropV81');
 const grounds=[...world.HOMEWORLD_GROUND_V77,...world.HOMEWORLD_CONNECTOR_PADS_V82,...urban.HOMEWORLD_URBAN_GROUND_V78];
 const combinations=[...world.HOMEWORLD_LEVELS_V77.map(level=>[level.id]),...world.HOMEWORLD_CONNECTORS_V77.map(c=>[c.from.levelId,c.to.levelId])];
 let checked=0,clipped=0;
 for(const levels of combinations){
  const floors=grounds.filter(g=>levels.includes(g.levelId)).map(g=>({polygon:g.polygon.map(p=>({
   x:p.x,y:p.y*geometry.HOMEWORLD_GEOMETRY_V64.depthScale-world.homeworldLevelV77(g.levelId).elevation,
  }))}));
  for(const level of levels)for(const edge of back.HOMEWORLD_EXPOSED_EDGES_V81[level]){
   const [a,b]=back.homeworldProjectEdgeV81(edge),drop=back.homeworldFoundationDepthV81(level);
   const actual=back.homeworldFoundationFacesV81(edge,levels);
   assert.strictEqual(actual,back.homeworldFoundationFacesV81(edge,[...levels].reverse()),'camera and floor order reuse the same compiled geometry');
   for(const face of actual){
    for(const point of face.top)close(point.y,yAt(a,b,point.x));
    for(const bottom of face.polygon.slice(2)){
     const height=bottom.y-yAt(a,b,bottom.x);assert(height>=-1e-6&&height<=drop+1e-6);
     if(height<drop-1e-4)clipped++;
    }
    const x=(face.top[0].x+face.top[1].x)/2,top=yAt(a,b,x),bottom=yAt(face.polygon[3],face.polygon[2],x);
    for(const fraction of [.001,.25,.5,.75,.999]){
     const point={x,y:top+(bottom-top)*fraction};
     assert(!floors.some(floor=>inside(point,floor.polygon)),edge.id+' intersects an opaque deck');
    }
    checked++;
   }
  }
 }
 assert(checked>100);assert(clipped>10,'exercise real occlusion rather than only uncut rectangles');
});

test('the native backdrop draws exact clipped quads with solid backing and one texture phase per source edge',()=>{
 const camera={x:-3000,y:-3000,viewWidth:18000,viewHeight:14000},back=load('homeworldBackdropV81');
 const html=qa.render('app/game/HomeworldBackdropV81.tsx',{camera,levelId:'0',paintedLevels:['0'],seconds:0,reducedMotion:true});
 const tags=[...html.matchAll(/<polygon\b[^>]*>/g)].map(match=>match[0]);
 let checked=0;
 for(const edge of back.HOMEWORLD_EXPOSED_EDGES_V81['0'])for(const face of back.homeworldFoundationFacesV81(edge,['0'])){
  assert(html.includes('data-homeworld-connected-foundation="'+face.id+'"'));
  const points=face.polygon.map(p=>`${p.x},${p.y}`).join(' ');
  const backing=tags.find(tag=>tag.includes('data-homeworld-connected-foundation="'+face.id+'"'));assert(backing);
  assert(backing.includes('points="'+points+'"'),'the structural texture must keep the exact clipped quad');
  assert(backing.includes('data-homeworld-stone-backing-v90="true"'));
  const paint=/fill="url\\(#([^")]+)\\)"/.exec(backing);assert(paint,'alpha pixels need the opaque native stone paint server');
  assert(html.includes('id="'+paint[1]+'"'),'the structural paint reference must resolve');
  assert(paint[1].endsWith('-foundation-stone-0'));
  checked++;
 }
 assert(checked>100);
});
