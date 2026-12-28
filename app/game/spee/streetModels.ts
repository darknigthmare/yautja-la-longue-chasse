import * as T from 'three';
import {COAT,Morph,type V} from './exoMorph.ts';
import type {Fitting} from './osmStyles.ts';
import {overhead,type Wiring} from './overheadLines.ts';

// Everyday things of the streets, at their true sizes in metres, without any maker's mark. +z is their front.
const c=(hex:number)=>new T.Color(hex);
const iron=c(0x23282b),steel=c(0x8f979b),dark=c(0x15181a),grey=c(0x6e7679),concrete=c(0x9d988d),wood=c(0x7a5534),white=c(0xe6e6e0),rubber=c(0x141414),green=c(0x27483a),lamp=c(0xffe3b0),bronze=c(0x4d6156),red=c(0xb0241c),paper=c(0xd9d3bf),paint=c(0xffffff),blue=c(0x24508a);
/** Takes the paint of the country, or of each piece. */
const PAINTED=COAT.cloth;
const glossy=new Set<number>([COAT.metal,COAT.alloy,COAT.shell,COAT.cloth]);
const rod=(m:Morph,a:V,b:V,r:number,p:T.Color,coat:number=COAT.alloy,sides=8)=>m.tube([a,b],[[0,r],[1,r]],{sides,steps:1,paint:p,coat});
const bent=(m:Morph,path:V[],r:number,p:T.Color,coat:number=COAT.alloy,steps=14,sides=7)=>m.tube(path,[[0,r],[1,r]],{sides,steps,paint:p,coat});
const box=(m:Morph,at:V,half:V,p:T.Color,coat:number=COAT.alloy,o:{turn?:V;glow?:number;taper?:number;worn?:number}={})=>m.box(at,half,{paint:p,coat,worn:.008,ao:.75,...o});
const ring=(m:Morph,at:V,r:number,thick:number,p:T.Color,coat:number,sideways=true,steps=20)=>bent(m,Array.from({length:17},(_,i):V=>{const a=i/8*Math.PI,s=Math.sin(a)*r,k=Math.cos(a)*r;return sideways?[at[0],at[1]+k,at[2]+s]:[at[0]+s,at[1],at[2]+k];}),thick,p,coat,steps,5);

function bicycle(m:Morph,x:number,z:number,yaw:number,lean=0,tint=paint){
  const from=m.mark,coat=tint===paint?PAINTED:COAT.shell;
  for(const w of [-.51,.51]){
    ring(m,[0,.34,w],.325,.017,rubber,COAT.horn);ring(m,[0,.34,w],.298,.01,steel,COAT.alloy);rod(m,[-.05,.34,w],[.05,.34,w],.02,steel);
    for(let i=0;i<6;i++){const a=i/6*Math.PI;rod(m,[0,.34+Math.sin(a)*.29,w+Math.cos(a)*.29],[0,.34-Math.sin(a)*.29,w-Math.cos(a)*.29],.0035,steel,COAT.alloy,4);}
  }
  const pedal:V=[0,.29,-.07],seat:V=[0,.82,-.2],head:V=[0,.86,.33];
  for(const [a,b,r] of [[pedal,seat,.017],[pedal,[0,.74,.36],.02],[[0,.77,-.18],head,.016],[pedal,[.045,.34,-.51],.011],[pedal,[-.045,.34,-.51],.011],[[0,.77,-.18],[.045,.34,-.51],.009],[[0,.77,-.18],[-.045,.34,-.51],.009],[head,[.05,.34,.51],.013],[head,[-.05,.34,.51],.013]] as [V,V,number][])rod(m,a,b,r,tint,coat);
  rod(m,seat,[0,.94,-.23],.012,steel);m.ball([0,.96,-.23],[.075,.03,.13],{paint:dark,coat:COAT.flesh,sides:10,steps:5});
  rod(m,head,[0,1,.28],.014,steel);bent(m,[[-.29,1.02,.13],[-.24,1.04,.25],[0,1.02,.29],[.24,1.04,.25],[.29,1.02,.13]],.012,dark,COAT.horn,10);
  ring(m,[.06,.29,-.07],.085,.009,dark,COAT.metal,true,12);rod(m,[.08,.29,-.07],[.09,.16,.03],.01,steel);rod(m,[-.08,.29,-.07],[-.09,.42,-.17],.01,steel);
  bent(m,[[0,.6,-.82],[0,.69,-.62],[0,.7,-.46],[0,.6,-.28]],.02,dark,COAT.alloy,8,5);
  m.lay(from,new T.Matrix4().makeRotationFromEuler(new T.Euler(0,yaw,lean,'YXZ')).setPosition(x,0,z));
}
function scooter(m:Morph,x:number,z:number,yaw:number,tint=paint){
  const from=m.mark,coat=tint===paint?PAINTED:COAT.shell;
  for(const w of [-.62,.62]){ring(m,[0,.25,w],.2,.052,rubber,COAT.horn);rod(m,[-.05,.25,w],[.05,.25,w],.12,steel,COAT.alloy,12);}
  m.tube([[0,.47,-.86],[0,.56,-.5],[0,.52,-.18]],[[0,.05,.05],[.35,.17,.17],[1,.15,.13]],{paint:tint,coat,sides:14,steps:10});
  m.tube([[0,.74,-.72],[0,.79,-.4],[0,.74,-.06]],[[0,.1,.03],[.5,.15,.055],[1,.09,.03]],{paint:dark,coat:COAT.flesh,sides:12,steps:9});
  box(m,[0,.27,.1],[.16,.035,.3],dark);
  m.tube([[0,.3,.36],[0,.66,.42],[0,.98,.36]],[[0,.17,.05],[.6,.19,.06],[1,.09,.07]],{paint:tint,coat,sides:14,steps:8});
  rod(m,[0,.95,.36],[0,.26,.62],.035,steel);m.tube([[0,.45,.48],[0,.5,.66],[0,.4,.86]],[[0,.07,.02],[.5,.09,.025],[1,.05,.015]],{paint:tint,coat,sides:10,steps:6});
  bent(m,[[-.33,1.04,.22],[-.2,1.06,.32],[0,1.03,.36],[.2,1.06,.32],[.33,1.04,.22]],.018,dark,COAT.horn,10);
  m.ball([0,.95,.44],[.075,.075,.05],{paint:white,coat:COAT.shell,sides:12,steps:7});box(m,[0,.56,-.9],[.06,.03,.02],red);
  for(const s of [-1,1]){rod(m,[s*.27,1.05,.27],[s*.33,1.21,.25],.007,dark);m.ball([s*.34,1.25,.25],[.06,.04,.012],{paint:dark,coat:COAT.alloy,sides:10,steps:5});}
  rod(m,[.14,.2,-.1],[.24,0,-.18],.013,steel);rod(m,[-.15,.32,-.35],[-.16,.4,-.9],.05,steel,COAT.alloy,10);
  m.lay(from,new T.Matrix4().makeRotationFromEuler(new T.Euler(0,yaw,-.12,'YXZ')).setPosition(x,0,z));
}
/** A robed figure of bronze on its plinth, one arm raised. */
function statue(m:Morph){
  box(m,[0,.14,0],[.82,.14,.82],concrete,COAT.stone,{worn:.03});box(m,[0,.92,0],[.52,.66,.52],concrete,COAT.stone,{taper:.94,worn:.02});box(m,[0,1.63,0],[.61,.07,.61],concrete,COAT.stone,{worn:.025});
  box(m,[0,1.02,.512],[.3,.17,.012],bronze);
  const cloth=(t:number,a:number)=>1+.07*(1-t)*Math.sin(a*9+t*5)+.035*Math.sin(a*17+t*11),tone=(t:number,a:number)=>bronze.clone().multiplyScalar(.75+.35*t+.16*Math.sin(a*9+t*5));
  m.turned([0,1.7,0],[[.37,0],[.35,.12],[.27,.6],[.235,.95],[.2,1.08],[.225,1.3],[.235,1.42],[.13,1.55],[.075,1.6]],{sides:34,paint:tone,coat:COAT.alloy,shape:cloth});
  m.tube([[0,3.24,0],[0,3.4,.01]],[[0,.07],[1,.065]],{paint:bronze,coat:COAT.alloy,sides:12});
  m.ball([0,3.53,.02],[.105,.145,.125],{paint:bronze,coat:COAT.alloy,sides:20,steps:14,shape:d=>1+.13*Math.max(0,d.z)*Math.exp(-((d.y+.08)**2)/.02)*Math.exp(-(d.x**2)/.012)-.05*Math.exp(-((d.y-.16)**2)/.012)*Math.max(0,d.z)});
  m.ball([0,3.6,-.03],[.12,.12,.125],{paint:bronze.clone().multiplyScalar(.7),coat:COAT.alloy,sides:18,steps:9,shape:d=>1+.05*Math.sin(d.x*40+d.y*22)});
  m.tube([[.19,3.05,0],[.38,3.2,.09],[.42,3.55,.17],[.4,3.78,.2]],[[0,.09],[.3,.075],[.7,.045],[1,.035]],{paint:bronze,coat:COAT.alloy,sides:12,steps:12});m.ball([.4,3.84,.21],[.04,.075,.03],{paint:bronze,coat:COAT.alloy,sides:9,steps:7});
  m.tube([[-.19,3.05,0],[-.31,2.75,.07],[-.2,2.5,.25]],[[0,.09],[.5,.07],[1,.04]],{paint:bronze,coat:COAT.alloy,sides:12,steps:12});
  m.tube([[-.24,2.52,.24],[-.12,2.66,.25],[.0,2.8,.23]],[[0,.03],[1,.035]],{paint:bronze,coat:COAT.alloy,sides:9,steps:5});
}
const glass=c(0x9fb9bd);
type Model=(m:Morph,g:Morph)=>void;
/** `g` holds the panes of glass, drawn apart. */
const copper=c(0x6d5a49),cable=c(0x2b2d2e),porcelain=c(0x5b2f22),{rail:line,tram:street}=overhead;
/** A wire one metre long along z, stretched between two supports: only its length changes. */
const strand=(m:Morph,r:number,p:T.Color,y:(t:number)=>number,steps=16)=>m.tube(Array.from({length:steps+1},(_,i):V=>[0,y(i/steps),i/steps-.5]),[[0,r],[1,r]],{sides:5,steps,paint:p,coat:COAT.alloy});
const signs:Record<'signal'|'halt'|Wiring,Model>={
  // A mast of rolled steel on its block, the hinged bracket, its insulators and the arm that holds the wire over the rails.
  mast(m){
    const far=line.asideM,{contactM:low,carrierM:high}=line;
    box(m,[0,.18,0],[.36,.2,.36],concrete,COAT.stone,{worn:.03});for(const s of [-1,1])box(m,[0,4.1,s*.11],[.12,3.75,.008],grey);box(m,[0,4.1,0],[.006,3.75,.11],grey);
    for(const s of [-1,1])for(const t of [-1,1])rod(m,[s*.2,.36,t*.2],[s*.2,.44,t*.2],.016,steel);
    const tip:V=[0,high,far],foot:V=[0,low+.35,.2];
    rod(m,[0,high+.25,.2],tip,.022,steel);rod(m,foot,[0,high-.06,far-.12],.032,steel);rod(m,[0,low+.6,.9],[0,low+.42,far+.5],.02,steel);bent(m,[[0,low+.42,far+.45],[0,low+.3,far+.3],[0,low+.05,far]],.013,steel,COAT.alloy,8);
    for(const [a,b] of [[[0,high+.25,.16],[0,high+.22,.52]],[foot,[0,low+.478,.56]]] as [V,V][])m.tube([a,b],Array.from({length:15},(_,i):[number,number]=>[i/14,i%2?.03:.062]),{sides:12,steps:28,paint:porcelain,coat:COAT.glass});
    box(m,[.13,2.2,0],[.004,.12,.08],white,COAT.shell);
  },
  wire(m){
    const {contactM:low,carrierM:high}=line,sag=(t:number)=>high-3.2*t*(1-t);
    // The droppers are flat here: the length of the wire gives them back their thickness.
    strand(m,.013,copper,()=>low);strand(m,.012,cable,sag,20);for(let i=1;i<8;i++)box(m,[0,(low+sag(i/8))/2,i/8-.5],[.005,(sag(i/8)-low)/2,.0001],cable,COAT.alloy);
  },
  pole(m){m.turned([0,0,0],[[.19,0],[.19,.05],[.12,.1],[.11,1.2],[.075,street.poleM+.25],[.02,street.poleM+.34],[.001,street.poleM+.35]],{paint:iron,coat:COAT.alloy,sides:18});ring(m,[0,street.poleM,0],.095,.014,steel,COAT.alloy,false,14);},
  trolley(m){strand(m,.013,copper,t=>street.contactM-.18*t*(1-t));},
  cable(m){strand(m,.009,cable,()=>0,2);m.tube([[0,0,-.1],[0,0,-.06]],[[0,.03],[.5,.045],[1,.03]],{paint:porcelain,coat:COAT.glass,sides:10,steps:6});},
  signal(m){
    m.turned([0,0,0],[[.13,0],[.13,.04],[.07,.08],[.055,1.2],[.05,3.3],[.001,3.34]],{paint:iron,coat:COAT.alloy,sides:14});
    box(m,[0,2.75,0],[.17,.42,.12],dark,COAT.alloy,{worn:.03});box(m,[0,2.75,0],[.23,.49,.012],dark,COAT.shell);
    for(const y of [2.5,2.75,3])for(const z of [-1,1]){m.ball([0,y,z*.112],[.1,.1,.022],{paint:c(0x2a2320),coat:COAT.glass,sides:14,steps:6});m.tube([[0,y+.012,z*.11],[0,y+.02,z*.25]],[[0,.118],[1,.118]],{paint:dark,coat:COAT.shell,sides:14,steps:1,shape:(_,a)=>Math.cos(a)>-.35?1:.0});}
    box(m,[0,1.15,.07],[.05,.08,.035],c(0xc7a324),COAT.shell);
  },
  halt(m){rod(m,[0,0,0],[0,2.85,0],.035,grey);const oct=(r:number)=>Array.from({length:8},(_,i)=>[Math.sin((i+.5)*Math.PI/4)*r,Math.cos((i+.5)*Math.PI/4)*r] as [number,number]);
    m.plate(oct(.4),.012,{paint:white,coat:COAT.shell,bevel:.001,at:[0,2.48,.045]});m.plate(oct(.37),.014,{paint:red,coat:COAT.shell,bevel:.001,at:[0,2.48,.047]});
    // The word as four strokes of white, read as such from the road.
    for(const [x,w,y,h] of [[-.2,.045,.07,.012],[-.2,.045,0,.012],[-.2,.045,-.07,.012],[-.235,.012,.035,.035],[-.165,.012,-.035,.035],[-.07,.05,.07,.012],[-.07,.012,0,.08],[.06,.045,.07,.012],[.06,.045,-.07,.012],[.025,.012,0,.07],[.095,.012,0,.07],[.17,.012,0,.08],[.2,.04,.07,.012],[.2,.04,0,.012],[.235,.012,.035,.035]])box(m,[x,2.48+y,.056],[w,h,.002],white,COAT.shell,{worn:0});},
};
const shapes:Record<Fitting,Model>={
  lamp(m){
    m.turned([0,0,0],[[.17,0],[.17,.05],[.1,.09],[.095,1.1],[.075,1.18]],{paint:grey,coat:COAT.alloy,sides:16});box(m,[0,.62,.093],[.045,.13,.008],iron);
    m.tube([[0,1.1,0],[0,6.2,0],[0,7.5,.12],[0,7.95,.7],[0,8.05,1.45]],[[0,.075],[.6,.052],[1,.03]],{paint:grey,coat:COAT.alloy,sides:10,steps:22});
    m.tube([[0,8.09,1.3],[0,8.1,1.75],[0,8.07,2.12]],[[0,.06,.03],[.3,.15,.05],[1,.1,.025]],{paint:grey,coat:COAT.alloy,sides:12,steps:7});
    m.box([0,8.045,1.76],[.095,.008,.25],{paint:lamp,coat:COAT.glass,glow:1,worn:0,ao:1});
  },
  lantern(m,g){
    m.turned([0,0,0],[[.19,0],[.19,.07],[.15,.12],[.13,.42],[.16,.47],[.1,.53],[.055,.72],[.048,2.6],[.075,2.66],[.05,2.74],[.045,3.12],[.09,3.2],[.05,3.27]],{paint:green,coat:COAT.alloy,sides:18,shape:(t,a)=>t<.42?1+.05*Math.cos(a*8):1});
    rod(m,[-.24,2.98,0],[.24,2.98,0],.014,green);for(const s of [-1,1])m.ball([s*.25,2.98,0],[.025,.025,.025],{paint:green,coat:COAT.alloy,sides:8,steps:5});
    for(let i=0;i<4;i++){const a=(i+.5)*Math.PI/2;rod(m,[Math.sin(a)*.12,3.27,Math.cos(a)*.12],[Math.sin(a)*.235,3.78,Math.cos(a)*.235],.011,green);}
    m.turned([0,3.78,0],[[.26,0],[.27,.02],[.2,.1],[.1,.17],[.055,.2],[.06,.24],[.02,.29],[.012,.37]],{paint:green,coat:COAT.alloy,sides:4,shape:()=>1.12});
    m.ball([0,3.52,0],[.055,.11,.055],{paint:lamp,coat:COAT.glass,glow:1,sides:10,steps:8});
    g.turned([0,3.28,0],[[.13,0],[.25,.5]],{paint:glass,coat:COAT.glass,glow:.16,sides:4,shape:()=>1.05});
  },
  bollard(m){m.turned([0,0,0],[[.075,0],[.075,.03],[.055,.06],[.05,.74],[.064,.77],[.064,.8],[.05,.83],[.058,.87],[.05,.93],[.02,.965],[.001,.97]],{paint:iron,coat:COAT.alloy,sides:16});m.turned([0,.62,0],[[.0535,0],[.0535,.07]],{paint:white,coat:COAT.shell,sides:16});},
  bin(m){
    rod(m,[0,0,-.2],[0,1.16,-.2],.032,iron);m.turned([0,.01,-.2],[[.09,0],[.09,.015],[.03,.02]],{paint:iron,coat:COAT.alloy,sides:12});
    m.turned([0,.3,0],[[.001,0],[.16,0],[.185,.02],[.2,.62],[.215,.64],[.215,.67],[.19,.67],[.185,.58]],{paint:green,coat:COAT.shell,sides:28,shape:(t,a)=>1+.012*Math.cos(a*28)});
    m.turned([0,.94,0],[[.19,0],[.17,-.22]],{paint:dark,coat:COAT.flesh,sides:20});box(m,[0,1.12,-.05],[.21,.012,.2],green,COAT.shell);box(m,[0,.8,-.205],[.1,.03,.02],iron);
  },
  post(m){
    m.turned([0,0,0],[[.21,0],[.21,.09],[.19,.11],[.185,1.28],[.225,1.31],[.225,1.37],[.2,1.42],[.12,1.49],[.001,1.52]],{paint:(t)=>t<.18?dark:paint,coat:PAINTED,sides:30});
    box(m,[0,1.2,.182],[.12,.02,.014],dark);box(m,[0,.98,.186],[.085,.09,.007],paper,COAT.shell);box(m,[0,.55,.186],[.125,.24,.007],paint,PAINTED);rod(m,[.09,.58,.19],[.09,.58,.203],.012,steel);
  },
  stop(m){
    rod(m,[0,0,0],[0,2.95,0],.038,grey);m.turned([0,0,0],[[.12,0],[.12,.02],[.04,.03]],{paint:grey,coat:COAT.alloy,sides:14});
    rod(m,[0,2.72,-.022],[0,2.72,.022],.25,blue,COAT.shell,28);rod(m,[0,2.72,-.024],[0,2.72,.024],.21,white,COAT.shell,28);box(m,[0,2.71,0],[.115,.075,.027],blue,COAT.shell);box(m,[0,2.735,0],[.095,.03,.029],white,COAT.shell);for(const s of [-1,1])box(m,[s*.06,2.622,0],[.02,.02,.027],blue,COAT.shell);
    box(m,[0,1.5,.045],[.17,.33,.018],grey);box(m,[0,1.5,.065],[.15,.31,.004],paper,COAT.shell);for(let i=0;i<9;i++)box(m,[0,1.73-i*.058,.07],[.125,.007,.001],iron);
  },
  shelter(m,g){
    for(const x of [-1.85,1.85])for(const z of [-1.32,-.02])rod(m,[x,0,z],[x,2.42,z],.035,iron);
    m.tube([[0,2.47,-1.52],[0,2.56,-.7],[0,2.5,.18]],[[0,2.02,.035],[1,2.02,.028]],{paint:iron,coat:COAT.alloy,sides:12,steps:8});box(m,[0,2.42,-.67],[1.86,.03,.04],iron);
    for(const x of [-.9,.9])m.box([x,2.45,-.66],[.55,.008,.06],{paint:lamp,coat:COAT.glass,glow:.55,worn:0,ao:1});
    rod(m,[-1.85,.2,-1.32],[1.85,.2,-1.32],.02,iron);rod(m,[-.62,0,-1.32],[-.62,2.42,-1.32],.022,iron);rod(m,[.62,0,-1.32],[.62,2.42,-1.32],.022,iron);
    for(const z of [-1.04,-.93,-.82])box(m,[-.35,.48,z],[1.25,.018,.045],wood,COAT.bark);for(const x of [-1.3,.6]){rod(m,[x,0,-.93],[x,.46,-.93],.025,iron);box(m,[x,.455,-.93],[.03,.012,.17],iron);}
    box(m,[1.85,1.27,-.67],[.055,.93,.62],iron);for(const s of [-1,1])m.box([1.85+s*.058,1.3,-.67],[.004,.84,.55],{paint:(t)=>c(0xd8cdb6).lerp(c(0x4c6f84),t),coat:COAT.shell,glow:.4,worn:0,ao:1});
    box(m,[-1.02,1.42,-1.3],[.3,.44,.012],grey);box(m,[-1.02,1.42,-1.285],[.28,.42,.004],paper,COAT.shell);
    for(const x of [-1.24,0,1.24])box(g,[x,1.28,-1.32],[.58,1.02,.005],glass,COAT.glass,{worn:0});box(g,[-1.85,1.28,-.67],[.005,1.02,.6],glass,COAT.glass,{worn:0});
  },
  racks(m){
    for(let i=0;i<4;i++){const x=-1.5+i;bent(m,[[x,0,-.38],[x,.68,-.38],[x,.8,-.27],[x,.8,.27],[x,.68,.38],[x,0,.38]],.025,steel,COAT.alloy,22,8);rod(m,[x,.42,-.38],[x,.42,.38],.016,steel);}
    bicycle(m,-1.4,.04,0,.06);bicycle(m,-.42,-.05,Math.PI,-.05,c(0x2a2d30));bicycle(m,1.61,.02,0,.05,c(0x3f7f8c));
  },
  rental(m){
    box(m,[-3.4,.05,0],[.32,.05,.32],grey);box(m,[-3.4,1.05,0],[.21,1,.13],iron,COAT.alloy,{worn:.03});m.box([-3.4,1.52,.134],[.14,.12,.006],{paint:c(0x9ad0dd),coat:COAT.glass,glow:.5,worn:0,ao:1});box(m,[-3.4,1.2,.134],[.13,.07,.008],steel);
    for(let i=0;i<8;i++){const x=-2.5+i*.78;box(m,[x,.02,.02],[.17,.02,.32],grey);m.tube([[x,.03,.2],[x,.45,.2],[x,.72,.13]],[[0,.085,.06],[1,.07,.05]],{paint:iron,coat:COAT.alloy,sides:12,steps:6});m.box([x,.735,.16],[.02,.004,.02],{paint:c(0x49e07a),coat:COAT.glass,glow:.7,worn:0,ao:1});if(i%8!==2&&i!==5)bicycle(m,x+.09,-.42,0,.02);}
  },
  fountain(m){
    m.turned([0,0,0],[[.3,0],[.3,.05],[.17,.09],[.15,.14],[.135,.88],[.165,.93],[.165,.98],[.12,1.05],[.05,1.13],[.055,1.18],[.001,1.22]],{paint:green,coat:COAT.alloy,sides:24,shape:(t,a)=>t>.2&&t<.45?1+.05*Math.cos(a*8):1});
    m.turned([0,.02,.42],[[.001,.0],[.17,0],[.2,.03],[.2,.09],[.17,.09],[.15,.04],[.001,.035]],{paint:green,coat:COAT.alloy,sides:22});for(let i=-3;i<=3;i++)box(m,[i*.042,.09,.42],[.006,.006,Math.sqrt(.17**2-(i*.042)**2)],iron);
    bent(m,[[0,.8,.13],[0,.83,.24],[0,.78,.3],[0,.72,.3]],.021,steel,COAT.alloy,10);m.ball([0,.95,.17],[.032,.032,.025],{paint:steel,coat:COAT.alloy,sides:10,steps:6});
  },
  phone(m,g){
    box(m,[0,.05,0],[.46,.05,.46],dark);for(const x of [-.43,.43])for(const z of [-.43,.43])box(m,[x,1.2,z],[.03,1.13,.03],paint,PAINTED);
    box(m,[0,2.34,0],[.48,.1,.48],paint,PAINTED,{worn:.03});m.box([0,2.35,.483],[.36,.055,.004],{paint:white,coat:COAT.shell,glow:.5,worn:0,ao:1});box(m,[0,2.48,0],[.42,.05,.42],paint,PAINTED,{taper:.8,worn:.02});m.box([0,2.23,0],[.2,.01,.2],{paint:lamp,coat:COAT.glass,glow:.7,worn:0,ao:1});
    for(const y of [.62,1.15,1.68]){for(const s of [-1,1])box(m,[s*.43,y,0],[.018,.018,.4],paint,PAINTED);box(m,[0,y,.43],[.4,.018,.018],paint,PAINTED);}
    box(m,[0,1.25,-.36],[.16,.32,.06],grey);box(m,[.03,1.3,-.29],[.07,.08,.01],steel);box(m,[-.13,1.28,-.27],[.03,.12,.03],dark,COAT.horn);bent(m,[[-.13,1.17,-.27],[-.06,.95,-.22],[.05,1.0,-.28]],.008,steel,COAT.alloy,8,5);box(m,[0,.96,-.28],[.3,.012,.12],grey);
    for(const s of [-1,1])box(g,[s*.44,1.2,0],[.004,1.02,.4],glass,COAT.glass,{worn:0});for(const z of [-.44,.44])box(g,[0,1.2,z],[.4,1.02,.004],glass,COAT.glass,{worn:0});
  },
  toilets(m){
    m.turned([0,0,0],[[1,0],[1,.12],[.97,.13],[.97,2.5],[1.04,2.53],[1.04,2.66],[.9,2.8],[.45,2.9],[.001,2.92]],{sides:44,paint:(t,a)=>t<.12?dark:t<.62?c(0x8d9a93).multiplyScalar(.93+.07*Math.cos(a*44)):c(0x59665f),coat:COAT.alloy,shape:(_,a)=>{const x=Math.abs(Math.sin(a)),z=Math.abs(Math.cos(a));return 1.72/((x**3.4+(z*1.5)**3.4)**(1/3.4));}});
    box(m,[0,1.17,1.1],[.5,1.05,.03],c(0xb9c0ba),COAT.alloy);box(m,[0,1.17,1.133],[.004,1.02,.004],dark);box(m,[.72,1.3,1.075],[.12,.24,.03],dark);for(let i=0;i<4;i++)m.box([.72,1.45-i*.09,1.108],[.02,.014,.004],{paint:i?c(0x4b6b57):c(0x53e083),coat:COAT.glass,glow:i?0:.8,worn:0,ao:1});
    m.box([0,2.38,1.105],[.42,.09,.012],{paint:white,coat:COAT.shell,glow:.45,worn:0,ao:1});
    // A man and a woman, as on every such door.
    for(const s of [-1,1]){m.ball([s*.09,2.43,1.12],[.016,.016,.004],{paint:blue,coat:COAT.shell,sides:9,steps:5});box(m,[s*.09,2.375,1.119],[s>0?.022:.016,.033,.003],blue,COAT.shell,{worn:0,taper:s>0?.45:1.2});}
  },
  board(m){
    for(const x of [-.62,.62])box(m,[x,1.05,0],[.045,1.05,.045],iron);box(m,[0,1.38,0],[.6,.62,.045],iron);
    // A plan of streets around, as a pale sheet with its lines.
    box(m,[0,1.38,.047],[.55,.56,.004],paper,COAT.shell,{worn:0});for(const [x,y,w,h] of [[-.2,1.4,.012,.52],[.18,1.36,.018,.5],[0,1.2,.53,.014],[.02,1.55,.5,.01]])box(m,[x,y,.053],[w,h,.001],c(0xf6f3ea),COAT.shell,{worn:0});box(m,[.37,1.36,.053],[.13,.12,.001],c(0x8fae75),COAT.shell,{worn:0});box(m,[-.38,1.7,.053],[.1,.09,.001],c(0x8fae75),COAT.shell,{worn:0});m.ball([-.02,1.36,.054],[.018,.018,.003],{paint:red,coat:COAT.shell,sides:9,steps:4});
    box(m,[0,2.06,0],[.68,.035,.09],iron,COAT.alloy,{taper:.9});
  },
  guidepost(m){
    m.turned([0,0,0],[[.09,0],[.09,.05],[.045,.08],[.04,2.75],[.06,2.79],[.001,2.86]],{paint:iron,coat:COAT.alloy,sides:14});
    ([[2.55,.35],[2.36,1.9],[2.17,-1.15],[1.98,2.9]] as const).forEach(([y,a],i)=>{const from=m.mark;m.plate([[.04,-.075],[.78,-.075],[.88,0],[.78,.075],[.04,.075]],.022,{paint:i%2?wood:green,coat:i%2?COAT.bark:COAT.shell,bevel:.004});box(m,[.4,0,0],[.27,.016,.0135],paper,COAT.shell,{worn:0});m.pose(from,0,y,0,0,a);});
  },
  recycling(m){
    [c(0x2f6b4a),c(0xc7a324),c(0x2f5f94)].forEach((p,i)=>{const x=(i-1)*1.42;
      m.turned([x,0,0],[[.52,0],[.56,.06],[.6,.55],[.6,.95],[.52,1.32],[.34,1.55],[.12,1.63],[.001,1.64]],{sides:34,paint:t=>p.clone().multiplyScalar(.6+.45*Math.min(1,t*1.6)),coat:COAT.shell,shape:(t,a)=>1+.012*Math.cos(a*16)});
      ring(m,[x,.78,0],.607,.014,dark,COAT.horn,false,30);for(const s of [-1,1]){rod(m,[x,1.24,s*.5],[x,1.27,s*.585],.115,dark,COAT.horn,18);}bent(m,[[x-.12,1.6,0],[x-.08,1.75,0],[x+.08,1.75,0],[x+.12,1.6,0]],.018,steel);box(m,[x,.72,.6],[.17,.12,.01],white,COAT.shell);});
  },
  barrier(m){
    box(m,[0,.52,-2.2],[.15,.52,.19],c(0xb8bab4),COAT.alloy,{worn:.02});box(m,[0,1.08,-2.2],[.17,.03,.21],iron);rod(m,[-.2,.92,-2.2],[.03,.92,-2.2],.07,iron);
    for(let i=0;i<9;i++)rod(m,[-.2,.93,-2.1+i*.47],[-.2,.93,-1.63+i*.47],.036,i%2?white:red,COAT.shell);rod(m,[-.2,.93,-2.5],[-.2,.93,-2.1],.055,iron);
    rod(m,[-.2,0,2.16],[-.2,.8,2.16],.03,iron);bent(m,[[-.2,.98,2.06],[-.2,.83,2.1],[-.2,.8,2.16],[-.2,.83,2.22],[-.2,.98,2.26]],.02,iron);
  },
  gate(m){
    for(const s of [-1,1]){box(m,[s*1.72,1.05,0],[.2,1.05,.2],concrete,COAT.stone,{worn:.02});box(m,[s*1.72,2.15,0],[.26,.06,.26],concrete,COAT.stone,{worn:.02});m.ball([s*1.72,2.35,0],[.15,.15,.15],{paint:concrete,coat:COAT.stone,sides:18,steps:10});
      const from=m.mark;for(const y of [.18,.95,1.6])rod(m,[0,y,0],[1.42,y,0],.018,iron);for(let i=0;i<=11;i++){const x=.02+i*.125,h=1.72+.16*Math.sin(i/11*Math.PI/2);rod(m,[x,.1,0],[x,h,0],i&&i<11?.011:.024,iron,COAT.alloy,6);if(i%2||i===11)m.spike([x,h,0],[x,h+.13,0],.018,{paint:iron,coat:COAT.alloy});}
      for(let i=0;i<5;i++)ring(m,[.14+i*.25+.02,1.28,0],.1,.007,iron,COAT.alloy,true,12);
      // One leaf stands open: a way that is mapped is a way people take.
      m.lay(from,new T.Matrix4().makeRotationY(s>0?Math.PI-.0:-1.25).setPosition(s*1.5,0,0));}
  },
  play(m){
    box(m,[0,.012,0],[3.6,.012,2.6],c(0x6d3a2b),COAT.flesh,{worn:0});
    // Swings on the left, a tower with its slide on the right.
    for(const x of [-3.1,-.5])for(const s of [-1,1])rod(m,[x,0,s*.95],[x,2.35,0],.045,c(0xb7401f),COAT.shell);rod(m,[-3.15,2.36,0],[-.45,2.36,0],.045,c(0xb7401f),COAT.shell);
    for(const x of [-2.45,-1.2]){for(const s of [-.21,.21])rod(m,[x+s,.47,.1],[x+s,2.34,0],.008,steel);box(m,[x,.46,.1],[.24,.015,.1],rubber,COAT.horn);}
    for(const x of [.5,1.5])for(const z of [-1.9,-.9])box(m,[x,1.35,z],[.05,1.35,.05],wood,COAT.bark);box(m,[1,1.35,-1.4],[.55,.03,.55],wood,COAT.bark);
    for(const s of [-1,1])box(m,[1,2.95,-1.4+s*.33],[.68,.025,.42],c(0x2f7a55),COAT.shell,{turn:[s*.62,0,0]});for(const z of [-1.9])for(let i=0;i<5;i++)box(m,[.58+i*.21,1.75,z],[.05,.36,.015],c(0xd9b13a),COAT.shell);
    m.sheet((u,v)=>[.7+u*.6,1.38-1.18*Math.min(1,v*1.12)**.92-.0+.16*(2*u-1)**6,-.86+v*2.7],8,16,{paint:()=>c(0xc93a2a),coat:COAT.shell,ao:.95});
    for(const z of [-1.62,-1.18])rod(m,[1.55,1.4,z],[2.3,.02,z],.025,steel);for(let i=0;i<6;i++){const t=(i+.5)/6;rod(m,[1.55+.75*t,1.4-1.38*t,-1.62],[1.55+.75*t,1.4-1.38*t,-1.18],.018,steel);}
    ring(m,[2.7,.42,1.2],.42,.05,c(0x2f5f94),COAT.shell);
  },
  scooters(m){box(m,[0,.004,0],[1.9,.004,1.05],white,COAT.stone,{worn:0});box(m,[0,.006,0],[1.84,.005,1],c(0x4c4c4e),COAT.stone,{worn:0});([[-1.35,.1,paint],[-.5,-.04,c(0x24272a)],[.4,.06,c(0xd3d0c4)],[1.3,-.08,c(0x46677a)]] as const).forEach(([x,a,p])=>scooter(m,x,-.05,a,p));},
  statue,
  subway(m){
    // The mouth: steps going down in the dark between two rails, and the sign above.
    box(m,[0,.05,-.1],[1.32,.05,2.35],concrete,COAT.stone,{worn:.01});box(m,[0,.107,0],[1.02,.008,2.1],c(0x050607),COAT.horn,{worn:0});
    for(let i=0;i<9;i++)box(m,[0,.117,2-i*.32],[1.0,.003,.045],concrete.clone().multiplyScalar(Math.max(.04,.8-.1*i)),COAT.stone,{worn:0});
    const guard=(x0:number,z0:number,x1:number,z1:number)=>{const n=Math.round(Math.hypot(x1-x0,z1-z0)/.13);rod(m,[x0,1.12,z0],[x1,1.12,z1],.032,green);rod(m,[x0,.28,z0],[x1,.28,z1],.018,green);for(let i=0;i<=n;i++){const t=i/n,x=x0+(x1-x0)*t,z=z0+(z1-z0)*t;rod(m,[x,.1,z],[x,1.12,z],i%8?.009:.03,green,COAT.alloy,6);}};
    guard(-1.18,2.1,-1.18,-2.3);guard(1.18,2.1,1.18,-2.3);guard(-1.18,-2.3,1.18,-2.3);
    for(const s of [-1,1]){m.tube([[s*1.18,.1,2.15],[s*1.18,2.2,2.15],[s*1.1,2.9,2.15],[s*.92,3.15,2.15]],[[0,.055],[1,.03]],{paint:green,coat:COAT.alloy,sides:10,steps:14});m.ball([s*.9,3.12,2.2],[.09,.13,.09],{paint:lamp,coat:COAT.glass,glow:.9,sides:14,steps:9});}
    box(m,[0,2.72,2.15],[1.12,.2,.03],green);m.box([0,2.72,2.183],[1.03,.145,.006],{paint:c(0xe9dfb8),coat:COAT.shell,glow:.35,worn:0,ao:1});for(const [x,w] of [[-.62,.02],[-.4,.02],[-.2,.02],[.05,.02],[.3,.02],[.55,.02]])box(m,[x,2.72,2.19],[w,.075,.002],green,COAT.shell,{worn:0});
  },
  picnic(m){
    for(const z of [-.3,-.15,0,.15,.3])box(m,[0,.74,z],[.9,.02,.07],wood,COAT.bark);for(const s of [-1,1]){for(const z of [.66,.8])box(m,[0,.44,s*z],[.9,.02,.065],wood,COAT.bark);for(const x of [-.62,.62])rod(m,[x,0,s*.72],[x,.72,s*.18],.04,wood,COAT.bark);}
    for(const x of [-.62,.62]){box(m,[x,.4,0],[.03,.045,.86],wood,COAT.bark);box(m,[x,.7,0],[.03,.03,.36],wood,COAT.bark);}
  },
  staggered(m){for(const [x,z] of [[-.75,-.8],[.75,.8]]){bent(m,[[x-.62,0,z],[x-.62,.92,z],[x-.5,1.04,z],[x+.5,1.04,z],[x+.62,.92,z],[x+.62,0,z]],.03,steel,COAT.alloy,22,8);rod(m,[x-.62,.55,z],[x+.62,.55,z],.022,steel);rod(m,[x-.3,1.04,z],[x-.05,1.04,z],.032,red,COAT.shell);}},
};
/** Colour with its shade, and `look`: light of its own, share of the country's paint, shine. */
function bake(m:Morph){
  const g=m.done(),live=g.getAttribute('live'),color=g.getAttribute('color'),look=new Float32Array(3*live.count);
  for(let i=0;i<live.count;i++){
    const ao=live.getX(i),coat=live.getY(i);color.setXYZ(i,color.getX(i)*ao,color.getY(i)*ao,color.getZ(i)*ao);
    // Only bare white takes the paint: what is dark on a painted thing stays dark.
    look.set([live.getZ(i),coat===PAINTED&&color.getX(i)>.4*ao?1:0,glossy.has(coat)?1:0],3*i);
  }
  for(const name of ['live','rig','joint'])g.deleteAttribute(name);
  g.setAttribute('look',new T.BufferAttribute(look,3));return g;
}
/** Body and panes of one kind; `far` keeps its outline only. */
export function streetModel(kind:Fitting|keyof typeof signs,far=false):{body:T.BufferGeometry;panes?:T.BufferGeometry}{
  const m=new Morph(far?.34:1),g=new Morph(far?.34:1);(kind in signs?signs[kind as keyof typeof signs]:shapes[kind as Fitting])(m,g);
  return {body:bake(m),panes:g.triangles?bake(g):undefined};
}

/** The shared matter of the street: stains, shine, and what lights up at night. */
export function streetMaterial(night:{value:number},cold:{value:number},o:T.MeshPhongMaterialParameters={}){
  const material=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:46,specular:0x3d4244,...o});
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{night,cold});
    shader.vertexShader='attribute vec3 look;varying vec3 looks;varying vec3 spot;\n'+shader.vertexShader
      .replace('#include <color_vertex>','#include <color_vertex>\n vColor.rgb=mix(color,vColor.rgb,look.y);looks=look;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\n spot=position;');
    shader.fragmentShader='uniform float night,cold;varying vec3 looks;varying vec3 spot;\nfloat worn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 h=vec4(0.,1.,57.,58.)+i.x+i.y*57.+i.z*113.;vec4 a=fract(sin(h)*43758.5453),b=fract(sin(h+113.)*43758.5453);vec4 c=mix(a,b,f.z);vec2 d=mix(c.xz,c.yw,f.x);return mix(d.x,d.y,f.y);}\n'+shader.fragmentShader
      // Street dust gathers low and in broad stains; it dulls the shine there.
      .replace('#include <color_fragment>','#include <color_fragment>\n float stain=worn(spot*5.3)*.6+worn(spot*19.)*.4,dirt=smoothstep(.42,.78,stain+.24*(1.-smoothstep(0.,.5,spot.y)));if(cold<.5)diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.62+vec3(.022,.019,.014),dirt*.55*(1.-looks.x));')
      .replace('#include <specularmap_fragment>','float specularStrength=looks.z*(1.-.7*dirt);')
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=vColor.rgb*looks.x*(.06+3.2*night)*(1.-cold);');
  };
  return material;
}

/** Colours of the post by country, first box that holds the place: west, south, east, north. A drawing of habits, not a border. */
const post:readonly [number,number,number,number,number][]=[
  [-10.7,51.4,-6,55.4,0x1f6b3c],[-8.7,49.8,1.9,61,0xa81f1c],[3.3,50.75,7.2,53.6,0xd9641c],[5.9,45.8,10.5,47.8,0xe0b010],[6.6,36.5,18.6,47.1,0xb3261f],
  [-9.6,36.9,-6.9,42.2,0xa81f1c],[8,54.5,12.7,57.8,0xb3261f],[4.4,57.9,11.6,71.3,0xb3261f],[14.1,49,24.1,54.9,0xb3261f],[12,48.5,18.9,51.1,0xd9801c],
  [122.9,24,146,45.6,0xb3261f],[73.5,18,122.9,53.6,0x1f6b4a],[68,6,97.4,35.5,0xb3261f],[112,-44,154,-10,0xb3261f],[-141,49,-52,70,0xb3261f],[-125,24.4,-66,49,0x23467f],[27,49,180,78,0x2b57a0]];
export function postColour(lat:number,lon:number){return post.find(([w,s,e,n])=>lon>=w&&lon<=e&&lat>=s&&lat<=n)?.[4]??0xe0b010;}
export const boothColour=(lat:number,lon:number)=>lon> -8.7&&lon<1.9&&lat>49.8&&lat<61?0xa81f1c:0x7d868a;
