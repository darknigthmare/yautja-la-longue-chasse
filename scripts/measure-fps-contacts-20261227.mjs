/** Registers chest and floor pivots in the existing 81 crops. No image changes. */
import assert from "node:assert/strict";
import {readFile, writeFile} from "node:fs/promises";
import sharp from "sharp";

const sheets=JSON.parse(await readFile("app/game/data/fpsEnemyFacingV1.json","utf8")),anchors={};
for(const sheet of sheets){
  const alpha=await sharp("public"+sheet.src).extractChannel("alpha").raw().toBuffer();
  anchors[sheet.id]=sheet.frames.map(c=>{
    const columns=[],xeno=sheet.id.includes("xeno"),tick=sheet.id==="common--spore-tick";
    let feet=0,weight=0;
    for(let y=0;y<c.height;y++){
      let row=0;
      for(let x=0;x<c.width;x++){
        if(alpha[(y+c.y)*sheet.width+c.x+x]<180)continue;
        row++;
        // Use the central mass of the upper chest. A long tail or fingers
        // spread in warning must not pull the whole torso off the aim ray.
        if(y<c.height*(tick?.35:xeno?.25:.28)||y>c.height*(tick?.67:xeno?.45:.49))continue;
        columns[x]=(columns[x]??0)+1;
        weight++;
      }
      if(row>=4)feet=y+1;
    }
    let anchor=0;
    while(weight>0)weight-=2*(columns[anchor++]??0);
    assert.ok(anchor>0&&anchor<c.width&&feet>.89*c.height);
    return [anchor,feet];
  });
}
const file="app/game/data/fpsEnemyPivotsV1.json";
const data="{\n"+Object.entries(anchors).map(([id,cells])=>"  "+JSON.stringify(id)+": "+JSON.stringify(cells)).join(",\n")+"\n}\n";
if(process.argv.includes("--write"))await writeFile(file,data);
else assert.equal(await readFile(file,"utf8"),data);
console.log(Object.values(anchors).flat().length,"appuis mesurés");
