import type {Point} from './FieldSculpt';
import {Anatomy,flanks,type Build} from './TrailAnatomy';

const {PI,sin,cos}=Math;

/** Pelagic fauna from the V8 sheets. Flexible fin, weight-bearing
 * flippers and the three joints of the lure have separate pivots. */
export function swimmer(build:Build,id:string){
  const lantern=id==='deep-lantern',eel=id==='storm-eel',shark=id==='razor-shark';
  const blue=id==='hunter-manta'||eel;
  const c={flesh:blue?0x224858:0x293152,back:0x151c39,belly:blue?0x437182:0x685679,
    plate:0x385379,bone:0xb3cad5,light:blue?0x5fffea:0x82e4ff};
  const s=new Anatomy(c,build),b=s.body,y=eel?.371:.432;
  const base:Point=[.236,y,0],head=s.hinge(base,b),jaw=s.hinge([.312,y-.035,0],head);
  const ray=!eel&&!lantern&&!shark;
  s.ball(b,c.belly,[-.06,y-.044,0],[.413,ray?.109:.169,.165]);
  s.ball(b,c.flesh,[-.033,y+.037,0],[.47,ray?.122:.184,.206],.071,13);
  s.scale(b,c.plate,[-.022,y+(ray?.104:.187),0],[.292,.063,.193],-.12);
  for(const z of flanks){
    if(!shark){
      s.leg(b,[-.19,y-.034,z*.112],z,z>0?0:PI,.62);
      s.leg(b,[.125,y+.003,z*.131],z,z<0?0:PI,.78);
    }
    for(let i=0;i<7;i++){
      const x=-.412+i*.107;
      s.scale(b,c.back,[x,y+.079,z*.147],[.112,.03,.066],-.26,-z*.99);
      s.ball(b,c.light,[x,y+.072,z*(.154+.045*sin(i*.52))],[.029,.014,.017]);
    }
    if(ray||shark){
      const o:Point=[.048,y+.068,z*.127],j=s.hinge(o,b);
      const wing:Point[]=[[.254,.623,.173*z],[.203,.779,.412*z],[.064,.963,.578*z],[-.194,1.076,.78*z],
        [-.337,1.104,.879*z],[-.221,1.019,.805*z],[-.197,.878,.73*z],[-.235,.734,.583*z],[-.298,.611,.43*z],[-.39,.559,.206*z]];
      if(shark)for(const p of wing){p[1]=y-.14*Math.abs(p[2]);p[2]*=.74;}
      s.web(j,blue?0x436379:0x755872,o,wing);
      for(let i=1;i<wing.length;i++){
        const end=wing[i];
        s.rod(j,i<3?c.light:c.back,wing[i-1],end,.017,.012);
        s.rod(j,c.flesh,o,end,i<4?.034:.02,.003);
        if(!shark)s.ball(j,c.light,[end[0]*.82,y+.071+(end[1]-y-.071)*.83,end[2]*.85],
          [.017,.019,.016]);
      }
      s.moves.push(a=>{j.bone.rotation.x=z*(.266*cos(a.clock*4+.18*z)+.27*a.warn-.52*a.strike+.83*a.down);});
    }
  }
  if(eel||ray)s.tail(b,[-.334,y,0],ray?.999:.848,ray?.039:.156,false);
  else{
    const j=s.hinge([-.312,y-.047,0],b);
    const ribs:Point[]=[[-.525,y+.093,0],[-.838,y+.376,0],[-.787,y+.145,0],[-.651,y,0],[-.834,y-.179,0],[-.472,y-.137,0]];
    s.web(j,c.plate,j.at,ribs);
    for(const z of ribs)s.rod(j,c.flesh,j.at,z,.036,.004);
    s.moves.push(a=>{j.bone.rotation.y=.35*sin(a.clock*5.2)*(1-a.down);});
  }
  s.ball(head,c.back,[.343,y,0],[.243,lantern?.181:.104,.159],-.08);
  s.scale(head,c.plate,[.361,y+.053,0],[.224,.065,.158],-.12);
  s.ball(jaw,c.belly,[.466,y-.077,0],[.125,.037,.122]);
  s.teeth(head,[.417,y-.022,0],.18,.042,8);
  for(const z of flanks){
    s.ball(head,c.flesh,[.39,y+.03,.143*z],[.084,.07,.046]);
    s.ball(head,c.light,[.423,y+.041,.18*z],[.026,.018,.013]);
    for(let i=0;i<3;i++)s.ball(head,c.light,[.373-i*.06,y-.02-i*.032,z*.156],[.016,.016,.016]);
  }
  if(lantern){
    const stalk:Point[]=[[.297,.548,0],[.275,.751,0],[.369,.888,0],[.522,.918,0],[.668,.844,0],[.685,.781,0]];
    let parent=head;
    for(let i=1;i<stalk.length;i++){
      const a=stalk[i-1],j=s.hinge(a,parent);parent=j;
      s.rod(j,c.back,a,stalk[i],.023,.017);
      s.moves.push(x=>{j.bone.rotation.z=.074*sin(x.clock*3-i*.41);});
    }
    s.ball(parent,c.light,stalk.at(-1)!,[.071,.068,.071],0,15);
  }
  s.moves.push(a=>{
    b.bone.rotation.set(.092*sin(a.clock*3.1),.072*sin(a.clock*3.85),.141*a.warn-.13*a.strike);
    b.bone.position.y=.5+.023*cos(a.clock*4.4)-a.down*.23;
    head.bone.rotation.set(0,.18*cos(a.clock*2.85),-.061-.42*a.strike+.17*a.warn);
    jaw.bone.rotation.z=-.032-(lantern?.28:.06)-.361*a.warn;
  });
  return s.rig(.17,eel||ray?'tail':'length');
}

export function surveyDrone(build:Build){
  const c={flesh:0x6a6c6d,back:0x262d30,belly:0x3e4543,plate:0x96855c,bone:0xd9c688,light:0xff7443};
  const s=new Anatomy(c,build),b=s.body;
  s.block(b,c.flesh,[0,.479,0],[.592,.316,.376]);
  s.block(b,c.plate,[0,.65,0],[.444,.091,.381]);
  s.band(b,c.back,[.269,.495,0],.122,.027);
  s.ball(b,c.light,[.284,.495,0],[.048,.088,.088]);
  for(const z of flanks){
    const j=s.hinge([-.04,.413,z*.175],b);
    s.block(j,c.back,[-.037,.476,z*.239],[.449,.324,.127]);
    s.block(j,c.plate,[.023,.49,z*.281],[.339,.331,.074],-.416);
    s.rod(j,c.back,[0,.45,z*.31],[.338,.459,z*.326],.063,.033,9);
    s.rod(j,c.light,[.338,.459,z*.326],[.36,.459,z*.326],.027,.023,7);
    s.moves.push(a=>{j.bone.rotation.z=.11*sin(a.clock*2.6+z)-a.strike*.16;});
  }
  s.moves.push(a=>{
    b.bone.rotation.z=-.166*a.stride+.205*a.hurt;
    b.bone.position.y=.5+.024*cos(a.clock*4.232)-a.down*.16;
  });
  return s.rig(.52);
}
