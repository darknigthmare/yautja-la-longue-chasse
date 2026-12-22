import {floorRise,layout,type Habitat,type Bay} from './fieldHabitat.ts';

type Draw=(colour:number,x:number,y:number,z:number,w:number,h:number,d:number,rx?:number,ry?:number,rz?:number)=>void;
const black=0x172125,carbon=0x303d41,slate=0x586365,brass=0xb99155,copper=0x87512e;
const accent:Record<Bay,number>={hall:0x96ffe4,forge:0xff9b54,grid:0x6cdcfd,store:0xe4c3ff};

// A clan field shelter. Cast ribs bridge independent wall cassettes. Each
// portal repeats the colour and notch count of its connected utility.
export function assembleHabitat(base:Habitat,detail:boolean,panel:Draw,lamp:Draw,rod:Draw){
  const y=floorRise;
  const rooms=layout(base);
  for(const room of rooms){
    const {x,z,key}=room;
    const light=accent[key];
    const live=base.power>0;
    panel(black,x,y-.34,z,5,.65,5);
    panel(carbon,x,y+3.16,z,5.16,.27,5.16);
    panel(slate,x,y+3.35,z,4.7,.15,4.7);
    // Folded roof plates and a socket marking the room even on approach.
    for(const side of [-1,1]){
      panel(copper,x+side*2.29,y+3.28,z,.48,.16,4.85,0,0,-side*.54);
      lamp(light,x+side*2.04,y+3.45,z,.075,.05,2.52);
      for(const end of [-1,1]){
        panel(black,x+side*1.63,y+3.458,z+end*1.68,.64,.06,.64,0,.785);
        lamp(light,x+side*1.63,y+3.505,z+end*1.68,.28,.022,.28,0,.785);
      }
    }
    for(const wall of room.walls){
      const cross=wall.w>wall.d;
      const a=wall.x,b=wall.z;
      const door=wall.kind==='door';
      const box=(draw:Draw,c:number,u:number,v:number,length:number,h:number,thick:number)=>
        draw(c,a+(cross?u:0),y+v,b+(cross?0:u),cross?length:thick,h,cross?thick:length);
      const width=Math.max(wall.w,wall.d);
      box(panel,door?copper:carbon,0,1.51,width,3.04,.19);
      box(panel,black,0,.26,width,.52,.245);
      box(panel,slate,0,2.77,width,.42,.242);
      if(!detail)continue;
      const count=width>3?3:1;
      for(let i=0;i<count;i++){
        const span=width/count,u=(i+.5)*span-width*.5;
        box(panel,door?brass:slate,u,1.53,span-.13,1.88,.216);
        box(panel,black,u,1.73,span-.26,.79,.243);
        box(panel,door?copper:carbon,u,1.72,span-.32,.68,.26);
        for(let l=0;l<3;l++)box(panel,black,u,1.49+l*.14,span*.38,.038,.284);
        box(lamp,door?0xff7357:light,u,2.066,span*.56,.038,.282);
        box(panel,brass,u,.57,span-.12,.071,.236);
        for(const sign of [-1,1]){
          box(panel,black,u+sign*(span*.5-.088),1.42,.09,2.84,.292);
          box(panel,brass,u+sign*(span*.5-.088),1.21,.097,.23,.313);
        }
      }
      if(door){
        box(panel,black,0,1.25,.18,2.5,.36);
        box(lamp,0xff7557,0,1.61,.062,.36,.38);
      }
    }
    for(const gate of room.portals){
      const cross=gate.w>gate.d,a=gate.x,b=gate.z;
      const front=b>0;
      const color=front?(base.open?accent.hall:0xff7652):cross?accent.forge:a>0?accent.store:accent.grid;
      const box=(draw:Draw,c:number,u:number,v:number,length:number,h:number,thick:number)=>
        draw(c,a+(cross?u:0),y+v,b+(cross?0:u),cross?length:thick,h,cross?thick:length);
      box(panel,black,0,2.86,2.66,.47,.36);
      box(lamp,color,0,2.66,2.34,.067,.41);
      for(const sign of [-1,1]){
        box(panel,copper,1.264*sign,1.34,.16,2.7,.45);
        box(lamp,color,1.26*sign,1.77,.055,1.22,.47);
        box(panel,black,1.24*sign,.28,.26,.56,.47);
        if(front){
          panel(black,a+sign*1.43,y+1.65,b+.14,.22,2.49,.33,0,0,sign*.135);
          panel(brass,a+sign*1.5,y+1.15,b+.27,.11,1.31,.14,0,0,sign*.135);
          for(let n=0;n<3;n++)lamp(color,a+sign*(.19*n+.16),y+2.9,b+.19,.093,.092+n*.062,.04,0,0,-sign*.28);
        }
      }
      if(front){
        panel(slate,0,y-.145,2.99,2.35,.13,1.18,-.21);
        for(const sign of [-1,1])lamp(color,sign*1.03,y-.071,2.99,.052,.022,1.1,-.21);
      }
    }
    for(const side of [-1,1])for(const end of [-1,1]){
      const a=x+side*2.35,b=z+end*2.35;
      rod(black,a,y+1.52,b,.23,3.08,.23);
      panel(copper,a,y+2.89,b,.56,.4,.56,0,.785);
      panel(copper,a,y+.19,b,.53,.42,.53,0,.785);
    }
    if(!detail)continue;
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      panel(i===j?slate:carbon,x+i*1.64,y-.014,z+j*1.64,1.606,.028,1.606);
    }
    for(const sign of [-1,1]){
      panel(black,x+.8*sign,y+.006,z,.09,.014,4.76);
      panel(brass,x+.8*sign,y+.016,z,.032,.01,4.64);
      panel(black,x,y+2.98,z+1.38*sign,4.85,.22,.27);
      lamp(light,x,y+2.85,z+1.38*sign,2.76,.05,.13);
      panel(brass,x+1.36*sign,y+3.46,z,.29,.12,4.12);
      for(const end of [-1,1]){
        // Inset runners under the consoles keep the circulation strip clear.
        panel(black,x+sign*1.67,y+.008,z+end*1.64,1.19,.018,1.18,0,.785);
        panel(carbon,x+sign*1.67,y+.023,z+end*1.64,1.07,.015,1.07,0,.785);
        panel(brass,x+sign*1.67,y+.036,z+end*1.64,.34,.012,.34,0,.785);
      }
      for(let n=0;n<3;n++)lamp(light,x+sign*.44,y+.012,z+.18*n-.16,.19,.018,.036);
    }
    rod(black,x,y+2.98,z,.94,.18,.94);
    rod(copper,x,y+2.877,z,.7,.045,.7);
    rod(black,x,y+2.842,z,.51,.04,.51);
    lamp(live?light:0xd9c298,x,y+2.81,z,.38,.034,.38,0,.785);
    for(let n=-2;n<=2;n++)panel(black,x,y+3.47,z+n*.42,2.12,.1,.24,.14);
    for(const f of room.fittings){
      const a=f.x,b=f.z;
      if(f.kind==='rack'){
        panel(black,a,y+1.23,b,f.w,2.46,f.d);
        for(let i=-1;i<=1;i++)for(let j=0;j<3;j++){
          const v=y+.43+j*.78;
          panel(i===0?copper:slate,a+i*1.13,v,b,1.04,.68,.77);
          panel(black,a+i*1.13,v,b,.48,.21,.79);
          lamp(light,a+i*1.13,v,b,.26,.034,.81);
        }
      }else if(key==='grid'){
        rod(black,a,y+1.35,b,.63,2.7,.63);
        for(let l=0;l<3;l++){
          const theta=l*2.0944;
          rod(copper,a+.58*Math.sin(theta),y+1.37,b+.58*Math.cos(theta),.082,2.71,.082);
        }
        for(let i=0;i<9;i++){
          rod(brass,a,y+.36+i*.26,b,.65,.092,.65);
          lamp(i<base.power?light:0x224357,a,y+.49+i*.26,b,.94,.094,.94,0,.785);
        }
      }else{
        panel(black,a,y+.51,b,f.w,1.02,f.d);
        panel(copper,a,y+1.06,b,f.w+.045,.14,f.d+.046);
        if(key==='forge'){
          for(const sign of [-1,1]){
            panel(slate,a+sign*1.32,y+1.68,b,.29,1.23,.71);
            lamp(live?light:0x753827,a+sign*1.32,y+1.73,b,.046,1.07,.75);
          }
          panel(black,a,y+2.32,b,3.07,.23,.82);
          for(const flank of [-1,1]){
            panel(copper,a+flank*.91,y+.48,b+.47,.92,.72,.07);
            for(let t=0;t<3;t++)panel(black,a+flank*.91,y+.27+.16*t,b+.516,.62,.086,.04);
          }
          for(let n=-1;n<=1;n++){
            rod(brass,a+n*.65,y+1.27,b,.26,.3,.26);
            rod(black,a+n*.65,y+2.04,b,.18,.32,.18);
            lamp(live?light:0x753827,a+n*.65,y+1.51,b,.22,.16,.22,0,.785);
          }
        }else{
          panel(carbon,a,y+1.27,b,.72,.23,.6,0,0,-.32);
          for(let i=0;i<4;i++)lamp(light,a+.08,y+1.38,b+i*.109-.16,.42,.028,.03,0,0,-.32);
        }
      }
    }
  }
}
