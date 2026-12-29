import * as THREE from 'three';
import {localities,naturalPlaces} from './earthPlaces';
import { SITES, type GeoPoint, type Site } from './geo';
import { RIVIERA_DISTRICTS } from './osm';
import { districtNames, rivieraFrame } from './RivieraAtlas';

export const localLimit=6;
export type Pin = {site:Site|null; x:number; y:number; focus:boolean; place?:{title:string;point:GeoPoint}; role?:'crossing'|'landing'|'pickup'};
type Bounds = {left:number; top:number; right:number; bottom:number};
const maxLabels=8;
const attribution=SITES.length+1;
const sector=attribution+1;
const landing=sector+1+districtNames.length,pickup=landing+1;
const fits=(a:Bounds,b:Bounds)=>a.right+5<b.left||a.left-5>b.right||a.bottom+5<b.top||a.top-5>b.bottom;
const width=216, height=28, cols=2, rows=Math.ceil((pickup+1+localLimit)/cols);

/** One atlas upload for all permanent labels. Only the UVs and CSS pixel
 * positions of visible captions change while dragging, with a single draw. */
export class OrbitLabels {
  private canvas=document.createElement('canvas');
  private ink=this.canvas.getContext('2d')!;
  private texture=new THREE.CanvasTexture(this.canvas);
  private positions=new THREE.BufferAttribute(new Float32Array(maxLabels*12),3);
  private uv=new THREE.BufferAttribute(new Float32Array(maxLabels*8),2);
  private widths:number[]=[];
  private visible:(Bounds & {site:Site|null;point?:GeoPoint})[]=[];
  private captions:string[]=[];
  private layer?:HTMLDivElement;
  private observer?:ResizeObserver;
  private layout?:MutationObserver;
  private panels:Bounds[]=[];
  get sharp(){return !!this.layer;}
  attach(node:HTMLDivElement|null){
    if(node===this.layer)return;
    this.observer?.disconnect();
    this.layout?.disconnect();
    this.panels=[];
    this.layer?.replaceChildren();
    this.layer=node??undefined;
    if(node){
      for(let i=0;i<maxLabels;i++)node.append(document.createElement('span'));
      let panels:Element[]=[];
      // The planner moves to the bottom on portrait screens. Measure real
      // bounds on layout changes, without forcing a reflow on every frame.
      if(typeof ResizeObserver!=='undefined'){
        this.observer=new ResizeObserver(()=>{
          if(node!==this.layer)return;
          const root=node.getBoundingClientRect();
          this.panels=panels.filter(p=>p.isConnected).map(panel=>{
            const {left,right,top,bottom}=panel.getBoundingClientRect();
            return {left:left-root.left,right:right-root.left,top:top-root.top,bottom:bottom-root.top+(panel.getAttribute('data-atlas-block')==='scale'?18:0)};
          }).filter(p=>p.right>p.left&&p.bottom>p.top);
        });
        const refresh=()=>{
          if(this.layer!==node||!this.observer)return;
          this.observer.disconnect();
          panels=Array.from(node.parentElement?.querySelectorAll('[data-atlas-block]')??[]);
          this.observer.observe(node);
          for(const panel of panels)this.observer.observe(panel);
        };
        refresh();
        if(node.parentElement&&typeof MutationObserver!=='undefined'){
          this.layout=new MutationObserver(refresh);
          this.layout.observe(node.parentElement,{childList:true});
        }
      }
    }
    this.texture.needsUpdate=true;
  }
  private selected='';
  readonly mesh=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.ShaderMaterial({
    vertexShader:`
      varying vec2 coord;
      void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}
    `,
    fragmentShader:`
      uniform sampler2D ink;
      varying vec2 coord;
      void main(){gl_FragColor=texture2D(ink,coord);}
    `,
    uniforms:{ink:{value:this.texture}},transparent:true,depthTest:false,depthWrite:false,
  }));

  constructor(){
    this.canvas.width=cols*width*2;
    this.canvas.height=rows*height*2;
    this.texture.flipY=false;
    this.ink.scale(2,2);
    SITES.forEach((site,i)=>this.write(i+1,site.name.split(' · ')[0]));
    this.write(attribution,'© OpenStreetMap contributors');
    this.write(sector,rivieraFrame.caption);
    this.write(landing,'Aire de pose');
    this.write(pickup,'Extraction');
    districtNames.forEach((name,i)=>this.write(sector+1+i,(i+1)+' · '+name));
    this.mesh.frustumCulled=false;
    this.mesh.renderOrder=3;
    this.mesh.geometry.setAttribute('position',this.positions);
    this.mesh.geometry.setAttribute('uv',this.uv);
    const indices:number[]=[];
    for(let i=0;i<4*maxLabels;i+=4) indices.push(i,i+2,i+1,i+2,i+3,i+1);
    this.mesh.geometry.setIndex(indices);
  }

  private write(slot:number,text:string){
    if(this.captions[slot]===text)return;
    this.captions[slot]=text;
    const ctx=this.ink;
    const x=slot%cols*width,y=Math.floor(slot/cols)*height;
    ctx.clearRect(x,y,width,height);
    ctx.font=slot?'600 12px system-ui':'650 13px system-ui';
    ctx.textBaseline='middle';
    const w=Math.min(width,Math.ceil(ctx.measureText(text).width)+19);
    this.widths[slot]=w;
    ctx.beginPath();
    ctx.roundRect(x+1.5,y+2.5,w-3,height-5,6);
    ctx.fillStyle=slot?'#031220bb':'#041c27ee';
    ctx.fill();
    ctx.strokeStyle=slot?'#e7f3ff38':'#72fce1c0';
    ctx.stroke();
    ctx.fillStyle=slot?'#eff6ff':'#a0ffef';
    ctx.fillText(text,x+9,y+height/2+.5,w-18);
    this.texture.needsUpdate=true;
  }

  pick(x:number,y:number){
    const marker=this.visible.find(b=>x>=b.left&&x<=b.right&&y>=b.top&&y<=b.bottom);
    return marker?.site??marker?.point;
  }

  private quad(slot:number,bounds:Bounds & {site:Site|null},w:number,h:number) {
    const {left,top,right}=bounds;
    const extent=right-left;
    const id=this.visible.length;
    this.visible.push(bounds);
    // Keep text at native CSS resolution while dynamic resolution
    // scales the planet. Standalone WebGL consumers retain the UV atlas.
    if(this.layer){
      const tag=this.layer.children[id] as HTMLSpanElement;
      const text=this.captions[slot];
      if(tag.textContent!==text)tag.textContent=text;
      const css='translate3d('+left+'px,'+top+'px,0)';
      if(tag.style.transform!==css)tag.style.transform=css;
      const size=extent+'px';
      if(tag.style.width!==size)tag.style.width=size;
      const kind=slot===0?'target':slot>pickup?'town':'site';
      if(tag.dataset.caption!==kind)tag.dataset.caption=kind;
      if(tag.hidden)tag.hidden=false;
      return;
    }
    for(let i=0;i<4;i++){
      const dx=i%2,dy=i>>1;
      this.positions.setXYZ(id*4+i,2*(left+dx*extent)/w-1,1-2*(top+dy*height)/h,0);
      this.uv.setXY(id*4+i,(slot%cols+dx*extent/width)/cols,(Math.floor(slot/cols)+dy)/rows);
    }
  }

  draw(pins:Pin[],destination:GeoPoint,w:number,h:number,hover:Site|null,urban:boolean,riviera:boolean) {
    this.visible=[];
    const blocks=pins.map(({x,y,focus})=>{
      const r=focus?19:5;
      return {left:x-r,top:y-r,right:x+r,bottom:y+r};
    });
    blocks.push(...this.panels);
    const crossing=pins.some(pin=>pin.role==='crossing');
    if(urban) {
      // Keep the credit clear of the plan at the bottom right of the atlas.
      const inset=(riviera||crossing)&&w>=970?Math.min(235,w*.17)+w*.06:0;
      const right=w-10-inset;
      for(let bottom=h-(w>=970?74:12);bottom>height;bottom-=height){
        const credit={right,bottom,left:right-this.widths[attribution],top:bottom-height,site:null};
        if(!this.panels.every(b=>fits(credit,b)))continue;
        this.quad(attribution,credit,w,h);
        blocks.push(credit);break;
      }
    }
    if(riviera) {
      const left=w<600?w-18-this.widths[sector]:Math.round((w+(w>=970?280:0)-this.widths[sector])/2);
      const top=w<600?79:Math.max(h>550?75:8,Math.round(h*.13)-height);
      const title={left,top,right:left+this.widths[sector],bottom:top+height,site:null};
      this.quad(sector,title,w,h);
      blocks.push(title);
    }
    const limit=Math.min(maxLabels,(w<600?(riviera||crossing?3:2):6)+this.visible.length);
    const district=(site:Site|null)=>riviera?RIVIERA_DISTRICTS.findIndex(r=>r.id===site?.id):-1;
    const focus=pins.find(pin=>pin.focus);
    if(focus){
      const index=district(focus.site);
      const town=focus.site?undefined:naturalPlaces.at(destination.lat,destination.lon)??localities.at(destination.lat,destination.lon);
      const name=focus.role==='crossing'?'Viaduc · Larvotto':index>=0?(index+1)+' · '+districtNames[index]:
        focus.site?.name??(town?town.name+' · '+town.country:destination.lat.toFixed(4)+'°  '+destination.lon.toFixed(4)+'°');
      if(this.selected!==name) { this.write(0,name); this.selected=name; }
    }
    let local=0;
    const priority=(pin:Pin)=>pin.focus?2:pin.site&&pin.site===hover?1:pin.place?-1:0;
    for(const {site,x,y,focus,role,place} of pins.sort((a,b)=>priority(b)-priority(a))){
      if(this.visible.length>=limit) break;
      const index=district(site);
      const slot=place?pickup+ ++local:focus||!site?0:role==='landing'?landing:role==='pickup'?pickup:index>=0?sector+1+index:SITES.indexOf(site)+1;
      if(place)this.write(slot,place.title);
      const extent=this.widths[slot];
      const gap=focus?26:11;
      // Place captions towards the outside of the disc when space permits.
      const west=x-extent-gap,east=x+gap;
      const choices=x>(w+(w>=970?280:0))/2?[east,west]:[west,east];
      const offsets=choices.map(left=>[left,y-height/2]);
      if(role==='crossing') offsets.unshift([east,y-height/2]);
      else if(role) offsets.push([x-extent/2,y-height-gap],[x-extent/2,y+gap]);
      else if(index===0) offsets.unshift([east,y-height/2],[x-extent/2,y+gap]);
      else if(index>=0) offsets.push([x-extent/2,y-height-gap],[x-extent/2,y+gap]);
      else if(focus||site===hover) offsets.unshift([x-extent/2,y-height-gap],[x-extent/2,y+gap]);
      for(const [x0,y0] of offsets) {
        const left=Math.round(x0),top=Math.round(y0),right=left+extent,bottom=top+height;
        if(left<4||top<8||right>w-4||bottom>h-9)continue;
        if(!this.panels.length&&(left<(w>=970?315:4)||top<(h>550?75:8)||bottom>h-(w>=970?64:9)))continue;
        const bounds={left,top,right,bottom,site,point:place?.point??(focus?destination:undefined)};
        if(!blocks.every(b=>fits(bounds,b))) continue;
        this.quad(slot,bounds,w,h);
        blocks.push(bounds);
        break;
      }
    }
    if(this.layer){
      for(let i=this.visible.length;i<maxLabels;i++){
        const tag=this.layer.children[i] as HTMLSpanElement;
        if(!tag.hidden)tag.hidden=true;
      }
      return;
    }
    this.mesh.geometry.setDrawRange(0,6*this.visible.length);
    this.positions.needsUpdate=this.uv.needsUpdate=true;
  }

  dispose(){
    this.attach(null);
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.texture.dispose();
  }
}
