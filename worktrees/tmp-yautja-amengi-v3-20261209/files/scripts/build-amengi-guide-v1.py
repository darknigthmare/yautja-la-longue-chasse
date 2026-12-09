#!/usr/bin/env python3
"""Build the offline production guide from the authored bible and verified art exports."""
from pathlib import Path
from html import escape
from urllib.parse import urljoin
import base64
import json
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
BASE = 'https://github.com/darknigthmare/yautja-la-longue-chasse/blob/feature/badlands-amengi-production-v3-20261209/'
SOURCE = ROOT / 'docs/campagne/amengi'

def inline(text):
    text = escape(text)
    text = re.sub(r'\[([^\]]+)\]\(([^\s]+)\)', lambda m: '<a href="'+escape(urljoin(BASE+'docs/campagne/amengi/',m[2]),quote=True)+'" target="_blank" rel="noopener">'+m[1]+'</a>',text)
    text = re.sub(r'\*\*(.+?)\*\*',r'<strong>\1</strong>',text)
    text = re.sub(r'(?<!\*)\*([^*]+)\*(?!\*)',r'<em>\1</em>',text)
    return re.sub(r'`([^`]+)`',r'<code>\1</code>',text)

def markdown(text):
    lines=text.splitlines(); out=[]; i=0
    while i<len(lines):
        line=lines[i].strip()
        if not line:i+=1;continue
        if line.startswith('```'):
            code=[];i+=1
            while i<len(lines) and not lines[i].startswith('```'):code.append(lines[i]);i+=1
            out.append('<pre><code>'+escape('\n'.join(code))+'</code></pre>');i+=1;continue
        if line.startswith('|') and i+1<len(lines) and re.match(r'^\|[\s:|\-]+\|$',lines[i+1].strip()):
            rows=[];head=True
            while i<len(lines) and lines[i].strip().startswith('|'):
                row=lines[i].strip()
                if not re.match(r'^\|[\s:|\-]+\|$',row):
                    tag='th' if head else 'td'
                    rows.append('<tr>'+''.join('<'+tag+'>'+inline(c.strip())+'</'+tag+'>' for c in row.strip('|').split('|'))+'</tr>');head=False
                i+=1
            out.append('<div class="table-scroll"><table>'+''.join(rows)+'</table></div>');continue
        h=re.match(r'^(#{1,4})\s+(.+)$',line)
        if h:
            level=min(len(h[1])+1,5)
            out.append('<h'+str(level)+'>'+inline(h[2])+'</h'+str(level)+'>');i+=1;continue
        if re.match(r'^[-*] ',line):
            items=[]
            while i<len(lines) and re.match(r'^[-*] ',lines[i].strip()):
                items.append('<li>'+inline(lines[i].strip()[2:])+'</li>');i+=1
            out.append('<ul>'+''.join(items)+'</ul>');continue
        if re.match(r'^\d+\.\s+',line):
            items=[]
            while i<len(lines) and re.match(r'^\d+\.\s+',lines[i].strip()):
                items.append('<li>'+inline(re.sub(r'^\d+\.\s+','',lines[i].strip()))+'</li>');i+=1
            out.append('<ol>'+''.join(items)+'</ol>');continue
        if line=='---':out.append('<hr>');i+=1;continue
        para=[line];i+=1
        while i<len(lines) and lines[i].strip() and not re.match(r'^(#{1,4}\s|\||```|[-*] |\d+\.\s)',lines[i]):para.append(lines[i].strip());i+=1
        out.append('<p>'+inline(' '.join(para))+'</p>')
    return '\n'.join(out)

data=json.loads((SOURCE/'campaigns.json').read_text())
manifest=json.loads((ROOT/'public/game/amengi-v1/runtime/manifest.json').read_text())
production_v3=json.loads((ROOT/'public/game/amengi-v1/production-v3/manifest.json').read_text())
assert len(manifest['assets'])==20 and len(data['roster'])==20
for person in data['roster']:
    art=next(a for a in manifest['assets'] if a['id']==person['id'])
    webp=ROOT/'public'/art['src'].lstrip('/')
    person['art']={**art,'data':'data:image/webp;base64,'+base64.b64encode(webp.read_bytes()).decode(), 'originalUrl':'./'+person['id']+'.png'}
    if art.get('previous'):
        prior=ROOT/'public'/art['previous']['src'].lstrip('/')
        person['art']['previous']={**art['previous'],'data':'data:image/webp;base64,'+base64.b64encode(prior.read_bytes()).decode()}
    person['productionStatus']='sprite_static'
    cycle=next((c for c in production_v3['cycles'] if c['characterId']==person['id']),None)
    if cycle:
        person['additionalWalkCycle']={'frameCount':len(cycle['frames']),'phaseSource':cycle['phaseSource']}
        person['productionStatus']='static-master-with-walk-cycle'
assert data['nativeRuntimeV1']['missionCount']==20 and data['nativeRuntimeV1']['requiredObjectiveCount']==128
assert all(len(m['nativeRuntimeV1']['objectives'])>1 for c in data['campaigns'] for m in c['missions'])
data['status']='full-bible-specified-native-adaptations-implemented'
data['appearanceFamilies']=manifest.get('appearanceFamilies',[])
template=(ROOT/'scripts/templates/amengi-guide-v1.html').read_text()
qualification=data['nativeRuntimeV1'].get('browserQualificationV3',{})
native_status='20 adaptations natives implémentées dans HuntCanvas · 128 objectifs requis. P04 possède une conduite de skiff ; A10 assemble progressivement son matériel. '
if qualification.get('successClaimed') is True:
    routes=qualification.get('qualifiedMissionIds',[])
    labels=[key.replace('AME-P-M','P').replace('AME-A-M','A') for key in routes]
    native_status+=str(len(routes))+' parcours vérifiés sur cette révision dans une fixture réduite : '+', '.join(labels)+'. '
else:
    native_status+='Qualification navigateur V3 en cours. Les sept cas P01/A01 et interfaces de la V2 restent des preuves historiques. '
native_status+='La mise en scène intégrale, les autres parcours non qualifiés et les bibliothèques complètes d’animation restent à poursuivre.'
payload=json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c').replace('>','\\u003e').replace('&','\\u0026')
bible=(SOURCE/'BIBLE_AMENGI.md').read_text()+'\n\n# Production V3 : conduite et assemblage\n\n'+(SOURCE/'PRODUCTION_V3.md').read_text()
html=template.replace('@@DATA@@',payload).replace('@@BIBLE@@',markdown(bible)).replace('@@BASE@@',BASE).replace('@@NATIVE_STATUS@@',escape(native_status))
out=ROOT/'public/game/amengi-v1/index.html'
if '--check' in sys.argv:
    assert out.read_text()==html,'Amengi guide is stale; run scripts/build-amengi-guide-v1.py'
    print('Verified offline Amengi guide')
else:
    out.parent.mkdir(parents=True,exist_ok=True);out.write_text(html)
    print(str(out)+' ('+str(len(html.encode()))+' bytes)')
