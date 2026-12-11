/** Register measured windows of one complete generated sprite on the existing
 * animation skeleton. Every body pixel comes from the same approved-for-export
 * source image; joint overlap is retained, hidden anatomy is not fabricated. */
import { mkdirSync, readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const root = process.cwd(), input = resolve(process.argv[2] ?? 'production/workshop-v264/generated');
const id = 'observations-upgraded';
const dir = resolve(root, `public/assets/user-variants/${id}`);
mkdirSync(dir, { recursive: true });
const full = resolve(dir, 'full.png');
copyFileSync(resolve(input, 'exec-652b2ff7-8cfd-4a63-a5ea-0af3e96d51d7.png'), full);
copyFileSync(resolve(input, 'exec-f0db7c30-b9b9-4a33-b217-d2d9c5e38e72.png'), resolve(dir, 'dreads.png'));
const meta = await sharp(full).metadata();
if (meta.width !== 1024 || meta.height !== 1536 || !meta.hasAlpha) throw new Error('Unexpected source registration');
const sourceHash = createHash('sha256').update(readFileSync(full)).digest('hex');
const scale = 344 / 1504;
const point = ([x, y]) => ({ x: +(128 + (x - 512) * scale).toFixed(5), y: +(22 + (y - 12) * scale).toFixed(5) });
const mirror = points => points.map(([x, y]) => [1024 - x, y]);
const upperArm = [[294,265],[385,295],[409,365],[349,514],[298,565],[223,531],[222,470],[255,353]];
const forearm = [[246,470],[322,502],[304,605],[249,756],[170,786],[149,729],[183,603],[209,519]];
const hand = [[165,706],[239,724],[262,795],[250,908],[184,933],[128,901],[124,822],[144,754]];
const thigh = [[354,704],[502,714],[509,843],[485,1004],[461,1115],[356,1119],[303,1030],[313,851]];
const shin = [[350,1005],[459,1042],[427,1165],[397,1389],[374,1449],[273,1420],[280,1307],[301,1148]];
const foot = [[278,1366],[397,1376],[418,1482],[413,1525],[250,1525],[244,1470]];
const partsSpec = [
  ['head','head','Tête',40,[[400,0],[624,0],[645,180],[610,279],[600,331],[424,331],[414,279],[379,180]]],
  ['torso','torso','Torse',25,[[378,277],[450,280],[512,294],[574,280],[646,277],[692,335],[660,430],[650,595],[633,697],[391,697],[374,595],[364,430],[332,335]]],
  ['pelvis','pelvis','Bassin couvert',27,[[385,607],[639,607],[681,771],[657,866],[512,846],[367,866],[343,771]]],
  ['upper-arm-back','armBackUpper','Bras arrière',18,upperArm],
  ['forearm-back','armBackLower','Avant-bras arrière',19,forearm],
  ['hand-back','handBack','Main arrière',20,hand],
  ['upper-arm-front','armFrontUpper','Bras avant',45,mirror(upperArm)],
  ['forearm-front','armFrontLower','Avant-bras avant',46,mirror(forearm)],
  ['hand-front','handFront','Main avant',47,mirror(hand)],
  ['thigh-back','legBackUpper','Cuisse arrière',8,thigh],
  ['shin-back','legBackLower','Jambe arrière',9,shin],
  ['foot-back','footBack','Pied arrière',10,foot],
  ['thigh-front','legFrontUpper','Cuisse avant',12,mirror(thigh)],
  ['shin-front','legFrontLower','Jambe avant',13,mirror(shin)],
  ['foot-front','footFront','Pied avant',14,mirror(foot)],
];
const parts = [], receipts = [];
for (const [slot, bone, name, z, points] of partsSpec) {
  const left = Math.max(0, Math.floor(Math.min(...points.map(p => p[0])))), top = Math.max(0, Math.floor(Math.min(...points.map(p => p[1]))));
  const width = Math.min(meta.width, Math.ceil(Math.max(...points.map(p => p[0])))) - left;
  const height = Math.min(meta.height, Math.ceil(Math.max(...points.map(p => p[1])))) - top;
  const polygon = points.map(([x,y]) => `${x-left},${y-top}`).join(' ');
  const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><polygon points="${polygon}" fill="white"/></svg>`);
  const crop = await sharp(full).extract({ left, top, width, height }).png().toBuffer();
  const dst = resolve(dir, `${slot}.png`);
  await sharp(crop).composite([{ input: mask, blend: 'dest-in' }]).png().toFile(dst);
  const xy = point([left, top]);
  parts.push({ id: `${id}-${slot}`, variantId: id, slot, name, src: `/assets/user-variants/${id}/${slot}.png`, bone, z,
    placement: { ...xy, width: +(width*scale).toFixed(5), height: +(height*scale).toFixed(5) }, removable: false });
  receipts.push({ slot, sourceWindow: { left, top, width, height }, sourcePolygon: points,
    sha256: createHash('sha256').update(readFileSync(dst)).digest('hex') });
}
parts.push({ id: `${id}-dreads`, variantId: id, slot: 'dreads', name: 'Predlocks Assassin à bagues rouges',
  src: `/assets/user-variants/${id}/dreads.png`, bone: 'head', z: 17,
  placement: { x: 86, y: 18, width: 84, height: 83 }, removable: true });
const bindSource = { pelvis:[512,676], torso:[512,676], head:[512,299],
  armBackUpper:[337,348], armBackLower:[271,520], handBack:[193,746],
  armFrontUpper:[687,348], armFrontLower:[753,520], handFront:[831,746],
  legBackUpper:[421,769], legBackLower:[398,1052], footBack:[337,1400],
  legFrontUpper:[603,769], legFrontLower:[626,1052], footFront:[687,1400] };
const variant = { id, name:'Assassin / Upgraded · The Predator (2018)', referenceId:'assassin-upgrade-neca-unarmored-2018',
  description:'Anatomie géante propre à l’Assassin : crâne allongé, épaules massives, peau olive à reliefs et quatre mandibules. État sans exopeau protectrice d’après la figurine NECA ; prédlocks détachables à bagues rouges.',
  fullBodySrc:`/assets/user-variants/${id}/full.png`, bindPoints: { root:{x:128,y:366}, ...Object.fromEntries(Object.entries(bindSource).map(([key,value]) => [key,point(value)])) },
  artStatus:'generated-unvalidated',
  fidelityNote:'Sprite généré d’après NECA Assassin 2018, puis charnières de figurine retirées. Quinze fenêtres du même corps fournissent les calques articulés et conservent les pigments de la tête au corps. Surfaces cachées et dos reconstruits, angles opposés non certifiés, overlaps articulaires à contrôler en mouvement. La planche générative de segments a été refusée ; ces calques sont des extractions mesurées de l’image entière, pas de nouvelles anatomies peintes. Aucune fidélité franchise 1:1 approuvée.',
  defaultPartIds:parts.map(p=>p.id), weaponEntryIds:[] };
const manifestPath=resolve(root,'app/game/data/userHunterVariants.json');
let manifestSource=readFileSync(manifestPath,'utf8');
const manifest=JSON.parse(manifestSource);
// Preserve the exact text of every historical record, including its numeric
// formatting. Re-export is allowed only when the installed record is identical.
function appendRecords(arrayName, entries) {
  const added=[];
  for (const entry of entries) {
    const previous=manifest[arrayName].find(value=>value.id===entry.id);
    if (previous) {
      if (JSON.stringify(previous)!==JSON.stringify(entry)) throw new Error(`Review changed registration before replacing ${entry.id}`);
    } else added.push(entry);
  }
  if (!added.length) return;
  const begin=manifestSource.indexOf(`  "${arrayName}": [`);
  const end=manifestSource.indexOf('\n  ]',begin);
  if(begin<0||end<0) throw new Error(`Unsupported catalogue format ${arrayName}`);
  const serialized=added.map(entry=>JSON.stringify(entry,null,2).split('\n').map(line=>'    '+line).join('\n')).join(',\n');
  manifestSource=manifestSource.slice(0,end)+',\n'+serialized+manifestSource.slice(end);
}
appendRecords('variants',[variant]); appendRecords('parts',parts);
writeFileSync(manifestPath,manifestSource);
const out=resolve(root,'production/workshop-v264');mkdirSync(out,{recursive:true});
writeFileSync(resolve(out,'upgraded-registration.json'),JSON.stringify({schemaVersion:1,sourceHash,sourceDimensions:{width:1024,height:1536},
  coordinateScale:scale,variant,parts:receipts,artStatus:'generated-unvalidated',validation:'technical-export-only'},null,2)+'\n');
console.log(JSON.stringify({variant:id,bodyParts:15,removableAccessories:1,sourceHash}));
