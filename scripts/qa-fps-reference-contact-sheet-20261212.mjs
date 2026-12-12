/** Derived QA overview. Raw captures remain unchanged and individually linked. */
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import sharp from 'sharp';

const root=process.cwd(),proof='production/fps-reference-20261212';
const input=process.argv[2],output=process.argv[3];
assert.ok(input&&output,'Pass a raw-run directory and a new preview directory');
for(const value of [input,output])assert.ok(path.resolve(value).startsWith(path.resolve(proof)+path.sep),'New grip evidence must remain in its own directory');
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const report=JSON.parse(await fs.readFile(path.join(input,'browser-report.json'),'utf8'));
const records=report.captures.filter(capture=>capture.file?.endsWith('.png')&&capture.observation);
assert.ok(records.length>0,'A technical run with raw presentation captures is required');
const width=1000,tileWidth=480,tileHeight=270,labelHeight=76,top=72,gap=12;
const rows=Math.ceil(records.length/2),height=top+rows*(tileHeight+labelHeight+gap);
const escape=text=>String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const labels=[`<text x="12" y="28" font-size="20">QA · premiers plans FPS · présentations statiques</text>`,`<text x="12" y="52" font-size="14" fill="#b4c5b9">Sources brutes inchangées ; une image dessinée ne certifie pas une prise ou la fidélité1:1.</text>`];
const overlays=[],sources=[];
for(let index=0;index<records.length;index++){
  const record=records[index],file=path.join(input,record.file),bytes=await fs.readFile(file);
  assert.equal(digest(bytes),record.sha256,'The source capture changed: '+file);
  const x=gap+(index%2)*(tileWidth+gap),y=top+Math.floor(index/2)*(tileHeight+labelHeight+gap);
  overlays.push({input:await sharp(bytes).resize(tileWidth,tileHeight,{fit:'contain',background:'#13201d'}).png().toBuffer(),left:x,top:y});
  const observation=record.observation,hands=[observation.foreground?.mode+' · '+observation.format+' · '+observation.action,'Étude générée ; aucune action native dans cette galerie.'];
  const label=observation.selected+' · '+observation.family+' · '+observation.requestedState;
  labels.push(`<text x="${x}" y="${y+tileHeight+21}" font-size="15">${escape(label.length>58?label.slice(0,55)+'…':label)}</text>`);
  hands.forEach((hand,line)=>labels.push(`<text x="${x}" y="${y+tileHeight+42+line*16}" font-size="11" fill="#b4c5b9">${escape(hand)}</text>`));
  sources.push({file:path.relative(root,path.resolve(file)),sha256:record.sha256,selected:observation.selected,family:observation.family,requestedState:observation.requestedState,scope:record.scope});
}
const svg=Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#09120f"/><g font-family="sans-serif" fill="#e3eade">${labels.join('')}</g></svg>`);
await fs.mkdir(output,{recursive:true});
const file=path.join(output,'reference-compositions.png');
await sharp(svg).composite(overlays).png().toFile(file);
await fs.writeFile(path.join(output,'contact-sheet.json'),JSON.stringify({schema:1,kind:'derived-technical-contact-sheet',file,sha256:digest(await fs.readFile(file)),sourceReport:path.join(input,'browser-report.json'),sourceReportSha256:digest(await fs.readFile(path.join(input,'browser-report.json'))),generator:'scripts/qa-fps-reference-contact-sheet-20261212.mjs',generatorSha256:digest(await fs.readFile('scripts/qa-fps-reference-contact-sheet-20261212.mjs')),sources,scope:'Unmodified raw captures resized without aspect-ratio distortion in a labelled comparison sheet. Not new game art, played attacks, ownership, or artistic certification.'},null,2)+'\n');
console.log(JSON.stringify({file,sources:sources.length}));
