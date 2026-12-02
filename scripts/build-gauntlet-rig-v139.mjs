import {readFile,writeFile,mkdir} from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import {createHash} from "node:crypto";
import {buildGauntletRigArtV139} from "../app/game/gauntletRigArtV139.ts";

const catalog=JSON.parse(await readFile("app/game/data/clanWarGauntletCatalogV132.json","utf8")).catalog;
const root="public/game/assets/v139/rig-gauntlets";
const check=process.argv.includes("--check");
const makePng=process.argv.includes("--png");
const out=process.argv.find(x=>x.startsWith("outputs/"))??"outputs/gauntlet-v139-rig";
const records=[];
for(const item of catalog){
 for(const part of ["base","lid"]){
  const source=buildGauntletRigArtV139(item.id,item.theme,part);
  const file=path.join(root,item.id,part+".svg");
  const existing=await readFile(file,"utf8");
  if(existing!==source)throw Error("Source drift: "+file);
  if(makePng){
    const png=await sharp(Buffer.from(source)).png().toBuffer();
    const target=path.join(out,item.id,part+".png");
    await mkdir(path.dirname(target),{recursive:true});
    await writeFile(target,png);
    records.push({id:item.id,part,sha256:createHash("sha256").update(existing).digest("hex")});
  }
 }
}
if(catalog.length!==54)throw Error("Expected exactly 54 models");
if(makePng){await writeFile(path.join(out,"manifest.json"),JSON.stringify({schema:139,modelCount:54,parts:108,oneToOneApproved:0,records},null,2));}
console.log(check?"V139: 54 individual wrist shells and 54 articulated lids verified":"V139: 108 rig alpha PNGs exported");
