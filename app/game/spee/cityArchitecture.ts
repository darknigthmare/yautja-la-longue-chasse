import {ridge} from './planetRoofs.ts';
import * as T from 'three';
import regions from './data/earthRoofs.json' with {type:'json'};
import building from './data/earthFacades.json' with {type:'json'};
import {facadeColumns,facadeRows,manners,paintFacades,type Manner} from './facadePaint.ts';
import {appliances,serviceFaces} from './roofServices.ts';
import {hatch,roomOf,roomFaces,halfDoor,localPoint,lintel} from './planetRooms.ts';
import type { City, GroundPoint } from './osm';

// Ground missions build synchronously. Flight advances the same routines
// in short steps without changing the resulting pixels or indices.
function finish<T>(task:Generator<void,T>) {
  let step=task.next();
  while(!step.done)step=task.next();
  return step.value;
}

function* atlas() {
  const coarse=typeof window!=='undefined'&&window.matchMedia?.('(pointer:coarse)').matches;
  const sheet=yield* paintFacades(coarse?.5:1);
  const texture=(pixels:Uint8Array,width:number,height:number)=>{
    const t=new T.DataTexture(pixels,width,height);
    t.colorSpace=T.SRGBColorSpace;
    t.generateMipmaps=true;
    t.minFilter=T.LinearMipmapLinearFilter;
    t.magFilter=T.LinearFilter;
    t.anisotropy=4;
    t.needsUpdate=true;
    return t;
  };
  return {map:texture(sheet.paint,sheet.width,sheet.height),emissiveMap:texture(sheet.light,sheet.lightWidth,sheet.lightHeight)};
}

export function* facadeSteps() {
  const textures=yield* atlas();
  return envelope(textures);
}

function envelope(textures=finish(atlas())) {
  const mat=new T.MeshLambertMaterial({
    vertexColors:true,side:T.DoubleSide,...textures,emissive:0xffffff,emissiveIntensity:0,
  });
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float district; varying float vDistrict;\n'+shader.vertexShader
      .replace('#include <uv_vertex>','#include <uv_vertex>\n vDistrict=district;');
    shader.fragmentShader='varying float vDistrict;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        vec2 bay=vMapUv;
        vec2 du=dFdx(bay), dv=dFdy(bay);
        float px=max(length(du),length(dv));
        float closeDetail=1.-smoothstep(.032,.19,px);
        float glass=0., own=0.;
        vec3 lamps=vec3(0.);
        float districtIndex=floor(vDistrict+.5);
        // Winding varies between surveys. Give the room side its own
        // painted surface without a second, coincident set of walls.
        float interior=floor(districtIndex/64.);
        districtIndex-=64.*interior;
        bool roomSide=interior>0.5&&(gl_FrontFacing==(interior<1.5));
        vec3 localLight=vec3(0.);
        float trade=step(31.5,districtIndex);
        districtIndex-=32.*trade;
        if(roomSide){
          float z=fract(bay.y-.018),w=abs(fract(bay.x)-.5);
          float panel=smoothstep(.238,.245,z)*(1.-smoothstep(.819,.825,z))*(1.-smoothstep(.284,.291,w));
          float pane=smoothstep(.265,.272,z)*(1.-smoothstep(.79,.797,z))*(1.-smoothstep(.251,.258,w));
          float rail=1.-smoothstep(.005,.013,abs(z-.585));
          float mullion=1.-smoothstep(.006,.013,w);
          float dado=smoothstep(.305,.314,z),trim=1.-smoothstep(.009,.015,abs(z-.31));
          float fleck=fract(sin(dot(floor(bay*185.),vec2(17.,62.)))*1935.3);
          vec3 paint=mix(vec3(.26,.32,.31),vec3(.76,.715,.63),dado);
          paint*=.86+closeDetail*.11*fleck;
          paint=mix(paint,vec3(.21,.17,.13),max(trim,1.-smoothstep(.03,.036,z)));
          paint*=.7+.3*smoothstep(.01,.13,min(z,1.-z));
          own=1.;
          diffuseColor.rgb=mix(paint,vec3(.105,.105,.094),panel);
          float daylight=clamp(1.-emissive.r,0.,1.);
          float view=pane*(1.-max(rail,mullion));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.035,.075,.105),view);
          localLight+=vec3(.43,.58,.68)*(.65+.35*z)*view*daylight;
          localLight+=paint*vec3(.09,.084,.08)*(.82+.18*cos((bay.x+bay.y)*2.1));
          lamps=vec3(.08,.071,.058)*paint;
        }else if(districtIndex>20.5){
          vec2 uv=bay/vec2(.61,.61);
          vec2 cell=abs(fract(uv)-.5);
          float width=clamp(px*.65,.002,.07);
          float joint=smoothstep(.487-width,.495+width,max(cell.x,cell.y));
          float grain=fract(sin(dot(floor(uv*86.),vec2(34.,16.)))*5316.4);
          float square=fract(sin(dot(floor(uv),vec2(13.,83.)))*6547.2);
          float panel=districtIndex<21.5?.96+.072*square:1.04-.034*square;
          diffuseColor.rgb*=panel+closeDetail*(.062*(grain-.5)-.36*joint);
          if(districtIndex>21.5)localLight=vec3(.137,.132,.113);
          else localLight=vec3(.021,.017,.016);
        }else if (districtIndex>16.5) {
          if(districtIndex<17.5){
            // Weathered waterproofing, laid in one-metre rolls. The
            // underlying roof paint stays visible between seams.
            vec2 tile=bay*vec2(.975,.18);
            vec2 panel=abs(fract(tile)-.5);
            float roll=fract(sin(dot(floor(tile),vec2(17.91,81.89)))*33758.81);
            float stain=fract(sin(dot(floor(bay*1.38),vec2(19.89,47.51)))*43758.55);
            float edge=smoothstep(.467,.5,max(panel.x,panel.y));
            float full=1.-smoothstep(.24,1.14,px);
            diffuseColor.rgb*=.89+full*(.13*(roll-.5)+.063*(stain-.5)-.27*edge);
          }else if(districtIndex<18.5){
            vec2 cells=abs(fract(bay*vec2(24.,12.))-.5);
            vec2 edge=abs(fract(bay*vec2(4.,2.))-.5);
            float rim=smoothstep(.464,.497,max(edge.x,edge.y))*closeDetail;
            float line=smoothstep(.395,.49,max(cells.x,cells.y))*(1.-smoothstep(.006,.036,px));
            diffuseColor.rgb=mix(vec3(.71,.91,1.4)+.43*line,vec3(3.2),rim);
            glass=.9;
          }else if(districtIndex<19.5){
            vec2 q=vec2(fract(2.*bay.x),bay.y)-.5;
            float r=length(q);
            float grille=.58+.16*cos(r*128.)*(1.-smoothstep(.005,.04,px));
            float blade=sin(atan(q.y,q.x)*7.+r*5.);
            diffuseColor.rgb*=mix(grille+.16*blade,1.32,smoothstep(.39,.42,r));
          }else{
            float bar=smoothstep(.43,.5,abs(fract(12.*bay.y)-.5));
            diffuseColor.rgb*=.63+.38*bar*closeDetail;
          }
        } else if (districtIndex<3.5||districtIndex>7.5) {
          bool crown=districtIndex>15.5;
          float manner=crown?4.:districtIndex<3.5?districtIndex:districtIndex-4.;
          bool lobby=bay.y<1.;
          vec2 suite=floor(bay);
          // Rounded, or the noise of interpolation would change the shop from one dot to the next.
          vec3 house=floor(vColor.rgb*200.+.5)/200.;
          float row=mod(bay.y-1.,2.),shift=floor(fract(floor(bay.y*.5)*.381966)*8.);
          if(crown) { row=3.+clamp(fract(bay.y),.012,.988); shift=0.; }
          else if(lobby) {
            row=2.; shift=0.;
            if(trade>.5) { manner=${manners.indexOf('shops')}.; row=floor(4.*fract(sin(floor(bay.x*.5)*12.99+dot(house,vec3(41.,97.,23.)))*4375.85)); }
            row+=clamp(bay.y,.012,.988);
          }
          vec2 coords=vec2(mod(manner,2.)*8.+mod(bay.x+shift,8.),floor(manner*.5)*4.+row)/vec2(${facadeColumns}.,${facadeRows}.);
          vec2 fine=vec2(${facadeColumns}.,${facadeRows}.);
          vec4 wall=textureGrad(map,coords,du/fine,dv/fine);
          own=smoothstep(.0,.5,wall.a);
          glass=smoothstep(.55,1.,wall.a);
          if(manner>1.5&&manner<2.5) own*=.55;
          lamps=textureGrad(emissiveMap,coords,du/fine,dv/fine).rgb;
          float occupancy=fract((suite.x*.1847+suite.y*.5311)*(suite.y*.195+1.91));
          if(!lobby) lamps*=mix(.03,1.,smoothstep(.19,.62,occupancy));
          diffuseColor.rgb*=wall.rgb;
          // The shutters of one house share one paint.
          if(manner<.5) {
            float pot=fract(dot(house,vec3(71.,157.,43.))*3.7);
            vec3 joinery=pot<.3?vec3(.36,.60,.50):pot<.55?vec3(.58,.70,.78):pot<.78?vec3(.72,.46,.32):vec3(.86,.84,.78);
            diffuseColor.rgb*=mix(vec3(1.),joinery,own*(1.-glass));
          }
          float baseShade=mix(.62,1.,smoothstep(-.6,.92,bay.y));
          diffuseColor.rgb*=baseShade;
          bool bricks=manner>2.5&&manner<3.5||manner>4.5&&manner<6.5;
          if(bricks) {
            vec2 brick=bay*vec2(12.,36.);
            brick.x+=step(.5,fract(brick.y*.5))*.5;
            vec2 seam=abs(fract(brick)-.5);
            float block=fract(sin(dot(floor(brick),vec2(12.9898,78.233)))*43758.5453);
            diffuseColor.rgb*=1.+(1.-own)*closeDetail*(.16*(block-.5)-.24*smoothstep(.436,.50,max(seam.x,seam.y)));
          }
        } else if (districtIndex<4.5) {
          vec2 tile=bay*vec2(4.5,2.7);
          vec2 roof=abs(fract(tile)-.5);
          float seam=smoothstep(.4,.5,roof.y);
          vec2 joint=abs(fract(bay*.34)-.5);
          float panel=smoothstep(.463,.50,max(joint.x,joint.y))*(1.-smoothstep(.2,.8,px));
          diffuseColor.rgb*=.95+closeDetail*(.145*cos(tile.x*6.283)-.26*seam)-.11*panel;
        } else if (districtIndex>6.5) {
          // Ashlar of a church, and one high pointed window every other bay above the plinth.
          vec2 course=bay*vec2(3.4,7.);
          course.x+=step(.5,fract(course.y*.5))*.5;
          vec2 seam=abs(fract(course)-.5);
          float block=fract(sin(dot(floor(course),vec2(12.9898,78.233)))*43758.5453);
          diffuseColor.rgb*=.94+closeDetail*(.13*(block-.5)-.2*smoothstep(.44,.5,max(seam.x,seam.y)));
          vec2 light=vec2(fract(bay.x*.5)-.5,mod(bay.y-1.4,5.));
          float half_=.17*sqrt(clamp((3.7-light.y)/1.1,0.,1.));
          float open_=(1.-smoothstep(half_-px*.5,half_+px*.5,abs(light.x)))*step(1.4,bay.y)*step(.0,light.y)*step(light.y,3.7);
          float frame=(1.-smoothstep(half_+.05,half_+.07+px*.5,abs(light.x)))*step(1.3,bay.y)*step(light.y,3.85);
          float lead=max(1.-smoothstep(.008,.014+px*.5,abs(light.x)),step(.94,fract(light.y*2.4)))*closeDetail;
          diffuseColor.rgb*=1.-.22*frame*closeDetail;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.05,.065,.085)+.05*lead,open_*.93);
          diffuseColor.rgb*=mix(.72,1.,smoothstep(-.6,.92,bay.y));
          glass=.35*open_*(1.-lead);
        } else if (districtIndex>5.5) {
          lamps=vec3(2.4,1.51,.61);
        }
      `)
      // Painted wood, iron and glass keep their own colour; only masonry takes that of the house.
      .replace('#include <color_fragment>','diffuseColor.rgb*=mix(vColor.rgb,vec3(1.),own);')
      .replace('#include <emissivemap_fragment>',`
        totalEmissiveRadiance*=lamps;
        totalEmissiveRadiance+=localLight;
        if(!roomSide&&districtIndex==6.)totalEmissiveRadiance+=vec3(.46,.395,.33);
        if(glass>.01) {
          vec3 reflected=transformDirectionByInverseViewMatrix(reflect(-normalize(vViewPosition),normal),viewMatrix);
          float fresnel=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
          vec3 sky=mix(vec3(.032,.065,.09),vec3(.18,.39,.66),smoothstep(-.14,.42,reflected.y));
          float daylight=clamp(1.-emissive.r,0.,1.);
          totalEmissiveRadiance+=sky*(.36+.56*fresnel)*glass*daylight;
        }
      `);
  };
  return mat;
}

// Extra ledges extend at most 22 cm and stay above the walkable ground
// floor. Riviera separates this decorative pass from the permanent shells.
type Detail='all'|'shell'|'trim'|'coarse';
type Town=Pick<City,'id'>&{lat?:number;lon?:number;streamed?:boolean};
const tones=(list:string[])=>list.map(c=>parseInt(c,16));
const habits=regions.regions.map(r=>({...r,roofs:tones(r.roofs),walls:tones(r.walls)}));
/** How towns are built where no survey tells the colour of a wall or of a roof. */
export const habitOf=(lat:number,lon:number)=>habits.find(({box:[w,s,e,n]})=>lon>=w&&lon<e&&lat>=s&&lat<n);
const quarters=building.places.map(p=>({...p,styles:Object.entries(p.styles) as [Craft,number][],walls:'walls' in p&&p.walls?tones(p.walls):undefined}));
type Craft=keyof typeof building.limits;
/** The manners of building met at a place, the first that holds it. */
export const quarterOf=(lat:number,lon:number)=>quarters.find(({box:[w,s,e,n]})=>lon>=w&&lon<e&&lat>=s&&lat<n);
/** The manner of one block, drawn from its identity: always the same one. `material` is what the survey tells. */
export function craftOf(quarter:NonNullable<ReturnType<typeof quarterOf>>,seed:number,levels:number,material?:string):Craft|undefined{
  let draw=(Math.imul(seed^seed>>>15,0x9e3779b1)>>>0)/4294967296;
  for(const [craft,share] of quarter.styles){
    const [low,high]=building.limits[craft];
    if((draw-=share)<0)return levels<low||levels>high||material&&!(material==='brick'?craft==='canal'||craft==='tenement':material==='stone'?craft==='haussmann':material==='concrete'&&(craft==='slab'||craft==='panel'))?undefined:craft;
  }
}
function geometry(city:Town,buildings:City['buildings'],mode:Detail,cx=0,cz=0) {
  return finish(geometrySteps(city,buildings,mode,cx,cz));
}

/** Neutral once lit by the greenish light of the open ground. */
const pale=new T.Color(.86,.62,1),cornice=new T.Color(0xf0dcc0);
export function* geometrySteps(city:Town,buildings:Iterable<City['buildings'][number]>,mode:Detail,cx=0,cz=0) {
  const positions:number[]=[], colors:number[]=[], indices:number[]=[], uv:number[]=[], family:number[]=[];
  const stucco=[0xf1dfbb,0xffdda7,0xf0bc9b,0xf8e8d2,0xe5ddd7,0xd4c0a3];
  const brick=[0xbf765f,0xae6755,0xa55744,0xdbbc8f,0xd69874,0xcf886b];
  const glass=[0x8cadbd,0xbcced2,0x88afba,0xb3cad8];
  const clay=[0xc47552,0xab644d,0xc57850,0xe2d1af];
  const zinc=[0x8e969c,0x788791,0xb5b0a7,0x687379];
  const color=new T.Color();
  let kind=4;
  function vertex(p:GroundPoint,y:number,u:number,v:number) {
    positions.push(p.x,y,p.z);
    colors.push(color.r,color.g,color.b);
    if(mode!=='coarse') uv.push(u,v);
    family.push(kind);
  }
  function quad(a:GroundPoint,b:GroundPoint,c:GroundPoint,d:GroundPoint,y:number,h:number) {
    const start=family.length;
    vertex(a,y,0,0); vertex(b,y,0,0); vertex(c,h,0,0); vertex(d,h,0,0);
    indices.push(start,start+1,start+2,start,start+2,start+3);
  }
  const vector=({x,z}:GroundPoint)=>new T.Vector2(x,z);
  const american=city.id==='new-york'||city.id==='baltimore';
  const alpine=city.id==='vaduz';
  const habit=city.streamed&&city.lat!==undefined&&city.lon!==undefined?habitOf(city.lat,city.lon):undefined;
  const quarter=city.lat!==undefined&&city.lon!==undefined?quarterOf(city.lat,city.lon):undefined;
  let detail=0;
  const limit=typeof window!=='undefined'&&window.matchMedia?.('(pointer:coarse)').matches?3200:7200;
  let batch=0;
  for (const house of buildings) {
    if(house.hidden)continue;
    const {id,ring,holes,roof,base,height,material,minHeight=0}=house;
    const pitch=ridge(house);
    const room=mode==='all'||mode==='shell'?roomOf(house):undefined;
    const eave=roof-(pitch?.rise??0),ground=roof-height+minHeight;
    const walls=eave-ground;
    if(batch>=128){yield;batch=0;}
    batch+=ring.length;
    let style=0;
    for (const digit of String(id)) style=(Math.imul(style,31)+digit.charCodeAt(0))>>>0;
    const tower=height>(habit?.tower??(american?40:29))||city.id==='singapore'&&height>10;
    const levels=house.sacred?5*Math.max(1,Math.round(walls/17)):house.levels??Math.max(1,Math.round(walls/(tower?3.7:3.18)));
    const craft=quarter&&!tower&&!house.sacred&&!house.ruin?craftOf(quarter,style,levels,material):undefined;
    const wall=craft?manners.indexOf(craft as Manner)+4:material==='brick'?3:material==='glass'||tower&&!material?2:material?1:habit?style%100<habit.brick*100?3:(style>>>7)%100<habit.shutters*100?0:1:american?style%4!==0?3:1:style%3===1?1:0;
    const palette=craft&&quarter?.walls?quarter.walls:wall===2?glass:wall===3?brick:habit?.walls??stucco;
    const tint=house.wallColor?parseInt(house.wallColor.slice(1),16):
      material==='concrete'?0xbeb9b1:material==='wood'?0xad7e52:material==='stone'?0xc5b29b:palette[style%palette.length];
    const roofPaint=tower||material==='stone'&&habit?zinc:habit?.roofs??(american||alpine?zinc:clay);
    const tiles=house.roofColor?parseInt(house.roofColor.slice(1),16):roofPaint[(style>>>4)%roofPaint.length];
    const angle=Math.atan2(ring[1].z-ring[0].z,ring[1].x-ring[0].x);
    const co=Math.cos(angle),si=Math.sin(angle);
    const contour=ring.map(vector);
    const sign=T.ShapeUtils.isClockWise(contour)?-1:1;
    // The spire of a church stands on a ridge that no survey draws: it goes down to the roof.
    const bottom=minHeight?ground-(house.sacred?12:0):base-2;
    if(mode!=='trim') {
      const place=(p:GroundPoint,y:number)=>vertex(p,y,p.x*co+p.z*si,p.z*co-p.x*si);
      const slab=(y:number,underside:boolean)=>{
        const cuts=!underside&&mode==='all'&&room?.terrace!==undefined?[...holes,hatch(room)]:holes;
        const start=family.length;
        ring.forEach(p=>place(p,y));
        for(const hole of cuts)hole.forEach(p=>place(p,y));
        for(const [a,b,c] of T.ShapeUtils.triangulateShape(contour,cuts.map(h=>h.map(vector)))) {
          if(underside)indices.push(start+a,start+b,start+c);
          else indices.push(start+a,start+c,start+b);
        }
      };
      const membrane=!!house.estimated&&!pitch;
      kind=membrane?17:4;color.setHex(tiles);
      if(membrane&&!house.roofColor)color.multiplyScalar(.56+.45*((Math.imul(style,0x9e3779b1)>>>0)/4294967296));
      if(mode==='coarse')color.multiplyScalar(.93);
      if(!pitch)slab(roof,false);
      else{
        const {a,b,c,d,left,right,gable}=pitch;
        const face=(a:GroundPoint,b:GroundPoint,top:GroundPoint,end?:GroundPoint)=>{
          const j=family.length;
          place(a,eave);place(b,eave);place(top,roof);
          indices.push(j,j+1,j+2);
          if(end&&end!==top){
            place(end,roof);indices.push(j,j+2,j+3);
          }
        };
        face(a,b,right,left);face(c,d,left,right);
        if(gable){kind=5;color.setHex(tint);}
        face(b,c,right);face(d,a,left);
      }
      if(mode!=='coarse'){
        for(const h of appliances(house)){
          serviceFaces(h,roof,mode==='all',(a,b,c,d,lo,hi,tint,style)=>{
            color.setHex(tint);kind=style;
            const start=family.length;
            vertex(a,lo,0,0);vertex(b,lo,1,0);vertex(c,hi,1,1);vertex(d,hi,0,1);
            indices.push(start,start+1,start+2,start,start+2,start+3);
          });
          batch+=32;
        }
      }
      // Only the ground lights an underside: a pale tint stands for what it sends back.
      if(minHeight){kind=5;color.setHex(tint).lerp(pale,.8);slab(bottom,true);}
    }
    if(room&&mode==='all'){
      const plane=(p:GroundPoint,y:number)=>vertex(p,y,p.x*co+p.z*si,p.z*co-p.x*si);
      roomFaces(room,(a,b,c,d,low,high,tint,light,finish)=>{
        color.setHex(tint);
        if(finish){
          kind=finish==='tile'?21:22;
          const start=family.length;
          plane(a,low);plane(b,low);plane(c,high);plane(d,high);
          indices.push(start,start+1,start+2,start,start+2,start+3);
          return;
        }
        kind=light?6:5;
        quad(a,b,c,d,low,high);
      },(perimeter,hole,y,tint,ceiling)=>{
        // Keep concave wings and the open stairwell in the same footprint
        // as the collision query. Interior surfaces are double sided.
        color.setHex(tint);kind=ceiling?22:21;
        const first=family.length;
        for(const p of perimeter)plane(p,y);
        for(const p of hole)plane(p,y);
        const triangles=T.ShapeUtils.triangulateShape(perimeter.map(vector),hole.length?[hole.map(vector)]:[]);
        for(const [a,b,c] of triangles)indices.push(first+a,first+c,first+b);
      });
      // One interior can add more vertices than a dozen simple shells.
      yield;
    }
    // Whole windows from the plinth to the eaves, whatever the height of the nave.
    const floor=walls/levels;
    // The last floor of a stone block hides behind zinc, over a balcony that runs along the front.
    const crown=craft==='haussmann'?floor:0,crest=eave-crown,top=levels-(crown?1:0);
    const trade=quarter&&!minHeight&&!house.sacred&&!house.ruin&&wall!==2&&levels>1&&(Math.imul(style^style>>>13,0x85ebca6b)>>>0)%100<quarter.shops*100?32:0;
    let u=house.sacred?0:style%8;
    const interior=room&&mode==='all'?(sign>0?64:128):0;
    const attic=(a:GroundPoint,b:GroundPoint,bays:number)=>{
      if(!crown)return;
      const k=family.length;
      kind=bays?16+interior:5;color.setHex(tiles);
      vertex(a,crest,u,0);vertex(b,crest,u+bays,0);vertex(b,eave,u+bays,.99);vertex(a,eave,u,.99);
      indices.push(k,k+1,k+2,k,k+2,k+3);
    };
    for(const loop of [ring,...holes]) {
      if(mode==='coarse') {
        // Keep every mapped corner and interior courtyard. Adjacent walls
        // share their vertices in this untextured, far-distance mesh.
        const first=family.length;
        // Windows darken a wall: seen from afar it keeps the mean of its bays.
        color.setHex(tint).multiplyScalar(wall===2?.62:.7);
        kind=wall;
        for(const p of loop) {
          vertex(p,bottom,0,0);
          vertex(p,eave,0,0);
        }
        for(let i=0;i<loop.length;i++){
          const a=first+i*2,b=first+((i+1)%loop.length)*2;
          indices.push(a,b,b+1,a,b+1,a+1);
        }
        continue;
      }
      for(let i=0;i<loop.length;i++) {
        const a=loop[i], b=loop[(i+1)%loop.length];
        const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
        const bays=house.ruin?0:house.sacred?2*Math.round(len/7):Math.round(len/(craft?building.bays[craft]:tower?2.9:3.18+(style%4)*.24));
        const j=family.length;
        color.setHex(tint);
        kind=bays&&walls>=2.4?house.sacred?7:wall+trade+interior:5;
        if(room&&loop===ring&&(room.door===i||room.publicDoor===i)){
          const split=room.publicDoor!==undefined;
          const left=split&&i===room.publicDoor?a:localPoint(room,-halfDoor,0);
          const right=split&&i===room.door?b:localPoint(room,halfDoor,0);
          const panel=(start:GroundPoint,end:GroundPoint,x:number,z:number,low:number)=>{
            const k=family.length;
            vertex(start,low,u+bays*x,levels-(eave-low)/floor);
            vertex(end,low,u+bays*z,levels-(eave-low)/floor);
            vertex(end,crest,u+bays*z,top);vertex(start,crest,u+bays*x,top);
            indices.push(k,k+1,k+2,k,k+2,k+3);
          };
          const lo=Math.hypot(left.x-a.x,left.z-a.z)/len,hi=1-Math.hypot(b.x-right.x,b.z-right.z)/len;
          if(lo>0)panel(a,left,0,lo,bottom);
          if(hi<1)panel(right,b,hi,1,bottom);
          panel(left,right,lo,hi,room.base+lintel);
          attic(a,b,bays);
          u=(u+bays)%8;
          continue;
        }
        if(mode!=='trim') {
          vertex(a,bottom,u,levels-(eave-bottom)/floor); vertex(b,bottom,u+bays,levels-(eave-bottom)/floor);
          vertex(b,crest,u+bays,top); vertex(a,crest,u,top);
          indices.push(j,j+1,j+2,j,j+2,j+3);
          attic(a,b,bays);
        }
        u=(u+bays)%8;
        if(mode==='shell'||house.ruin||house.sacred||loop!==ring||len<2.8||detail+3>limit||walls<3) continue;
        const d=Math.hypot((a.x+b.x)*.5-cx,(a.z+b.z)*.5-cz);
        if(d>225) continue;
        const nx=sign*dz/len,nz=-sign*dx/len;
        const ledge=(y:number,width:number,thickness:number,tint:number)=>{
          const c={x:a.x+nx*width,z:a.z+nz*width},e={x:b.x+nx*width,z:b.z+nz*width};
          kind=5;
          color.setHex(tint);
          quad(a,b,e,c,y,y);
          quad(c,e,e,c,y-thickness,y);
          color.multiplyScalar(.52);
          quad(a,b,e,c,y-thickness,y-thickness);
          detail+=3;
        };
        ledge(eave,.21,.23,tower?0x405463:color.setHex(tint).lerp(cornice,.4).getHex());
        if(crown&&d<150)for(const l of [2,levels-1]){
          // Its two long balconies, on the second floor and at the foot of the zinc.
          const y=ground+l*floor,rail=(low:number,high:number,x=0,z=1)=>{
            const p=(t:number)=>({x:a.x+dx*t+nx*.5,z:a.z+dz*t+nz*.5});
            kind=5;color.setHex(0x26282b);quad(p(x),p(z),p(z),p(x),y+low,y+high);detail++;
          };
          if(l>=levels||detail+8>limit)continue;
          ledge(y+.02,.55,.2,0xe6dcc6);rail(.94,1);rail(.1,.14);
          if(d<70)for(let t=.12;t<len&&detail<limit;t+=.24)rail(.14,.94,t/len,(t+.025)/len);
        }
        // Keep the doorway canopy aligned with the actual ground-floor
        // bays of the atlas. All pieces share the existing trim draw call.
        if(d<80&&!minHeight&&!trade&&(!craft||craft==='tenement')&&floor>=3&&floor<=5.2&&bays>0&&len/bays>=2.4){
          for(let k=0;k<Math.min(3,bays)&&detail+4<=limit;k++){
            const col=(u-bays+k+80)%8;
            if(col%3)continue;
            const y=ground+.84*floor;
            const p=(u:number,w:number)=>({x:a.x+dx*(k+u)/bays+nx*w,z:a.z+dz*(k+u)/bays+nz*w});
            const c=p(.13,0),e=p(.87,0),l=p(.13,.74),r=p(.87,.74);
            kind=5;color.setHex(wall===2?0x42545a:0x684635);
            quad(c,e,r,l,y+.16,y);quad(l,r,r,l,y-.1,y);
            color.multiplyScalar(.48);
            quad(c,l,l,c,y-.1,y);quad(r,e,e,r,y-.1,y);
            detail+=4;break;
          }
        }
        if(d>115||levels<2) continue;
        if(len>=5&&detail+2<=limit) {
          // Warm wall light over the street floor. Kept flush to the wall
          // so the decorative fixture does not change player collisions.
          const c={x:a.x+dx*.5+nx*.08,z:a.z+dz*.5+nz*.08};
          const a0={x:c.x-dx*.29/len,z:c.z-dz*.29/len};
          const b0={x:c.x+dx*.29/len,z:c.z+dz*.29/len};
          const y=ground+2.67;
          color.setHex(0x3e474b);
          quad(a0,b0,b0,a0,y,y+.26);
          const a1={x:c.x-dx*.23/len+nx*.025,z:c.z-dz*.23/len+nz*.025};
          const b1={x:c.x+dx*.23/len+nx*.025,z:c.z+dz*.23/len+nz*.025};
          color.setHex(0xffefd1); kind=6;
          quad(a1,b1,b1,a1,y+.04,y+.21);
          detail+=2;
        }
        const maxFloors=Math.min(levels,10);
        for(let l=1;l<maxFloors&&detail+3<=limit;l+=tower?2:1) {
          const y=ground+l*floor;
          if(y<ground+2.55) continue;
          ledge(y,l===1?.22:.12,l===1?.21:.12,wall===3?0x8c695a:tower?0x65818c:0xe9dcc9);
        }
      }
    }
  }
  if(family.length>1024)yield;
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  if(mode!=='coarse') geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setAttribute('district',new T.Float32BufferAttribute(family,1));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  if(mode==='shell'||mode==='coarse') {
    // Positions and metric UVs retain float precision. Normalized bytes are
    // sufficient for the unit normals, palette and discrete style selector.
    const n=geo.attributes.normal.array;
    const normals=new Int8Array(n.length),tints=new Uint8Array(colors.length);
    for(let i=0;i<n.length;i++){
      normals[i]=Math.round(n[i]*127);
      tints[i]=Math.round(colors[i]*255);
    }
    geo.setAttribute('normal',new T.BufferAttribute(normals,3,true));
    geo.setAttribute('color',new T.BufferAttribute(tints,3,true));
    geo.setAttribute('district',new T.Uint8BufferAttribute(family,1));
  }
  return geo;
}

export function cityBlocks(city:City) {
  const mesh=new T.Mesh(geometry(city,city.buildings,'all'),envelope());
  mesh.name='osm-buildings';
  return mesh;
}

// Keep a building, including all its courtyards, in exactly one cell.
// Distance queries use the true box of the mesh, never its grid address.
function footprint(g:T.BufferGeometry) {
  return Object.values(g.attributes).reduce((n,a)=>n+a.array.byteLength,g.index?.array.byteLength??0);
}

export function rivieraBlocks(city:City,budgetBytes=8*1024*1024) {
  const bins=new Map<number,City['buildings']>();
  const group=new T.Group();
  group.name='osm-buildings';
  const facade=envelope();
  const distant=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  for(const building of city.buildings) {
    const {x,z}=building.ring[0];
    const key=Math.floor(x/384)+Math.floor(z/384)*65536;
    const cell=bins.get(key);
    if(cell) cell.push(building);
    else bins.set(key,[building]);
  }
  const cells=Array.from(bins,([key,buildings])=>{
    const geo=geometry(city,buildings,'coarse');
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
    const mesh=new T.Mesh(geo,distant);
    mesh.name='riviera-'+key;
    group.add(mesh);
    return {mesh,box:geo.boundingBox!,buildings,parent:geo,child:null as T.BufferGeometry|null,
      distance:Infinity,used:0,bytes:0};
  });
  let tick=0;
  const stats={cells:cells.length,active:0,loaded:0,queued:0,evicted:0,built:0,budgetBytes,
    baseBytes:cells.reduce((n,c)=>n+footprint(c.parent),0),detailBytes:0,trimBytes:0};
  const queue:typeof cells=[];
  function evict(c:typeof cells[number]){
    if(!c.child) return;
    c.mesh.geometry=c.parent;
    c.mesh.material=distant;
    c.child.dispose();
    c.child=null;
    stats.detailBytes-=c.bytes;
    stats.evicted++;
    stats.loaded--;
  }
  let trim:T.Mesh<T.BufferGeometry,T.MeshLambertMaterial>|undefined;
  const probe=new T.Vector3();
  let tx=Infinity,tz=Infinity;
  function update(camera:T.PerspectiveCamera,range:number,above:number,emissive:number) {
    const eye=camera.position;
    facade.emissiveIntensity=emissive;
    // All collisions and low-detail meshes stay available. Rebuild the
    // priority order each frame so a camera jump drops stale requests.
    tick++;
    queue.length=0;
    stats.active=0;
    for(const c of cells){
      c.distance=c.box.distanceToPoint(eye);
      c.mesh.visible=c.distance<=range;
      if(c.mesh.visible) stats.active++;
      if(c.distance<1050) {
        c.used=tick;
        if(!c.child) queue.push(c);
      } else if(c.child&&c.distance>1500) evict(c);
    }
    queue.sort((a,b)=>a.distance-b.distance);
    // Warm up two cells per render. Neighbours are prefetched before they
    // enter the facade band. An already visible parent stays until the swap.
    let built=0;
    for(const c of queue) {
      if(built>=2) break;
      c.child=geometry(city,c.buildings,'shell');
      c.child.boundingBox=c.box.clone();
      c.child.computeBoundingSphere();
      c.bytes=footprint(c.child);
      stats.detailBytes+=c.bytes;
      stats.loaded++;stats.built++;built++;
    }
    stats.queued=queue.length-built;
    if(stats.detailBytes>budgetBytes) {
      const idle=cells.filter(c=>c.child&&c.distance>=1050);
      idle.sort((a,b)=>a.used-b.used||b.distance-a.distance);
      for(const c of idle){
        if(stats.detailBytes<=budgetBytes) break;
        evict(c);
      }
    }
    for(const c of cells){
      if(!c.child) continue;
      // Separate arrival and departure thresholds prevent material flicker.
      const close=c.distance<(c.mesh.geometry===c.child?920:820);
      c.mesh.geometry=close?c.child:c.parent;
      c.mesh.material=close?facade:distant;
    }
    if(trim) trim.visible=above<210;
    if(above>=210) return;
    const x=Math.round(eye.x/96)*96, z=Math.round(eye.z/96)*96;
    if(tx===x && tz===z) return;
    tx=x;tz=z;
    const near:City['buildings']=[];
    for(const {box,buildings} of cells) {
      probe.set(x,T.MathUtils.clamp(eye.y,box.min.y,box.max.y),z);
      if(box.distanceToPoint(probe)>225) continue;
      for(const b of buildings) near.push(b);
    }
    // Let the closest entrances consume the trim budget first.
    const distance=(b:City['buildings'][number])=>(b.ring[0].x-x)**2+(b.ring[0].z-z)**2;
    near.sort((a,b)=>distance(a)-distance(b));
    const relief=geometry(city,near,'trim',x,z);
    stats.trimBytes=footprint(relief);
    if(trim) {
      trim.geometry.dispose();
      trim.geometry=relief;
    } else {
      trim=new T.Mesh(relief,facade);
      trim.name='riviera-trim';
      group.add(trim);
    }
  }
  function dispose() {
    group.removeFromParent();
    for(const c of cells){
      evict(c);
      c.parent.dispose();
    }
    stats.baseBytes=stats.trimBytes=stats.queued=stats.active=0;
    queue.length=0;
    trim?.geometry.dispose();
    facade.map?.dispose();
    facade.emissiveMap?.dispose();
    facade.dispose();
    distant.dispose();
    group.clear();
  }
  return {group,update,dispose,stats};
}

// The planetary renderer shares the mission's palette, glazing and courtyards.
export {geometry as districtGeometry,envelope as districtFacade};
