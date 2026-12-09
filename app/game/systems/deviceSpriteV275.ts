/** Registered belt art contains transparent rig padding. Crop only while drawing,
 * once per decoded image, so the exact same native sprite can appear in the world. */
const crops = new WeakMap<HTMLImageElement,{x:number;y:number;width:number;height:number}>();
export function drawDeviceSpriteV275(context:CanvasRenderingContext2D,image:HTMLImageElement|null,
  width=34):boolean {
  if (!image?.complete || !image.naturalWidth || !image.naturalHeight) return false;
  let crop=crops.get(image);
  if (!crop) {
    crop={x:0,y:0,width:image.naturalWidth,height:image.naturalHeight};
    try {
      const canvas=document.createElement("canvas");canvas.width=image.naturalWidth;canvas.height=image.naturalHeight;
      const read=canvas.getContext("2d",{willReadFrequently:true});
      if(read){read.drawImage(image,0,0);const rgba=read.getImageData(0,0,canvas.width,canvas.height).data;
        let left=canvas.width,top=canvas.height,right=-1,bottom=-1;
        for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++)if(rgba[(y*canvas.width+x)*4+3]>16){
          left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
        }
        if(right>=left)crop={x:left,y:top,width:right-left+1,height:bottom-top+1};
      }
    }catch{/* Same-origin native art normally permits alpha sampling. */}
    crops.set(image,crop);
  }
  const height=Math.min(32,width*crop.height/crop.width),actualWidth=height*crop.width/crop.height;
  context.drawImage(image,crop.x,crop.y,crop.width,crop.height,-actualWidth/2,-height+5,actualWidth,height);
  return true;
}
