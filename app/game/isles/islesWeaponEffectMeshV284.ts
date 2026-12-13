import {CanvasTexture, CylinderGeometry, DoubleSide, Group, LinearFilter, Mesh, MeshBasicMaterial,
  PlaneGeometry, SRGBColorSpace} from "three";
import {producedArsenalById, producedArsenalEntryVisual} from "../producedArsenal";
import {drawHuntWeaponBurnV276} from "../systems/huntWeaponEffectsV276";
import type {VisionSignature} from "../visionMaterials";
import type {IslesResourceScopeV270} from "./islesRenderResourcesV270";
import type {IslesWeaponEffectV284} from "./islesWeaponFeedbackV284";

/** LLH feedback geometry plus the existing native burn painter and catalogue
 * scout images. These are working visual integrations, not certified PHG art. */
export function createIslesWeaponEffectMeshV284(initial:IslesWeaponEffectV284,scope:IslesResourceScopeV270,
  decorate:(material:MeshBasicMaterial,signature:VisionSignature)=>MeshBasicMaterial,reducedMotion=false) {
  const object=new Group(),materials:MeshBasicMaterial[]=[];
  const signature:VisionSignature=initial.kind==="burn"?{material:"fire",heat:.98,electrical:.08,predtech:0}
    :initial.kind==="bleed"?{material:"corpse",heat:.55}
    :initial.kind==="drone"&&initial.modelId==="clan-wing-scout-original"?{material:"fauna",alive:true}
    :{material:"technology",heat:.2,electrical:.6,predtech:1};
  const material=(color:string,map?:CanvasTexture)=>{
    const value=decorate(new MeshBasicMaterial({color,...(map?{map}:{}),transparent:true,opacity:1,depthWrite:false,side:DoubleSide,alphaTest:.015}),signature);
    materials.push(value);return value;
  };
  let canvas:HTMLCanvasElement|undefined,context:CanvasRenderingContext2D|null=null,texture:CanvasTexture|undefined;
  let billboard:Mesh|undefined,ready=initial.kind!=="drone";
  if(initial.kind==="burn"||initial.kind==="bleed"){
    canvas=document.createElement("canvas");canvas.width=128;canvas.height=160;context=canvas.getContext("2d");
    texture=new CanvasTexture(canvas);texture.colorSpace=SRGBColorSpace;texture.minFilter=LinearFilter;texture.generateMipmaps=false;
    billboard=new Mesh(new PlaneGeometry(1.84,2.3),material("#ffffff",texture));billboard.position.y=1.15;object.add(billboard);
  }else if(initial.kind==="drone"){
    const entry=producedArsenalById(initial.modelId);
    if(entry){
      const visual=producedArsenalEntryVisual(entry),image=new Image();image.src=visual.src;
      // The decoded image is private to this slot. A late decoder cannot resurrect it.
      void image.decode().then(()=>{
        if(scope.closed)return;
        const crop=document.createElement("canvas"),b=visual.bounds;
        crop.width=b.width;crop.height=b.height;
        crop.getContext("2d")?.drawImage(image,b.x,b.y,b.width,b.height,0,0,b.width,b.height);
        texture=new CanvasTexture(crop);texture.colorSpace=SRGBColorSpace;texture.minFilter=LinearFilter;texture.generateMipmaps=false;
        const longSide=visual.registration.longSideRigPx/40;
        const width=longSide*b.width/Math.max(b.width,b.height),height=longSide*b.height/Math.max(b.width,b.height);
        billboard=new Mesh(new PlaneGeometry(width,height),material("#ffffff",texture));
        scope.tree(billboard);object.add(billboard);ready=true;
      }).catch(()=>{/* An unavailable image stays absent; no invented substitute drone. */});
    }
  }else{
    const shield=initial.kind==="shield",sonic=initial.kind==="sonic";
    // Sonic uses the same ±π/5 forward cone as weaponSonicConeContains.
    const arc=shield?Math.PI:sonic?Math.PI*2/5:Math.PI*2;
    const ring=new Mesh(new CylinderGeometry(1,1,shield?1.2:.04,40,1,true,-arc/2,arc),material(shield?"#a9d8e8":sonic?"#a6daf0":"#d3ed8b"));
    ring.position.y=shield?1.2:.04;object.add(ring);
  }
  scope.tree(object);
  return {
    object,
    get ready(){return ready;},
    update(effect:IslesWeaponEffectV284,yaw:number,facing:number){
      if(scope.closed)return;
      for(const value of materials)value.opacity=Math.max(0,Math.min(1,effect.opacity));
      if(billboard)billboard.rotation.y=yaw-facing;
      if(effect.kind==="burn"&&context&&canvas&&texture){
        context.clearRect(0,0,canvas.width,canvas.height);
        drawHuntWeaponBurnV276(context,{x:24,y:12,width:80,height:120,alive:true,active:true,weaponBurnV275:effect.burn}, {reducedMotion});
        texture.needsUpdate=true;
      }else if(effect.kind==="bleed"&&context&&canvas&&texture){
        context.clearRect(0,0,canvas.width,canvas.height);
        const bleed=effect.bleed;
        if(bleed){
          const age=reducedMotion?.5:((1-bleed.pulseRemainingSeconds)%1+1)%1;
          context.fillStyle="#913839";
          for(let index=0;index<Math.min(3,bleed.stacks);index++){
            context.globalAlpha=(1-age)*Math.min(1,bleed.remainingSeconds/.35);
            context.beginPath();context.ellipse(58+index*7,77+age*38+index*3,2,3.8,0,0,Math.PI*2);context.fill();
          }
          context.globalAlpha=1;
        }
        texture.needsUpdate=true;
      }else if(effect.kind!=="drone"){
        const ring=object.children[0];
        const radius=effect.kind==="shield"?1:Math.max(.15,effect.radius*(reducedMotion?1:.15+.85*effect.progress));
        ring?.scale.set(radius,1,radius);
      }
    },
  };
}
