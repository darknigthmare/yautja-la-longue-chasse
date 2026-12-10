import argparse, hashlib, json, pathlib
import openpyxl

p=argparse.ArgumentParser();p.add_argument('file');p.add_argument('output_dir');a=p.parse_args()
source=pathlib.Path(a.file);out=pathlib.Path(a.output_dir)
raw=source.read_bytes();digest=hashlib.sha256(raw).hexdigest()
wb=openpyxl.load_workbook(source,data_only=False);cached=openpyxl.load_workbook(source,data_only=True)
sheet='Reprise 4 10-12';ws=wb[sheet];cv=cached[sheet]
receipt=json.loads((out/'sheet-build-receipt.json').read_text());last=receipt['lastRow']
assert 27<=last<=60
def rgb(color):
    if color is None:return None
    if color.type=='rgb':return '#'+color.rgb[-6:]
    raise AssertionError(('New sheet has a non-RGB color',color.type))
styles={};cells=[]
for row in ws.iter_rows(min_row=1,max_row=60,min_col=1,max_col=7):
    for c in row:
        sid=c.style_id
        if sid not in styles:
            f=c.font;fmt={'font':{'name':f.name,'size':f.sz,'bold':bool(f.b),'italic':bool(f.i)}}
            color=rgb(f.color)
            if color:fmt['font']['color']=color
            if f.u:fmt['font']['underline']=f.u
            for dest,value in [('horizontalAlignment',c.alignment.horizontal),('verticalAlignment',c.alignment.vertical)]:
                if value:fmt[dest]=value
            fmt['wrapText']=bool(c.alignment.wrap_text)
            if c.fill.patternType=='solid':fmt['fill']=rgb(c.fill.fgColor)
            borders={}
            for name in ['left','right','top','bottom']:
                side=getattr(c.border,name)
                if side and side.style:
                    borders[name]={'style':side.style}
                    color=rgb(side.color)
                    if color:borders[name]['color']=color
            if borders:fmt['borders']=borders
            styles[sid]={'format':fmt,'numberFormat':c.number_format}
        formula=c.value[1:] if c.data_type=='f' else None
        value=cv[c.coordinate].value if formula else c.value
        cells.append({'ref':c.coordinate,'style':sid,'value':value,'formula':formula})
rows=[{'r':str(i),'ht':str(ws.row_dimensions[i].height)} for i in range(1,61) if ws.row_dimensions[i].height is not None]
columns=[]
for i in range(1,8):
    col=openpyxl.utils.get_column_letter(i);dim=ws.column_dimensions[col]
    columns.append({'min':str(i),'max':str(i),'width':str(dim.width)})
assert ws['D10'].value=='=COUNT(B13:B22)' and cv['D10'].value==10
model={'sourceSha256':digest,'sheet':sheet,'cells':cells,'styles':styles,'rows':rows,'columns':columns,'lastRow':last,
       'method':'Read-only model of the exact saved worksheet values, cached formula and effective cell styles. The final XLSX is unchanged. Earlier full-workbook artifact imports exited137 and are retained as separate attempts.'}
(out/'saved-visual-model.json').write_text(json.dumps(model,ensure_ascii=False,indent=2)+'\n')
assert source.read_bytes()==raw
print(json.dumps({'status':'SAVED_WORKSHEET_MODEL_EXTRACTED','sha256':digest,'cells':len(cells),'effectiveStyles':len(styles),'lastRow':last}))
