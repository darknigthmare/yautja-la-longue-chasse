import * as T from 'three';
import {Panels,block} from './Panels';
import {seedOf} from './starCatalog';

const plate=[0x666d73,0x596066,0x71777b,0x4e555b,0x5f666b],trim=0x8a653c,dark=0x24282c,iron=0x3b4147,ivory=0xaaa38f;
const loads=[0x7d4a2b,0x4a5a4c,0x8b6b35,0x46525f,0x6b6a62],warm=0xffd6a0,cool=0xbfe6ff,ice=0x68f9fc;
const {PI,cos,sin,abs}=Math;
type XYZ=[number,number,number];

/** An axial berth, a turning inhabited ring, six freight booms and their solar wings. All sizes in metres.
 * Hull plates are single faces with their own tint: at this size it is the plating that gives the scale. */
export function portModel(id:string){
  const n=seedOf(id),b=new Panels(),drum=new Panels(),rim=[0x57f9eb,0xe29d55,0x829aff][n%3];
  let r=n%2147483646+1;const roll=()=>(r=(r*16807)%2147483647)/2147483647;
  // One mesh of plates around the axis, joints left dark between them.
  const skin=(p:Panels,rows:[z:number,r:number][],count:number,tint=plate)=>{
    const place:number[]=[],colour:number[]=[],c=new T.Color();
    for(let i=1;i<rows.length;i++){
      const [z0,r0]=rows[i-1],[z1,r1]=rows[i],parts=Math.max(1,Math.round(Math.hypot(z1-z0,r1-r0)/9));
      for(let k=0;k<parts;k++)for(let j=0;j<count;j++){
        const u=k/parts+.02,v=(k+1)/parts-.02,a=(j+.02+(k%2)*.5)*2*PI/count,d=(j+.98+(k%2)*.5)*2*PI/count,lift=roll()<.12?.9:0;
        const at=(t:number,q:number):XYZ=>{const e=r0+(r1-r0)*t+lift;return [e*cos(q),e*sin(q),z0+(z1-z0)*t];};
        const A=at(u,a),B=at(u,d),C=at(v,d),D=at(v,a);
        place.push(...A,...B,...C,...A,...C,...D);
        c.set(tint[Math.floor(roll()*tint.length)]).multiplyScalar(.82+.3*roll());for(let q=0;q<6;q++)colour.push(c.r,c.g,c.b);
      }
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(place,3));g.setAttribute('color',new T.Float32BufferAttribute(colour,3));
    g.computeVertexNormals();p.add(g,0,0,0,0);
    const under=new T.LatheGeometry(rows.map(([z,e])=>new T.Vector2(Math.max(.01,e-.8),z)),count);under.rotateX(PI/2);p.add(under,dark,0,0,0);
  };
  const windows=(p:Panels,a:number,e:number,z:number,out:number,w=1.5,h=.9)=>{
    if(roll()<.36)return;
    const g=new T.BoxGeometry(out?.5:w,w,out?h:.5);g.rotateZ(a);p.add(g,roll()<.7?warm:cool,cos(a)*e,sin(a)*e,z,true);
  };
  const truss=(p:Panels,from:XYZ,to:XYZ,wide:number,thick:number,bays:number,tint=iron)=>{
    const A=new T.Vector3(...from),B=new T.Vector3(...to),way=B.clone().sub(A).normalize(),u=new T.Vector3(0,0,1).cross(way);
    if(u.length()<.1)u.set(1,0,0);u.normalize();const v=way.clone().cross(u);
    const node=(i:number,k:number):XYZ=>{const c=A.clone().lerp(B,i/bays);c.addScaledVector(u,(k===1||k===2?1:-1)*wide/2).addScaledVector(v,(k>1?1:-1)*wide/2);return [c.x,c.y,c.z];};
    for(let k=0;k<4;k++){p.beam(tint,node(0,k),node(bays,k),thick);for(let i=0;i<bays;i++){p.beam(tint,node(i,k),node(i+1,(k+1)%4),thick*.55);p.beam(tint,node(i,k),node(i,(k+1)%4),thick*.55);}}
  };
  const dish=(x:number,y:number,z:number,size:number,turn:number)=>{
    const g=new T.LatheGeometry([[0,0],[.3,.03],[.62,.14],[.88,.3],[1,.42],[.96,.42],[.6,.18],[0,.06]].map(([q,h])=>new T.Vector2(q*size,h*size)),24);
    const tip=new T.CylinderGeometry(.02*size,.05*size,.62*size,6);tip.translate(0,.32*size,0);
    for(const q of [g,tip]){q.rotateX(.7);q.rotateZ(turn);p2(q,x,y,z);}
  };
  const p2=(g:T.BufferGeometry,x:number,y:number,z:number)=>b.add(g,ivory,x,y,z);
  // ---- the still axis
  skin(b,[[-134,12],[-128,25],[-101,29],[-97,58],[-91,64],[-68,65],[-62,58],[-58,43],[52,41],[57,52],[84,55],[90,50],[112,47],[120,42],[134,31],[134.5,24]],56);
  for(const [z,e,t] of [[-97,60,3],[-79.5,66,1.6],[-62,60,3],[57,54,2.6],[88,54,2.6],[120,43.5,2],[134,29,2.6]])b.add(new T.TorusGeometry(e,t,8,64),t>2.2?iron:trim,0,0,z);
  for(let i=0;i<40;i++){
    const a=i*PI/20;
    for(const [z,e] of [[-86,65.4],[-73,65.7],[64,53.8],[70,54.2],[76,54.7],[100,49.4],[104,49]])windows(b,a+roll()*.03,e,z,1);
    if(i%5===0){b.beam(iron,[cos(a)*43,sin(a)*43,-56],[cos(a)*42,sin(a)*42,50],2.6);b.add(block(9,6,13,1.2).rotateZ(a),plate[i%4],cos(a)*45,sin(a)*45,-30+(i%3)*24);}
  }
  for(let i=0;i<10;i++){const a=i*PI/5+.3,q=new T.CapsuleGeometry(6.5,20,6,14);q.rotateX(PI/2);b.add(q,i%3?ivory:loads[0],cos(a)*50,sin(a)*50,34-(i%2)*4);b.add(new T.TorusGeometry(6.7,.7,6,16),iron,cos(a)*50,sin(a)*50,30);b.add(new T.TorusGeometry(6.7,.7,6,16),iron,cos(a)*50,sin(a)*50,42);}
  // The mouth of the berth: guide lamps in the depth, not a glowing wheel.
  const throat=new T.CylinderGeometry(24,18,26,40,1,true);throat.rotateX(PI/2);throat.scale(-1,1,1);b.add(throat,dark,0,0,121);
  b.add(new T.CircleGeometry(19,40),iron,0,0,108.4);b.add(new T.TorusGeometry(15.4,1.1,8,40),trim,0,0,109);b.add(new T.TorusGeometry(5,.9,8,24),plate[2],0,0,110);
  for(let i=0;i<8;i++){const a=i*PI/4,g=block(9.6,5.4,1,.3);g.rotateZ(a);b.add(g,plate[i%5],cos(a)*9.8,sin(a)*9.8,109);b.beam(iron,[cos(a)*5,sin(a)*5,110],[cos(a+.5)*15,sin(a+.5)*15,110],.7);}
  for(let k=0;k<4;k++)b.add(new T.TorusGeometry(19.2+k*1.35,.55,6,40),k%2?trim:iron,0,0,111+k*6);
  for(let i=0;i<24;i++){const a=i*PI/12;for(let k=0;k<3;k++)b.add(new T.BoxGeometry(1.1,1.1,.6),k===2?rim:warm,cos(a)*(23.4-k*1.7),sin(a)*(23.4-k*1.7),131-k*8,true);if(i%4===0){b.beam(iron,[cos(a)*30,sin(a)*30,130],[cos(a)*39,sin(a)*39,156],2.2);b.add(new T.SphereGeometry(1.2,10,8),i%8?warm:rim,cos(a)*39,sin(a)*39,157,true);}}
  for(let i=0;i<5;i++){const a=i*1.9+n%7;dish(cos(a)*58,sin(a)*58,-108-(i%2)*9,9+5*(i%3),a);b.beam(iron,[cos(a)*30,sin(a)*30,-108],[cos(a)*58,sin(a)*58,-108-(i%2)*9],1.6);}
  b.beam(iron,[0,0,-130],[0,0,-196],2.4);for(let i=0;i<5;i++)b.beam(iron,[-12+i*2,0,-150-i*10],[12-i*2,0,-150-i*10],.8);b.add(new T.SphereGeometry(1.4,10,8),0xff5a3c,0,0,-197,true);
  // ---- booms: trusses, stacked containers, cranes and wings
  for(let i=0;i<6;i++){
    const a=i*PI/3,x=cos(a),y=sin(a),at=(e:number,s:number,z:number):XYZ=>[x*e-y*s,y*e+x*s,z];
    truss(b,at(58,0,-78),at(232,0,-78),13,1.7,15);
    b.add(rodX(.9,170),trim,...at(145,0,-70));b.add(rodX(.6,170),ivory,...at(145,3,-70));
    function rodX(e:number,l:number){const g=new T.CylinderGeometry(e,e,l,8);g.rotateZ(a+PI/2);return g;}
    for(const side of [-1,1])for(let j=0;j<9;j++)for(let k=0;k<3;k++){
      if(roll()<.22)continue;
      const c=at(88+j*13.2,side*(12+(k===2?0:0)),-86+k*7.4),g=block(12.2,6.2,6.6,.35);g.rotateZ(a);b.add(g,loads[Math.floor(roll()*5)],...c);
      for(const e of [-4,-2,0,2,4]){const rib=new T.BoxGeometry(.35,6.5,6.1);rib.translate(e,0,0);rib.rotateZ(a);b.add(rib,iron,...c);}
    }
    for(const e of [104,150,196]){const g=block(4,34,3,.4);g.rotateZ(a);b.add(g,trim,...at(e,0,-61.5));for(const s of [-1,1]){b.beam(trim,at(e,s*16.5,-61),at(e,s*16.5,-88),2);b.add(new T.SphereGeometry(.9,8,6),warm,...at(e,s*16.5,-59),true);}}
    // Control block at the end, then two wings.
    const head=block(24,22,28,2.4);head.rotateZ(a);b.add(head,plate[i%5],...at(243,0,-78));const cap=block(15,15,10,1.6);cap.rotateZ(a);b.add(cap,ivory,...at(243,0,-60));
    for(let k=0;k<4;k++)for(const s of [-1,1])for(const z of [-86,-80,-74]){if(roll()<.3)continue;const g=new T.BoxGeometry(2.2,.6,1);g.rotateZ(a);b.add(g,roll()<.7?warm:cool,...at(235+k*5,s*11.1,z),true);}
    for(const s of [-1,1]){
      b.beam(iron,at(252,s*8,-78),at(262,s*17,-78),2);b.beam(iron,at(262,s*17,-78),at(300,s*17,-78),1.6);
      for(let k=0;k<4;k++){
        const g=block(8.6,19,.5,.1);g.rotateZ(a);b.add(g,0x16243a,...at(266.5+k*9.3,s*17,-77));
        for(const q of [-4.4,4.4]){const f=new T.BoxGeometry(.4,19.4,.8);f.translate(q,0,0);f.rotateZ(a);b.add(f,ivory,...at(266.5+k*9.3,s*17,-77));}
        for(let q=-2;q<3;q++){const f=new T.BoxGeometry(8.6,.16,.62);f.translate(0,q*3.8,0);f.rotateZ(a);b.add(f,0x55606c,...at(266.5+k*9.3,s*17,-77));}
      }
    }
  }
  // ---- the turning ring: a flattened tube of plates with its rows of ports
  const N=108,R=179,shape:[number,number][]=[[-17,-9],[-13,-20],[-4,-24],[6,-24],[13,-19],[16,-9],[16,9],[13,19],[6,24],[-4,24],[-13,20],[-17,9]];
  const place:number[]=[],colour:number[]=[],c=new T.Color();
  for(let j=0;j<N;j++)for(let k=0;k<shape.length;k++){
    const [u0,z0]=shape[k],[u1,z1]=shape[(k+1)%shape.length],a=(j+.02)*2*PI/N,d=(j+.98)*2*PI/N,l=roll()<.1?.7:0,flat=abs(z1-z0)>15;
    const at=(q:number,u:number,z:number):XYZ=>[(R+u*(1+l*.05))*cos(q),(R+u*(1+l*.05))*sin(q),z*(1+l*.02)],A=at(a,u0,z0),B=at(d,u0,z0),C=at(d,u1,z1),D=at(a,u1,z1);
    place.push(...A,...B,...C,...A,...C,...D);
    c.set(flat&&k===5&&j%9>6?trim:plate[Math.floor(roll()*5)]).multiplyScalar(.8+.32*roll());for(let q=0;q<6;q++)colour.push(c.r,c.g,c.b);
  }
  const ring=new T.BufferGeometry();ring.setAttribute('position',new T.Float32BufferAttribute(place,3));ring.setAttribute('color',new T.Float32BufferAttribute(colour,3));ring.computeVertexNormals();drum.add(ring,0,0,0,0);
  drum.add(new T.TorusGeometry(R,15.4,10,N).scale(1,1,1.3),dark,0,0,0);
  for(const [e,z,t,q] of [[197,0,1.6,trim],[196,7,.8,iron],[196,-7,.8,iron],[160.5,10,1.2,iron],[160.5,-10,1.2,iron]] as const)drum.add(new T.TorusGeometry(e,t,8,N),q,0,0,z);
  for(let j=0;j<N*2;j++){
    const a=j*PI/N;
    for(const s of [-1,1]){windows(drum,a,R-2.4,s*24.2,0,2.2);windows(drum,a,R+3.6,s*24.2,0,2.2);if(j%2)windows(drum,a,R+13.6,s*19.4,0,1.8);}
    if(j%2)windows(drum,a,R+16.1,0,1,1.6,1.2);
    if(j%18===0){
      const g=block(38,7,52,1.6);g.rotateZ(a);drum.add(g,iron,cos(a)*R,sin(a)*R,0);
      const h=block(9,16,22,1.6);h.rotateZ(a);drum.add(h,ivory,cos(a)*(R+20),sin(a)*(R+20),0);
      drum.add(new T.SphereGeometry(1.3,8,6),(j/18)%2?rim:0xff5a3c,cos(a)*(R+26),sin(a)*(R+26),0,true);
    }
    if(j%9===4){const g=block(6,5,8,.8);g.rotateZ(a);drum.add(g,plate[j%5],cos(a)*(R+17),sin(a)*(R+17),((j*7)%5-2)*3);}
  }
  for(let i=0;i<6;i++){
    const a=i*PI/3+PI/6,x=cos(a),y=sin(a);
    truss(drum,[x*47,y*47,0],[x*163,y*163,0],16,1.9,10);
    const lift=new T.CylinderGeometry(4.6,4.6,116,16);lift.rotateZ(a+PI/2);drum.add(lift,plate[i%5],x*105,y*105,0);
    for(let k=0;k<5;k++){const g=new T.TorusGeometry(5,.9,6,18);g.rotateX(PI/2);g.rotateZ(a+PI/2);drum.add(g,k%2?iron:trim,x*(62+k*22),y*(62+k*22),0);for(const s of [-1,1])if(roll()<.8)drum.add(new T.SphereGeometry(.8,8,6),warm,x*(70+k*20)-y*s*8,y*(70+k*20)+x*s*8,8,true);}
    drum.beam(iron,[x*163-y*7,y*163+x*7,12],[x*92,y*92,30],1.4);drum.beam(iron,[x*163+y*7,y*163-x*7,-12],[x*92,y*92,-30],1.4);
    for(const s of [-1,1])drum.beam(iron,[x*92,y*92,s*30],[x*50,y*50,s*24],1.8);
  }
  drum.add(new T.TorusGeometry(47,5,10,56),iron,0,0,0);drum.add(new T.TorusGeometry(49.5,2,8,56),trim,0,0,7);drum.add(new T.TorusGeometry(49.5,2,8,56),trim,0,0,-7);
  const finish={roughness:.52,metalness:.34},root=b.build(id,finish),wheel=drum.build('orbital-drum',finish);
  const lamps=new T.Mesh(new T.TorusGeometry(27.6,.5,6,56),new T.MeshBasicMaterial({color:ice}));
  lamps.position.z=135.4;
  root.add(wheel,lamps);
  return {root,wheel,lamps};
}
