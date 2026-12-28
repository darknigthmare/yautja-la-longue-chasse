/** Walls painted once at the start, in memory: eight bays by four rows for each manner of building.
 * Rows of a manner: two ordinary floors, the ground floor, then its attic. The alpha says what a point is made of:
 * 0 the wall, which takes the colour of its house; 128 painted wood, iron or stone, which keeps its own; 255 glass. */
export const facadeCell=128,facadeColumns=16,facadeRows=28;
export const manners=['shutters','plaster','office','sash','haussmann','canal','tenement','panel','tiled','medina','slab','verandah','shops'] as const;
export type Manner=(typeof manners)[number];
type Ink=readonly [number,number,number];
type Pane={frame:Ink;/** Upright bars, as shares of the width. */up?:readonly number[];/** Cross bars, as shares of the height. */across?:readonly number[];thick?:number;arch?:number;blind?:number;curtain?:number;lit?:number;tint?:Ink;reveal?:number};

/** One bay, drawn in units of 128 from its lower left corner, whatever the resolution. */
class Bay {
  readonly paint:Uint8Array;readonly light:Uint8Array;readonly width:number;readonly k:number;readonly x0:number;readonly y0:number;readonly seed:number;
  constructor(paint:Uint8Array,light:Uint8Array,width:number,k:number,x0:number,y0:number,seed:number){this.paint=paint;this.light=light;this.width=width;this.k=k;this.x0=x0;this.y0=y0;this.seed=seed;}
  dice(n:number){const v=Math.sin(this.seed*12.9898+n*78.233)*43758.5453;return v-Math.floor(v);}
  private each(x0:number,y0:number,x1:number,y1:number,draw:(at:number,x:number,y:number)=>void){
    const {k,width}=this,a=Math.max(0,Math.round(x0*k)),b=Math.min(128*k,Math.round(x1*k)),c=Math.max(0,Math.round(y0*k)),d=Math.min(128*k,Math.round(y1*k));
    for(let y=c;y<d;y++)for(let x=a;x<b;x++)draw(((this.y0+y)*width+this.x0+x)*4,(x+.5)/k,(y+.5)/k);
  }
  wall(level:number,grain:number){
    this.each(0,0,128,128,(at,x,y)=>{
      const v=level+grain*(((Math.floor(x*2)*271+Math.floor(y*2)*139+Math.floor(x)*Math.floor(y)*113+this.seed*179)%43)/43-.5);
      this.paint[at]=this.paint[at+1]=this.paint[at+2]=v;this.paint[at+3]=0;this.light[at+3]=255;
    });
  }
  /** Paint that keeps its own colour. */
  box(x0:number,y0:number,x1:number,y1:number,[r,g,b]:Ink,body=128){this.each(x0,y0,x1,y1,at=>{this.paint[at]=r;this.paint[at+1]=g;this.paint[at+2]=b;this.paint[at+3]=body;this.light[at]=this.light[at+1]=this.light[at+2]=0;});}
  /** Masonry of the house itself, lighter or darker than the wall. */
  stone(x0:number,y0:number,x1:number,y1:number,level:number){this.box(x0,y0,x1,y1,[level,level,level],0);}
  shade(x0:number,y0:number,x1:number,y1:number,by:number){this.each(x0,y0,x1,y1,at=>{for(let i=0;i<3;i++)this.paint[at+i]=Math.min(255,this.paint[at+i]*by);});}
  /** A string course: lit above, its shadow below. */
  course(y:number,high:number,level=250){this.stone(0,y,128,y+high,level);this.shade(0,y+high-1,128,y+high,1.04);this.shade(0,y-3,128,y,.74);}
  window(x0:number,y0:number,x1:number,y1:number,o:Pane){
    const t=o.thick??2.4,rise=o.arch??0,mid=(x0+x1)/2,half=(x1-x0)/2,lit=this.dice(5)<(o.lit??.34),warm=this.dice(6),reveal=o.reveal??2.5;
    const top=(x:number)=>y1-rise*(1-Math.sqrt(Math.max(0,1-((x-mid)/half)**2)));
    this.each(x0-reveal,y0-1,x1+reveal,y1+reveal,(at,x,y)=>{
      const roof=x>x0&&x<x1?top(x):y1-rise;if(y>roof+reveal)return;
      const out=x<x0||x>x1||y>roof||y<y0;
      const put=(r:number,g:number,b:number,body:number,glow=0)=>{
        this.paint[at]=r;this.paint[at+1]=g;this.paint[at+2]=b;this.paint[at+3]=body;
        this.light[at]=glow*255;this.light[at+1]=glow*(176+warm*52);this.light[at+2]=glow*(96+warm*92);
      };
      if(out){for(let i=0;i<3;i++)this.paint[at+i]*=y>roof?.5:x<x0?.62:.86;return;}
      const u=(x-x0)/(x1-x0),v=(y-y0)/(y1-y0),bar=x-x0<t||x1-x<t||y-y0<t||roof-y<t||
        o.up?.some(q=>Math.abs(x-x0-q*(x1-x0))<t*.62)||o.across?.some(q=>Math.abs(y-y0-q*(y1-y0))<t*.5);
      // The hollow of the wall throws its shadow on the head and on one side of the window.
      const deep=Math.min(1,.5+(roof-y)*.045)*Math.min(1,.72+(x-x0)*.035);
      if(bar){const s=.82+.18*deep;put(o.frame[0]*s,o.frame[1]*s,o.frame[2]*s,128);return;}
      if(o.blind&&v>1-o.blind){const s=(Math.floor(y*1.4)%2?1:.87)*deep;put(206*s,201*s,188*s,150);return;}
      const drape=(o.curtain??0)*(.86+.14*Math.sin(y*.05+this.seed)),side=Math.min(u,1-u);
      const [r,g,b]=o.tint??[44,52,58],sky=.55+.75*v+.16*Math.sin(x*.09+y*.05+this.seed);
      if(side<drape){const fold=.8+.2*Math.sin(x*1.5);put(168*fold*deep,161*fold*deep,149*fold*deep,196,lit?.5:0);return;}
      put(r*sky*deep,g*sky*deep,b*sky*deep,255,lit?(.55+.45*(1-v))*(.86+.14*Math.sin(x*.21+this.seed)):0);
    });
  }
  /** Iron rails in front of a window, seen from the street. */
  rail(x0:number,x1:number,y:number,high:number,ink:Ink=[34,35,37],step=4){
    this.box(x0,y+high-2,x1,y+high,ink);this.box(x0,y,x1,y+1.4,ink);
    for(let x=x0;x<=x1;x+=step)this.box(x,y,x+1.1,y+high,ink);
  }
  door(x0:number,x1:number,high:number,ink:Ink,light:number){
    this.stone(x0-5,0,x1+5,high+6,228);this.shade(x0-1,0,x1+1,high+1,.55);this.box(x0,1,x1,high,ink);
    const mid=(x0+x1)/2;this.box(mid-.7,1,mid+.7,high-light,[ink[0]*.45,ink[1]*.45,ink[2]*.45]);
    for(const [a,b] of [[x0+3,mid-3],[mid+3,x1-3]])for(const [c,d] of [[6,(high-light)*.42],[(high-light)*.48,high-light-4]]){this.box(a,c,b,d,[ink[0]*.72,ink[1]*.72,ink[2]*.72]);this.box(a+1.4,c+1.4,b,d,[ink[0]*1.16,ink[1]*1.16,ink[2]*1.16]);}
    if(light)this.window(x0+2,high-light,x1-2,high-1,{frame:ink,lit:1,reveal:0,up:[.5]});
    this.box(mid+2,high*.36,mid+4,high*.36+2.5,[196,160,84]);
  }
}

const white:Ink=[232,231,226],cream:Ink=[222,214,196],iron:Ink=[36,37,40],oak:Ink=[92,64,44],grey:Ink=[128,132,134],dark:Ink=[52,56,60];
const doors:Ink[]=[[38,62,54],[72,34,30],[40,48,72],[86,60,40]];

/** Draws one bay: `row` 0 and 1 are floors, 2 the ground floor, 3 the attic. Doors stand on columns 0, 3 and 6, or on the first one alone where a block has a single entrance. */
const drawings:Record<Manner,(b:Bay,row:number,col:number)=>void>={
  shutters(b,row,col){
    b.wall(238,12);
    if(row===2){if(col%3===0)b.door(43,85,92,doors[col%4],16);else b.window(44,38,84,96,{frame:cream,up:[.5],across:[.72],curtain:.18});b.stone(0,0,128,14,206);return;}
    const ink:Ink=[176,176,172],open=b.dice(1)>.24,tall=row===1&&col%2===0,low=tall?8:32;
    b.stone(36,low-5,92,low-1,250);b.shade(36,low-8,92,low-5,.7);
    if(open){b.window(43,low,85,104,{frame:cream,up:[.5],across:[.72],curtain:.2});for(const x of [19,86]){b.box(x,low,x+23,104,ink);for(let y=low+3;y<102;y+=3)b.shade(x+2,y,x+21,y+1.2,.66);b.shade(x+23,low-2,x+25,103,.6);}}
    else{b.window(43,low,85,104,{frame:cream});for(const x of [43,64.5]){b.box(x,low,x+20.5,104,ink);for(let y=low+3;y<102;y+=3)b.shade(x+2,y,x+18.5,y+1.2,.66);}}
    if(tall)b.rail(38,90,low-1,30,iron);
  },
  plaster(b,row,col){
    b.wall(238,9);
    if(row===2){for(let y=18;y<118;y+=20)b.shade(0,y,128,y+1.6,.8);if(col%3===0)b.door(42,86,100,doors[(col+1)%4],20);else b.window(42,34,86,100,{frame:white,up:[.5],across:[.7],curtain:.2,arch:row===2?10:0});b.stone(0,0,128,16,198);b.course(120,7);return;}
    // The moulded frame, its sill on brackets and, one floor out of two, a pediment.
    b.stone(33,26,95,108,252);b.shade(36,24,92,26,.66);b.stone(30,26,98,31,255);b.shade(33,20,37,26,.8);b.shade(91,20,95,26,.8);
    if(row===0){b.stone(29,107,99,112,255);b.shade(30,104,98,107,.72);for(let i=0;i<9;i++)b.stone(29+i*3.6,112+i,99-i*3.6,113+i,250);}
    else{b.stone(29,107,99,113,255);b.shade(31,104,97,107,.74);}
    b.window(41,32,87,103,{frame:white,up:[.5],across:[.68],curtain:.22,blind:b.dice(2)<.16?.4:0});
    b.course(0,5);
  },
  office(b,row,col){
    b.wall(206,5);
    if(row===2){b.window(3,3,125,112,{frame:dark,up:col%3===0?[.3,.5,.7]:[.5],across:[.78],lit:.8,tint:[52,62,68],reveal:0});b.box(0,112,128,128,[70,75,79]);return;}
    b.box(0,0,128,26,[92,100,106]);b.shade(0,24,128,26,.7);
    b.window(0,26,128,124,{frame:dark,up:[.5],thick:2,lit:.4,tint:[50,64,74],reveal:0,blind:b.dice(3)<.24?.2+.5*b.dice(4):0});b.box(0,124,128,128,[120,126,130]);
  },
  sash(b,row,col){
    b.wall(232,16);
    if(row===2){if(col%3===0){b.door(44,84,96,doors[(col+2)%4],20);b.stone(38,98,90,104,250);}else{b.window(34,30,94,96,{frame:white,up:[.5],across:[.5],curtain:.16});b.stone(28,96,100,106,250);b.stone(29,25,99,30,250);}b.stone(0,0,128,12,214);return;}
    b.box(35,103,93,112,[214,206,190],96);b.box(33,27,95,32,[214,206,190],96);b.shade(35,24,93,27,.66);
    b.window(39,32,89,103,{frame:white,up:row?[.5]:[.33,.67],across:row?[.5]:[.25,.5,.75],curtain:.16,blind:b.dice(2)<.22?.36:0});
  },
  haussmann(b,row,col){
    b.wall(240,8);
    // Dressed stone: thin joints, French windows down to the floor and their iron rails.
    for(let y=16;y<128;y+=16)b.shade(0,y,128,y+.8,.9);
    if(row===3){
      b.wall(236,6);b.shade(0,0,128,3,.6);for(let x=8;x<128;x+=16)b.shade(x,0,x+1,128,.82);
      b.box(34,2,94,86,[206,200,184]);b.shade(90,2,94,86,.8);for(let i=0;i<8;i++)b.box(32+i*3.4,86+i,96-i*3.4,87+i,[186,181,167]);b.window(42,4,86,78,{frame:white,up:[.5],across:[.72],curtain:.2,arch:12});b.shade(94,2,98,82,.72);return;
    }
    if(row===2){for(let y=14;y<116;y+=17)b.shade(0,y,128,y+2.4,.72);if(col===0)b.door(38,90,108,doors[col%2],24);else{b.stone(36,0,92,108,248);b.window(41,14,87,102,{frame:white,up:[.5],across:[.72],curtain:.16,arch:14});}b.course(119,8);return;}
    b.stone(34,4,94,112,252);b.shade(94,4,96,110,.8);b.stone(30,112,98,118,255);b.shade(32,109,96,112,.68);if(row===0){b.stone(57,104,71,115,255);b.shade(57,103,71,104,.7);}
    b.window(41,5,87,108,{frame:white,up:[.5],across:[.74],curtain:.2,blind:b.dice(2)<.14?.5:0});
    for(const x of [44,66.5])b.box(x,8,x+17,32,[216,214,206]);
    b.rail(36,92,5,32,iron,3.4);for(let x=40;x<90;x+=10){b.box(x,16,x+5,18,iron);b.box(x+2,12,x+3.4,24,iron);}
    b.course(0,4);
  },
  canal(b,row,col){
    b.wall(232,16);
    if(row===2){if(col%3===0){b.door(44,84,90,doors[(col+1)%4],0);b.window(44,92,84,118,{frame:white,up:[.5],lit:1});}else b.window(30,20,98,116,{frame:white,up:[.33,.67],across:[.34,.67],curtain:.1,thick:3});b.box(0,0,128,13,[132,132,128]);return;}
    // High sash windows, wide white frames, small panes; they grow smaller one floor above the other.
    const low=row?26:14;b.stone(28,113,100,120,250);b.shade(31,low-7,97,low-4,.6);b.box(27,low-4,101,low,[206,204,196]);
    b.window(32,low,96,112,{frame:white,up:[.33,.67],across:row?[.5,.75]:[.25,.5,.75],curtain:.1,thick:3.2});
  },
  tenement(b,row,col){
    b.wall(230,18);
    if(row===2){if(col%3===0){b.stone(34,0,94,112,244);b.door(44,84,94,doors[(col+3)%4],22);}else{b.window(38,30,90,100,{frame:dark,up:[],across:[.5],curtain:.1});b.stone(32,100,96,110,244);b.stone(33,24,95,30,244);}b.stone(0,0,128,14,190);b.course(118,9,240);return;}
    // Brownstone lintel and sill, two sashes one over the other, an air conditioner here and there.
    b.box(33,104,95,117,[178,158,134],96);b.shade(33,102,95,104,.6);b.box(33,24,95,31,[178,158,134],96);b.shade(35,21,93,24,.6);if(row)b.box(58,104,70,120,[190,170,146],96);
    b.window(39,31,89,103,{frame:col%3?dark:cream,across:[.5],up:col%2?[]:[.5],curtain:.1,blind:b.dice(2)<.3?.2+.3*b.dice(3):0});
    if(b.dice(7)<.2){b.box(48,31,80,48,[190,190,184]);for(let y=34;y<47;y+=2.4)b.shade(51,y,77,y+1,.6);b.shade(48,28,80,31,.6);}
  },
  panel(b,row,col){
    b.wall(226,20);b.shade(0,0,128,2.4,.46);b.shade(0,0,1.6,128,.5);b.shade(126.6,0,128,128,.6);
    if(row===2){if(col===0){b.box(38,0,90,92,[120,124,126]);b.box(44,1,84,84,[70,76,84]);b.window(48,40,80,80,{frame:grey,lit:1,reveal:0});b.box(30,92,98,100,[168,168,164]);b.shade(30,86,98,92,.6);}else b.window(32,46,96,98,{frame:white,up:[.62],curtain:.2});b.shade(0,0,128,20,.7);return;}
    if(col%4===2){
      // A balcony that its family has closed with glass.
      b.box(12,2,116,44,[[150,168,178],[178,170,150],[166,120,96],[190,190,186]][(col+row*2)%4] as unknown as Ink);for(let x=16;x<116;x+=6)b.shade(x,4,x+1.4,42,.82);
      if(b.dice(8)<.62)b.window(12,44,116,112,{frame:white,up:[.25,.5,.75],curtain:.06,reveal:1});else{b.shade(12,44,116,112,.36);b.window(40,44,92,104,{frame:white,up:[.5],reveal:0,curtain:.16});}
      return;
    }
    b.window(col%2?28:36,38,col%2?100:92,100,{frame:white,up:col%2?[.33,.67]:[.6],across:col%2?[]:[],curtain:.18});b.box(col%2?26:34,34,col%2?102:94,37,[176,178,178]);
  },
  tiled(b,row,col){
    // Small tiles, wide sliding windows, the balcony of each flat and the box of its air conditioner.
    b.wall(234,8);for(let y=0;y<128;y+=5)b.shade(0,y,128,y+.7,.9);for(let x=0;x<128;x+=10)b.shade(x,0,x+.7,128,.92);
    if(row===2){if(col===0){b.window(30,1,98,98,{frame:grey,up:[.5],lit:1,tint:[58,66,70]});b.box(22,98,106,106,[150,150,146]);}else if(col%3===1){b.box(10,2,118,96,[146,150,152]);for(let y=6;y<96;y+=4.4)b.shade(10,y,118,y+1.2,.76);}else b.window(28,40,100,96,{frame:grey,up:[.5]});return;}
    if(col%4===3){b.window(46,48,82,96,{frame:grey,curtain:0,tint:[72,82,86]});return;}
    b.shade(4,6,124,112,.7);b.window(12,8,116,102,{frame:grey,up:[.25,.5,.75],curtain:.16,lit:.4,reveal:1});
    b.stone(0,0,128,42,242);b.shade(0,40,128,42,1.1);b.shade(0,42,128,45,.6);for(let y=5;y<42;y+=5)b.shade(0,y,128,y+.7,.9);b.shade(0,0,128,2,.5);
    if(b.dice(9)<.5){b.box(90,44,116,66,[214,214,208]);b.shade(94,47,110,63,.78);b.shade(98,50,106,60,.6);}
  },
  medina(b,row,col){
    b.wall(238,16);
    if(row===2){if(col%3===0){b.stone(34,0,94,116,248);b.door(44,84,100,[[40,92,104],[104,66,38],[48,82,66]][col/3] as unknown as Ink,0);}else if(col%3===1){b.window(48,72,80,104,{frame:oak,arch:12});b.rail(48,80,72,30,iron,5);}return;}
    if(row===0&&col%4===1){
      // A bay of turned wood, closed to the street.
      b.box(26,14,102,112,[116,78,48]);b.shade(26,10,102,14,.5);for(let y=22;y<104;y+=6)for(let x=32;x<98;x+=6)b.box(x,y,x+3.4,y+3.4,[52,34,24]);for(const y of [50,82])b.box(26,y,102,y+4,[136,94,58]);b.box(22,110,106,117,[136,94,58]);return;
    }
    if(b.dice(1)<.16)return;
    b.stone(40,30,88,106,250);b.window(46,34,82,102,{frame:[[64,112,122],[116,82,54],[214,208,192]][col%3] as unknown as Ink,up:[.5],arch:row?16:0,curtain:.14});if(col%2)b.rail(44,84,33,28,iron,4);
  },
  slab(b,row,col){
    // Reinforced concrete after 1950: bands of windows, balconies with a full parapet, no ornament.
    b.wall(234,10);b.stone(0,0,128,9,214);b.shade(0,0,128,1.4,.6);
    if(row===2){if(col===0){b.window(34,1,94,96,{frame:grey,up:[.5],lit:1});b.box(24,96,104,104,[190,190,186]);b.shade(24,90,104,96,.62);}else b.window(24,42,104,98,{frame:white,up:[.5],curtain:.16});return;}
    if(col%4>1){
      b.shade(0,9,128,120,.62);b.window(col%4===2?14:4,10,col%4===2?124:114,106,{frame:white,up:[.33,.67],curtain:.16,reveal:1,blind:b.dice(2)<.2?.4:0});b.stone(0,0,128,44,246);b.shade(0,44,128,47,.56);b.shade(0,42,128,44,1.06);
      return;
    }
    b.window(14,36,114,102,{frame:white,up:[.34,.67],curtain:.16,blind:b.dice(2)<.26?.3+.4*b.dice(3):0});b.box(12,32,116,35,[196,196,190]);
  },
  verandah(b,row,col){
    // Thick mouldings, deep galleries, grilles on the windows and machines hung under them.
    b.wall(230,24);b.course(0,8,240);for(let i=0;i<3;i++)b.shade(18+i*38+b.dice(i)*12,8,20+i*38+b.dice(i)*12,60+50*b.dice(i+3),.93);
    if(row===2){if(col%3===0)b.door(40,88,98,[90,66,48],16);else{b.box(8,2,120,98,[[126,134,138],[84,104,120],[142,128,104]][col%3] as unknown as Ink);for(let y=6;y<98;y+=4.4)b.shade(8,y,120,y+1.2,.74);b.box(4,98,124,106,[172,170,162]);}return;}
    if(col%3===1){
      b.shade(6,8,122,116,.4);b.window(24,10,104,96,{frame:[126,96,68],up:[.5],across:[.74],reveal:0,curtain:.1});b.stone(0,8,8,120,244);b.stone(120,8,128,120,244);b.stone(6,8,122,38,238);for(let x=12;x<118;x+=9)b.shade(x,14,x+4.5,34,.42);b.stone(4,38,124,43,250);return;
    }
    b.window(34,40,94,102,{frame:[142,120,92],up:[.33,.67],across:[.74],curtain:.1});b.stone(26,103,102,109,250);b.shade(28,99,100,103,.62);
    if(col%2){b.rail(32,96,38,54,[70,72,72],6);b.box(32,60,96,61.4,[70,72,72]);}
    if(b.dice(9)<.55){b.box(44,14,82,36,[204,204,196]);b.shade(49,17,69,33,.72);b.shade(54,20,64,30,.62);b.shade(44,10,82,14,.62);b.shade(60,8,62,14,.7);}
  },
  shops(b,row,col){
    b.wall(226,8);
    // A wooden front, its signboard, its awning; in the last row the shop is shut.
    const ink:Ink=[[34,58,50],[108,30,30],[30,40,62],[52,50,48],[126,92,40],[196,190,176],[60,36,44],[28,30,32]][(col+row*3)%8] as unknown as Ink,cloth:Ink=[[148,44,40],[42,74,60],[186,158,104],[40,56,92]][(col+row)%4] as unknown as Ink;
    b.box(0,0,128,118,ink);b.box(0,98,128,116,[ink[0]*1.25,ink[1]*1.25,ink[2]*1.25]);b.shade(0,96,128,98,.5);b.shade(0,116,128,118,1.3);
    for(let i=0,x=20;x<104;i++){const w=4+7*b.dice(20+i);b.box(x,103,x+w,111,[216,196,140]);x+=w+3;}
    if(row===3){b.box(8,3,120,94,[150,152,150]);for(let y=6;y<94;y+=4)b.shade(8,y,120,y+1.2,.72);return;}
    if(col%3===0){b.window(8,14,40,92,{frame:ink,lit:.9,reveal:0});b.window(46,2,82,92,{frame:ink,up:[],across:[.12],lit:.9,reveal:0});b.window(88,14,120,92,{frame:ink,lit:.9,reveal:0});}
    else{
      b.window(7,16,121,92,{frame:ink,up:row===1?[.5]:[],lit:.9,reveal:0,tint:[56,58,58]});
      // What the window shows, low down behind the glass.
      for(let i=0;i<9;i++){const x=12+i*11.6,h=8+20*b.dice(30+i),v=70+90*b.dice(40+i);b.box(x,19,x+9,19+h,[v,v*(.7+.3*b.dice(50+i)),v*(.5+.5*b.dice(60+i))],168);}
    }
    if(row===0||row===2&&col%2){for(let x=0;x<128;x+=16){b.box(x,80,x+8,98,cloth);b.box(x+8,80,x+16,98,[226,220,204]);}b.shade(0,92,128,98,1.12);b.shade(0,76,128,80,.5);b.shade(0,80,128,83,.8);}
  },
};

/** Paints the whole sheet, giving the hand back after each bay. `k`: dots per unit, 1 for bays of 128. */
export function* paintFacades(k:number){
  const width=facadeColumns*facadeCell*k,height=facadeRows*facadeCell*k,paint=new Uint8Array(width*height*4),glow=new Uint8Array(width*height*4);
  for(let f=0;f<manners.length;f++)for(let row=0;row<4;row++)for(let col=0;col<8;col++){
    const x=(f%2*8+col)*facadeCell*k,y=(Math.floor(f/2)*4+row)*facadeCell*k;
    drawings[manners[f]](new Bay(paint,glow,width,k,x,y,f*97+row*31+col*7+1),row,col);yield;
  }
  // Lamps need no more than a quarter of the detail: the glass of the first sheet cuts them out again.
  const w=width/4,h=height/4,light=new Uint8Array(w*h*4);
  for(let y=0;y<h;y++){for(let x=0;x<w;x++)for(let i=0;i<3;i++){let n=0;for(let a=0;a<4;a++)for(let b=0;b<4;b++)n+=glow[((y*4+a)*width+x*4+b)*4+i];light[(y*w+x)*4+i]=n/16;light[(y*w+x)*4+3]=255;}if(y%8===0)yield;}
  return {width,height,paint,light,lightWidth:w,lightHeight:h};
}
