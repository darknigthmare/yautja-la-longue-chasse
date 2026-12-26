import * as T from 'three';
import {Panels,block} from './Panels';
import {seedOf} from './starCatalog';
import {cartZ,cargoSide,deckElevation,deckObjects,doorZ,stops,type DeckBox,type StationInterior} from './stationInterior';

/** What the quay is built of. Light comes from few lamps: the rest is worn metal, painted steel and hide. */
export const tones={steel:0x7c848a,hull:0x4b535a,iron:0x2a2f34,dark:0x14171a,brass:0x8d6a40,ochre:0x9c7031,rust:0x6e3d24,
  hide:0x4a2f20,canvas:0x6f6148,bone:0xb9ab8c,ice:0x7fd9e2,gold:0xffa851,warm:0xffd9a8};
const {steel,hull,iron,dark,brass,ochre,rust,hide,canvas:cloth,bone,ice,gold,warm}=tones;
const sides=[-1,1],{PI,cos,sin,abs,sign:signOf}=Math;
type XY=[number,number];

/** A shape turned on its axis: `rows` are radius and height, from the foot up. */
const turned=(rows:XY[],n=16)=>new T.LatheGeometry(rows.map(([r,y])=>new T.Vector2(r,y)),n);
const rod=(r:number,l:number,n=10)=>new T.CylinderGeometry(r,r,l,n);
function pipe(p:Panels,color:number,points:[number,number,number][],r:number,n=8){
  p.add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(q=>new T.Vector3(...q)),false,'catmullrom',.12),(points.length-1)*6,r,n),color,0,0,0);
}
/** Half the width and the height of the vault, from the foot of the wall (0) to the keel of the roof (1). */
function vault(t:number):XY{
  if(t<.36)return [11.95,t/.36*3.7];
  const a=(t-.36)/.64*PI/2;
  return [11.95*cos(a)**.62,3.7+2.68*sin(a)**.7];
}
/** How high a head may go at this distance from the axis. */
export function roof(x:number){
  let y=3.7;
  for(let t=.38;t<=1;t+=.02){const [u,v]=vault(t);if(u<abs(x))break;y=v;}
  return y;
}
/** A band that follows the vault across the whole hall, `deep` metres inwards. */
function arch(p:Panels,color:number,z:number,wide:number,from:number,deep:number,a=-1,b=1,steps=36){
  const rings:[number,number,number][][]=[];
  for(let i=0;i<=steps;i++){
    const t=a+(b-a)*i/steps,at=(q:number):XY=>{const [x,y]=vault(1-abs(q));return [x*(signOf(q)||1),y];};
    const [x,y]=at(t),[u,v]=at(Math.max(-1,t-.01)),[m,n]=at(Math.min(1,t+.01)),l=Math.hypot(m-u,n-v)||1,nx=(n-v)/l,ny=-(m-u)/l;
    const ring=(d:number,s:number):[number,number,number]=>[x+nx*d,y+ny*d,z+s*wide/2];
    rings.push([ring(from,-1),ring(from+deep,-1),ring(from+deep,1),ring(from,1)]);
  }
  p.loft(color,rings);
}

/** A plate that hangs from two chains; only its letters are lit. */
export function sign(text:string,color:number,w:number,x:number,y:number,z:number,reverse=false){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=192;
  const g=canvas.getContext('2d')!,tint='#'+new T.Color(color).getHexString();
  g.fillStyle='#0b0d0f';g.fillRect(0,0,1024,192);
  g.fillStyle='rgba(255,255,255,.035)';for(let i=0;i<192;i+=5)g.fillRect(0,i,1024,1);
  g.strokeStyle=tint;g.globalAlpha=.35;g.lineWidth=3;g.strokeRect(20,20,984,152);g.globalAlpha=.86;
  g.fillStyle=tint;g.font='600 92px system-ui';g.textAlign='center';g.letterSpacing='14px';
  g.fillText(text.toUpperCase(),512,128,900);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  const plate=new T.Mesh(new T.PlaneGeometry(w,w*192/1024),new T.MeshBasicMaterial({map:texture,toneMapped:false}));
  plate.position.set(x,y,z);
  if(reverse)plate.rotation.y=PI;
  return plate;
}
/** Case and hangers of a sign. */
function signCase(p:Panels,w:number,x:number,y:number,z:number,facing:number,hang=0){
  const h=w*192/1024;
  p.box(iron,x,y,z-facing*.075,w+.16,h+.16,.12);
  for(const a of sides){
    p.box(brass,x+a*(w/2+.05),y,z-facing*.03,.09,h+.2,.1);
    p.box(steel,x,y+a*(h/2+.05),z-facing*.03,w+.1,.07,.08);
    if(hang)p.add(rod(.018,hang-y-h/2,6),steel,x+a*w*.4,(hang+y+h/2)/2,z-facing*.07);
  }
}
/** A lit reading surface: rows of figures, never a plain glowing slab. */
function screen(color:number,w:number,h:number,n:number){
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=160;
  const g=canvas.getContext('2d')!,tint='#'+new T.Color(color).getHexString();
  g.fillStyle='#04080a';g.fillRect(0,0,256,160);g.strokeStyle=g.fillStyle=tint;
  let r=n*7919+13;const roll=()=>(r=(r*16807)%2147483647)/2147483647;
  g.globalAlpha=.7;g.strokeRect(6,6,244,148);
  if(n%3===0){g.beginPath();for(let i=0;i<60;i++)g.lineTo(12+i*2.4,96-34*roll()*sin(i*.16+n)**2);g.stroke();for(let i=0;i<9;i++)g.fillRect(172,16+i*14,12+58*roll(),5);}
  else if(n%3===1){for(let i=1;i<5;i++){g.beginPath();g.arc(84,80,i*15,0,7);g.stroke();}for(let i=0;i<8;i++)g.fillRect(36+96*roll(),34+92*roll(),5,5);for(let i=0;i<9;i++)g.fillRect(168,16+i*14,20+54*roll(),4);}
  else for(let i=0;i<11;i++){g.globalAlpha=.35+.5*roll();for(let x=14,k=0;k<9;k++){const l=6+20*roll();g.fillRect(x,16+i*12,l,5);x+=l+6;if(x>220)break;}}
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
  return new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture,toneMapped:false}));
}

/** Something to carry: a braced crate, a drum, a tied sack or a gas bottle. */
function cargo(p:Panels,kind:number,x:number,y:number,z:number,w:number,h:number,d:number,tint:number){
  if(kind===0){
    p.add(block(w*.94,h*.94,d*.94,.02),tint,x,y+h/2,z);
    for(const a of sides)for(const b of sides){
      p.box(iron,x+a*w*.46,y+h/2,z+b*d*.46,w*.1,h,d*.1);
      p.box(iron,x,y+h*(.5+a*.47),z+b*d*.47,w*.9,h*.09,d*.07);
      p.box(iron,x+a*w*.47,y+h*(.5+b*.47),z,w*.07,h*.09,d*.86);
    }
    p.box(brass,x,y+h*.62,z+d*.49,w*.26,h*.14,.03);p.box(brass,x,y+h*.62,z-d*.49,w*.26,h*.14,.03);
    return;
  }
  const r=Math.min(w,d)/2;
  if(kind===1){
    p.add(turned([[0,0],[r*.9,0],[r*.94,h*.03],[r*.88,h*.08],[r*.88,h*.3],[r*.95,h*.33],[r*.88,h*.36],[r*.88,h*.63],[r*.95,h*.66],[r*.88,h*.69],[r*.88,h*.92],[r*.94,h*.97],[r*.86,h],[r*.82,h*.96],[0,h*.96]],20),tint,x,y,z);
    p.add(rod(r*.14,h*.06,8),brass,x+r*.45,y+h*.97,z);
  }else if(kind===2){
    const s=new T.SphereGeometry(1,18,12),v=s.attributes.position;
    for(let i=0;i<v.count;i++){
      const a=Math.atan2(v.getZ(i),v.getX(i)),b=v.getY(i),fold=1+.05*sin(a*7+b*3)+.03*sin(a*13-b*8),k=b>.72?1-(b-.72)*2.1:1;
      v.setXYZ(i,v.getX(i)*fold*k,Math.max(b,-.8)+(b>.72?(b-.72)*.6:0),v.getZ(i)*fold*k);
    }
    s.scale(w*.48,h*.52,d*.48);s.computeVertexNormals();p.add(s,cloth,x,y+h*.42,z);
    p.add(new T.TorusGeometry(r*.3,.02,6,14).rotateX(PI/2),hide,x,y+h*.84,z);
  }else{
    p.add(turned([[0,0],[r*.8,0],[r*.86,h*.04],[r*.86,h*.74],[r*.7,h*.86],[r*.3,h*.92],[r*.3,h*.97],[r*.42,h*.97],[r*.42,h],[0,h]],16),tint,x,y,z);
    p.add(new T.TorusGeometry(r*.88,.022,6,18).rotateX(PI/2),iron,x,y+h*.3,z);
    p.add(new T.TorusGeometry(r*.88,.022,6,18).rotateX(PI/2),iron,x,y+h*.62,z);
  }
}

/** A serving table: bellied front between ribs, a foot in the shade and a thick top worn round at the edge. */
function counter(p:Panels,root:T.Group,b:DeckBox,y:number,tint:number,desk:boolean){
  const {x,z,w,d}=b,half=d/2;
  const side:XY[]=[[-half+.16,0],[-half+.16,.14],[-half+.03,.3],[-half,.55],[-half+.07,.86],[-half+.07,.93],[half-.07,.93],[half-.07,.86],[half,.55],[half-.03,.3],[half-.16,.14],[half-.16,0]];
  p.loft(hull,[-w/2+.02,w/2-.02].map(u=>side.map(([v,h]):[number,number,number]=>[x+u,y+h,z+v])));
  p.add(block(w+.12,.09,d+.12,.03),0x555c61,x,y+.98,z);
  p.box(brass,x,y+.925,z,w+.04,.035,d+.04);
  const ribs=Math.round(w/.66);
  for(let i=0;i<=ribs;i++){
    const u=x+(i/ribs-.5)*(w-.1);
    for(const a of sides){
      p.beam(iron,[u,y+.04,z+a*(half-.12)],[u,y+.5,z+a*(half+.015)],.075);
      p.beam(iron,[u,y+.48,z+a*(half+.015)],[u,y+.93,z+a*(half-.05)],.075);
      if(i<ribs){
        p.box(i%3?iron:rust,u+w/ribs/2,y+.56,z+a*(half-.018),w/ribs-.2,.3,.06);
        for(const c of sides)p.add(rod(.014,.05,6).rotateX(PI/2),brass,u+w/ribs/2+c*(w/ribs/2-.14),y+.67,z+a*(half+.004));
      }
    }
  }
  p.box(tint,x,y+.895,z+half-.03,w*.96,.014,.012,true);p.box(tint,x,y+.895,z-half+.03,w*.96,.014,.012,true);
  // Reading screens on bent arms, and what a trade leaves on a table.
  const seats=desk?[-1.45,0,1.45]:[-1.55,1.3];
  seats.forEach((u,i)=>{
    const s=screen(tint,.86,.54,i+(desk?0:4)),back=desk?z-.18:z-.34;
    const face=desk?1:1;
    s.position.set(x+u,y+1.36,back+.035*face);s.rotation.x=-.22;root.add(s);
    p.add(block(.95,.63,.05,.02).rotateX(-.22),iron,x+u,y+1.355,back);
    pipe(p,steel,[[x+u,y+1.02,back-.22],[x+u,y+1.2,back-.24],[x+u,y+1.33,back-.06]],.028);
    p.add(turned([[0,0],[.13,0],[.13,.02],[.05,.05],[0,.05]],14),iron,x+u,y+1.02,back-.22);
    for(let k=0;k<7;k++)p.add(block(.075,.03,.075,.01),k===3?rust:dark,x+u+(k-3)*.1,y+1.04,back+.38);
    for(let k=0;k<4;k++)p.add(rod(.024,.05,10),k?brass:steel,x+u+(k-1.5)*.13,y+1.05,back+.52);
  });
  if(desk)return;
  cargo(p,0,x-.35,y+1.025,z-.1,.5,.34,.42,ochre);cargo(p,1,x+.32,y+1.025,z-.28,.24,.32,.24,rust);cargo(p,1,x+.58,y+1.025,z-.06,.2,.26,.2,bone);
  cargo(p,3,x+2.2,y+1.025,z-.3,.18,.42,.18,brass);
  // A pan balance.
  const q=x+.1;p.add(turned([[0,0],[.14,0],[.14,.025],[.03,.05],[.018,.4],[0,.42]],14),brass,q,y+1.025,z+.4);
  p.box(brass,q,y+1.43,z+.4,.5,.018,.022);
  for(const a of sides){p.add(rod(.004,.24,4),steel,q+a*.24,y+1.31,z+.4);p.add(turned([[0,0],[.06,.008],[.1,.035]],14),brass,q+a*.24,y+1.17,z+.4);}
}

function shelves(p:Panels,b:DeckBox,seed:number){
  const {x,z,w,d}=b,long=d>w,l=long?d:w,s=long?w:d,at=(u:number,v:number):XY=>long?[x+v,z+u]:[x+u,z+v];
  const put=(color:number,u:number,y:number,v:number,a:number,h:number,c:number)=>{const [m,n]=at(u,v);p.box(color,m,y,n,long?c:a,h,long?a:c);};
  const bays=Math.max(1,Math.round(l/1.25));
  for(let i=0;i<=bays;i++)for(const a of sides){
    const u=(i/bays-.5)*(l-.1);put(iron,u,1.62,a*(s/2-.06),.09,3.24,.09);
    put(brass,u,.05,a*(s/2-.06),.17,.1,.13);
    if(i<bays){const [m,n]=at(u,a*(s/2-.03)),[k,o]=at(u+(l-.1)/bays,a*(s/2-.03));if(a*(x||1)>0||!long)p.beam(steel,[m,.2,n],[k,3.1,o],.028);}
  }
  for(let f=0;f<3;f++){
    const y=.14+f*1.06;
    for(const a of sides)put(ochre,0,y,a*(s/2-.06),l,.12,.06);
    for(let k=0;k<Math.round(l/.16);k++)put(hull,(k+.5)*.16-l/2,y+.035,0,.13,.03,s-.16);
    for(let i=0;i<bays;i++){
      const n=(seed>>>0)+f*7+i*11,u=((i+.5)/bays-.5)*(l-.1),[m,o]=at(u,0),h=.52+.3*((n*37%10)/10),k=[0,1,2,3,0,2][n%6],side=Math.min(l/bays-.2,s-.22);
      if(k===3)for(const a of sides){const [g,e]=at(u+a*side*.26,0);cargo(p,3,g,y+.05,e,side*.46,h+.12,side*.46,n%2?rust:steel);}
      else cargo(p,k,m,y+.05,o,side*(k?1:1.04),h,side,k===1?[rust,ochre,hull][n%3]:[cloth,hull,ochre][n%3]);
    }
  }
}

function column(p:Panels,b:DeckBox,y:number,rim:number){
  const r=b.w/2,top=roof(b.x)-y;
  p.add(turned([[0,0],[r,0],[r,.12],[r*.9,.2],[r*.9,.42],[r*.66,.62],[r*.62,.7],[r*.6,top-1.5],[r*.66,top-1.4],[r*.66,top-1.3],[r*.6,top-1.2],[r*.7,top-.6],[r*1.5,top-.05],[r*1.6,top+.3]],24),hull,b.x,y,b.z);
  for(let i=0;i<8;i++){
    const a=i*PI/4,c=cos(a),s=sin(a);
    p.add(rod(r*.1,top-2.3,8),i%4?steel:brass,b.x+c*r*.64,y+(top-.7)/2,b.z+s*r*.64);
    p.beam(iron,[b.x+c*r*.62,y+top-1.25,b.z+s*r*.62],[b.x+c*r*2,y+top-.02,b.z+s*r*2],.07);
  }
  for(const h of [.78,2.5,top-1.62])p.add(turned([[r*.6,0],[r*.82,.02],[r*.82,.12],[r*.6,.14]],24),iron,b.x,y+h,b.z);
  p.add(new T.TorusGeometry(r*.8,.014,6,32).rotateX(PI/2),rim,b.x,y+2.68,b.z,true);
}

function bench(p:Panels,b:DeckBox,y:number){
  const {x,z,w,d}=b;
  for(const a of [-1,-.33,.33,1]){
    const u=x+a*(w/2-.22);
    p.beam(iron,[u,y,z-d*.4],[u,y+.4,z-d*.3],.07);p.beam(iron,[u,y,z+d*.4],[u,y+.4,z+d*.3],.07);p.box(iron,u,y+.4,z,.08,.06,d*.9);
  }
  for(let i=0;i<3;i++)p.add(block(w/3-.04,.13,d*.94,.045),hide,x+(i-1)*w/3,y+.5,z);
  for(let i=0;i<=3;i++)p.box(brass,x+(i-1.5)*w/3,y+.5,z,.03,.1,d*.96);
}

/** The wall of the lock: bottles, valves, shelves and vents in deep frames. */
function niche(p:Panels,x:number,z:number,kind:number){
  p.box(dark,x,2.05,z+.12,1.7,3.7,.05);
  for(const a of sides){p.box(hull,x+a*.89,2.05,z-.08,.14,3.9,.42);p.box(steel,x+a*.8,2.05,z-.27,.05,3.6,.06);}
  p.box(hull,x,3.94,z-.08,1.92,.16,.42);p.box(iron,x,.16,z-.08,1.92,.32,.42);
  p.box(warm,x,3.82,z-.1,1.1,.02,.05,true);
  if(kind===0){
    for(const a of sides)cargo(p,3,x+a*.37,.34,z-.06,.56,2.4,.56,a>0?rust:steel);
    p.box(iron,x,1.3,z-.26,1.5,.08,.05);p.box(iron,x,2.2,z-.26,1.5,.08,.05);
    pipe(p,brass,[[x-.37,2.74,z-.06],[x-.37,3.05,z-.06],[x,3.12,z-.06],[x+.37,3.05,z-.06],[x+.37,2.74,z-.06]],.03);
    p.add(new T.TorusGeometry(.13,.022,8,20),rust,x,3.12,z-.2);p.add(rod(.02,.2,6).rotateX(PI/2),steel,x,3.12,z-.12);
  }else if(kind===1){
    for(let f=0;f<4;f++){
      p.box(steel,x,.4+f*.86,z-.06,1.58,.04,.36);
      for(let k=0;k<4;k++)cargo(p,(f+k)%3===2?1:(f*3+k)%2?0:3,x+(k-1.5)*.38,.42+f*.86,z-.06,.3,.34+.12*((k*5+f*3)%3),.28,[ochre,rust,hull,bone][(k+f)%4]);
    }
  }else{
    for(let k=0;k<13;k++)p.add(new T.BoxGeometry(1.55,.02,.2).rotateX(.7),steel,x,.52+k*.13,z-.08);
    p.add(new T.TorusGeometry(.62,.07,10,32),iron,x,2.98,z-.12);
    for(let k=0;k<7;k++){const blade=new T.BoxGeometry(.5,.16,.014);blade.rotateX(.5);blade.translate(.33,0,0);blade.rotateZ(k*PI*2/7);p.add(blade,hull,x,2.98,z-.06);}
    p.add(turned([[0,0],[.12,0],[.1,.09],[0,.11]],14).rotateX(-PI/2),brass,x,2.98,z-.08);
    for(const r of [.2,.36,.52])p.add(new T.TorusGeometry(r,.009,5,28),steel,x,2.98,z-.2);
    for(let k=0;k<4;k++)p.add(rod(.009,1.2,5).rotateZ(k*PI/4),steel,x,2.98,z-.2);
  }
}

export function concourse(s:StationInterior,name:string){
  const rim=[ice,0xd99a5c,0x93a3e6][seedOf(s.station)%3],root=new T.Group(),p=new Panels(),over=new Panels(),freightSide=cargoSide(s);
  const seed=seedOf(s.station);
  // ---- floor: riveted plates on both sides, an open grate down the middle
  const plates=(x:number,z:number,w:number,d:number,y:number)=>{
    p.box(dark,x,y-.2,z,w,.14,d);
    const cols=Math.round(w/1.9),rows=Math.round(d/1.9),a=w/cols,b=d/rows;
    for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
      const u=x+(i+.5)*a-w/2,v=z+(j+.5)*b-d/2;
      p.add(block(a-.02,.1,b-.02,.012),(i*5+j*3+seed)%7===0?0x40474d:(i+j*2)%5===1?0x565e65:hull,u,y-.05,v);
      for(const c of sides)for(const e of sides)p.add(new T.CylinderGeometry(.022,.028,.012,6),steel,u+c*(a/2-.12),y+.005,v+e*(b/2-.12));
    }
  };
  const grate=(z0:number,z1:number)=>{
    const l=z1-z0,z=(z0+z1)/2;
    p.box(dark,0,-.42,z,4.4,.05,l);
    for(const a of sides){p.box(iron,a*2.22,-.05,z,.1,.12,l);p.add(rod(.1,l,10).rotateX(PI/2),a>0?rust:steel,a*.9,-.27,z);p.box(warm,a*2.1,-.3,z,.02,.02,l-.4,true);}
    for(let i=0;i<=36;i++)p.box(steel,(i/36-.5)*4.3,-.025,z,.022,.05,l);
    for(let i=0;i<=Math.round(l/.42);i++)p.box(iron,0,-.035,z0+i*l/Math.round(l/.42),4.34,.03,.03);
  };
  for(const a of sides){plates(a*7.13,-1.45,9.72,11.1,0);plates(a*7.13,7.2,9.72,2.6,0);}
  plates(0,cartZ,24,1.7,-.004);plates(0,-11.475,24,3.95,.8);
  grate(-6.98,3.9);grate(5.6,8.42);grate(8.6,13.4);
  p.add(block(24,.18,Math.hypot(2.5,.8)+.06,.02).rotateX(Math.atan(.32)),hull,0,.305,-8.25);
  for(let i=1;i<12;i++){const z=-7-i*2.5/12;p.box(iron,0,deckElevation(z)+.004,z,23.6,.02,.05);}
  // ---- vault: skin, ribs, the pipes they carry
  const bays=6,step=21.7/bays;
  for(let i=0;i<=bays;i++){
    const z=8.1-i*step;
    arch(over,iron,z,.46,-.1,.24);arch(over,hull,z,.17,.12,.2);arch(over,brass,z,.24,.31,.03);
    for(const a of sides){
      p.add(block(.3,.34,.74,.05),iron,a*11.78,.17,z);
      for(let k=0;k<4;k++)p.add(rod(.024,.05,6).rotateZ(PI/2),steel,a*11.625,.09+(k>>1)*.17,z+(k%2?.27:-.27));
      p.box(steel,a*11.62,3.36,z,.16,.72,.2);
    }
    if(i===bays)continue;
    // Skin in long plates, each with its own shade.
    const cuts=[-1,-.82,-.64,-.44,-.22,0,.22,.44,.64,.82,1];
    for(let k=0;k<cuts.length-1;k++)arch(over,(k*3+i*5+seed)%4===0?0x3a4147:(k+i)%3===0?0x5b646b:hull,z-step/2,step-.5,-.09,.08+((k+i)%2)*.018,cuts[k]+.004,cuts[k+1]-.004,12);
    for(const a of sides){
      p.box(rim,a*11.72,.36,z-step/2,.016,.016,step-.9,true);
      p.box(iron,a*11.78,.3,z-step/2,.12,.1,step-.7);
      if(i%2){p.box(iron,a*11.76,1.85,z-step/2,.12,1.15,1.5);for(let k=0;k<6;k++)p.box(steel,a*11.69,1.42+k*.17,z-step/2,.05,.05,1.3);}
      else{const [u,v]=[a*11.72,z-step/2];p.add(turned([[0,0],[.42,0],[.42,.05],[.34,.09],[.3,.05],[0,.05]],28).rotateZ(a*PI/2),brass,u+a*.02,2,v);
        p.add(new T.TorusGeometry(.2,.02,8,22).rotateY(PI/2),rust,u-a*.06,2,v);for(let k=0;k<3;k++)p.add(rod(.012,.4,6).rotateX(k*PI/3),rust,u-a*.06,2,v);}
    }
  }
  for(const a of sides){
    [[3.14,.085,steel],[3.36,.06,rust],[3.54,.045,brass],[3.68,.03,steel]].forEach(([y,r,c])=>p.add(rod(r,21.6,10).rotateX(PI/2),c,a*(11.62-r),y,-2.7));
    // Lamp troughs: the light sits deep inside.
    for(let i=0;i<bays;i++){
      const z=8.1-(i+.5)*step,x=a*3.9,y=roof(3.9)-.34;
      over.box(iron,x,y+.06,z,.44,.1,step-.8);for(const c of sides)over.add(block(.05,.2,step-.8,.01).rotateZ(c*.35),hull,x+c*.22,y-.03,z);
      p.box(warm,x,y,z,.13,.02,step-1.1,true);
      for(const c of sides)p.add(rod(.014,.5,6),steel,x,y+.3,z+c*(step/2-.8));
    }
    for(let i=0;i<bays;i++){const z=8.1-i*step;pipe(p,dark,[[a*2.2,5.86,z],[a*2.5,5.5,z-step*.5],[a*2.2,5.86,z-step]],.026);pipe(p,rust,[[a*2.36,5.86,z],[a*2.8,5.62,z-step*.5],[a*2.36,5.86,z-step]],.018);}
  }
  over.add(rod(.36,21.6,20).rotateX(PI/2),iron,0,5.72,-2.7);
  for(let i=0;i<22;i++)over.add(new T.TorusGeometry(.375,i%5?.022:.05,8,24),i%5?hull:brass,0,5.72,7.7-i);
  // ---- window end
  p.box(hull,0,1.35,-13.55,24,1.2,.22);p.add(rod(.17,23.8,14).rotateZ(PI/2),steel,0,2.02,-13.42);p.box(iron,0,1.9,-13.3,23.6,.06,.24);
  p.box(rim,0,1.86,-13.2,22,.014,.014,true);
  for(let i=0;i<16;i++)p.box(i%4?iron:rust,(i-7.5)*1.46,1.35,-13.41,1.3,.74,.05);
  for(const i of [-3,-2,-1,1,2,3]){
    const x=i*3.97,u=i*3.35,h=roof(u);
    p.beam(iron,[x,1.9,-13.47],[u,h,-13.47],.3);p.beam(hull,[x,1.9,-13.3],[u,h,-13.3],.13);
    p.add(turned([[0,0],[.3,0],[.26,.1],[.16,.24],[0,.24]],14),brass,x,2.02,-13.4);
  }
  // ---- wall of the lock
  p.box(iron,0,5.3,doorZ+.1,24,2.5,.3);
  for(let i=0;i<12;i++)p.box(i%3?hull:iron,(i-5.5)*1.98,4.62,doorZ-.08,1.86,.94,.06);
  for(const a of sides){
    p.box(hull,a*7.18,2,8.76,9.64,4,.14);p.box(hull,a*11.98,2,8.5,.1,4,.4);
    for(let i=0;i<5;i++)niche(p,a*(3.36+1.93*i),8.5,(i+(a>0?1:0)+seed)%3);
    // The lane to the ship: its own small vault.
    p.box(hull,a*2.54,2.05,11,.3,4.1,4.9);p.box(iron,a*2.4,.2,11,.1,.4,4.9);p.box(rim,a*2.34,.42,11,.014,.014,4.8,true);
    for(let k=0;k<4;k++){const z=9.1+k*1.36;p.box(iron,a*2.32,2,z,.14,4,.2);p.beam(iron,[a*2.3,3.2,z],[a*1.5,4.02,z],.13);if(k<3){p.box(k%2?rust:hull,a*2.38,1.7,z+.68,.05,1.7,.9);p.box(steel,a*2.36,3,z+.68,.05,.3,.9);}}
    for(const y of [3.36,3.5])p.add(rod(.04,4.8,8).rotateX(PI/2),y>3.4?rust:steel,a*2.3,y,11);
    // Jambs of the lock, painted for the danger.
    p.box(iron,a*2.5,2,doorZ-.02,.34,4.1,.62);
    for(let k=0;k<12;k++)p.add(block(.03,.1,.3,.004).rotateX(.7),k%2?ochre:dark,a*2.325,.4+k*.3,doorZ-.02);
    // Boards for the feet: painted, only the edge lit.
    const freight=freightSide===a,color=freight?gold:ice,z=freight?2.86:.36;
    p.add(new T.TorusGeometry(.7,.035,6,48).rotateX(PI/2).scale(1,.3,1),freight?ochre:steel,a*7.6,.004,z);
    p.add(new T.TorusGeometry(.62,.006,5,48).rotateX(PI/2),color,a*7.6,.012,z,true);
    p.box(color,(a*2.4+a*6.9)/2,.004,z,4.5,.008,.018,true);
    const u=a*7.6,high=roof(7.6)-.1;
    signCase(p,3.4,u,3.05,-1.4,1,high);root.add(sign(freight?stops.cargo:stops.market,color,3.4,u,3.05,-1.4));
    // A hanging lamp over each table.
    for(const c of [-1.35,1.35]){p.add(rod(.012,high-2.6,5),dark,u+c,(high+2.6)/2,-1.2);p.add(turned([[.26,0],[.25,.03],[.12,.17],[.04,.24],[0,.24]],20),brass,u+c,2.36,-1.2);p.add(new T.SphereGeometry(.07,12,8),warm,u+c,2.4,-1.2,true);}
    // The hoist above the siding.
    for(const c of [cartZ-.62,cartZ+.62]){p.box(ochre,a*9.6,4.5,c,4.4,.07,.2);p.box(ochre,a*9.6,4.7,c,4.4,.07,.2);p.box(rust,a*9.6,4.6,c,4.4,.2,.05);}
    p.add(block(.8,.42,1.5,.06),iron,a*7.6,4.86,cartZ);p.add(rod(.2,.8,16).rotateX(PI/2),brass,a*7.6,4.4,cartZ);
    for(const c of [-.09,.09])p.add(rod(.011,.86,5),steel,a*7.6+c,3.86,cartZ);
    p.add(block(.24,.24,.12,.03),ochre,a*7.6,3.36,cartZ);p.add(new T.TorusGeometry(.1,.028,8,18,PI*1.5).rotateZ(PI*.9),steel,a*7.6,3.14,cartZ);
    // Rails of the loader and the painted edge of its lane.
    const r=cartZ+a*.52;p.box(steel,0,.035,r,24,.028,.06);p.box(iron,0,.014,r,24,.028,.02);p.box(iron,0,.004,r,24,.01,.14);
    for(let i=-15;i<=15;i++)p.add(block(.34,.006,.09,.002).rotateY(a*.5),ochre,i*.76,.004,cartZ+a*.74);
    p.box(gold,0,.004,cartZ+a*.86,24,.006,.012,true);
  }
  over.box(iron,0,4.14,11,4.9,.2,4.9);p.box(iron,0,4.2,doorZ,5.4,.3,.6);
  for(let k=0;k<3;k++){over.box(hull,0,4.02,9.78+k*1.36,2.6,.08,.9);p.box(warm,0,3.975,9.78+k*1.36,1.2,.02,.08,true);}
  p.box(iron,0,2.1,13.55,4.9,4.2,.2);p.box(hull,0,1.9,13.42,3.2,3.6,.1);p.box(steel,0,1.9,13.38,.06,3.5,.08);
  for(const a of sides){p.box(ochre,a*.9,1.15,13.35,1.2,.12,.06);p.box(iron,a*.9,2.6,13.35,1.1,1.1,.05);}
  // ---- what stands on the deck
  for(const b of deckObjects){
    const y=deckElevation(b.z),near=signOf(b.x)===freightSide;
    if(b.kind==='counter'||b.kind==='console')counter(p,root,b,y,b.kind==='console'?rim:near?gold:ice,b.kind==='console');
    else if(b.kind==='bench')bench(p,b,y);
    else if(b.kind==='column')column(p,b,y,rim);
    else shelves(p,b,seed+Math.round(b.x*3+b.z));
  }
  signCase(p,2.6,0,4.62,8.34,-1);signCase(p,2.7,0,3.55,8.3,-1);signCase(p,2.4,0,1.28,-11.52,1);
  const finish={roughness:.55,metalness:.3},floor=p.build('quai',finish);
  // The roof keeps no light out: the lamps hang under it.
  floor.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=o.receiveShadow=o.material instanceof T.MeshStandardMaterial;});
  root.add(floor,over.build('voute',finish),sign(stops.home,ice,2.6,0,4.62,8.33,true),sign(name,rim,2.7,0,3.55,8.29,true),
    sign(stops.home,ice,2.2,0,2.95,13.3,true),sign(stops.scope,rim,2.4,0,1.28,-11.51));
  return root;
}

/** One leaf of the lock; `a` tells the side it slides to. */
export function shutter(a:number){
  const p=new Panels();
  p.add(block(2.36,4,.24,.03),hull,a*1.18,2,0);
  for(const side of sides){
    const z=side*.14;
    for(const y of [.3,3.7])p.box(iron,a*1.18,y,z,2.3,.42,.08);
    for(const x of [.34,2.16])p.box(iron,a*x,2,z,.24,3.9,.08);
    p.box(rust,a*1.24,1.05,z,1.5,.7,.04);p.box(steel,a*1.24,2.98,z,1.5,.62,.04);
    for(let i=0;i<8;i++)p.add(block(.1,.44,.03,.006).rotateZ(-a*.5),i%2?dark:ochre,a*(.62+i*.18),.62,z+side*.03);
    p.add(new T.TorusGeometry(1.02,.09,10,28,PI).rotateZ(-a*PI/2),steel,0,1.92,z+side*.02);
    p.add(new T.TorusGeometry(.8,.045,8,28,PI).rotateZ(-a*PI/2),brass,0,1.92,z+side*.05);
    p.add(new T.TorusGeometry(.42,.06,8,20,PI).rotateZ(-a*PI/2),iron,0,1.92,z+side*.06);
    for(let i=0;i<5;i++){const b=(i/4-.5)*PI*.84,c=cos(b),s=sin(b);p.beam(iron,[a*c*.44,1.92+s*.44,z+side*.05],[a*c*.98,1.92+s*.98,z+side*.05],.09);p.add(rod(.045,.07,8).rotateX(PI/2),brass,a*c*1.02,1.92+s*1.02,z+side*.09);}
    for(const y of [1.5,2.4])p.add(rod(.045,1,10).rotateZ(PI/2),steel,a*1.66,y,z+side*.05);
    for(let i=0;i<7;i++)p.add(rod(.026,.05,6).rotateX(PI/2),steel,a*2.16,.5+i*.5,z+side*.05);
    p.box(ice,a*.02,2,z,.012,3.7,.012,true);
  }
  p.box(dark,a*.02,2,0,.04,3.96,.26);
  return p.build('sas',{roughness:.5});
}

/** The rail loader: frame, four wheels, buffers and its own lamps. */
export function loader(){
  const p=new Panels();
  p.add(block(2.02,.16,1.08,.03),iron,0,.32,0);
  for(let i=0;i<9;i++)p.box(i%4?hull:steel,(i-4)*.23,.42,0,.19,.05,1.12);
  for(const side of sides){
    p.box(ochre,0,.33,side*.56,2.06,.12,.05);
    for(const x of [-.66,.66]){p.add(turned([[0,-.05],[.17,-.05],[.17,-.02],[.145,-.02],[.145,.05],[.05,.05],[.04,.07],[0,.07]],20).rotateX(side*PI/2),steel,x,.17,side*.52);}
    p.add(rod(.035,.2,8).rotateZ(PI/2),steel,side*1.08,.32,.3);p.add(rod(.035,.2,8).rotateZ(PI/2),steel,side*1.08,.32,-.3);
    for(const z of [-.3,.3])p.add(rod(.09,.03,14).rotateZ(PI/2),iron,side*1.18,.32,z);
    for(const z of [-.48,.48]){p.box(iron,side*.96,.86,z,.07,.86,.07);}
    p.add(rod(.03,.98,8).rotateX(PI/2),brass,side*.96,1.28,0);p.add(rod(.02,.98,8).rotateX(PI/2),steel,side*.96,.9,0);
    p.add(new T.SphereGeometry(.05,12,8),gold,side*1.02,.47,.4,true);p.add(new T.SphereGeometry(.05,12,8),gold,side*1.02,.47,-.4,true);
  }
  return p.build('navette',{roughness:.5});
}
/** Straps and lid of the crate that a loader carries. */
export function straps(){
  const p=new Panels();
  for(const x of [-.52,.52]){p.box(hide,x,0,0,.1,.82,1.07);p.box(brass,x,.1,.54,.14,.1,.03);p.box(brass,x,.1,-.54,.14,.1,.03);}
  for(const a of sides)for(const b of sides){p.box(iron,a*.77,0,b*.49,.1,.84,.1);p.box(iron,0,a*.38,b*.5,1.56,.07,.07);}
  return p.build('sangles');
}
