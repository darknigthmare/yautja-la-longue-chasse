import {Matrix4 as Rotation} from 'three';
import {MATTER,type Mason} from './monumentMason.ts';
import type {V} from './exoMorph.ts';

const {stone,metal,glass,plain}=MATTER;
/** Reads a curve of [height, half width], straight from row to row. */
export const profile=(rows:readonly (readonly [number,number])[])=>(y:number)=>{
  let i=0;while(i<rows.length-2&&y>rows[i+1][0])i++;
  const [a,b]=[rows[i],rows[i+1]];return a[1]+(b[1]-a[1])*Math.min(1,Math.max(0,(y-a[0])/(b[0]-a[0])));
};
const between=(a:V,b:V,t:number):V=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
/** One panel of lattice: crossed bars, themselves crossed again near by. */
function panel(m:Mason,a:V,b:V,c:V,d:V,w:number,parts:number){
  m.beam(a,c,w);m.beam(b,d,w);m.beam(d,c,w*1.25);
  if(parts<2||!m.fine)return;
  const at=(u:number,v:number)=>between(between(a,b,u),between(d,c,u),v);
  for(let i=0;i<parts;i++)for(let j=0;j<parts;j++){
    const u=i/parts,v=j/parts,k=1/parts;
    m.beam(at(u,v),at(u+k,v+k),w*.42);m.beam(at(u+k,v),at(u,v+k),w*.42);
  }
  for(let j=1;j<parts;j++)m.beam(at(0,j/parts),at(1,j/parts),w*.55);
}
const corners=[[-1,-1],[1,-1],[1,1],[-1,1]] as const;

/** 330 m of puddled iron: sides of 125 m on the ground, 70.69, 40.96 and 18.65 m on its floors at 57.63, 115.73 and 276.13 m. */
export function eiffel(m:Mason){
  const outer=profile([[0,62.45],[14,54.2],[28,46.4],[43,39.2],[57.63,33],[72,28.3],[87,24.3],[101,21.2],[115.73,18.7],[135,15.4],[155,12.8],[180,10.5],[205,8.9],[235,7.2],[276.13,5.1]]);
  const inner=profile([[0,37.12],[28,27.6],[57.63,18.4],[87,11.6],[115.73,7.7],[150,3.4],[190,0]]);
  const iron=0x74634f,rows=[4,16,29,43,57.63,68,79.5,91,103,115.73,125,134,143,152,161,170,179.5,190,199,208,217,226,235,243.5,252,260,268,276.13];
  // The four masonry footings, 25 m square and 4 m high.
  for(const [x,z] of corners){m.use(0x9d9686,stone);m.box(x*49.8,-1.5,4,z*49.8,25.6,25.6,.97);m.use(0x8a8272,stone);m.box(x*49.8,4,4.5,z*49.8,24.2,24.2);}
  m.use(iron,metal,.75);
  for(let i=1;i<rows.length;i++){
    const y0=rows[i-1],y1=rows[i],o0=outer(y0),o1=outer(y1),g0=inner(y0),g1=inner(y1),w=y0<57?.95:y0<115?.75:y0<190?.55:.4,parts=y0<57?3:y0<115?3:2;
    if(y0<190)for(const [sx,sz] of corners){
      const foot:V[]=[[sx*o0,y0,sz*o0],[sx*g0,y0,sz*o0],[sx*g0,y0,sz*g0],[sx*o0,y0,sz*g0]],head:V[]=[[sx*o1,y1,sz*o1],[sx*g1,y1,sz*o1],[sx*g1,y1,sz*g1],[sx*o1,y1,sz*g1]];
      foot.forEach((a,k)=>{const l=(k+1)%4;m.beam(a,head[k],w*1.7);if(m.fine||k===0||k===3)panel(m,a,foot[l],head[l],head[k],w*.55,k===0||k===3?parts:1);});
    }else for(let k=0;k<4;k++){
      const [ax,az]=corners[k],[bx,bz]=corners[(k+1)%4],a:V=[ax*o0,y0,az*o0],b:V=[bx*o0,y0,bz*o0],c:V=[bx*o1,y1,bz*o1],d:V=[ax*o1,y1,az*o1],lo=between(a,b,.5),hi=between(d,c,.5);
      m.beam(a,d,w*2.2);m.beam(lo,hi,w*1.6);panel(m,a,lo,hi,d,w*.7,2);panel(m,lo,b,c,hi,w*.7,2);
    }
  }
  // Under the first floor, an arch 74 m wide, its crown 39 m above the ground, follows the slope of each face.
  for(let k=0;k<4;k++){
    const [ax]=[k%2?1:-1],on=(u:number,y:number):V=>{const d=outer(y)+.15;return k<2?[u,y,(k?1:-1)*d]:[(k-2?1:-1)*d,y,u*ax];},n=m.fine?44:20,p=(i:number,r:number)=>{const a=i/n*Math.PI;return on(Math.cos(a)*r,2+Math.sin(a)*r);};
    for(let i=2;i<n-2;i++){
      m.beam(p(i,37),p(i+1,37),1.1);m.beam(p(i,40.4),p(i+1,40.4),.9);
      if(m.fine){m.beam(p(i,37),p(i+1,40.4),.28);m.beam(p(i,40.4),p(i+1,37),.28);m.beam(p(i,37),p(i,40.4),.34);}
      // Hangers up to the frieze.
      const top=p(i,40.4);if(i%2===0&&top[1]<51){const u=Math.cos(i/n*Math.PI)*40.4;if(Math.abs(u)<inner(48))m.beam(top,on(u,52),.3);}
    }
    const span=inner(52);for(const y of [47,52])m.beam(on(-span-6,y),on(span+6,y),.8);
    const bays=m.fine?24:10;for(let i=0;i<bays;i++){const a=-span+2*span*i/bays,b=a+2*span/bays;m.beam(on(a,47),on(b,52),.3);m.beam(on(b,47),on(a,52),.3);}
  }
  /** A floor: slab with its well, frieze, arcade and railing. */
  const floor=(y:number,half:number,well:number,deep:number,bays:number)=>{
    m.use(0x6b5b49,metal,.35);
    for(const s of [-1,1]){m.box(0,y-.7,y,s*(half+well)/2,half*2,half-well);m.box(s*(half+well)/2,y-.7,y,0,half-well,well*2);}
    m.use(iron,metal,.75);
    for(let k=0;k<4;k++){
      const e=(u:number,h:number,o=0):V=>k<2?[u,h,(k?1:-1)*(half+o)]:[(k-2?1:-1)*(half+o),h,u];
      m.beam(e(-half,y-deep),e(half,y-deep),.7);m.beam(e(-half,y-.35),e(half,y-.35),1);m.beam(e(-half,y+3.9),e(half,y+3.9),.55);m.beam(e(-half,y+1.1),e(half,y+1.1),.16);
      const c=k<2?[0,(k?1:-1)*(half-.2)]:[(k-2?1:-1)*(half-.2),0];
      m.use(0x84725b,metal,.6);m.box(c[0],y-deep+.3,y-.6,c[1],k<2?half*2:.2,k<2?.2:half*2);m.use(iron,metal,.75);
      for(let i=0;i<=bays;i++){const u=-half+2*half*i/bays;m.beam(e(u,y-deep-1.6,-1.2),e(u,y-.4),.35);m.beam(e(u,y),e(u,y+3.9),.22);if(m.fine&&i<bays){const v=u+2*half/bays,mid=(u+v)/2;m.beam(e(u,y+3),e(mid,y+3.75),.16);m.beam(e(mid,y+3.75),e(v,y+3),.16);}}
    }
  };
  floor(57.63,35.35,13,4.4,m.fine?36:12);floor(115.73,20.48,5,3.1,m.fine?22:8);
  // Pavilions between the legs of the first floor, and those of the second.
  for(const [x,z,w,d] of [[0,24,30,9],[0,-24,30,9],[24,0,9,30],[-24,0,9,30]]){m.use(0x5a3a2e,metal);m.box(x,57.63,61.4,z,w,d);m.use(0x31424a,glass,.9);m.box(x,58.4,60.8,z,w+.12,d+.12);m.use(0x4d4238,metal);m.box(x,61.4,62,z,w+1.2,d+1.2);}
  m.use(0x5a3a2e,metal);m.box(0,115.73,119.6,0,26,26);m.use(0x31424a,glass,.9);m.box(0,116.6,119,0,26.12,26.12);m.use(iron,metal,.75);m.box(0,119.6,120.2,0,28,28);
  // Lift shafts and stair in the core.
  for(const s of [-1,1])m.beam([s*1.8,120,0],[s*1.8,276,0],.9);
  // The top: enclosed gallery, open gallery, lantern, mast.
  m.use(iron,metal,.75);for(const [x,z] of corners)m.beam([x*5.4,268,z*5.4],[x*9.3,275.4,z*9.3],.5);
  m.box(0,275.4,276.13,0,18.65,18.65);m.use(0x33434a,glass,1.2);m.box(0,276.9,278.5,0,18.2,18.2);m.use(iron,metal,.75);m.box(0,276.13,276.9,0,18.5,18.5);m.box(0,278.5,279.11,0,18.65,18.65);
  for(let k=0;k<4;k++)for(let i=0;i<=12;i++){const u=-9.2+18.4*i/12,e=(h:number):V=>k<2?[u,h,k?9.2:-9.2]:[k-2?9.2:-9.2,h,u];m.beam(e(279.1),e(281.9),.1);}
  m.box(0,281.9,282.1,0,18.6,18.6);m.use(0x5f5040,metal,.6);m.box(0,279.11,285,0,9.6,9.6);m.box(0,285,288.4,0,7.4,7.4);
  m.use(iron,metal,.75);for(let i=0;i<8;i++){const a=i/8*Math.PI*2,q=(r:number,y:number):V=>[Math.sin(a)*r,y,Math.cos(a)*r];m.beam(q(3.6,288.4),q(2.9,292),.4);m.beam(q(2.9,292),q(1.4,295),.35);}
  m.use(0xffe2a0,glass,3);m.lathe(0,0,[[1.2,292],[1.4,294],[1.2,296],[.01,296.4]],12);
  m.use(0x7b6c58,metal,.6);m.lathe(0,0,[[1.7,295],[1.6,300],[1.1,300.2],[1.05,313],[.6,313.2],[.55,323],[.18,323.2],[.12,330],[0,330]],10);
  for(const y of [302,305,308,311])for(let i=0;i<4;i++){const a=i/4*Math.PI*2;m.box(Math.sin(a)*1.5,y,y+2,Math.cos(a)*1.5,.7,.7);}
}

/** Red granite, 33.37 m from the ground to the gilded point. */
export function obelisk(m:Mason){
  m.use(0xa39c8d,stone);m.box(0,-.6,.5,0,10.3,10.2);m.box(0,.5,1,0,8.2,8.2);
  m.use(0x9b7566,stone);m.box(0,1,2.4,0,5.4,5.4);m.box(0,2.4,3,0,4.6,4.6,.92);m.box(0,3,8,0,3.5,3.5,.97);m.box(0,8,8.6,0,4.2,4.2);m.box(0,8.6,9.4,0,3.1,3.1,.93);
  // The story of its journey, in gilt on the plinth.
  m.use(0xc79a3c,metal,.2);for(let k=0;k<4;k++){const from=m.mark;for(let i=0;i<5;i++)m.box(0,4+i*.65,4.08+i*.65,1.745-.01*i,2.4-(i%2)*.5,.02);m.box(-.9,6.9,7.4,1.71,.1,.02);m.lay(from,0,0,0,k*Math.PI/2);}
  const foot=1.21,head=.8,y0=9.4,y1=31;m.use(0xb0806c,plain);m.box(0,y0,y1,0,foot*2,foot*2,head/foot);
  // Three columns of signs on each face.
  m.use(0x7d5347,plain);
  if(m.fine)for(let k=0;k<4;k++)for(let c=-1;c<=1;c++)for(let i=0;i<34;i++){
    const y=y0+.8+i*.6,half=foot+(head-foot)*(y-y0)/(y1-y0),z=half+.004,u=c*half*.6,from=m.mark,s=(i*7+c*5+k*11+400)%6;
    if(s===0)m.lathe(0,0,[[.12,0],[.001,.01]],8);
    if(s===0)m.apply(from,new Rotation().makeRotationX(Math.PI/2).setPosition(u,y+.2,z));
    else{const [w,h]=[[0,0],[.26,.06],[.07,.34],[.24,.16],[.1,.22],[.3,.1]][s];m.quad([u-w/2,y,z],[u+w/2,y,z],[u+w/2,y+h,z],[u-w/2,y+h,z]);if(s===2)m.quad([u-.14,y+.3,z],[u+.14,y+.3,z],[u+.14,y+.36,z],[u-.14,y+.36,z]);}
    m.lay(from,0,0,0,k*Math.PI/2);
  }
  m.use(0xe3b341,metal,.5);m.box(0,y1,33.37,0,head*2.02,head*2.02,.001);
  m.use(0x2b2c2b,metal);for(let k=0;k<4;k++){const from=m.mark;m.beam([-4.9,1.5,4.9],[4.9,1.5,4.9],.06);m.beam([-4.9,.7,4.9],[4.9,.7,4.9],.06);for(let i=0;i<=(m.fine?40:8);i++){const u=-4.9+9.8*i/(m.fine?40:8);m.beam([u,.5,4.9],[u,1.75,4.9],.04);}m.lay(from,0,0,0,k*Math.PI/2);}
}


/** 96.3 m: a shaft 12.2 m wide, dials 6.9 m across centred 54.9 m up, an iron spire. */
export function bigBen(m:Mason){
  const pale=0xc3ab7a,dark=0x3c4247,gilt=0xd0a545;
  m.use(pale,stone,.35);m.box(0,-1,2.2,0,13.2,13.2);m.box(0,2.2,48.5,0,11.6,11.6);
  for(let k=0;k<4;k++){
    const from=m.mark;
    // Ribs, tall panels and slit windows.
    m.use(pale,stone,.35);for(let i=0;i<=8;i++){const u=-5.6+1.4*i;m.box(u,2.2,48.5,5.95,.34,.5);}
    for(let y=6;y<48;y+=5.3){m.use(pale,stone,.35);m.box(0,y,y+.45,6,12.1,.55);if(m.fine)for(let i=0;i<8;i++){const u=-4.9+1.4*i;m.use(i%3===1?0x3a3a36:0xa99366,i%3===1?glass:stone,i%3===1?.25:.2);m.box(u,y+.9,y+4.6,5.83,.62,.1);}}
    m.use(pale,stone,.35);m.box(0,48.5,49.6,6.35,13.5,.7);
    // The dial, its frame and hands.
    m.box(0,49.6,61,6.3,13.3,.5);m.use(gilt,metal,.7);m.box(0,50.6,59.2,6.62,8.6,.12);
    const dial=m.mark;m.use(0xf1ecd8,glass,2.6);m.lathe(0,0,[[3.45,0],[.001,.02]],40);m.use(0x20303e,metal);for(let i=0;i<12;i++){const a=i/12*Math.PI*2,s=Math.sin(a),c=Math.cos(a);m.beam([s*2.5,.05,c*2.5],[s*3.15,.05,c*3.15],.16,.04);}
    for(let i=0;i<40;i++){const q=(j:number,r:number):V=>[Math.sin(j/40*Math.PI*2)*r,.04,Math.cos(j/40*Math.PI*2)*r];m.beam(q(i,3.42),q(i+1,3.42),.12,.08);m.beam(q(i,2.35),q(i+1,2.35),.05,.04);}
    m.beam([0,.09,0],[-1.45,.09,-1.5],.3,.05);m.beam([0,.13,0],[1.95,.13,-2.35],.17,.05);
    m.apply(dial,new Rotation().makeRotationX(Math.PI/2).setPosition(0,54.9,6.7));
    // The belfry opens above the dials.
    m.use(pale,stone,.5);for(let i=0;i<=7;i++)m.box(-5.6+1.6*i,61.8,66.2,5.4,.55,.7);m.box(0,61,61.8,5.9,13,1.4);m.box(0,66.2,67,5.6,12,1.2);
    m.use(gilt,metal,.7);m.box(0,61.4,61.6,6.62,13,.06);m.box(0,66.5,66.7,6.22,12,.06);
    m.use(dark,metal);for(const [u,y,w] of [[-3,68.6,1.4],[0,68.6,1.4],[3,68.6,1.4],[-1.5,73.3,1.1],[1.5,73.3,1.1]])m.box(u,y,y+1.9,5.6-(y-67)*.19,w,1.2,.4,1);
    m.lay(from,0,0,0,k*Math.PI/2);
  }
  m.use(pale,stone,.35);m.box(0,48.5,61,0,12.4,12.4);m.use(0x55503f,plain,1.4);m.box(0,61.8,66.2,0,9,9);
  for(const [x,z] of corners){m.use(pale,stone,.35);m.box(x*6.3,48.5,63.5,z*6.3,1.5,1.5);m.box(x*6.3,63.5,68,z*6.3,1.2,1.2,.05);m.use(gilt,metal,.6);m.beam([x*6.3,68,z*6.3],[x*6.3,69.6,z*6.3],.12);}
  m.use(dark,metal,.12);m.box(0,67,76.2,0,11.4,11.4,.55);m.use(gilt,metal,.6);m.box(0,76.2,76.6,0,6.7,6.7);
  m.use(0x4a4a40,metal,1.6);m.box(0,76.6,80.4,0,4.6,4.6);m.use(dark,metal,.3);for(let k=0;k<4;k++){const from=m.mark;for(let i=0;i<=4;i++)m.beam([-2.8+1.4*i,76.6,2.8],[-2.8+1.4*i,80.4,2.8],.32);m.lay(from,0,0,0,k*Math.PI/2);}
  m.use(gilt,metal,.6);m.box(0,80.4,80.9,0,6.6,6.6);m.use(dark,metal,.12);m.box(0,80.9,92,0,6.1,6.1,.08);
  m.use(gilt,metal,.8);m.lathe(0,0,[[.25,91.6],[.55,92.6],[.2,93.3],[.12,94],[.35,94.4],[.08,94.9],[.03,96.3]],10);m.beam([-.7,95.2,0],[.7,95.2,0],.1);
}

/** 333 m, legs 88 m apart; widths between 53 and 130 m read on the survey. */
export function tokyo(m:Mason){
  const outer=profile([[0,47],[12,41.5],[27,35],[40,30],[53,26.1],[66,20.7],[77,16.9],[88,15.4],[97,14],[106,12.6],[120,11.1],[145,8.6],[180,6.2],[223.5,4.1],[250,2.6]]);
  const inner=profile([[0,33],[20,24],[40,15.5],[53,10],[66,5],[77,0]]),orange=0xe2481f,white=0xeceae2;
  // Above the main deck, seven equal bands, orange first.
  const band=(y:number)=>y<130?orange:Math.floor((y-130)/((333-130)/7))%2?white:orange;
  const rows=[0,8,17,27,40,53,66,77,88,97,106,120];for(let y=130;y<250;y+=(y<180?7:6.2))rows.push(y);rows.push(250);
  for(const [x,z] of corners){m.use(0x8f8b82,stone);m.box(x*40,-1.5,1.2,z*40,15,15);}
  for(let i=1;i<rows.length;i++){
    const y0=rows[i-1],y1=rows[i],o0=outer(y0),o1=outer(y1),g0=inner(y0),g1=inner(y1),w=y0<53?.8:y0<120?.62:y0<190?.4:.28;
    m.use(band((y0+y1)/2),metal,.8);
    if(y0<77)for(const [sx,sz] of corners){
      const foot:V[]=[[sx*o0,y0,sz*o0],[sx*g0,y0,sz*o0],[sx*g0,y0,sz*g0],[sx*o0,y0,sz*g0]],head:V[]=[[sx*o1,y1,sz*o1],[sx*g1,y1,sz*o1],[sx*g1,y1,sz*g1],[sx*o1,y1,sz*g1]];
      foot.forEach((a,k)=>{const l=(k+1)%4;m.beam(a,head[k],w*1.5);panel(m,a,foot[l],head[l],head[k],w*.6,k===0||k===3?2:1);});
    }else for(let k=0;k<4;k++){const [ax,az]=corners[k],[bx,bz]=corners[(k+1)%4],a:V=[ax*o0,y0,az*o0],b:V=[bx*o0,y0,bz*o0],c:V=[bx*o1,y1,bz*o1],d:V=[ax*o1,y1,az*o1];m.beam(a,d,w*1.9);panel(m,a,b,c,d,w*.75,y0<180?2:1);}
  }
  m.use(orange,metal,.8);for(let k=0;k<4;k++)for(const y of [40,53]){const from=m.mark,o=outer(y),g=inner(y);m.beam([-g,y,o],[g,y,o],1.1);m.beam([-g,y-4,outer(y-4)],[g,y-4,outer(y-4)],.8);for(let i=0;i<8;i++){const a=-g+2*g*i/8,b=a+g/4;m.beam([a,y,o],[b,y-4,outer(y-4)],.35);m.beam([b,y,o],[a,y-4,outer(y-4)],.35);}m.lay(from,0,0,0,k*Math.PI/2);}
  // The hall between the legs.
  m.use(0xb8b2a6,stone);m.box(0,-1,20,0,52,52);m.use(0x35464e,glass,1.2);for(const y of [3,7.4,11.8,16.2])m.box(0,y,y+2.2,0,52.2,52.2);m.use(0x6a6a64,plain);m.box(0,20,21,0,53,53);
  // Two decks of glass: two storeys at 125 m, one at 223.5 m.
  const deck=(y:number,r:number,h:number,floors:number)=>{for(let f=0;f<floors;f++){const b=y+f*h,cut=(k:number):[number,number][]=>Array.from({length:8},(_,i)=>{const a=(i+.5)/8*Math.PI*2;return [Math.sin(a)*r*k,Math.cos(a)*r*k];});m.use(white,metal,.7);m.prism(cut(1.02),b,b+h*.27);m.use(0x32454f,glass,1.8);m.prism(cut(1),b+h*.27,b+h*.82);m.use(white,metal,.7);m.prism(cut(1.03),b+h*.82,b+h);}};
  deck(120.5,16,4.9,2);deck(221,6.2,4.6,1);m.use(white,metal,.5);m.box(0,117.5,120.5,0,22,22,1.28);m.box(0,218.4,221,0,8,8,1.4);
  let y=250;for(const [to,r] of [[276,1.7],[304,1.15],[322,.6],[333,.2]] as const){while(y<to){const up=Math.min(to,y+(333-130)/14);m.use(band((y+up)/2),metal,.8);m.lathe(0,0,[[r,y],[r,up]],8);y=up;}}
  m.use(0xff3a22,glass,5);m.lathe(0,0,[[.001,332.6],[.4,333],[.001,333.4]],8);
}

/** Eight storeys of white marble, 55.86 m, leaning 3.97 degrees to the south. */
export function pisa(m:Mason){
  const marble=0xe2dccd,shade=0xb9b2a2,from=m.mark,core=7.1,out=7.742,levels=[12.8,18.6,24.6,30.5,36.2,42,47.9];
  m.use(marble,stone);m.lathe(0,0,[[8.3,-2],[8.3,.3],[out,.6],[out,1]],30);m.lathe(0,0,[[out-.35,.6],[out-.35,11.4],[8.25,11.8],[8.3,12.8],[core,12.8]],45);
  const arcade=(n:number,r:number,y0:number,y1:number,col:number)=>{
    const turn=(i:number)=>i/n*Math.PI*2,spring=y1-1.55,chord=Math.PI*r/n;
    for(let i=0;i<n;i++){
      const a=turn(i),x=Math.sin(a)*r,z=Math.cos(a)*r;m.use(marble,plain);m.lathe(x,z,[[col*1.5,y0],[col*1.4,y0+.25],[col,y0+.35],[col*.88,spring-.45],[col*1.6,spring-.1],[col*1.6,spring]],m.fine?9:5);
      const at=m.mark;m.use(marble,stone);m.wall(chord*2.03,y1-spring,.55,[{x:0,w:chord*2-col*2.1,top:Math.min(y1-spring-.2,chord-col*.5),head:'round'}]);m.lay(at,Math.sin(a+Math.PI/n)*r*Math.cos(Math.PI/n)+Math.sin(a+Math.PI/n)*.28,spring,Math.cos(a+Math.PI/n)*r*Math.cos(Math.PI/n)+Math.cos(a+Math.PI/n)*.28,a+Math.PI/n);
    }
  };
  arcade(15,out-.12,1,11.6,.34);
  if(m.fine)for(let i=0;i<15;i++){const a=(i+.5)/15*Math.PI*2,at=m.mark;m.use(0x6f7a76,plain);m.quad([-.55,0,0],[0,-.7,0],[.55,0,0],[0,.7,0]);m.lay(at,Math.sin(a)*(out-.3),9.1,Math.cos(a)*(out-.3),a);}
  levels.forEach((y0,i)=>{
    if(i===levels.length-1)return;const y1=levels[i+1];
    m.use(shade,stone);m.lathe(0,0,[[core-1.05,y0],[core-1.05,y1]],36);arcade(30,out-.35,y0,y1-.45,.17);
    m.use(marble,stone);m.lathe(0,0,[[core-1.1,y1-.45],[out+.05,y1-.45],[out+.55,y1-.2],[out+.55,y1],[core-1.1,y1]],45);
    m.use(0x3a352d,plain,.4);for(let k=0;k<3;k++){const a=k*2.1+i,at=m.mark;m.box(0,0,2.3,0,.8,.1);m.lay(at,Math.sin(a)*(core-1.03),y0+.1,Math.cos(a)*(core-1.03),a);}
  });
  // The belfry stands back and opens by six great arches.
  const b0=47.9,at=m.mark;for(let i=0;i<12;i++){const a=i/12*Math.PI*2,r=5.5,w=2*r*Math.tan(Math.PI/12),p=m.mark;m.use(marble,stone);m.wall(w*1.02,6.9,.9,i%2?[{x:0,w:1,top:3.4,head:'round'}]:[{x:0,w:1.9,top:5.6,head:'round'}]);m.lay(p,Math.sin(a)*r,0,Math.cos(a)*r,a);}
  m.use(marble,stone);m.lathe(0,0,[[5.6,6.9],[6.2,7.2],[6.2,7.7],[4.7,7.96],[.001,7.96]],36);m.use(0x4e5a48,metal);for(let i=0;i<4;i++){const a=i/4*Math.PI*2+.4;m.lathe(Math.sin(a)*3.4,Math.cos(a)*3.4,[[.7,2.6],[.55,3],[.42,3.8],[.1,4.1]],12);}
  m.lay(at,0,b0,0);
  // Turned about its foot on the low side.
  m.apply(from,new Rotation().makeTranslation(0,0,7.7).multiply(new Rotation().makeRotationX(3.97*Math.PI/180)).multiply(new Rotation().makeTranslation(0,0,-7.7)));
}
