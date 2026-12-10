#!/usr/bin/env python3
"""Append one artifact-authored sheet while preserving all historical worksheet bytes."""
import copy
import hashlib
import json
from pathlib import Path
import posixpath
import sys
import xml.etree.ElementTree as ET
import zipfile

MAIN='http://schemas.openxmlformats.org/spreadsheetml/2006/main'
REL='http://schemas.openxmlformats.org/officeDocument/2006/relationships'
PKG='http://schemas.openxmlformats.org/package/2006/relationships'
CT='http://schemas.openxmlformats.org/package/2006/content-types'
NS={'m':MAIN,'r':REL,'p':PKG}
tag=lambda x:'{'+MAIN+'}'+x
root=Path('/workspace/scratch/fc986ffe88ca')
base_path=Path('/workspace/scratch/aedbd76ecc0e/audit_sources/AUDIT_PRIORITES_YAUTJA_RESULTAT_20261209.xlsx')
out_dir=root/'outputs/audit_reprise4_20261210'
addon_path=out_dir/'reprise-sheet.xlsx'
output=Path(sys.argv[1]) if len(sys.argv)>1 else out_dir/'AUDIT_PRIORITES_YAUTJA_REPRISE4_20261210.xlsx'
links=json.loads((out_dir/'sheet-links.json').read_text())
name='Reprise 4 10-12'
new_part='xl/worksheets/sheet-reprise4-20261210.xml'
new_rel_part='xl/worksheets/_rels/sheet-reprise4-20261210.xml.rels'

def sig(el):
    return (el.tag,tuple(sorted(el.attrib.items())),el.text or '',tuple(sig(c) for c in el))

def serialize(el,namespace):
    ET.register_namespace('',namespace)
    ET.register_namespace('r',REL)
    return ET.tostring(el,encoding='utf-8',xml_declaration=True)

with zipfile.ZipFile(base_path) as z:
    base={i.filename:z.read(i.filename) for i in z.infolist()}
    infos={i.filename:i for i in z.infolist()}
with zipfile.ZipFile(addon_path) as z:
    addon={i.filename:z.read(i.filename) for i in z.infolist()}
awb=ET.fromstring(addon['xl/workbook.xml'])
ash=list(awb.find(tag('sheets')))
assert len(ash)==1 and ash[0].get('name')==name
arel=ET.fromstring(addon['xl/_rels/workbook.xml.rels'])
target=next(e.get('Target') for e in arel if e.get('Id')==ash[0].get('{'+REL+'}id'))
apart=target.lstrip('/') if target.startswith('/') else posixpath.normpath(posixpath.join('xl',target))
sheet=ET.fromstring(addon[apart])
assert not any(sheet.find(tag(x)) is not None for x in ['drawing','legacyDrawing','tableParts','oleObjects','controls'])

old_styles=ET.fromstring(base['xl/styles.xml'])
new_styles=ET.fromstring(addon['xl/styles.xml'])
old_style_sigs={e.tag:[sig(c) for c in e] for e in old_styles}
STYLE_ORDER=['numFmts','fonts','fills','borders','cellStyleXfs','cellXfs','cellStyles','dxfs','tableStyles','colors','extLst']
def section(root,name):
    e=root.find(tag(name))
    if e is None:
        e=ET.Element(tag(name),{'count':'0'})
        rank=STYLE_ORDER.index(name)
        idx=next((i for i,c in enumerate(root) if c.tag.rsplit('}',1)[-1] in STYLE_ORDER and STYLE_ORDER.index(c.tag.rsplit('}',1)[-1])>rank),len(root))
        root.insert(idx,e)
    return e

maps={}
num_map={}
incoming=new_styles.find(tag('numFmts'))
if incoming is not None:
    dst=section(old_styles,'numFmts')
    next_id=max([163]+[int(e.get('numFmtId')) for e in dst])+1
    for e in incoming:
        clone=copy.deepcopy(e); old_id=int(e.get('numFmtId'))
        num_map[old_id]=next_id; clone.set('numFmtId',str(next_id));next_id+=1;dst.append(clone)
    dst.set('count',str(len(dst)))
for part in ['fonts','fills','borders','dxfs']:
    incoming=new_styles.find(tag(part))
    if incoming is None:continue
    dst=section(old_styles,part); offset=len(dst);maps[part]={i:i+offset for i in range(len(incoming))}
    dst.extend(copy.deepcopy(list(incoming)));dst.set('count',str(len(dst)))
def remap_xf(xf,xfmap=None):
    for attribute,part in [('fontId','fonts'),('fillId','fills'),('borderId','borders')]:
        if attribute in xf.attrib:xf.set(attribute,str(maps[part][int(xf.get(attribute))]))
    if 'numFmtId' in xf.attrib and int(xf.get('numFmtId')) in num_map:xf.set('numFmtId',str(num_map[int(xf.get('numFmtId'))]))
    if xfmap is not None and 'xfId' in xf.attrib:xf.set('xfId',str(xfmap[int(xf.get('xfId'))]))
for part in ['cellStyleXfs','cellXfs']:
    incoming=new_styles.find(tag(part));dst=section(old_styles,part);offset=len(dst)
    maps[part]={i:i+offset for i in range(len(incoming))}
    for e in incoming:
        clone=copy.deepcopy(e);remap_xf(clone,maps['cellStyleXfs'] if part=='cellXfs' else None);dst.append(clone)
    dst.set('count',str(len(dst)))
for e in old_styles:
    previous=old_style_sigs.get(e.tag,[])
    assert [sig(c) for c in list(e)[:len(previous)]]==previous,('Original style altered',e.tag)

strings=[]
if 'xl/sharedStrings.xml' in addon:strings=list(ET.fromstring(addon['xl/sharedStrings.xml']))
for cell in sheet.iter(tag('c')):
    if 's' in cell.attrib:cell.set('s',str(maps['cellXfs'][int(cell.get('s'))]))
    if cell.get('t')=='s':
        v=cell.find(tag('v'));si=strings[int(v.text)];cell.remove(v);cell.set('t','inlineStr')
        inline=ET.SubElement(cell,tag('is'));inline.extend(copy.deepcopy(list(si)))
for row in sheet.iter(tag('row')):
    if 's' in row.attrib:row.set('s',str(maps['cellXfs'][int(row.get('s'))]))
for col in sheet.iter(tag('col')):
    if 'style' in col.attrib:col.set('style',str(maps['cellXfs'][int(col.get('style'))]))
for rule in sheet.iter(tag('cfRule')):
    if 'dxfId' in rule.attrib:rule.set('dxfId',str(maps['dxfs'][int(rule.get('dxfId'))]))

order=['sheetPr','dimension','sheetViews','sheetFormatPr','cols','sheetData','sheetCalcPr','sheetProtection','protectedRanges','scenarios','autoFilter','sortState','dataConsolidate','customSheetViews','mergeCells','phoneticPr','conditionalFormatting','dataValidations','hyperlinks','printOptions','pageMargins','pageSetup','headerFooter','rowBreaks','colBreaks','customProperties','cellWatches','ignoredErrors','smartTags','drawing','legacyDrawing','legacyDrawingHF','drawingHF','picture','oleObjects','controls','webPublishItems','tableParts','extLst']
existing_links=sheet.find(tag('hyperlinks'))
assert existing_links is None,'Native link injection must not overwrite exporter links'
hyperlinks=ET.Element(tag('hyperlinks'))
rels=ET.Element('{'+PKG+'}Relationships')
for i,link in enumerate(links,1):
    rid=f'rIdProof{i}'
    ET.SubElement(hyperlinks,tag('hyperlink'),{'ref':link['cell'],'{'+REL+'}id':rid})
    ET.SubElement(rels,'{'+PKG+'}Relationship',{'Id':rid,'Type':REL+'/hyperlink','Target':link['url'],'TargetMode':'External'})
link_rank=order.index('hyperlinks')
where=next((i for i,c in enumerate(sheet) if c.tag.rsplit('}',1)[-1] in order and order.index(c.tag.rsplit('}',1)[-1])>link_rank),len(sheet))
sheet.insert(where,hyperlinks)

workbook=ET.fromstring(base['xl/workbook.xml'])
sheets=workbook.find(tag('sheets'))
old_sheets=[dict(e.attrib) for e in sheets]
assert name not in [e.get('name') for e in sheets]
new_index=len(sheets);new_id=max(int(e.get('sheetId')) for e in sheets)+1
rid='rIdYautjaReprise420261210'
ET.SubElement(sheets,tag('sheet'),{'name':name,'sheetId':str(new_id),'{'+REL+'}id':rid})
views=workbook.find(tag('bookViews'))
if views is not None:
    for view in views:view.set('activeTab',str(new_index))
for view in sheet.findall('m:sheetViews/m:sheetView',NS):
    view.set('workbookViewId','0');view.set('tabSelected','1')
    for sel in list(view.findall(tag('selection'))):view.remove(sel)
    ET.SubElement(view,tag('selection'),{'pane':'bottomRight','activeCell':'D13','sqref':'D13'})

names=awb.find(tag('definedNames'))
if names is not None:
    dst=workbook.find(tag('definedNames'))
    if dst is None:
        dst=ET.Element(tag('definedNames'));calc=workbook.find(tag('calcPr'))
        workbook.insert(list(workbook).index(calc) if calc is not None else len(workbook),dst)
    for n in names:
        clone=copy.deepcopy(n)
        if 'localSheetId' in clone.attrib:clone.set('localSheetId',str(new_index))
        assert clone.get('name') in ['_xlnm.Print_Area','_xlnm.Print_Titles'],clone.attrib
        dst.append(clone)
calc=workbook.find(tag('calcPr'))
if calc is None:calc=ET.SubElement(workbook,tag('calcPr'))
calc.attrib.update({'calcMode':'autoNoTable','iterate':'1','iterateCount':'100','iterateDelta':'0.001'})

workbook_rels=ET.fromstring(base['xl/_rels/workbook.xml.rels'])
assert rid not in [e.get('Id') for e in workbook_rels]
ET.SubElement(workbook_rels,'{'+PKG+'}Relationship',{'Id':rid,'Type':REL+'/worksheet','Target':'worksheets/'+new_part.rsplit('/',1)[1]})
ct=ET.fromstring(base['[Content_Types].xml'])
ET.SubElement(ct,'{'+CT+'}Override',{'PartName':'/'+new_part,'ContentType':'application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml'})

changed={
 'xl/styles.xml':serialize(old_styles,MAIN),
 'xl/workbook.xml':serialize(workbook,MAIN),
 'xl/_rels/workbook.xml.rels':serialize(workbook_rels,PKG),
 '[Content_Types].xml':serialize(ct,CT),
}
added={new_part:serialize(sheet,MAIN),new_rel_part:serialize(rels,PKG)}
output.parent.mkdir(parents=True,exist_ok=True)
with zipfile.ZipFile(output,'w',compression=zipfile.ZIP_DEFLATED) as z:
    for filename,payload in base.items():z.writestr(infos[filename],changed.get(filename,payload))
    for filename,payload in added.items():z.writestr(filename,payload)

with zipfile.ZipFile(output) as z:
    assert z.testzip() is None
    for filename,payload in base.items():
        if filename not in changed:assert z.read(filename)==payload,filename
    final_wb=ET.fromstring(z.read('xl/workbook.xml'))
    assert [dict(e.attrib) for e in list(final_wb.find(tag('sheets')))[:new_index]]==old_sheets
    original_formula_count=0;original_links=0;preserved=[]
    for filename,payload in base.items():
        if filename.startswith('xl/worksheets/') and filename.endswith('.xml') and '/_rels/' not in filename:
            original_formula_count+=len(list(ET.fromstring(payload).iter(tag('f'))));preserved.append(filename)
        if filename.startswith('xl/worksheets/_rels/'):
            original_links+=sum(1 for e in ET.fromstring(payload) if e.get('Type')==REL+'/hyperlink')
    # Verify original cache values and new hyperlink target set directly from saved XML.
    final_sheet=ET.fromstring(z.read(new_part))
    count_cell=final_sheet.find("m:sheetData/m:row/m:c[@r='D10']",NS)
    assert count_cell.find(tag('f')).text=='COUNT(B13:B22)'
    assert float(count_cell.find(tag('v')).text)==10
    final_rels=ET.fromstring(z.read(new_rel_part))
    assert [e.get('Target') for e in final_rels]==[p['url'] for p in links]
receipt={'status':'PASS_APPEND_AND_HISTORICAL_PRESERVATION','baseline':str(base_path),
         'baselineSha256':hashlib.sha256(base_path.read_bytes()).hexdigest(),'output':str(output),
         'outputSha256':hashlib.sha256(output.read_bytes()).hexdigest(),
         'historicalWorksheetsPreservedByteExact':len(preserved),'historicalWorksheetParts':preserved,
         'historicalFormulasAndCachesPreserved':original_formula_count,
         'historicalNativeLinksPreserved':original_links,'newNativeLinks':len(links),
         'originalStyleDefinitionsAndIndicesPreserved':True,'changedContainerParts':list(changed),
         'addedParts':list(added),'activeSheet':name,'newPriorityCountFormula':'COUNT(B13:B22)',
         'newPriorityCountCachedValue':10,'nativeExcelApplicationExecuted':False,
         'zipPayloadIdentityNotCompressedArchiveIdentity':True}
(out_dir/'append-verification.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(receipt,ensure_ascii=False))
