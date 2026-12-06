import sharp from 'sharp';
import { readFile, writeFile } from 'node:fs/promises';
const root = 'art-source/clan-war-v243';
const units = JSON.parse(await readFile('app/game/data/clanWarUnitArtV243.json', 'utf8')).entries;
const props = JSON.parse(await readFile('app/game/data/clanWarMissionArtV243.json', 'utf8')).terrain;
const patients = JSON.parse(await readFile('app/game/data/clanWarCasualtyArtV243.json', 'utf8')).entries;
const audit = JSON.parse(await readFile(`${root}/art-extraction-audit.json`, 'utf8'));
const svg = (width, height, body) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${body}</svg>`);
const label = (x, y, text, size = 17) => `<text x="${x}" y="${y}" fill="#182522" font-family="sans-serif" font-size="${size}">${text}</text>`;
const line = (x1, y1, x2, y2, color = '#875c2a') => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${color}" stroke-width="2" fill="none"/>`;
const cross = (x, y) => `<circle cx="${x}" cy="${y}" r="3" stroke="#be4f3b" stroke-width="1" fill="none"/>`;
async function sprite(frame, scale, left, top) {
  return { input: await sharp('public' + frame.src).resize({ width: Math.max(1, Math.round(frame.width * scale)), height: Math.max(1, Math.round(frame.height * scale)), fit: 'fill' }).png().toBuffer(), left: Math.round(left), top: Math.round(top) };
}

const contact = [], labels = [], cellW = 280, cellH = 240, cols = 8;
for (const [i, record] of audit.frames.entries()) {
  const left = (i % cols) * cellW, top = Math.floor(i / cols) * cellH;
  const scale = Math.min(230 / record.width, 185 / record.height);
  contact.push(await sprite({ src: '/' + record.file.replace(/^public\//, ''), width: record.width, height: record.height }, scale, left + (cellW - record.width * scale) / 2, top + 23));
  labels.push(label(left + 8, top + 218, `${record.jobId} #${record.frameIndex + 1}`, 12));
}
const contactHeight = Math.ceil(audit.frames.length / cols) * cellH;
contact.push({ input: svg(cols * cellW, contactHeight, labels.join('')), left: 0, top: 0 });
await sharp({ create: { width: cols * cellW, height: contactHeight, channels: 4, background: '#c4ccca' } }).composite(contact).png().toFile(`${root}/qa/contact-sheet.png`);

const composition = [], annotations = [], rigs = [];
for (const [sideIndex, facing] of ['right', 'left'].entries()) {
  const carrier = units.find(entry => entry.unitId === 'W3-U17' && entry.facing === facing && entry.actionSemantic === 'carry-patient');
  const patient = patients.find(entry => entry.facing === facing && entry.state === 'carried');
  const bodyHeight = 300, scale = bodyHeight / carrier.referenceBodyHeight, patientScale = bodyHeight / patient.referenceBodyHeight;
  for (const [i, frame] of carrier.frames.entries()) {
    const baseX = i * 420 + 210, groundY = sideIndex * 390 + 350;
    const x = baseX - frame.pivot[0] * scale, y = groundY - frame.pivot[1] * scale;
    const anchorX = x + frame.passengerAnchor[0] * scale, anchorY = y + frame.passengerAnchor[1] * scale;
    const px = anchorX - patient.supportAnchor[0] * patientScale, py = anchorY - patient.supportAnchor[1] * patientScale;
    composition.push(await sprite(patient.frame, patientScale, px, py));
    composition.push(await sprite(frame, scale, x, y));
    annotations.push(line(i * 420 + 25, groundY, i * 420 + 395, groundY, '#8a9993'));
    annotations.push(cross(anchorX, anchorY));
    annotations.push(label(i * 420 + 25, sideIndex * 390 + 29, `U17 + U19 · ${facing} · ${i + 1}`));
    rigs.push({ facing, frame: i, bodyHeight, carrierScale: scale, patientScale, shoulderSupport: [anchorX, anchorY], carrierSource: frame.src, patientSource: patient.frame.src });
  }
  const ground = patients.find(entry => entry.facing === facing && entry.state === 'ground');
  const gs = bodyHeight / ground.referenceBodyHeight;
  composition.push(await sprite(ground.frame, gs, 120 + sideIndex * 760, 1040 - ground.frame.pivot[1] * gs));
  annotations.push(label(120 + sideIndex * 760, 870, `U19 au sol · ${facing} · même échelle adulte`));
}
composition.push({ input: svg(1680, 1100, annotations.join('')), left: 0, top: 0 });
await sharp({ create: { width: 1680, height: 1100, channels: 4, background: '#c4ccca' } }).composite(composition).png().toFile(`${root}/qa/carrier-patient-composition.png`);

const haulLayers = [], haulMarks = [], haulRigs = [];
for (const [sideIndex, facing] of ['right', 'left'].entries()) {
  const haul = units.find(entry => entry.unitId === 'W3-U19' && entry.facing === facing && entry.actionSemantic === 'cargo-haul');
  const sledFacing = facing === 'right' ? 'left' : 'right';
  const sled = props.find(prop => prop.id === `mission-convoy-sled-${sledFacing}`);
  const scale = 200 / haul.referenceBodyHeight, sledScale = 85 / sled.referenceHeight;
  for (const [i, frame] of haul.frames.entries()) {
    const originX = i * 420, ground = sideIndex * 320 + 285;
    const baseX = originX + (facing === 'right' ? 110 : 300), sledX = originX + (facing === 'right' ? 310 : 110);
    const x = baseX - frame.pivot[0] * scale, y = ground - frame.pivot[1] * scale;
    const sx = sledX - sled.pivot[0] * sledScale, sy = ground - sled.pivot[1] * sledScale;
    const grip = [x + frame.ropeAnchor[0] * scale, y + frame.ropeAnchor[1] * scale];
    const hitch = [sx + sled.hitchAnchor[0] * sledScale, sy + sled.hitchAnchor[1] * sledScale];
    haulMarks.push(line(...grip, ...hitch));
    haulMarks.push(cross(...grip), cross(...hitch));
    haulMarks.push(label(originX + 12, sideIndex * 320 + 28, `U19 traction · ${facing} · ${i + 1}`, 16));
    haulLayers.push(await sprite(sled, sledScale, sx, sy), await sprite(frame, scale, x, y));
    haulRigs.push({ facing, frame: i, grip, hitch, ropeAnchor: frame.ropeAnchor, hitchAnchor: sled.hitchAnchor, sled: sled.id });
  }
}
haulLayers.push({ input: svg(1680, 640, haulMarks.join('')), left: 0, top: 0 });
await sharp({ create: { width: 1680, height: 640, channels: 4, background: '#c4ccca' } }).composite(haulLayers).png().toFile(`${root}/qa/haul-hitch-composition.png`);
await writeFile(`${root}/qa/composition-geometry.json`, JSON.stringify({ schema: 'yautja.clan-war-composition-geometry.v243', humanArtValidated: false, canonCertified: false, carrierPatient: rigs, haul: haulRigs }, null, 2) + '\n');
console.log(JSON.stringify({ contactFrames: audit.frames.length, carrierPatientCompositions: rigs.length, haulCompositions: haulRigs.length }));
