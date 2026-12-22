import * as T from 'three';
import { Panels } from './Panels';
import type { FlagshipHullSpec } from '../systems/flagshipHulls';

// Vue intérieure, en mètres par rapport à l'œil. L'ouverture centrale et
// le champ du cadran inférieur restent libres, même en affichage compact.
export function cabinFrame({palette,cockpit}:FlagshipHullSpec) {
  const has=(key:string)=>cockpit.props.includes(key);
  const military=has('close-set-military-panels'),wide=has('wide-angular-viewport');
  const bone=has('bone-inlaid-controls');
  const [primary,secondary]=cockpit.displays.map(c=>new T.Color(c).getHex());
  const alloy=new T.Color(palette.plate).getHex(),edge=new T.Color(palette.trim).getHex();
  const steel=new T.Color(palette.hull).getHex(),black=new T.Color(palette.hull).multiplyScalar(.21).getHex();
  const frame=new Panels();
  const arc=bone?12:military?2:wide?3:6;
  for(const s of [-1,1]){
    // Profil de la baie : cintre d'os, montant droit blindé, pans coupés
    // de la fourche ou arcs nervurés de la classique.
    const shoulder=military?.89:wide?1.36:bone?1.02:1.14;
    const point=(t:number,offset:number):[number,number,number]=>{
      const u=bone||arc===6?Math.sin(t*Math.PI/2):t;
      const v=bone||arc===6?1-Math.cos(t*Math.PI/2):t;
      return [s*(shoulder+(1.47-shoulder)*u+offset),.69-v*(military?.43:wide?.29:.68)+offset,-1.54];
    };
    for(let j=0;j<arc;j++){
      const a=j/arc,b=(j+1)/arc;
      frame.beam(steel,point(a,0),point(b,0),.175);
      frame.beam(j%2||bone?edge:alloy,point(a,-.065),point(b,-.065),.061);
      frame.beam(j%3===0?secondary:primary,point(a,-.099),point(b-.14/arc,-.099),.012,true);
    }
    const foot=wide?1.29:military?1.04:1.18;
    frame.beam(steel,point(1,0),[s*foot,-.98,-1.36],.19);
    frame.beam(edge,point(1,-.077),[s*(foot-.084),-.97,-1.36],.04);
    frame.beam(alloy,[0,.81,-1.55],[shoulder*s,.68,-1.55],.15);
    frame.beam(steel,[.32*s,-.9,-1.3],[1.61*s,-.66,-1.29],.34);
    frame.beam(edge,[.58*s,-.805,-1.2],[1.5*s,-.665,-1.2],.045);
    const x=s*(military?1.03:wide?1.21:1.15);
    if(military){
      // Deux blocs serrés, boulonnés, et leur télémètre à barres.
      for(let j=0;j<2;j++){
        const y=.03-j*.29;
        frame.box(alloy,x,y,-1.45,.364,.27,.091);
        frame.box(black,x,y,-1.397,.312,.216,.024);
        for(let k=-3;k<=3;k++)frame.box(k===j?secondary:primary,x+k*.033,y-.02,-1.376,
          .018,.045+.086*Math.abs(Math.cos(.8*k+j)),.008,true);
        frame.box(secondary,x,y+.074,-1.376,.21,.009,.01,true);
      }
    }
    if(bone){
      for(let j=0;j<7;j++){
        const y=-.56+j*.077,half=.154-.011*j;
        frame.beam(edge,[x-s*half,y,-1.4],[x+s*half,y+.081,-1.48],.043);
      }
    }
    if(has('rotor-levers')){
      // Derrière le tableau : sur un écran vertical, ils cacheraient les chiffres.
      frame.beam(steel,[.84*s,-.78,-1.46],[.96*s,-.274,-1.44],.067);
      frame.beam(edge,[.84*s,-.278,-1.44],[1.03*s,-.238,-1.44],.083);
      for(const [r,t,color] of [[.122,.018,edge],[.09,.008,primary],[.054,.01,secondary]])
        frame.add(new T.TorusGeometry(r,t,6,24),color,x,.142,-1.43,r<.12);
      frame.beam(primary,[x,.142,-1.43],[x+.053*s,.208,-1.4],.014,true);
    }
    if(has('holographic-consoles')||has('holographic-screens')){
      const tint=wide&&s>0?secondary:primary,y=wide?.057:-.03;
      const w=wide?.394:.273;
      for(const k of [-1,1]){
        frame.box(tint,x,y+.16*k,-1.43,w,.011,.008,true);
        frame.box(tint,x+k*w/2,y+.102*k,-1.43,.011,.12,.008,true);
      }
      for(let j=0;j<3;j++){
        const r=.051+.03*j;
        if(wide)frame.add(new T.RingGeometry(r,r+.008,22,1,j*.61,4.61),tint,x,y,-1.425,true);
        else frame.add(new T.RingGeometry(r,r+.008,3,1,Math.PI/2),tint,x,y,-1.425,true);
      }
      frame.box(alloy,x,y-.211,-1.46,w+.09,.09,.146);
      frame.box(tint,x,y-.18,-1.38,w*.74,.014,.017,true);
    }
    if(has('yautja-glyphs')){
      // Entailles obliques de longueurs alternées, sans fonte ni texture.
      for(let j=0;j<6;j++){
        const x=s*(.44+j*.071),y=.696-j*.008;
        frame.beam(j%3?primary:secondary,[x,y,-1.463],[x+.022*s,y-.036-.014*(j%3),-1.463],.012,true);
      }
    }
    if(has('triangular-aim-projector')){
      frame.beam(primary,[0,.084,-1.8],[.072*s,-.042,-1.8],.006,true);
      frame.beam(primary,[.072*s,-.042,-1.8],[.012*s,-.042,-1.8],.006,true);
    }
  }
  return frame.build('pilot-canopy');
}
