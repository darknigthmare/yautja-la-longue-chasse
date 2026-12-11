import {
  HUNT_TROPHY_SPRITE_ART_V284,
  drawHuntTrophySpriteArtV284,
  huntTrophySpriteArtV284,
} from '../../app/game/systems/huntTrophySpriteArtV284';

const requireThat=(value,message)=>{if(!value)throw Error(message);};
const matrixValues=matrix=>['a','b','c','d','e','f'].map(key=>matrix[key]);
const matrixPoint=(matrix,point)=>({
  x:matrix.a*point.x+matrix.c*point.y+matrix.e,
  y:matrix.b*point.x+matrix.d*point.y+matrix.f,
});
const matrixGap=(a,b)=>Math.max(...matrixValues(a).map((value,index)=>Math.abs(value-matrixValues(b)[index])));

function insidePolygon(points,x,y){
  let inside=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const [xi,yi]=points[i],[xj,yj]=points[j];
    if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)inside=!inside;
  }
  return inside;
}

function edgeDistance(points,x,y){
  let best=Infinity;
  for(let i=0;i<points.length;i++){
    const [ax,ay]=points[i],[bx,by]=points[(i+1)%points.length];
    const dx=bx-ax,dy=by-ay,lengthSquared=dx*dx+dy*dy;
    const fraction=lengthSquared?Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/lengthSquared)):0;
    best=Math.min(best,Math.hypot(x-ax-fraction*dx,y-ay-fraction*dy));
  }
  return best;
}

function surface(width,height){
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const context=canvas.getContext('2d',{willReadFrequently:true});
  requireThat(context,'A native Canvas 2D context is required for the V288 source-pixel comparison');
  context.imageSmoothingEnabled=false;
  return {canvas,context};
}

/** Observes the production draw without replacing its transforms or clipping. */
function observeDraw(context,draws){
  return new Proxy(context,{
    get(target,key){
      const value=Reflect.get(target,key,target);
      if(key==='drawImage')return(...args)=>{
        draws.push({image:args[0],args:args.slice(1),matrix:target.getTransform()});
        return Reflect.apply(value,target,args);
      };
      return typeof value==='function'?value.bind(target):value;
    },
    set(target,key,value){return Reflect.set(target,key,value,target);},
  });
}

/** Browser-only proof of the two registered Hell-Hound source clips. The
 * inverse of an observed production matrix cancels hand placement, rotation
 * and scale, so its second real draw can be compared at source-pixel size.
 * This creates no sprite, edits no PNG and does not stand in for game QA. */
export async function runTrophyClipPixelsNativeV288(){
  const entries=HUNT_TROPHY_SPRITE_ART_V284.filter(entry=>entry.sourceClip);
  requireThat(entries.length===2,'V288 must expose exactly two registered source clips');
  const checks=[];
  for(const entry of entries){
    const stage=entry.stages[0],polygon=entry.sourceClip.polygon;
    const parentMatches=HUNT_TROPHY_SPRITE_ART_V284.filter(value=>value.id===entry.sourceClip.referenceId);
    requireThat(parentMatches.length===1,`${entry.id}: exactly one original parent must resolve`);
    const parent=parentMatches[0];
    const image=new Image();image.src=entry.imageSrc;await image.decode();
    const width=image.naturalWidth,height=image.naturalHeight;
    requireThat(width===entry.imageWidth&&height===entry.imageHeight,`${entry.id}: source dimensions changed`);
    const reference=surface(width,height),probe=surface(1,1),actual=surface(width,height);
    try{
      reference.context.drawImage(image,0,0,width,height);
      const input={speciesId:entry.speciesId,partId:entry.partId,stage,
        // A zero hand origin avoids subtracting two ~67000px translations
        // after inverting a tiny world-scale tooth. This isolates the actual
        // clip without relaxing the identity-matrix or exact-RGBA thresholds.
        anchor:{x:0,y:0},size:62,elapsed:1,progress:.9,facing:1,rotation:.37};
      const probeDraws=[];
      const probeAccepted=drawHuntTrophySpriteArtV284(observeDraw(probe.context,probeDraws),image,input);
      requireThat(probeAccepted&&probeDraws.length===1,`${entry.id}: the real renderer must draw the selected clip`);
      const sourceToWorld=probeDraws[0].matrix,compensation=sourceToWorld.inverse();
      requireThat(matrixValues(compensation).every(Number.isFinite),`${entry.id}: observed source matrix must be invertible`);
      actual.context.setTransform(compensation);
      const stateBefore=actual.context.getTransform(),draws=[];
      const drawn=drawHuntTrophySpriteArtV284(observeDraw(actual.context,draws),image,input);
      requireThat(drawn&&draws.length===1,`${entry.id}: compensated production draw must succeed once`);
      const drawMatrix=draws[0].matrix,identityError=matrixGap(drawMatrix,new DOMMatrix());
      const restoredTransformError=matrixGap(actual.context.getTransform(),stateBefore);
      const source=reference.context.getImageData(0,0,width,height).data;
      const rendered=actual.context.getImageData(0,0,width,height).data;
      const bounds=entry.alphaBounds;
      const roi={left:Math.max(0,bounds.left-6),top:Math.max(0,bounds.top-6),
        right:Math.min(width,bounds.left+bounds.width+6),bottom:Math.min(height,bounds.top+bounds.height+6)};
      let interiorPixels=0,equalInteriorPixels=0,maxInteriorRgbaDelta=0;
      let exteriorPixels=0,visibleExteriorPixels=0,boundaryPixels=0,boundaryVisiblePixels=0;
      const interiorMismatches=[],exteriorLeaks=[];
      for(let y=roi.top;y<roi.bottom;y++)for(let x=roi.left;x<roi.right;x++){
        const index=(y*width+x)*4,distance=edgeDistance(polygon,x+.5,y+.5);
        const inside=insidePolygon(polygon,x+.5,y+.5);
        if(inside&&distance>2&&source[index+3]>=24){
          interiorPixels++;
          const delta=Math.max(...[0,1,2,3].map(channel=>Math.abs(source[index+channel]-rendered[index+channel])));
          maxInteriorRgbaDelta=Math.max(maxInteriorRgbaDelta,delta);
          if(delta===0)equalInteriorPixels++;
          else if(interiorMismatches.length<12)interiorMismatches.push({x,y,distance,
            source:Array.from(source.slice(index,index+4)),actual:Array.from(rendered.slice(index,index+4))});
        }else if(!inside&&distance>2){
          exteriorPixels++;
          if(rendered[index+3]){
            visibleExteriorPixels++;
            if(exteriorLeaks.length<12)exteriorLeaks.push({x,y,distance,alpha:rendered[index+3]});
          }
        }else if(distance<=2){
          boundaryPixels++;if(rendered[index+3])boundaryVisiblePixels++;
        }
      }
      let left=width,top=height,right=-1,bottom=-1,occupiedPixels=0,visiblePixelsOutsideRoi=0;
      for(let y=0;y<height;y++)for(let x=0;x<width;x++){
        const alpha=rendered[(y*width+x)*4+3];
        if(alpha&&!(x>=roi.left&&x<roi.right&&y>=roi.top&&y<roi.bottom))visiblePixelsOutsideRoi++;
        if(alpha>=24){
          occupiedPixels++;left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);
        }
      }
      const measuredBounds=occupiedPixels?{left,top,width:right-left+1,height:bottom-top+1}:null;
      const boundsError=measuredBounds?Math.max(...['left','top','width','height'].map(key=>Math.abs(measuredBounds[key]-bounds[key]))):null;
      const samplePoint=(label,point)=>{
        const x=Math.max(0,Math.min(width-1,Math.floor(point.x))),y=Math.max(0,Math.min(height-1,Math.floor(point.y)));
        const index=(y*width+x)*4,projected=matrixPoint(drawMatrix,point);
        return {label,sourcePoint:{x:point.x,y:point.y},pixel:{x,y},
          inside:insidePolygon(polygon,point.x,point.y),edgeDistance:edgeDistance(polygon,point.x,point.y),
          source:Array.from(source.slice(index,index+4)),actual:Array.from(rendered.slice(index,index+4)),
          projected,projectionError:Math.hypot(projected.x-point.x,projected.y-point.y)};
      };
      const landmarkProbes=[samplePoint('pivot',entry.pivot),samplePoint('tip',entry.tip),
        ...[.25,.5,.75].map(fraction=>samplePoint(`axis-${fraction}`,{
          x:entry.pivot.x+(entry.tip.x-entry.pivot.x)*fraction,
          y:entry.pivot.y+(entry.tip.y-entry.pivot.y)*fraction,
        }))];
      const contourProbes=[0,.25,.5,.75].map(fraction=>{
        const index=Math.floor(polygon.length*fraction),point=polygon[index];
        return {...samplePoint(`contour-${index}`,{x:point[0],y:point[1]}),vertexIndex:index};
      });
      // This canary runs after readback and cannot contaminate the comparison.
      // An accidentally retained tooth clip would prevent the corner paint.
      actual.context.save();actual.context.setTransform(1,0,0,1,0,0);
      actual.context.globalAlpha=1;actual.context.globalCompositeOperation='copy';
      actual.context.fillStyle='#ff00ff';actual.context.fillRect(0,0,1,1);actual.context.restore();
      const clipRestoreCanary=Array.from(actual.context.getImageData(0,0,1,1).data);
      const assertions=[
        {name:'The actual selector resolves this unique child and exact original parent',passed:
          huntTrophySpriteArtV284(entry.speciesId,entry.partId,{stage})===entry
          &&entry.speciesId==='hell-hound-stalker'&&entry.partId==='tooth'
          &&parent.imageSrc===entry.imageSrc&&parent.sha256===entry.sha256
          &&parent.imageWidth===width&&parent.imageHeight===height},
        {name:'The observed production transform is cancelled to source-pixel coordinates',passed:
          identityError<.0001&&draws[0].image===image&&JSON.stringify(draws[0].args)===JSON.stringify([0,0,width,height])},
        {name:'More than 10000 opaque interior pixels have strictly identical RGBA',passed:
          interiorPixels>10000&&equalInteriorPixels===interiorPixels&&maxInteriorRgbaDelta===0},
        {name:'The exterior beyond the 2px antialias band and outside the ROI remains empty',passed:
          exteriorPixels>0&&visibleExteriorPixels===0&&visiblePixelsOutsideRoi===0},
        {name:'The registered alpha bounds match the browser within one raster edge pixel',passed:
          boundsError!==null&&boundsError<=1},
        {name:'Pivot and tip remain visible at their original source coordinates',passed:
          landmarkProbes.slice(0,2).every(value=>value.inside&&value.source[3]>=24&&value.actual[3]>=24&&value.projectionError<.01)},
        {name:'The production renderer restores its matrix and clipping state',passed:
          restoredTransformError<1e-10&&JSON.stringify(clipRestoreCanary)==='[255,0,255,255]'},
      ];
      checks.push({id:entry.id,passed:assertions.every(value=>value.passed),stage,
        imageSrc:entry.imageSrc,registeredSha256:entry.sha256,parentId:parent.id,width,height,
        input,sourceToWorldMatrix:matrixValues(sourceToWorld),compensationMatrix:matrixValues(compensation),
        observedDrawMatrix:matrixValues(drawMatrix),identityError,restoredTransformError,
        roi,registeredAlphaBounds:{...bounds},measuredAlphaBounds:measuredBounds,boundsError,occupiedPixels,
        interiorPixels,equalInteriorPixels,maxInteriorRgbaDelta,interiorMismatches,
        exteriorPixels,visibleExteriorPixels,exteriorLeaks,visiblePixelsOutsideRoi,
        boundaryPixels,boundaryVisiblePixels,landmarkProbes,contourProbes,clipRestoreCanary,assertions});
    }finally{
      for(const {canvas} of [reference,probe,actual]){canvas.width=1;canvas.height=1;}
    }
  }
  return {checks,scope:'Original PNG draw versus actual trophy renderer at compensated source-pixel resolution. The 2px contour band is measured but excluded from strict RGBA equality because clipping antialiases it. Registered SHA values identify the reference; this HTMLImageElement comparison does not independently hash served bytes. No new sprite or campaign coverage is claimed.',
    pixelRule:'Pixel centre inside polygon, more than 2px from every edge, source alpha >= 24; every RGBA channel must match exactly, with no rounding allowance.'};
}
