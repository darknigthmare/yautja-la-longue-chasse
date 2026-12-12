import assert from "node:assert/strict";
import test from "node:test";
import { REFERENCE_BIOMASKS_V62, PRESERVED_BIOMASKS_V62 } from "../app/game/biomaskCatalogueV62.ts";
import { BIOMASK_EDITIONS, EQUIPPABLE_BIOMASK_EDITIONS } from "../app/game/biomaskEditions.ts";
import { Y_A_U_T_J_A_CONCEPT_MASKS_V133 } from "../app/game/conceptBiomasksV133.ts";
import { drawFpsBiomaskHudV1, fpsBiomaskHudChargeBarV1, fpsBiomaskHudReadoutBottomV1 } from "../app/game/fps/fpsBiomaskHudV1.ts";
import { fpsBiomaskProfileV1 } from "../app/game/fps/fpsBiomaskProfilesV1.ts";
import measurements from "../app/game/fps/fpsBiomaskShapeDataV1.json" with {type:"json"};

const ids=[...REFERENCE_BIOMASKS_V62.map(m=>m.id),"elder",...PRESERVED_BIOMASKS_V62.map(m=>m.id),
  ...EQUIPPABLE_BIOMASK_EDITIONS.map(m=>m.key),...Y_A_U_T_J_A_CONCEPT_MASKS_V133.map(m=>m.id)];
const frame=(maskId,extra={})=>Object.freeze({
  width:844,height:286,maskId,worn:true,vision:"Thermique",zoom:2,fixed:true,reticle:{x:422,y:165},
  health:117,maxHealth:160,energy:65,maxEnergy:90,stamina:78,maxStamina:95,
  weaponName:"Canon",ammo:null,chargeWeapon:"plasma-caster",charge:.46,heat:.75,
  cloaked:false,laser:{active:true},plasmaLock:{point:{x:422,y:165},progress:1},aimDistance:37.28,...extra,
});
function paint(input) {
  const rows=[],rects=[],strokes=[];
  let path=[],depth=0;
  const ctx={
    save(){depth++;},restore(){depth--;},clip(){},rect(){},
    beginPath(){path=[];},moveTo(x,y){path.push([x,y]);},lineTo(x,y){path.push([x,y]);},
    stroke(){strokes.push({path,ink:this.strokeStyle});},
    fillRect(...p){rects.push([this.fillStyle,...p]);},
    measureText(s){return {width:s.length*.61*Number(this.font.match(/([.\d]+)px/)[1])};},
    fillText(...args){rows.push(args);},
  };
  drawFpsBiomaskHudV1(ctx,input);
  assert.equal(depth,0);
  return {rows,rects,strokes};
}

test("the complete wearable catalogue has 475 separate visual profiles and measured silhouettes",()=>{
  assert.equal(ids.length,475);
  assert.deepEqual(Object.keys(measurements).sort(),[...ids].sort());
  const marks=new Set(),guideFamilies=new Set();
  for(const id of ids){
    const profile=fpsBiomaskProfileV1(id);
    assert.equal(profile.id,id);
    assert.equal(profile,fpsBiomaskProfileV1(id));
    const [left,right]=measurements[id];
    assert.equal(profile.alternate[0][0],left*.1);
    assert.equal(profile.alternate[1][0],right*.1);
    for(const [x0,y0,x1,y1] of profile.alternate){
      assert.ok(x0>=1&&x0<=25&&x1>=1&&x1<=25);
      assert.ok(y0>=0&&y0<=y1&&y1<36);
    }
    marks.add(JSON.stringify(profile.alternate));guideFamilies.add(profile.optic);
  }
  assert.equal(marks.size,ids.length);
  assert.equal(guideFamilies.size,14);
  const studies=BIOMASK_EDITIONS.filter(e=>!ids.includes(e.key)).map(e=>e.key);
  for(const unknown of [...studies,"fake-wolf","constructor","__proto__","",null,undefined]){
    assert.equal(fpsBiomaskProfileV1(unknown),fpsBiomaskProfileV1("jungle"));
  }
});

test("the actual painter preserves telemetry, charge, optical centre and native dots across every identity",()=>{
  const signatures=new Set();
  for(const fixed of [false,true]){
    const original=frame("jungle",{fixed}),ref=paint(original),bar=fpsBiomaskHudChargeBarV1(original);
    for(const id of ids){
      const input=frame(id,{fixed}),r=paint(input);
      assert.deepEqual(r.rows,ref.rows,id);
      assert.deepEqual(fpsBiomaskHudChargeBarV1(input),bar);
      assert.deepEqual(r.rects.filter(([ink])=>ink==="#b3a0ff"||ink==="#ff2a1a"),ref.rects.filter(([ink])=>ink==="#b3a0ff"||ink==="#ff2a1a"));
      assert.deepEqual(r.strokes.filter(s=>s.ink==="#ff2a1a"),ref.strokes.filter(s=>s.ink==="#ff2a1a"));
      const guides=r.strokes.filter(s=>s.ink===fpsBiomaskProfileV1(id).palette.sight&&s.path.every(([,y])=>y>145));
      assert.ok(guides.length>0,id);
      for(const {path} of guides)for(const [x,y] of path){
        const radius=Math.hypot(x-input.reticle.x,y-input.reticle.y);
        assert.ok(radius>2&&radius<14,id);
      }
      if(fixed)signatures.add(JSON.stringify(r.strokes[0].path));
    }
  }
  assert.equal(signatures.size,ids.length);
});

test("touch reservations, absent masks and jammed readouts do not leak a model signature",()=>{
  const extra={width:390,height:844,insetTop:120,insetBottom:190,zoom:4,reticle:{x:195,y:388},plasmaLock:null};
  for(const id of ids){
    assert.deepEqual(paint(frame(id,{...extra,worn:false})),{rows:[],strokes:[],rects:[]});
    const jammed=paint(frame(id,{...extra,jammed:true}));
    assert.deepEqual(jammed.rows.map(row=>row[0]),["BIOMASK · SIGNAL BROUILLÉ"]);
    assert.equal(jammed.strokes.length+jammed.rects.length,0);
    const input=frame(id,extra),p=paint(input);
    assert.ok(p.rows.every(([,x,y,width])=>x>=39&&x+width<=351&&y>=120&&y<fpsBiomaskHudReadoutBottomV1(input)));
    assert.ok(p.strokes.every(s=>s.path.every(([x,y])=>x>=0&&x<=390&&y>=120&&y<654)),id);
  }
});
