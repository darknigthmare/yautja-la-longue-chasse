import test from "node:test";
import assert from "node:assert/strict";
import { readFile, stat } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { dirname, resolve, join } from "node:path";
import { fileURLToPath } from "node:url";

const root=resolve(dirname(fileURLToPath(import.meta.url)),"..");
const folder=join(root,"art-source/phg-v182/archive");
const name="YAUTJA_PHG_V182_JOTUN_SHOCK_GAUNTLET_DRAFT.zip";
const hash="f345ca9cabe4a91841c221ad77d3efe2f2d29d7814fe0c4567f7f07da668fff3";

test("V182: all six archived binary chunks have their exact sizes",async()=>{
 let total=0;
 for(let i=1;i<=6;i++){
   const path=join(folder,name+".part"+String(i).padStart(2,"0"));
   const {size}=await stat(path);
   assert.equal(size,i===6?505604:589824,path);
   total+=size;
 }
 assert.equal(total,3454724);
});

test("V182: candidate archive byte-level SHA256 is stable",()=>{
 const run=spawnSync(process.execPath,["scripts/restore-phg-v182-candidates.mjs","--check"],
   {cwd:root,encoding:"utf8",timeout:30000});
 assert.equal(run.status,0,run.stderr||run.stdout);
 assert.match(run.stdout,new RegExp(hash));
 assert.match(run.stdout,/3454724 bytes/);
});

test("V182: ZIP has exactly 10 transparent PNGs, valid CRCs and per-file SHA256",()=>{
 const py=[
 "from pathlib import Path",
 "import zipfile,json,io,hashlib",
 "import struct",
 "files=sorted(Path('art-source/phg-v182/archive').glob('*.part*'))",
 "zdata=b''.join(p.read_bytes() for p in files)",
 "with zipfile.ZipFile(io.BytesIO(zdata),'r') as z:",
 " assert len(z.namelist())==13",
 " assert z.testzip() is None",
 " man=json.loads(z.read('manifest-v182.json'))",
 " assert man['visualCertification1to1'] is False",
 " assert man['gameplayIntegrated'] is False",
 " assert len(man['files'])==10",
 " for item in man['files']:",
 "  data=z.read(item['path'])",
 "  assert hashlib.sha256(data).hexdigest()==item['sha256']",
 "  assert data[:8]==b'\\x89PNG\\r\\n\\x1a\\n'",
 "  assert data[24]==8 and data[25]==6, item['path']+' must use RGBA8'",
 "  assert struct.unpack('>II',data[16:24])==(item['width'],item['height'])",
 "  assert item['hasTransparentPixels'] and item['hasVisiblePixels']",
 "print('V182 PNG count, alpha and per-file hashes OK')",
 ].join("\n");
 const run=spawnSync("python3",["-c",py],{cwd:root,encoding:"utf8",timeout:30000});
 assert.equal(run.status,0,run.stderr||run.stdout);
 assert.match(run.stdout,/V182 PNG count/);
});

test("V182: forge offers a non-equippable review image, not a gameplay weapon",async()=>{
 const path=join(root,"public/game/assets/v182/draft/jotun-shock-gauntlet-3q.png");
 const png=await readFile(path);
 assert.equal(png.subarray(1,4).toString("ascii"),"PNG");
 assert.equal(png.readUInt32BE(16),384);
 assert.equal(png.readUInt32BE(20),256);
 assert.equal(png[25],6); // RGBA
 const forge=await readFile(join(root,"app/game/HunterPieceForgeV146.tsx"),"utf8");
 assert.match(forge,/data-phg-v182-shock-gauntlet-candidate/);
 assert.match(forge,/src="\/game\/assets\/v182\/draft\/jotun-shock-gauntlet-3q\.png"/);
 assert.match(forge,/non équipable/);
 assert.match(forge,/Aucun changement d'arme ou de gameplay/);
});

test("V182: bible explicitly disclaims sourced 1-to-1 accuracy and marks crop-only studies",async()=>{
 const doc=await readFile(join(root,"docs/customization/phg-v182/README.md"),"utf8");
 assert.match(doc,/0 pièce validée 1:1/);
 assert.match(doc,/CROP-ONLY/);
 assert.match(doc,/Aucune nouvelle sélection de gauntlet/);
 assert.match(doc,/bras gauche/);
 assert.match(doc,/Jotun/);
});
