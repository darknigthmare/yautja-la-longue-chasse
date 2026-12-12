import fs from 'node:fs';
import {createHash} from 'node:crypto';
import sharp from 'sharp';

// Working pixel traces after direct inspection of the full untouched sources.
// Opposite-side finger masks start from the visibly corresponding outline, but
// palm/wrist anchors below are independently selected per actual source cell.
const specs={
 b:[
  {role:'shaft-rear',pose:'grip',grips:[[350,117],[674,117]],wrists:[[246,186],[778,186]],foreground:[[[225,37],[315,16],[377,25],[421,56],[412,101],[365,123],[277,119]],[[279,104],[369,102],[393,130],[367,162],[317,163],[276,141]]]},
  {role:'blade-hilt',pose:'grip',grips:[[315,528],[709,528]],wrists:[[248,589],[777,589]],foreground:[[[275,417],[329,403],[360,420],[345,446],[307,460],[278,452]],[[298,450],[365,447],[382,491],[378,578],[335,604],[301,579]]]},
  {role:'disc-rim',pose:'pinch',grips:[[355,865],[665,865]],wrists:[[246,971],[777,971]],foreground:[[[242,818],[329,791],[383,801],[425,834],[404,858],[361,840],[301,846]],[[269,872],[327,891],[387,872],[422,847],[414,894],[320,947],[277,922]]]},
  {role:'bow-grip',pose:'grip',grips:[[321,1280],[701,1282]],wrists:[[247,1373],[779,1373]],foreground:[[[286,1176],[327,1168],[352,1184],[335,1213],[303,1221],[286,1201]],[[297,1212],[357,1218],[379,1266],[367,1357],[327,1386],[300,1357]]]},
 ],
 c:[
  {role:'bow-string',pose:'pinch',grips:[[392,101],[630,101]],wrists:[[247,198],[779,198]],foreground:[[[291,56],[400,29],[445,38],[462,65],[449,92],[400,83],[357,103],[316,110]],[[285,111],[344,117],[389,137],[374,183],[347,206],[307,188]]]},
  {role:'whip-handle',pose:'grip',grips:[[350,506],[673,506]],wrists:[[244,589],[780,589]],foreground:[[[249,429],[331,413],[388,433],[433,476],[418,503],[381,468],[331,463],[295,483]],[[274,477],[328,486],[368,477],[391,508],[372,545],[312,559],[275,535]]]},
  {role:'hook-handle',pose:'grip',grips:[[320,866],[706,866]],wrists:[[248,972],[779,972]],foreground:[[[269,794],[312,779],[359,785],[398,829],[392,855],[360,829],[316,819],[283,839]],[[293,839],[344,842],[375,876],[371,925],[334,955],[302,925]]]},
  {role:'palm-device',pose:'open',grips:[[285,1314],[738,1314]],wrists:[[243,1377],[783,1378]],foreground:[[[287,1297],[325,1284],[345,1268],[359,1299],[347,1325],[314,1337]],[[341,1284],[371,1266],[389,1283],[388,1319],[358,1343],[340,1327]],[[376,1279],[403,1258],[418,1278],[413,1318],[386,1341],[371,1322]]]},
 ],
};
for(const [letter,rows]of Object.entries(specs)){
 const file=`public/game/assets/fps/grips-v2/classic-${letter}.png`,bytes=fs.readFileSync(file),{data,info}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 if(info.width!==1024||info.height!==1536)throw Error('Unexpected atlas dimensions');
 const alpha=(x,y)=>data[(Math.round(y)*info.width+Math.round(x))*4+3];
 let zero=0,solid=0,maxAlpha=0;for(let at=3;at<data.length;at+=4){const a=data[at];if(!a)zero++;if(a>=200)solid++;maxAlpha=Math.max(a,maxAlpha);}
 const cells=[];
 for(let row=0;row<4;row++)for(let col=0;col<2;col++){
  const s=rows[row],x0=col*512,y0=row*384;
  let exitY=-1,core=[];
  for(let y=y0+383;y>=y0+192;y--){const xs=[];for(let x=x0;x<x0+512;x++)if(alpha(x,y)>=200)xs.push(x);if(xs.length>50){exitY=y;core=xs;break;}}
  if(exitY<0)throw Error(`No complete bottom cut ${letter}/${row}/${col}`);
  const exit=[[core[0],exitY],[core.at(-1),exitY]],wrist=s.wrists[col],grip=s.grips[col];
  if(alpha(...wrist)<200)throw Error(`Nonopaque anatomical wrist ${letter}/${row}/${col}: ${alpha(...wrist)}`);
  const foreground=col===0?s.foreground:s.foreground.map(poly=>poly.map(([x,y])=>[1024-x,y]));
  const cellspec={row,col,side:col?'right':'left',role:s.role,suggestedPose:s.pose,crop:[x0,y0,512,384],grip,wrist,exit,foreground,
   gripAlpha:alpha(...grip),wristAlpha:alpha(...wrist),exitAlpha:exit.map(p=>alpha(...p)),
   note:'Source directly inspected. Approximate finger-contour working mask and palm contact; no weapon, trigger, physical dimensions or canonical fidelity inferred.',
   coordinateUncertaintyPx:{grip:9,wrist:8,foreground:10,exit:0}};
  if(letter==='b'&&row===1)cellspec.gripChannel={axis:col===0?[[316,468],[316,588]]:[[709,468],[709,588]],widthPx:40,uncertaintyPx:10};
  cells.push(cellspec);
 }
 fs.writeFileSync(`production/fps-grips-20261210/classic-${letter}-hand-measurements.json`,JSON.stringify({schema:1,source:file,sha256:createHash('sha256').update(bytes).digest('hex'),width:info.width,height:info.height,format:'2columns-by-4rows',measurements:'Absolute source-pixel working measurements after direct view_image inspection; source PNG untouched.',alphaAudit:{maxAlpha,totalPixels:info.width*info.height,alphaZero:zero,alphaAtLeast200:solid},status:'generated-unvalidated; geometry-measured; not-certified-1to1',cells},null,2)+'\n');
 console.log(letter,cells.map(c=>({row:c.row,side:c.side,grip:c.gripAlpha,wrist:c.wristAlpha,exit:c.exit})));
}
