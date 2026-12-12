/** Source-pixel measurements only. No PNG/runtime/registry is modified. */
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
const dir='production/fps-grips-20261210';
const requested={a:['pistol-trigger','rifle-trigger','rifle-support','shaft-forward'],b:['shaft-rear','blade-hilt','disc-rim','bow-grip'],c:['bow-string','whip-handle','hook-handle','palm-device'],d:['syringe-pinch','canister-grip','wrist-control','mounted-relaxed']};
const observed={a:['cylinder-cradle','index-trigger','underbarrel-cradle','transverse-closed-fist'],b:['shaft-power-wrap','vertical-hilt-wrap','thumb-index-rim-pinch','vertical-bow-wrap'],c:['string-finger-pinch','whip-power-wrap','hook-handle-wrap','cupped-palm'],d:['fine-thumb-index-pinch','open-canister-wrap','wrist-control','relaxed-curl']};
const poses={a:['grip','grip','open','fist'],b:['grip','grip','pinch','grip'],c:['pinch','grip','grip','open'],d:['pinch','grip','open','open']};
// Every coordinate below was read from the AvP images themselves. Right hands
// are entered separately; no mirrored coordinate or Classic measurement is used.
const points={
 a:[
  [[318,95],[232,181]],[[709,96],[793,180]],
  [[304,538],[231,570]],[[718,538],[795,570]],
  [[303,894],[225,946]],[[720,893],[795,946]],
  [[337,1237],[224,1316]],[[687,1237],[800,1316]],
 ],
 b:[
  [[357,112],[231,167]],[[666,112],[794,167]],
  [[302,524],[229,568]],[[721,524],[797,566]],
  [[415,855],[224,949]],[[609,855],[797,949]],
  [[333,1294],[217,1360]],[[690,1296],[804,1358]],
 ],
 c:[
  [[392,110],[222,197]],[[634,110],[800,196]],
  [[356,494],[219,566]],[[658,494],[800,568]],
  [[336,892],[221,953]],[[688,892],[804,954]],
  [[318,1288],[221,1359]],[[698,1283],[801,1358]],
 ],
 d:[
  [[385,82],[233,181]],[[639,82],[790,181]],
  [[333,505],[226,566]],[[691,505],[798,566]],
  [[346,854],[230,941]],[[719,946],[786,875]],
  [[311,1277],[226,1350]],[[714,1277],[797,1355]],
 ],
};
// Finger and thumb contours only, in each nominal row's coordinates. They are
// composition masks over the source image, not synthetic fingers or alpha holes.
const masks={
 a:[
  [[[222,42],[272,16],[333,17],[367,33],[371,59],[323,60],[292,84],[228,115]],[[306,142],[351,121],[369,100],[379,129],[360,166],[320,185],[282,169]]],
  [[[653,37],[683,16],[741,18],[790,43],[796,117],[735,81],[708,63],[652,62]],[[646,102],[675,121],[717,144],[744,169],[700,185],[661,163],[643,130]]],
  [[[243,64],[293,28],[344,17],[391,20],[411,35],[388,55],[338,64],[304,95]],[[307,125],[335,100],[365,92],[371,119],[350,145],[328,159],[300,150]]],
  [[[613,20],[660,18],[713,30],[762,66],[700,96],[666,65],[620,57],[604,37]],[[653,92],[684,101],[713,125],[724,151],[697,159],[675,144],[650,119]]],
  [[[184,57],[208,25],[244,14],[260,34],[248,73],[218,102]],[[277,81],[291,49],[307,37],[316,63],[307,100]],[[331,74],[344,44],[367,41],[377,68],[364,101]],[[375,91],[391,62],[412,73],[420,102],[398,123],[366,120]]],
  [[[764,35],[782,14],[812,22],[842,56],[809,101],[779,75]],[[709,65],[718,39],[737,48],[753,83],[737,102]],[[650,70],[659,43],[681,46],[695,77],[683,102]],[[605,102],[615,77],[635,64],[655,96],[657,120],[625,123]]],
  [[[242,42],[279,23],[331,24],[365,43],[389,65],[389,89],[361,96],[326,85],[280,99]],[[321,86],[365,83],[393,102],[395,132],[370,155],[330,146],[303,119]]],
  [[[634,42],[670,24],[725,23],[765,44],[746,99],[700,85],[663,96],[635,91],[615,67]],[[629,103],[658,84],[702,87],[722,119],[695,148],[655,155],[628,133]]],
 ],
 b:[
  [[[209,42],[252,16],[310,18],[351,27],[391,47],[430,58],[445,82],[422,101],[372,91],[325,115],[270,122]],[[351,104],[397,98],[423,115],[404,140],[363,151],[330,134]]],
  [[[578,83],[595,60],[633,47],[673,29],[718,18],[773,18],[813,43],[756,122],[702,114],[651,93],[601,102]],[[600,113],[628,98],[673,105],[694,135],[660,151],[618,140]]],
  [[[296,25],[322,10],[348,13],[371,32],[368,57],[344,69],[316,60]],[[320,69],[352,64],[377,86],[375,178],[351,220],[326,211],[328,175],[327,133]]],
  [[[655,31],[675,11],[702,13],[729,26],[709,63],[682,70],[658,57]],[[649,85],[674,65],[706,71],[698,133],[698,175],[699,214],[675,222],[651,178]]],
  [[[262,43],[312,16],[357,15],[396,35],[421,62],[429,79],[409,91],[381,71],[339,61],[307,87]],[[309,124],[347,120],[387,102],[415,84],[430,104],[418,130],[385,154],[344,170],[305,153]]],
  [[[593,79],[602,62],[627,36],[666,16],[712,18],[761,44],[716,89],[682,62],[639,71],[612,91]],[[593,104],[608,84],[636,102],[677,123],[716,126],[719,154],[677,171],[639,155],[607,130]]],
  [[[291,29],[316,14],[341,20],[357,42],[350,67],[325,79],[298,69]],[[318,80],[348,74],[374,94],[376,177],[354,218],[329,214],[325,171],[323,129]]],
  [[[670,41],[687,19],[712,15],[738,30],[731,72],[702,79],[676,67]],[[647,93],[673,76],[705,80],[700,131],[698,174],[695,214],[669,219],[650,178]]],
 ],
 c:[
  [[[263,37],[310,24],[361,29],[403,47],[428,67],[432,89],[411,102],[374,84],[333,79],[302,103]],[[307,119],[341,106],[375,106],[414,95],[422,118],[402,143],[365,161],[330,162],[302,143]]],
  [[[588,88],[591,67],[618,45],[660,28],[710,25],[759,37],[721,103],[691,80],[651,83],[612,102]],[[598,96],[639,108],[675,108],[710,121],[722,144],[694,163],[655,161],[618,143],[599,119]]],
  [[[262,54],[300,26],[343,17],[387,26],[424,55],[443,82],[432,105],[407,87],[376,68],[347,83]],[[300,125],[337,109],[377,109],[391,128],[381,155],[345,174],[306,162],[286,144]]],
  [[[581,84],[598,55],[636,26],[681,18],[722,26],[761,55],[679,86],[648,68],[617,87],[591,107]],[[633,127],[649,109],[689,111],[727,126],[742,146],[722,163],[681,175],[646,156]]],
  [[[277,25],[301,-5],[338,-7],[376,8],[399,31],[408,59],[387,72],[365,51],[337,46],[310,65]],[[317,82],[351,76],[378,100],[379,169],[358,195],[333,192],[327,151],[325,119]]],
  [[[617,31],[641,9],[676,-6],[712,-5],[747,25],[716,65],[686,47],[657,51],[636,73],[614,59]],[[645,99],[672,78],[705,82],[700,119],[697,150],[694,193],[666,197],[648,169]]],
  [[[199,54],[220,24],[251,20],[270,46],[263,77],[238,100],[207,91]],[[286,105],[305,79],[325,86],[333,116],[316,138]],[[334,103],[346,76],[370,79],[382,110],[363,137]],[[376,124],[390,99],[413,105],[424,137],[407,159],[373,157]]],
  [[[756,48],[773,21],[803,24],[827,57],[818,93],[785,100],[761,78]],[[692,115],[701,85],[718,79],[736,107],[707,138]],[[642,109],[655,79],[677,78],[690,105],[660,138]],[[601,137],[612,105],[635,99],[649,127],[651,158],[615,159]]],
 ],
 d:[
  [[[246,43],[292,18],[338,18],[375,34],[399,59],[395,80],[371,85],[342,62],[306,68],[274,96]],[[307,113],[341,100],[375,84],[403,76],[418,97],[398,126],[366,147],[327,157],[292,137]]],
  [[[622,57],[646,33],[685,17],[730,18],[777,43],[750,96],[718,68],[681,62],[653,86],[626,81]],[[606,96],[619,76],[647,85],[681,102],[718,114],[733,136],[696,156],[657,148],[625,128]]],
  [[[250,35],[289,13],[330,18],[362,37],[379,65],[372,86],[345,79],[310,74],[281,94]],[[293,140],[329,130],[366,146],[393,151],[410,171],[395,195],[358,212],[319,200],[287,171]]],
  [[[644,37],[678,18],[718,14],[755,36],[742,94],[712,76],[677,80],[652,86],[645,64]],[[616,151],[642,146],[680,131],[716,141],[740,172],[709,202],[672,213],[634,196],[614,174]]],
  [[[230,46],[271,20],[315,15],[357,27],[400,47],[435,81],[421,106],[393,83],[352,72],[315,91],[267,102]],[[305,124],[346,112],[383,117],[402,141],[386,166],[344,183],[303,165]]],
  [[[635,174],[665,144],[692,145],[711,172],[701,205],[675,222],[647,213]],[[619,261],[630,236],[647,249],[646,287],[635,323],[618,337],[612,319],[615,287]]],
  [[[225,53],[269,23],[314,16],[355,27],[395,47],[428,78],[431,101],[409,112],[379,85],[338,73],[301,92],[259,108]],[[294,132],[331,112],[371,113],[404,122],[410,144],[391,162],[354,178],[316,175],[290,154]]],
  [[[594,78],[627,48],[668,27],[711,16],[754,24],[798,54],[765,109],[723,94],[685,73],[645,87],[615,114],[594,101]],[[615,123],[648,114],[688,114],[724,133],[736,155],[706,176],[667,179],[630,164],[613,145]]],
 ],
};
const cutYs={a:[383,767,1151,1535],b:[382,766,1150,1535],c:[380,734,1143,1528],d:[381,765,1148,1526]};
const cropRows={a:[[0,384],[384,384],[768,384],[1152,384]],b:[[0,384],[384,384],[768,384],[1152,384]],c:[[0,384],[384,364],[748,406],[1154,382]],d:[[0,384],[384,384],[768,384],[1152,384]]};
const sources=[],audit=[];
for(const id of ['a','b','c','d']){
 const src='/game/assets/fps/grips-v2/avp-'+id+'.png',bytes=await fs.readFile('public'+src),{data,info}=await sharp(bytes).ensureAlpha().raw().toBuffer({resolveWithObject:true});
 if(info.width!==1024||info.height!==1536)throw Error('Unexpected atlas dimensions '+src);
 const alpha=(point)=>data[(point[1]*info.width+point[0])*4+3];
 const cells=[];
 for(let row=0;row<4;row++)for(let col=0;col<2;col++){
  const index=row*2+col,side=col?'right':'left',x0=col*512,[y0,h]=cropRows[id][row],crop=[x0,y0,512,h];
  const [grip,wrist]=points[id][index];
  if(alpha(wrist)<200)throw Error('Wrist not opaque: '+id+'/'+row+'/'+side+' alpha'+alpha(wrist));
  const y=cutYs[id][row],spans={};
  for(const threshold of [1,8,16,200]){const xs=[];for(let x=x0;x<x0+512;x++)if(alpha([x,y])>=threshold)xs.push(x);spans[threshold]=xs.length?{min:Math.min(...xs),max:Math.max(...xs),pixels:xs.length}:null;}
  if(!spans[8]||!spans[200])throw Error('Missing complete source cut: '+id+'/'+row+'/'+side);
  const exit=[[spans[1].min,y],[spans[1].max,y]];
  const foreground=masks[id][index].map(poly=>poly.map(([x,localY])=>[x,row*384+localY]));
  for(const point of [grip,wrist,...exit,...foreground.flat()])if(point[0]<x0||point[0]>=x0+512||point[1]<y0||point[1]>=y0+h)throw Error('Point outside measured crop: '+id+'/'+row+'/'+side+' '+point);
  const cell={sourceCellId:`avp-${id}-r${row}-${side}`,side,row,role:requested[id][row],requestedRole:requested[id][row],observedRole:observed[id][row],pose:poses[id][row],crop,grip,wrist,exit,foreground,
   note:'New AvP source inspected directly. Native source pixels and all measurements are independent of Classic; finger/thumb contours are composition estimates, not a canonical anatomy certificate.'};
  if(id==='a'&&row===0)cell.note+=' Observed C-wrap with bent index: do not call this an index-on-trigger pose; use the actual trigger-index row1 for that task.';
  if(id==='a'&&row===1)cell.gripChannel=col?{axis:[[702,499],[735,580]],widthPx:30,uncertaintyPx:6}:{axis:[[320,499],[287,580]],widthPx:30,uncertaintyPx:6};
  if(id==='b'&&row===1)cell.gripChannel=col?{axis:[[701,455],[743,605]],widthPx:26,uncertaintyPx:6}:{axis:[[321,455],[280,605]],widthPx:26,uncertaintyPx:6};
  if(id==='d'&&row===2&&col===1){cell.pose='pinch';cell.interactionTip=[627,1104];cell.note+=' Down-pointing index has a separate interactionTip; grip is a palm anchor so the entire arm is not magnified to place a near-cut fingertip. No held-object channel is inferred.';}
  cells.push(cell);audit.push({id:cell.sourceCellId,wristAlpha:alpha(wrist),gripAlpha:alpha(grip),exitY:y,exitSpans:spans,gripChannel:cell.gripChannel??null,foregroundPolygons:foreground.length});
 }
 sources.push({src,width:info.width,height:info.height,sha256:createHash('sha256').update(bytes).digest('hex'),cells});
}
const result={schema:1,family:'avp',status:'generated-unvalidated; source-pixels-measured; not-certified-1to1',coordinateSystem:'absolute original PNG pixels',inspection:'All four original AvP sheets opened and row/column pose crops inspected; source files never modified. Row extents use actual alpha gaps, including variable C row boundaries.',exitPolicy:'Use measured complete cut at the last foreground row, at the complete alpha1 span on the opaque-core cut line. Alpha8/16/200 spans and any fringe are reported separately. Require full cut outside viewport with padding in the renderer.',sources};
await fs.writeFile(dir+'/avp-grip-measurements.json',JSON.stringify(result,null,2)+'\n');
await fs.writeFile(dir+'/avp-grip-alpha-audit.json',JSON.stringify({schema:1,sourceSha256:Object.fromEntries(sources.map(s=>[s.src,s.sha256])),cells:audit},null,2)+'\n');
console.log('Measured',sources.length,'sources',audit.length,'cells; all wrists alpha>=200; no images or runtime files changed.');
