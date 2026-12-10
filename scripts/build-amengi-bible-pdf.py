#!/usr/bin/env python3
"""Readable Amengi bible: implemented native adaptations and planned full scenarios."""
from pathlib import Path
import re
import json
from html import escape
from urllib.parse import urljoin
from reportlab.pdfgen import canvas
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, PageBreak, LongTable, TableStyle, KeepTogether, Image, Table
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'docs/campagne/amengi/BIBLE_AMENGI.md'
OUT = SOURCE.with_suffix('.pdf')
FONTS = Path('/usr/share/fonts/truetype/dejavu')
for name, filename in [('Body','DejaVuSans.ttf'),('Body-Bold','DejaVuSans-Bold.ttf'),('Body-Italic','DejaVuSans-Oblique.ttf')]:
    pdfmetrics.registerFont(TTFont(name, str(FONTS / filename)))
pdfmetrics.registerFontFamily('Body',normal='Body',bold='Body-Bold',italic='Body-Italic',boldItalic='Body-Bold')
INK = colors.HexColor('#1e302d')
MUTED = colors.HexColor('#49605c')
GOLD = colors.HexColor('#a97832')
styles = {
    'body': ParagraphStyle('Body',fontName='Body',fontSize=9.1,leading=13.8,textColor=INK,spaceAfter=7),
    'h1': ParagraphStyle('H1',fontName='Body-Bold',fontSize=21,leading=26,textColor=INK,spaceBefore=15,spaceAfter=12,keepWithNext=True),
    'h2': ParagraphStyle('H2',fontName='Body-Bold',fontSize=15,leading=20,textColor=INK,spaceBefore=17,spaceAfter=8,keepWithNext=True),
    'h3': ParagraphStyle('H3',fontName='Body-Bold',fontSize=11.5,leading=16,textColor=INK,spaceBefore=12,spaceAfter=7,keepWithNext=True),
    'h4': ParagraphStyle('H4',fontName='Body-Bold',fontSize=10.4,leading=14,textColor=INK,spaceBefore=10,spaceAfter=5,keepWithNext=True),
    'small': ParagraphStyle('Small',fontName='Body',fontSize=8,leading=12,textColor=MUTED,spaceAfter=6),
    'cell': ParagraphStyle('Cell',fontName='Body',fontSize=7.1,leading=10.7,textColor=INK),
    'headcell': ParagraphStyle('HeadCell',fontName='Body-Bold',fontSize=7.1,leading=10.7,textColor=colors.white),
    'code': ParagraphStyle('Code',fontName='Body',fontSize=7.4,leading=10.5,textColor=MUTED,backColor=colors.HexColor('#f0f3f1'),borderPadding=5,spaceAfter=8),
    'card': ParagraphStyle('Card',fontName='Body-Bold',fontSize=10.2,leading=13,textColor=INK,spaceAfter=3),
}
BASE='https://github.com/darknigthmare/yautja-la-longue-chasse/blob/feature/badlands-amengi-campaigns-20261209/docs/campagne/amengi/'
def inline(text):
    text=escape(text.replace('\u2011','-').replace('\u2013','-').replace('\u2014','-'))
    text=re.sub(r'\[([^\]]+)\]\(([^\s]+)\)',lambda m:'<a color="#6e5429" href="'+escape(urljoin(BASE,m[2]),quote=True)+'">'+m[1]+'</a>',text)
    text=re.sub(r'\*\*(.+?)\*\*',r'<b>\1</b>',text)
    text=re.sub(r'(?<!\*)\*([^*]+)\*(?!\*)',r'<i>\1</i>',text)
    text=re.sub(r'`([^`]+)`',r'<font color="#49605c">\1</font>',text)
    return text

def furniture(c,doc):
    w,h=A4
    c.saveState()
    c.setStrokeColor(colors.HexColor('#d2dcd6'));c.setLineWidth(.4);c.line(43,h-32,w-43,h-32)
    c.setFont('Body',7.4);c.setFillColor(MUTED)
    c.drawString(43,h-24,'YAUTJA - LA LONGUE CHASSE / BIBLE AMENGI')
    c.drawString(43,27,'Conception originale - 9 décembre 2026')
    c.drawRightString(w-43,27,str(doc.page))
    c.restoreState()

story=[]
story += [Spacer(1,38),Paragraph('AMENGI',ParagraphStyle('Title',fontName='Body-Bold',fontSize=36,leading=42,textColor=INK)),Spacer(1,11),Paragraph('Sous les idoles<br/>La Première Chasse',styles['h1']),Spacer(1,17),Paragraph('Deux campagnes. Vingt parcours natifs. Vingt identités.',styles['h2']),Spacer(1,13),Paragraph('Bible complète de production pour Yautja - La Longue Chasse. Histoire, déroulement, personnages, lieux, dialogues, choix, persistance, sprites, animation, effets et son.',styles['body']),Spacer(1,16),Paragraph('Les vingt adaptations natives sont implémentées dans HuntCanvas, avec 128 objectifs requis et une reprise à l’insertion. Sept cas navigateur réussissent dans une fixture réduite : accès, sauvegarde, kit, mobile et parcours P01/A01. Deux parcours complets sur vingt sont vérifiés ; les dix-huit autres restent à piloter intégralement. La mise en scène intégrale et les bibliothèques complètes d’animation restent planifiées.',styles['body']),Spacer(1,14),Paragraph('Vingt PNG maîtres conservés. Complément V2 : huit poses clés d’attaque et trois objets, livrés et inspectés. Validation artistique finale humaine en attente.',styles['body']),Spacer(1,16),Paragraph('Les statues de Badlands, le costume originel Boss Films et les restes portés par Alpha NECA fournissent trois familles de références. Les campagnes, les Amengi vivants et leurs équipements sont des créations du projet. Aucune certification de fidélité 1:1 n’est déduite des images produites.',styles['small']),Spacer(1,30),Paragraph('Darknigthmare / 9 décembre 2026 / Intégration native V2',styles['small']),PageBreak()]
lines=SOURCE.read_text(encoding='utf-8').splitlines()
i=0
while i<len(lines):
    line=lines[i].strip()
    if not line:i+=1;continue
    if line.startswith('```'):
        code=[];i+=1
        while i<len(lines) and not lines[i].startswith('```'):code.append(lines[i]);i+=1
        story.append(Paragraph('<br/>'.join(escape(s) for s in code),styles['code']));i+=1;continue
    if line.startswith('|') and i+1<len(lines) and re.match(r'^\|[\s:|\-]+\|$',lines[i+1].strip()):
        table=[];row=0
        while i<len(lines) and lines[i].strip().startswith('|'):
            raw=lines[i].strip()
            if not re.match(r'^\|[\s:|\-]+\|$',raw):
                cells=[x.strip() for x in raw.strip('|').split('|')]
                table.append([Paragraph(inline(x),styles['headcell' if row==0 else 'cell']) for x in cells]);row+=1
            i+=1
        count=max(len(r) for r in table);width=A4[0]-86
        weights=[1]*count
        if count==2:weights=[.34,.66]
        elif count==3:weights=[.25,.37,.38]
        elif count==4:weights=[.17,.23,.33,.27]
        widths=[width*x/sum(weights) for x in weights]
        t=LongTable(table,colWidths=widths,repeatRows=1,hAlign='LEFT')
        t.setStyle(TableStyle([('BACKGROUND',(0,0),(-1,0),INK),('VALIGN',(0,0),(-1,-1),'TOP'),('LEFTPADDING',(0,0),(-1,-1),6),('RIGHTPADDING',(0,0),(-1,-1),6),('TOPPADDING',(0,0),(-1,-1),6),('BOTTOMPADDING',(0,0),(-1,-1),6),('ROWBACKGROUNDS',(0,1),(-1,-1),[colors.HexColor('#f2f5f2'),colors.white]),('LINEBELOW',(0,0),(-1,0),1,GOLD),('LINEBELOW',(0,1),(-1,-1),.3,colors.HexColor('#d6dfd8'))]))
        story.extend([t,Spacer(1,10)]);continue
    heading=re.match(r'^(#{1,4})\s+(.+)$',line)
    if heading:
        level=len(heading[1]);title=heading[2]
        if level==2 and re.match(r'^[45]\. ',title):story.append(PageBreak())
        story.append(Paragraph(inline(title),styles['h'+str(level)]));i+=1;continue
    if re.match(r'^[-*] ',line):
        story.append(Paragraph('• '+inline(line[2:]),styles['body']));i+=1;continue
    if re.match(r'^\d+\.\s+',line):
        story.append(Paragraph(inline(line),styles['body']));i+=1;continue
    if line=='---':story.append(Spacer(1,10));i+=1;continue
    paragraph=[line];i+=1
    while i<len(lines) and lines[i].strip() and not re.match(r'^(#{1,4}\s|\||```|[-*] |\d+\.\s)',lines[i]):paragraph.append(lines[i].strip());i+=1
    story.append(Paragraph(inline(' '.join(paragraph)),styles['body']))
art_manifest=ROOT/'public/game/amengi-v1/runtime/manifest.json'
if art_manifest.exists():
    art=json.loads(art_manifest.read_text())['assets']
    assert len(art)==20,'The visual appendix requires the complete twenty-character delivery.'
    for offset in range(0,20,4):
        story.append(PageBreak())
        story.append(Paragraph('Atlas des vingt Amengi',styles['h1']))
        story.append(Paragraph('Douze références statuaires, quatre références Boss Films, quatre références Alpha NECA. Vingt maîtres en poses fixes conservés ; huit poses clés d’attaque supplémentaires dans le complément V2. Validation artistique finale et bibliothèques complètes d’animation à poursuivre.',styles['small']))
        cells=[]
        for item in art[offset:offset+4]:
            picture=Image(str(ROOT/'public'/item['src'].lstrip('/')),width=220,height=245,kind='proportional',mask='auto')
            era='Paria du présent' if item['era']=='present' else 'Régime ancien'
            cells.append([picture,Spacer(1,5),Paragraph(inline(item['name']),styles['card']),Paragraph(inline(item['id']+' / '+era),styles['small']),Paragraph(inline(item.get('appearanceFamilyShortLabel','Statues Badlands')),styles['small'])])
        grid=Table([cells[:2],cells[2:]],colWidths=[(A4[0]-86)/2]*2,hAlign='LEFT')
        grid.setStyle(TableStyle([('VALIGN',(0,0),(-1,-1),'TOP'),('LEFTPADDING',(0,0),(-1,-1),10),('RIGHTPADDING',(0,0),(-1,-1),10),('TOPPADDING',(0,0),(-1,-1),8),('BOTTOMPADDING',(0,0),(-1,-1),12),('BOX',(0,0),(-1,-1),.3,colors.HexColor('#d2dcd6')),('INNERGRID',(0,0),(-1,-1),.3,colors.HexColor('#d2dcd6'))]))
        story.append(grid)
OUT.parent.mkdir(parents=True,exist_ok=True)
doc=SimpleDocTemplate(str(OUT),pagesize=A4,leftMargin=43,rightMargin=43,topMargin=47,bottomMargin=43,title='Amengi - Les camps cachés et la Première Chasse',author='Darknigthmare - Yautja La Longue Chasse',pageCompression=1)
doc.build(story,onFirstPage=furniture,onLaterPages=furniture)
print(OUT)
