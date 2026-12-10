import fs from 'node:fs/promises';
import {Workbook} from '@oai/artifact-tool';
const base='/workspace/scratch/fc986ffe88ca/outputs/audit_reprise4_20261210';
const model=JSON.parse(await fs.readFile(`${base}/saved-visual-model.json`,'utf8'));
const wb=Workbook.create();const sh=wb.worksheets.add(model.sheet);sh.showGridLines=false;
const colName=n=>String.fromCharCode(64+n);
for(const c of model.columns){if(+c.min<1||+c.max>7)throw Error('Unexpected width');sh.getRange(`${colName(+c.min)}1:${colName(+c.max)}60`).format.columnWidth=+c.width;}
for(const r of model.rows)if(r.ht)sh.getRange(`A${r.r}:G${r.r}`).format.rowHeight=+r.ht;
for(const c of model.cells){const x=sh.getRange(c.ref);x.format=model.styles[c.style].format;x.setNumberFormat(model.styles[c.style].numberFormat);if(c.formula)x.formulas=[['='+c.formula]];else if(c.value!==null)x.values=[[c.value]];}
wb.recalculate();if(sh.getRange('D10').values[0][0]!==10)throw Error('Saved count incorrect');
for(const [name,range]of[['overview','A1:G15'],['priorities','A12:G22'],['evidence',`A24:G${model.lastRow}`]]){
const b=await wb.render({sheetName:sh.name,range,scale:1,format:'png'});await fs.writeFile(`${base}/saved-${name}.png`,new Uint8Array(await b.arrayBuffer()));}
await fs.writeFile(`${base}/saved-model-render-receipt.json`,JSON.stringify({status:'PASS_SAVED_CELL_MODEL_RENDER',sourceSha256:model.sourceSha256,cells:model.cells.length,effectiveStyles:Object.keys(model.styles).length,computedPriorityCount:10,method:model.method,nativeExcelApplicationExecuted:false},null,2));
console.log('Saved cell model rendered; original XLSX unchanged.');
