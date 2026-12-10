import fs from 'node:fs/promises';
import { FileBlob, SpreadsheetFile, Workbook } from '@oai/artifact-tool';

const root = '/workspace/scratch/fc986ffe88ca';
const outputDir = `${root}/outputs/audit_reprise4_20261210`;
const baselinePath = '/workspace/scratch/aedbd76ecc0e/audit_sources/AUDIT_PRIORITES_YAUTJA_RESULTAT_20261209.xlsx';
await fs.mkdir(outputDir, { recursive: true });
const mode = process.argv[2] ?? 'inspect';
if (mode === 'inspect') {
  const wb = await SpreadsheetFile.importXlsx(await FileBlob.load(baselinePath));
  const info = await wb.inspect({kind: 'sheet', include: 'id,name', maxChars: 2000});
  await fs.writeFile(`${outputDir}/baseline-inspection.ndjson`, info.ndjson);
  const preview = await wb.render({sheetName:'Priorités',range:'A1:G19',scale:1,format:'png'});
  await fs.writeFile(`${outputDir}/baseline-priorities.png`,new Uint8Array(await preview.arrayBuffer()));
  console.log(info.ndjson);
  console.log('Baseline rendered without editing.');
  process.exit(0);
}
if (mode === 'render-final') {
  const file = process.argv[3];
  if (!file) throw new Error('Provide the exact saved workbook path.');
  const wb = await SpreadsheetFile.importXlsx(await FileBlob.load(file));
  const receipt = JSON.parse(await fs.readFile(`${outputDir}/sheet-build-receipt.json`, 'utf8'));
  if (!Number.isInteger(receipt.lastRow) || receipt.lastRow < 27 || receipt.lastRow > 60) throw new Error('A matching sheet build receipt is required for complete final rendering.');
  for (const [label,range] of [['overview','A1:G15'],['priorities','A12:G22'],['evidence',`A24:G${receipt.lastRow}`]]) {
    const blob = await wb.render({sheetName:'Reprise 4 10-12',range,scale:1,format:'png'});
    await fs.writeFile(`${outputDir}/saved-${label}.png`,new Uint8Array(await blob.arrayBuffer()));
  }
  const check = await wb.inspect({kind:'table',range:"'Reprise 4 10-12'!B5:G10",include:'values,formulas',tableMaxRows:6,tableMaxCols:6,maxChars:3000});
  await fs.writeFile(`${outputDir}/saved-inspection.ndjson`,check.ndjson);
  console.log(check.ndjson);
  process.exit(0);
}
if (!['draft','final'].includes(mode)) throw new Error(`Unknown mode ${mode}`);
const dataPath = process.argv[3] ?? `${root}/audit_update_staging/workbook_data_draft.json`;
const data = JSON.parse(await fs.readFile(dataPath,'utf8'));
if (mode === 'final' && (!data.finalized || !data.sourceCommit || !data.evidenceApproved)) {
  throw new Error('Final source and evidence must be explicitly supplied before final export.');
}
if (mode === 'final' && !/^[0-9a-f]{40}$/.test(data.sourceCommit)) {
  throw new Error('The final source must be a complete immutable commit SHA.');
}
if (data.priorities.length !== 10 || new Set(data.priorities.map(p=>p.rank)).size !== 10) {
  throw new Error('Exactly ten uniquely ranked priorities are required.');
}
const wb = Workbook.create();
const sheet = wb.worksheets.add('Reprise 4 10-12');
const font = 'Helvetica Neue';
const dark = '#233B50';
const body = '#202B35';
const muted = '#667589';
const pale = '#F2F2F2';
const line = '#D8E0E7';
const activeRange = sheet.getRange('A1:G60');
activeRange.format.font = {name:font,size:10,color:body};
activeRange.format.verticalAlignment = 'center';
activeRange.format.rowHeight = 14;
activeRange.format.wrapText = true;
sheet.showGridLines = false;
sheet.tabColor = dark;
const widths = {A:2.83203125,B:6,C:31,D:56,E:54,F:54,G:21};
for (const [col,width] of Object.entries(widths)) sheet.getRange(`${col}1:${col}60`).format.columnWidth = width;
sheet.getRange('B2').values = [['Yautja : consolidation et dix priorités']];
sheet.getRange('B2:G2').format.font = {name:font,size:14,bold:true,color:dark};
sheet.getRange('B2:G2').format.rowHeight = 22;
sheet.getRange('B2:G2').format.wrapText = false;
sheet.getRange('B2:G2').format.borders = {bottom:{style:'thin',color:line}};
sheet.getRange('B3').values = [['Reprise 4 10-12']];
sheet.getRange('B3:G3').format.font.color = muted;
sheet.getRange('B3:G3').format.wrapText = false;
sheet.getRange('A1:G1').format.rowHeight = 15;
sheet.getRange('A4:G4').format.rowHeight = 14;
const links=[];
const addLink=(cell,label,url)=>{
  if (!/^https:\/\/(github\.com|yautja-la-longue-chasse\.vercel\.app)(\/|$)/.test(url)) throw new Error(`Unsupported public source URL for ${cell}`);
  if(mode==='final' && /^https:\/\/github\.com\/darknigthmare\/yautja-la-longue-chasse\/?$/.test(url)) throw new Error(`An exact source link is required for ${cell}`);
  sheet.getRange(cell).values=[[label]];
  sheet.getRange(cell).format.font={name:font,size:10,color:'#336B87',underline:'single'};
  links.push({cell,url,label});
};
const summaryRows = data.summaryRows.slice(0,5);
for (const [i,row] of summaryRows.entries()) {
  const r=5+i;
  sheet.getRange(`C${r}`).values=[[row.label]];
  sheet.getRange(`D${r}`).values=[[row.value]];
  sheet.getRange(`E${r}`).values=[[row.detail]];
  sheet.getRange(`F${r}`).values=[[row.status]];
  sheet.getRange(`C${r}`).format.font.bold=true;
  sheet.getRange(`C${r}:G${r}`).format.rowHeight=30;
  if(row.url) addLink(`G${r}`,'Source',row.url);
  sheet.getRange(`C${r}:G${r}`).format.autofitRows();
}
sheet.getRange('C10').values=[['Priorités suivies']];
sheet.getRange('D10').formulas=[['=COUNT(B13:B22)']];
sheet.getRange('D10').setNumberFormat('0');
sheet.getRange('D10').format.horizontalAlignment='right';
sheet.getRange('E10').values=[[data.observationLabel]];
sheet.getRange('E10:G10').format.font={name:font,size:10,italic:true,color:muted};
sheet.getRange('E10:G10').format.rowHeight=28;
sheet.getRange('C10:G10').format.autofitRows();
sheet.getRange('A11:G11').format.rowHeight=6;
const headers=['Ordre','Chantier','État vérifié','À poursuivre','Condition de sortie','Preuve'];
sheet.getRange('B12:G12').values=[headers];
sheet.getRange('B12:G12').format={fill:pale,font:{name:font,size:10,bold:true,color:body},horizontalAlignment:'center',verticalAlignment:'center',rowHeight:14};
for(const [i,p] of data.priorities.entries()) {
  const r=13+i;
  const verifiedState = p.status ? `${p.status}\n${p.state}` : p.state;
  sheet.getRange(`B${r}:F${r}`).values=[[p.rank,p.title,verifiedState,p.next,p.acceptance]];
  sheet.getRange(`B${r}`).format.horizontalAlignment='right';
  sheet.getRange(`B${r}`).setNumberFormat('0');
  sheet.getRange(`C${r}`).format.font.bold=true;
  sheet.getRange(`B${r}:G${r}`).format.borders={bottom:{style:'thin',color:'#E8EDF1'}};
  sheet.getRange(`B${r}:G${r}`).format.rowHeight=84;
  if(p.sourceUrl) addLink(`G${r}`,p.sourceLabel??'Source',p.sourceUrl);
  sheet.getRange(`B${r}:G${r}`).format.autofitRows();
}
sheet.getRange('A12').values=[['x']];
sheet.getRange('A12').format.font.color='#BCC6CD';
sheet.getRange('A23:G23').format.rowHeight=6;
sheet.getRange('B24:G24').format={fill:'#E9EFF3',font:{name:font,size:10,bold:true,color:dark},rowHeight:18};
sheet.getRange('C24').values=[['Preuves et limites par source']];
sheet.getRange('A24').values=[['x']];
sheet.getRange('A24').format.font.color='#BCC6CD';
sheet.getRange('A25:G25').format.rowHeight=6;
sheet.getRange('C26:G26').values=[['Chantier','Source exacte','Contrôle observé','Portée et suite','Preuve']];
sheet.getRange('C26:G26').format={fill:pale,font:{name:font,size:10,bold:true,color:body},horizontalAlignment:'center',verticalAlignment:'center',rowHeight:14};
for (const [i,p] of data.evidenceRows.entries()) {
  const r=27+i;
  sheet.getRange(`C${r}:F${r}`).values=[[p.area,p.source,p.result,p.limit]];
  sheet.getRange(`C${r}:G${r}`).format.rowHeight=56;
  sheet.getRange(`C${r}:G${r}`).format.borders={bottom:{style:'thin',color:'#E8EDF1'}};
  sheet.getRange(`C${r}`).format.font.bold=true;
  if(p.url) addLink(`G${r}`,'Preuve',p.url);
  sheet.getRange(`C${r}:G${r}`).format.autofitRows();
}
const limitRow=28+data.evidenceRows.length;
sheet.getRange(`B${limitRow}:G${limitRow}`).format={fill:'#E9EFF3',font:{name:font,size:10,bold:true,color:dark},rowHeight:18};
sheet.getRange(`C${limitRow}`).values=[['Historique conservé']];
sheet.getRange(`A${limitRow}`).values=[['x']];
sheet.getRange(`A${limitRow}`).format.font.color='#BCC6CD';
for (const [i,p] of data.historyRows.entries()) {
  const r=limitRow+2+i;
  sheet.getRange(`C${r}:F${r}`).values=[[p.label,p.source,p.result,p.limit]];
  sheet.getRange(`C${r}:G${r}`).format.rowHeight=56;
  if(p.url) addLink(`G${r}`,'Source',p.url);
  sheet.getRange(`C${r}:G${r}`).format.autofitRows();
}
const lastRow=limitRow+1+data.historyRows.length;
sheet.freezePanes.freezeRows(12);
sheet.freezePanes.freezeColumns(3);
wb.recalculate();
const initial=sheet.getRange('D10').values[0][0];
if(initial!==10) throw new Error(`Priority count did not calculate: ${initial}`);
sheet.getRange('B13').values=[[null]];
wb.recalculate();
if(sheet.getRange('D10').values[0][0]!==9) throw new Error('Cleared priority did not update the count.');
sheet.getRange('B13').values=[[data.priorities[0].rank]];
wb.recalculate();
const inspection=await wb.inspect({kind:'table',range:"'Reprise 4 10-12'!B5:G10",include:'values,formulas',tableMaxRows:6,tableMaxCols:6,maxChars:4000});
const errors=await wb.inspect({kind:'match',searchTerm:'#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A|#NUM!|#NULL!|#SPILL!|#CALC!',options:{useRegex:true,maxResults:30},summary:'New sheet formula errors'});
await fs.writeFile(`${outputDir}/sheet-inspection.ndjson`,inspection.ndjson);
await fs.writeFile(`${outputDir}/sheet-formula-errors.ndjson`,errors.ndjson);
await fs.writeFile(`${outputDir}/sheet-links.json`,JSON.stringify(links,null,2));
await fs.writeFile(`${outputDir}/sheet-build-receipt.json`,JSON.stringify({stage:mode,sourceData:dataPath,lastRow,priorityCount:initial,changedInputCount:9,restoredPriorityCount:sheet.getRange('D10').values[0][0],nativeLinks:links.length,newGameExecutionPerformed:false},null,2));
for (const [label,range] of [['overview','A1:G15'],['priorities','A12:G22'],['evidence',`A24:G${lastRow}`]]) {
  const image=await wb.render({sheetName:sheet.name,range,scale:1,format:'png'});
  await fs.writeFile(`${outputDir}/new-${label}.png`,new Uint8Array(await image.arrayBuffer()));
}
const xlsx=await SpreadsheetFile.exportXlsx(wb);
await xlsx.save(`${outputDir}/reprise-sheet.xlsx`);
console.log(JSON.stringify({status:'NEW_SHEET_AUTHORED',stage:mode,priorities:10,links:links.length,lastRow,outputDir}));
