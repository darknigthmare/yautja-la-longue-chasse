import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readdir,readFile} from 'node:fs/promises';
import sharp from 'sharp';

const root='public/game/mobility/mounts';
const paths=(await readdir(root)).filter(file=>/^(4\d|50)_.+\.svg$/.test(file)).sort();
assert.equal(paths.length,10);
for(const file of paths) {
  const svg=await readFile(root+'/'+file);
  const webp=await sharp(svg).resize(480,320).webp({quality:83,alphaQuality:90}).toBuffer();
  const meta=await sharp(webp).metadata();
  const stats=await sharp(webp).stats();
  assert(meta.hasAlpha && meta.width===480 && meta.height===320);
  assert(stats.channels[3].min===0 && stats.channels[3].max===255);
  const converted={path:root+'/'+file.replace(/\.svg$/,'.webp'),bytes:webp.length,
    sha256:createHash('sha256').update(webp).digest('hex'),content:webp.toString('base64')};
  console.log('MOUNT_WEBP '+JSON.stringify(converted));
}
