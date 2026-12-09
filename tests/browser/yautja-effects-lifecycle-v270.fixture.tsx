import "./yautja-face-restoration.fixture";
import { HUNTER_HEAD_ART_V62 } from "../../app/game/hunterHeadArtV62";
import { compositeHunterCloak } from "../../app/game/hunterCloakCanvas";
import { YAUTJA_CLOAK_PROFILES_V267, sampleYautjaCloakAppearanceV270, type YautjaCloakStyleV267 } from "../../app/game/biomaskStealthEffectsV267";

async function load(src:string){const image=new Image();image.src=src;await image.decode();return image;}
const qa={
  async ready(){
    await Promise.all([HUNTER_HEAD_ART_V62.classic.path,...["jungle","city","feral"].map(id=>`/game/sprites/v62/masks/${id}.png`)].map(load));
  },
  async partialCloakSheet(){
    const image=await load(HUNTER_HEAD_ART_V62.classic.path),width=240,height=270;
    const sheet=document.createElement("canvas");sheet.width=width*5;sheet.height=70+height*4;
    const ctx=sheet.getContext("2d")!;ctx.fillStyle="#091411";ctx.fillRect(0,0,sheet.width,sheet.height);
    ctx.fillStyle="#e4f0dc";ctx.font="bold 22px system-ui";ctx.fillText("CAMOUFLAGE PARTIEL · DÉCOR RÉFRACTÉ",18,30);
    ctx.fillStyle="#a8bfac";ctx.font="13px system-ui";ctx.fillText("Même source native, même décor et même instant · quantités imposées pour comparer le compositeur",18,52);
    const evidence=[];
    const render=(profile:YautjaCloakStyleV267,amount:number,now=.7,reduceMotion=false)=>{
      const canvas=document.createElement("canvas");canvas.width=width;canvas.height=height;
      const target=canvas.getContext("2d")!;target.fillStyle="#213e32";target.fillRect(0,0,width,height);
      for(let x=0;x<width;x+=12){target.fillStyle=x%24?"#687454":"#253b32";target.fillRect(x,0,3,height);}
      for(let y=0;y<height;y+=12){target.fillStyle=y%24?"#6e937b":"#31584b";target.fillRect(0,y,width,2);}
      compositeHunterCloak(target,{bounds:{x:24,y:30,width:192,height:192},profile,amount,now,reduceMotion,drawHunter:draw=>draw.drawImage(image,24,30,192,192)});
      return{canvas,pixels:target.getImageData(0,0,width,height).data};
    };
    for(const [row,profile] of (Object.keys(YAUTJA_CLOAK_PROFILES_V267) as YautjaCloakStyleV267[]).entries()){
      const base=render(profile,0);
      for(const [column,amount] of [0,.25,.5,.75,1].entries()){
        const output=amount===0?base:render(profile,amount);let changedPixels=0,outerBorderChanged=0,minimumAlpha=255;
        for(let i=0;i<output.pixels.length;i+=4){
          const x=(i/4)%width,y=Math.floor(i/4/width),changed=base.pixels[i]!==output.pixels[i]||base.pixels[i+1]!==output.pixels[i+1]||base.pixels[i+2]!==output.pixels[i+2];
          if(changed){changedPixels++;if(x<8||x>=width-8||y<8||y>=height-8)outerBorderChanged++;}
          minimumAlpha=Math.min(minimumAlpha,output.pixels[i+3]);
        }
        const appearance=sampleYautjaCloakAppearanceV270({profile,amount,now:.7});
        evidence.push({profile,amount,refractionPx:appearance.refractionPx,changedPixels,outerBorderChanged,minimumAlpha});
        const x=column*width,y=70+row*height;ctx.drawImage(output.canvas,x,y);ctx.fillStyle="#091411e8";ctx.fillRect(x,y+230,width,40);
        ctx.fillStyle="#dfebd7";ctx.font="12px system-ui";ctx.fillText(`${profile} · ${Math.round(amount*100)} %`,x+10,y+247);
        ctx.fillStyle="#a8bfac";ctx.font="11px monospace";ctx.fillText(`réfraction ${appearance.refractionPx.toFixed(2)} px`,x+10,y+262);
      }
    }
    const reduced=(Object.keys(YAUTJA_CLOAK_PROFILES_V267) as YautjaCloakStyleV267[]).map(profile=>{
      const a=render(profile,.5,1,true).pixels,b=render(profile,.5,8,true).pixels;let changedPixels=0;
      for(let i=0;i<a.length;i+=4)if(a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2]||a[i+3]!==b[i+3])changedPixels++;
      return{profile,changedPixels};
    });
    return{png:sheet.toDataURL("image/png"),source:HUNTER_HEAD_ART_V62.classic.path,evidence,reduced};
  },
};
(window as unknown as {effectsLifecycleQA:typeof qa}).effectsLifecycleQA=qa;
