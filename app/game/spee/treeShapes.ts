import * as T from 'three';

/** Trees of the Earth, grown once in code: a skeleton of boughs, then leaves around its tips. True sizes in metres. */
export const treeKinds=['oak','pine','jungle','acacia','palm','eucalypt','birch','mangrove','baobab','saguaro','redwood','cypress'] as const;
export type TreeKind=typeof treeKinds[number];
type Bough={at:T.Vector3[];r:number[]};
type Tuft={at:T.Vector3;out:T.Vector3;wide:number;flat:number};
type Grown={boughs:Bough[];tufts:Tuft[];crown:T.Vector3;span:number;bark:number;leaf:number;blade:number};

const up=new T.Vector3(0,1,0);
function dice(seed:number){let s=seed*7919%2147483646+1;return()=>(s=s*48271%2147483647)/2147483647;}

function grow(kind:TreeKind,seed:number):Grown{
  const r=dice(seed+treeKinds.indexOf(kind)*31+3),boughs:Bough[]=[],tufts:Tuft[]=[],v=(x:number,y:number,z:number)=>new T.Vector3(x,y,z);
  /** One bough: it bends towards `pull`, thins out, then forks. */
  const fork=(from:T.Vector3,way:T.Vector3,long:number,thick:number,depth:number,o:{pull:number;split:number;spread:number;tuft:number;flat:number;ratio:number})=>{
    const at=[from.clone()],radii=[thick],p=from.clone(),d=way.clone(),n=depth>1?4:3;
    for(let i=1;i<=n;i++){
      d.addScaledVector(up,o.pull/n).add(v(r()-.5,(r()-.5)*.6,r()-.5).multiplyScalar(.34)).normalize();
      p.addScaledVector(d,long/n);at.push(p.clone());radii.push(thick*(1-.42*i/n));
    }
    boughs.push({at,r:radii});
    if(depth<=0){tufts.push({at:p.clone(),out:d.clone(),wide:o.tuft*(.75+.5*r()),flat:o.flat});return;}
    const turn=r()*6.28,side=v(1,0,0).cross(d).normalize();if(side.lengthSq()<.1)side.set(0,0,1);
    for(let i=0;i<o.split;i++){
      const lean=side.clone().applyAxisAngle(d,turn+i*2.4),t=i?.55+.45*r():1,k=Math.min(n,Math.max(1,Math.round(t*n)));
      fork(at[k],d.clone().addScaledVector(lean,o.spread*(.7+.6*r())).normalize(),long*o.ratio*(.8+.4*r()),radii[k]*.72,depth-1,o);
    }
    if(depth===1)tufts.push({at:at[2].clone(),out:d.clone(),wide:o.tuft*.7,flat:o.flat});
  };
  if(kind==='eucalypt'||kind==='birch'){
    // A tall, open crown of hanging leaves, growing from a peeling pale shaft.
    const gum=kind==='eucalypt',h=gum?10.4+3*r():6.7+1.6*r();
    const bend=(r()-.5)*(gum?2.45:.8),top=v(bend,h,bend*.48),w=gum?.36:.183;
    boughs.push({at:[v(0,-.55,0),v(0,.35,0),v(bend*.12,h*.31,.11),
      v(-.08,h*.53,bend*.17),v(bend*.46,h*.76,bend*.34),top],r:[w*1.6,w*1.1,w*.89,w*.72,w*.54,w*.41]});
    for(let i=0;i<6;i++){
      const a=i*2.39+r()*.7,at=boughs[0].at[i>3?5:i>0?4:3];
      const lift=i===5?1.84:.56+r()*.85;
      fork(at,v(Math.cos(a),lift,Math.sin(a)).normalize(),(gum?3.23:2.06)*(1+r()*.29),w*.42,2,
        {pull:gum?.29:.54,split:3,spread:gum?.92:.6,tuft:gum?1.16:.97,flat:gum?.97:.82,ratio:.66});
    }
    return {boughs,tufts,crown:v(0,h+.5,0),span:gum?7:4.7,bark:gum?0xab9277:0xd9cdae,leaf:gum?0x687d4d:0x7d9135,blade:gum?.38:.212};
  }
  if(kind==='mangrove'||kind==='baobab'){
    const stilt=kind==='mangrove',h=stilt?2.79+.75*r():6.3+1.32*r();
    const top=v(.18,h,-.11),w=stilt?.224:1.26;
    boughs.push({at:[v(0,-.48,0),v(0,.26,0),v(.08,h*.43,0),v(-.08,h*.79,-.08),top],
      r:[w*1.34,w*1.18,w*1.03,w*.89,w*.68]});
    if(stilt){
      // Prop roots curve outward before penetrating the saturated bank.
      for(let i=0;i<8;i++){
        const a=i*2.399963,c=Math.cos(a),s=Math.sin(a),l=1+r()*.74;
        boughs.push({at:[v(.04,1.52+r()*.72,0),v(.45*c,1.48,.45*s),v(.8*l*c,.94,.8*l*s),
          v(l*c,.4,l*s),v(l*c,-.39,l*s)],r:[.116,.104,.094,.084,.05]});
      }
    }
    for(let i=0;i<6;i++){
      const a=i*2.399963+r()*.38,lift=i===5?2.03:.78+.65*r();
      fork(top.clone().setY(h*(1-.097*(i%3))),v(Math.cos(a),lift,Math.sin(a)).normalize(),
        (stilt?1.56:3.34)*(.84+r()*.38),stilt?.119:.258,2,
        {pull:stilt?.36:.65,split:3,spread:stilt?.83:1.14,tuft:stilt?.98:1.37,flat:stilt?.68:.55,ratio:.64});
    }
    return {boughs,tufts,crown:v(0,h*1.31,0),span:stilt?4:8,bark:stilt?0x574332:0x89715c,leaf:stilt?0x3e6e2d:0x73822e,blade:stilt?.245:.232};
  }
  if(kind==='saguaro'){
    const h=7.8+3*r();
    // Upturned arms with closed tips. No leaf cards on a columnar cactus.
    boughs.push({at:[v(0,-.46,0),v(0,1.1,0),v(.035,h*.61,0),v(.073,h-.26,0),v(.073,h-.08,0),v(.073,h,0)],
      r:[.36,.326,.298,.25,.183,.002]});
    for(let i=0;i<3;i++){
      const a=i*2.77+.36*r(),x=Math.cos(a),z=Math.sin(a),y=2+i*.85+.6*r(),l=.88+r()*.47,u=y+1.5+2*r();
      boughs.push({at:[v(0,y,0),v(x*l*.7,y+.14,z*l*.7),v(x*l*.95,y+.48,z*l*.95),
        v(x*l,y+1,z*l),v(x*l,u-.16,z*l),v(x*l,u, z*l)],r:[.27,.231,.22,.21,.17,.002]});
    }
    return {boughs,tufts,crown:v(0,h*.56,0),span:h*.58,bark:0x60824b,leaf:0x748842,blade:0};
  }
  if(kind==='redwood'||kind==='cypress'){
    const giant=kind==='redwood',h=giant?46+14*r():12+4*r(),w=giant?1.16:.42;
    const a=giant?.3:.18;
    boughs.push({at:[v(0,-.67,0),v(0,.55,0),v(.08,2.4,.03),v(-a,h*.46,0),
      v(a,h*.8,.08),v(0,h,0)],r:[w*1.72,w*1.17,w*.85,w*.62,w*.33,.018]});
    if(!giant)for(let i=0;i<7;i++){
      const a=i*2.399963,x=Math.cos(a),z=Math.sin(a);
      boughs.push({at:[v(x*.94,-.32,z*.94),v(x*.56,.45,z*.56),v(x*.24,1.71,z*.24)],r:[.136,.174,.058]});
    }
    for(let i=0;i<12;i++){
      const t=i/12,y=h*((giant?.35:.49)+(giant?.62:.5)*t),l=(1.03-t)**(giant?.52:.32)*(giant?6.24:3.05);
      for(let j=0;j<4;j++){
        const a=i*1.85+1.571*j+.4*r(),x=Math.cos(a),z=Math.sin(a),size=l*(.84+.3*r()),rise=giant?size*.15:.56;
        boughs.push({at:[v(0,y,0),v(x*size*.61,y+rise*.74,z*size*.61),v(x*size,y+rise,z*size)],r:[giant?.113:.078,.045,.009]});
        for(const k of [.52,.97])tufts.push({at:v(x*size*k,y+rise*k,z*size*k),out:v(x,.11,z),wide:(giant?1.52:.92)*(1.2-.48*t),flat:giant?1.48:.84});
      }
    }
    return {boughs,tufts,crown:v(0,h*.7,0),span:h*.45,bark:giant?0x734834:0x6a5843,leaf:giant?0x355738:0x587737,blade:giant?.62:.273};
  }
  if(kind==='oak'){
    const top=v((r()-.5)*.5,3.1+r(),(r()-.5)*.5);
    boughs.push({at:[v(0,-.4,0),v(0,.15,0),v(top.x*.3,1.2,top.z*.4),top],r:[.62,.44,.34,.3]});
    for(let i=0;i<5;i++){const a=i*2.4+r(),e=i===4?1.6:.55+.35*r();fork(top.clone().setY(top.y-(i%3)*.42),v(Math.cos(a),e,Math.sin(a)).normalize(),2.7+r(),.19,2,{pull:.25,split:3,spread:.8,tuft:1.15,flat:.72,ratio:.62});}
    return {boughs,tufts,crown:v(0,6.2,0),span:5.4,bark:0x5d4f3f,leaf:0x55702c,blade:.27};
  }
  if(kind==='jungle'){
    const h=15+3*r(),top=v((r()-.5)*1.4,h,(r()-.5)*1.4);
    boughs.push({at:[v(0,-.5,0),v(0,1.5,0),v(top.x*.4,h*.5,top.z*.3),top],r:[.75,.52,.42,.33]});
    // Buttresses hold the shallow roots.
    for(let i=0;i<5;i++){const a=i*1.257+r()*.4,c=Math.cos(a),s=Math.sin(a);boughs.push({at:[v(c*1.9,-.35,s*1.9),v(c*1.05,.35,s*1.05),v(c*.42,2.4+r(),s*.42)],r:[.12,.2,.1]});}
    for(let i=0;i<6;i++){const a=i*2.4+r();fork(top.clone().setY(h-(i%3)*1.1),v(Math.cos(a),.62+.3*r(),Math.sin(a)).normalize(),4+1.4*r(),.21,2,{pull:.1,split:3,spread:.85,tuft:1.6,flat:.5,ratio:.6});}
    return {boughs,tufts,crown:v(0,h+1.4,0),span:8,bark:0x74695a,leaf:0x3c632a,blade:.32};
  }
  if(kind==='acacia'){
    const top=v((r()-.5)*.8,1.9+.5*r(),(r()-.5)*.8);
    boughs.push({at:[v(0,-.3,0),v(0,.2,0),top],r:[.33,.23,.18]});
    for(let i=0;i<4;i++){const a=i*1.57+r();fork(top,v(Math.cos(a),.85+.3*r(),Math.sin(a)).normalize(),2+.5*r(),.11,2,{pull:-.16,split:3,spread:.75,tuft:1.15,flat:.24,ratio:.66});}
    return {boughs,tufts,crown:v(0,3.4,0),span:5,bark:0x6a5641,leaf:0x74803a,blade:.13};
  }
  if(kind==='pine'){
    const h=13+3*r();
    boughs.push({at:[v(0,-.4,0),v(0,.2,0),v((r()-.5)*.2,h*.5,0),v(0,h,0)],r:[.42,.29,.18,.02]});
    for(let y=1.9+r();y<h-.5;y+=.62+.1*r()){
      const k=1-y/h,long=.5+3.5*k**.8,turn=r()*6.28;
      for(let i=0;i<5;i++){
        const a=turn+i*1.257+r()*.4,c=Math.cos(a),s=Math.sin(a),l=long*(.75+.4*r()),droop=.1+.42*k;
        const at=[v(0,y,0),v(c*l*.5,y+.05*l,s*l*.5),v(c*l,y-droop*l*.5,s*l)];
        boughs.push({at,r:[.05*k+.02,.03*k+.012,.008]});
        for(let q=0;q<3;q++){const t=.38+.3*q;tufts.push({at:v(c*l*t,y+(t<.5?.05*l:-droop*l*(t-.5)*.9),s*l*t),out:v(c,-.12,s).normalize(),wide:.3+.17*l*(1.25-t),flat:.42});}
      }
    }
    tufts.push({at:v(0,h-.2,0),out:up.clone(),wide:.3,flat:1.6});
    return {boughs,tufts,crown:v(0,h*.42,0),span:h*.55,bark:0x5f4636,leaf:0x33502c,blade:.24};
  }
  const h=6.5+2*r(),lean=.9+r(),at:T.Vector3[]=[],radii:number[]=[];
  for(let i=0;i<=6;i++){const t=i/6;at.push(v(lean*t*t,h*t-.3*(1-t),0));radii.push(.25-.1*t+(i?0:.1));}
  boughs.push({at,r:radii});
  for(let i=0;i<19;i++){
    const a=i*2.4,e=1.05-.085*i+.12*r(),from=at[6].clone(),tip:T.Vector3[]=[from],c=Math.cos(a),s=Math.sin(a),long=2.6+.5*r();
    for(let k=1;k<=5;k++){const t=k/5;tip.push(v(from.x+c*long*t*(1-.13*Math.max(0,-e)),from.y+long*(e*t-1.05*t*t),from.z+s*long*t));}
    boughs.push({at:tip,r:[.035,.028,.022,.016,.01,.004]});
    for(let k=1;k<=5;k++)tufts.push({at:tip[k],out:tip[k].clone().sub(tip[k-1]).normalize(),wide:.62*(1.15-.16*k),flat:-1});
  }
  return {boughs,tufts,crown:at[6].clone(),span:2.6,bark:0x7b6a53,leaf:0x5d7a33,blade:.5};
}

const grown=new Map<string,Grown>();
/** `level` 0 stands before the hunter, 1 a stone's throw away, 2 on the horizon. The same skeleton serves all three. */
export function treeGeometry(kind:TreeKind,seed:number,level:0|1|2):T.BufferGeometry{
  const key=kind+seed,g=grown.get(key)??grow(kind,seed);grown.set(key,g);
  const r=dice(seed*5+level+11),position:number[]=[],normal:number[]=[],color:number[]=[],life:number[]=[],card:number[]=[],index:number[]=[];
  // A blade is a whole twig: the shader cuts its leaves out of the card.
  const teeth=kind==='palm'?0:[kind==='pine'?9:3,kind==='pine'?9:4,kind==='pine'?7:4][level];
  const put=(p:T.Vector3,n:T.Vector3,c:T.Color,k:number,leaf:number,u=0,w=0)=>{card.push(u,w,leaf?teeth:0);position.push(p.x,p.y,p.z);normal.push(n.x,n.y,n.z);color.push(c.r*k,c.g*k,c.b*k);life.push(leaf,Math.min(1,Math.max(0,p.y/9))*(leaf?1:.55));return position.length/3-1;};
  const bark=new T.Color(g.bark),leaf=new T.Color(g.leaf),x=new T.Vector3(),y=new T.Vector3(),d=new T.Vector3(),p=new T.Vector3(),n=new T.Vector3();
  const least=[.006,.04,.15][level];
  for(const b of g.boughs){
    if(b.r[0]<least)continue;
    const sides=kind==='saguaro'?[28,12,4][level]:b.r[0]>.15?[10,5,3][level]:[5,3,3][level],rows:number[]=[];
    b.at.forEach((q,i)=>{
      d.copy(b.at[Math.min(i+1,b.at.length-1)]).sub(b.at[Math.max(0,i-1)]).normalize();
      x.set(1,0,0);if(Math.abs(d.x)>.8)x.set(0,0,1);x.cross(d).normalize();y.crossVectors(d,x);
      for(let k=0;k<=sides;k++){
        const a=k/sides*6.2832,rough=b.r[0]>.25?1+.09*Math.sin(a*5+i*1.7):1;n.copy(x).multiplyScalar(Math.cos(a)).addScaledVector(y,Math.sin(a));
        const at=put(p.copy(q).addScaledVector(n,b.r[i]*rough),n,bark,.72+.3*Math.min(1,q.y/3),0);if(!k)rows.push(at);
      }
    });
    for(let i=0;i<rows.length-1;i++)for(let k=0;k<sides;k++){const a=rows[i]+k,c=rows[i+1]+k;index.push(a,a+1,c,a+1,c+1,c);}
  }
  const out=new T.Vector3(),way=new T.Vector3(),side=new T.Vector3(),q=new T.Vector3();
  const blade=(at:T.Vector3,to:T.Vector3,long:number,wide:number,tone:number)=>{
    side.crossVectors(to,out);if(side.lengthSq()<.01)side.set(1,0,0);side.normalize().multiplyScalar(wide);
    // The shade follows the crown as a whole, so that thousands of leaves read as one volume.
    n.copy(at).sub(g.crown).divideScalar(g.span);const deep=Math.min(1,n.length());n.normalize().addScaledVector(up,.35).addScaledVector(to,.25).normalize();
    const k=tone*(.42+.58*deep)*(.82+.25*Math.max(0,n.y));
    const a=put(q.copy(at),n,leaf,k*.72,1),b=put(q.copy(at).addScaledVector(to,long*.45).add(side),n,leaf,k,1,.45,1),c=put(q.copy(at).addScaledVector(to,long),n,leaf,k*1.12,1,1,0),e=put(q.copy(at).addScaledVector(to,long*.45).sub(side),n,leaf,k*.93,1,.45,-1);
    index.push(a,b,c,a,c,e);
  };
  if(kind==='palm'){
    for(let i=0;i<g.tufts.length;i++){
      const t=g.tufts[i],many=[7,4,1][level];
      for(let k=0;k<many;k++)for(const s of [-1,1]){
        out.set(0,1,0);side.crossVectors(t.out,up).normalize();
        way.copy(side).multiplyScalar(s).addScaledVector(t.out,.55).addScaledVector(up,-.35).normalize();
        blade(p.copy(t.at).addScaledVector(t.out,-k/many*.55),way.clone(),t.wide,[.03,.055,.2][level],.8+.4*r());
      }
    }
  }else{
    const pine=kind==='pine',share=g.tufts.length,each=Math.ceil([pine?3400:5200,pine?620:640,pine?90:100][level]/share);
    const grow_=[1,2.7,6.2][level]*(kind==='acacia'&&level?1.2:1);
    const step=level===2&&share>100?Math.ceil(share/100):1;
    for(let i=0;i<share;i+=step){
      const t=g.tufts[i];
      for(let k=0;k<each;k++){
        out.set(r()*2-1,r()*2-1,r()*2-1).normalize();
        const far=t.wide*Math.cbrt(r());
        p.copy(t.at).add(x.copy(out).multiplyScalar(far).multiply(y.set(1,t.flat,1)));
        way.copy(out).multiplyScalar(.7).addScaledVector(t.out,pine?1.3:.6).addScaledVector(d.set(r()-.5,r()-.7,r()-.5),1).normalize();
        out.set(r()-.5,r()+.2,r()-.5).normalize();
        if(kind==='eucalypt')way.addScaledVector(up,-1.23).normalize();
        const long=g.blade*grow_*(.7+.6*r());blade(p.clone(),way.clone(),long,long*(kind==='eucalypt'?[.22,.39,.45]:pine?[.26,.34,.34]:[.44,.52,.52])[level],.72+.56*r());
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(position,3));geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(color,3));geo.setAttribute('life',new T.Float32BufferAttribute(life,2));geo.setAttribute('card',new T.Float32BufferAttribute(card,3));geo.setIndex(index);
  return geo;
}
