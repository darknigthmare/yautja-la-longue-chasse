import * as T from 'three';
import type { SolarBody } from './solar';
import { tint } from './solarMaterials';

type Rect = { left:number; top:number; right:number; bottom:number };
type SymbolBody = Pick<SolarBody,'id'|'name'|'kind'> | {id:string;name:string;kind:'craft'|'site';color:string};
export type Marker = { body:SymbolBody; x:number; y:number; radius:number; depth:number };
const overlaps = (a:Rect,b:Rect) => a.right+6>b.left && a.left-6<b.right && a.bottom+3>b.top && a.top-3<b.bottom;
// Radial leader directions when the inner planets fit under a fingertip.
const crowded:Record<string,[number,number]>={
  sun:[-1,0],mercury:[1,-1.7],venus:[-1,-1.8],earth:[1,1.8],mars:[1,-.2],ceres:[-1,1.8],
};

/** Only the pointer targets and captions use constant screen sizes. */
export class SolarLabels {
  private canvas = document.createElement('canvas');
  private ink = this.canvas.getContext('2d')!;
  private texture = new T.CanvasTexture(this.canvas);
  readonly mesh = new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    vertexShader:`
      varying vec2 coord;
      void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}
    `,
    fragmentShader:`
      varying vec2 coord;
      uniform sampler2D ink;
      void main(){gl_FragColor=texture2D(ink,coord);}
    `,
    uniforms:{ink:{value:this.texture}},transparent:true,depthWrite:false,depthTest:false,
  }));
  private captions: (Rect & {id:string})[] = [];
  private marks: Marker[] = [];
  private last = '';

  constructor(){
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 20;
    this.texture.generateMipmaps = false;
    this.texture.minFilter = T.LinearFilter;
  }

  draw(markers: Marker[], width: number, height: number, pixelRatio: number, focus: string|null) {
    this.marks=markers.filter(m=>!markers.some(nearer=>
      nearer.depth<m.depth && nearer.radius>4 && Math.hypot(m.x-nearer.x,m.y-nearer.y)<nearer.radius));
    const seen=this.marks.filter(m=>m.radius<14);
    this.mesh.visible=seen.length>0;
    if(!this.mesh.visible){
      this.last='';
      this.captions=[];
      return;
    }
    // At rest or normal speed the solar system often does not move a single pixel.
    const dpr = Math.min(1.5,pixelRatio,2048/Math.max(width,height),Math.sqrt(1_500_000/(width*height)));
    const key = [width,height,dpr,focus,...seen.map(m =>
      [m.body.id,Math.round(m.x*2),Math.round(m.y*2),Math.round(m.radius)].join('/'))].join('|');
    if(this.last===key) return;
    this.last=key;
    if(this.canvas.width!==Math.round(width*dpr)||this.canvas.height!==Math.round(height*dpr)){
      this.texture.dispose();
      this.canvas.width=Math.round(width*dpr);
      this.canvas.height=Math.round(height*dpr);
    }
    const ctx=this.ink;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,width,height);
    this.captions=[];
    const left=width>=970?326:6;
    const top=height>=570?80:48;
    const blocked:Rect[]=this.marks.filter(m=>m.radius<80).map(m=>{
      const r=Math.max(6,m.radius);
      return {left:m.x-r,top:m.y-r,right:m.x+r,bottom:m.y+r};
    });
    ctx.textBaseline='middle';
    // Draw the brightest halo first so that inner planet markers stay visible.
    for(const {body,x,y,radius} of seen){
      const sun=body.kind==='star';
      const color='color' in body?body.color:tint(body.id);
      const r=sun?42:15;
      const bloom=ctx.createRadialGradient(x,y,0,x,y,r);
      bloom.addColorStop(0,color+'c0');
      bloom.addColorStop(.24,color+(sun?'6a':'42'));
      bloom.addColorStop(1,color+'00');
      ctx.fillStyle=bloom;
      ctx.fillRect(x-r,y-r,2*r,2*r);
      if(radius<3){
        ctx.fillStyle=color;
        ctx.strokeStyle='#02101c';
        ctx.lineWidth=1.3;
        ctx.beginPath();
        ctx.arc(x,y,sun?5.4:body.kind==='planet'?4:2.9,0,Math.PI*2);
        ctx.stroke();ctx.fill();
      }
      if(body.id===focus){
        ctx.strokeStyle='#95ffea';
        ctx.lineWidth=1.5;
        ctx.beginPath();ctx.arc(x,y,Math.max(9,radius+4),0,Math.PI*2);ctx.stroke();
        if(body.kind==='site'){
          for(let index=0;index<4;index++){
            const dx=Math.cos(index*Math.PI*.5),dy=Math.sin(index*Math.PI*.5);
            ctx.beginPath();ctx.moveTo(x+dx*6,y+dy*6);ctx.lineTo(x+dx*15,y+dy*15);ctx.stroke();
          }
        }
      }
    }
    for(const {body,x,y,radius} of seen){
      const minor=body.kind==='moon'||body.kind==='dwarf';
      const color='color' in body?body.color:tint(body.id);
      ctx.font=(minor?'500 12':'600 13')+'px system-ui, sans-serif';
      const w=Math.ceil(ctx.measureText(body.name).width)+10;
      let done=false;
      const cluster=crowded[body.id]&&seen.filter(m=>Math.hypot(m.x-x,m.y-y)<40).length>2;
      const [side,initialRow]=cluster?crowded[body.id]:[x>width*.55?1:-1,0];
      for(const row of [0,-1,1,-2,2,-3,3,-4,4]){
        for(const sign of [side,-side]){
          const tx=x+sign*(Math.max(cluster?42:16,radius+6)+Math.abs(row)*5);
          const ty=y+(initialRow+row)*24;
          const x0=tx-(sign>0?0:w);
          const box={left:x0,right:x0+w,top:ty-9,bottom:ty+9,id:body.id};
          if(box.left<left||box.right>width-5||box.top<top||box.bottom>height-36||
            blocked.some(b=>overlaps(box,b))) continue;
          blocked.push(box);
          this.captions.push(box);
          ctx.lineWidth=1;
          ctx.strokeStyle=color+'9c';
          ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(tx,ty);ctx.stroke();
          ctx.fillStyle='#020913cc';
          ctx.fillRect(x0,ty-9,w,18);
          ctx.fillStyle=minor?'#becdd9':color;
          ctx.fillText(body.name,x0+5,ty);
          done=true;break;
        }
        if(done) break;
      }
    }
    this.texture.needsUpdate=true;
  }

  pick(x:number,y:number) {
    const label=this.captions.find(b=>x>=b.left-2&&x<=b.right+2&&y>=b.top-2&&y<=b.bottom+2);
    if(label) return label.id;
    let nearest=Infinity, id:string|null=null;
    for(const marker of this.marks){
      const d=Math.hypot(marker.x-x,marker.y-y);
      if(marker.body.kind==='site'&&d>9) continue;
      const score=d+(marker.radius>16?16:0);
      if(score<nearest&&d<=Math.max(16,marker.radius)){nearest=score;id=marker.body.id;}
    }
    return id;
  }

  dispose() {
    this.texture.dispose();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.canvas.width=this.canvas.height=1;
  }
}
