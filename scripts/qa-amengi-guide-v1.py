#!/usr/bin/env python3
"""Exercise the complete offline guide through ordinary browser controls."""
from pathlib import Path
from datetime import datetime, timezone
import hashlib
import json
import os
import re
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
HTML=ROOT/'public/game/amengi-v1/index.html'
OUT=Path(os.environ.get('AMENGI_QA_OUTPUT',str(ROOT/'docs/qa/badlands-amengi-20261209/amengi')))
OUT.mkdir(parents=True,exist_ok=True)
report={'scope':'Offline production guide, twenty static sprites and authored missions; no mission gameplay claim',
        'startedAt':datetime.now(timezone.utc).isoformat(),'htmlSha256':hashlib.sha256(HTML.read_bytes()).hexdigest(),
        'checks':[],'pageErrors':[],'externalRequests':[],'captures':[],'passed':False}

def checked(name,condition=True):
    assert condition,name
    report['checks'].append({'name':name,'passed':True})

def capture(page,name,full=False):
    page.screenshot(path=str(OUT/name),full_page=full)
    report['captures'].append(name)

try:
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or None,headless=True,
          args=['--no-sandbox','--disable-setuid-sandbox','--disable-dev-shm-usage'])
        context=browser.new_context(viewport={'width':1440,'height':1000},locale='fr-FR')
        context.route('http://**/*',lambda route:(report['externalRequests'].append(route.request.url),route.abort()))
        context.route('https://**/*',lambda route:(report['externalRequests'].append(route.request.url),route.abort()))
        page=context.new_page();page.on('pageerror',lambda e:report['pageErrors'].append(str(e)))
        page.goto(HTML.as_uri());page.locator('body[data-ready=true]').wait_for()
        checked('twenty independent character cards',page.locator('.sprite-card').count()==20)
        for y in range(0,3200,700):
            page.evaluate('(y)=>scrollTo(0,y)',y);page.wait_for_timeout(80)
        checked('twenty embedded images decode',page.locator('.sprite-card img').evaluate_all('(imgs)=>imgs.length===20&&imgs.every(i=>i.complete&&i.naturalWidth>0)'))
        page.evaluate('scrollTo(0,0)');capture(page,'01-twenty-amengi.png',True)
        for family,total,per_era in [('badlands-statues',12,6),('boss-films-1987',4,2),('alpha-neca-remains',4,2)]:
            page.locator('[data-family="'+family+'"]').click()
            checked(f'{family} reference filter has {total} distinct characters',page.locator('.sprite-card').count()==total)
            for era in ['present','ancestral']:
                page.locator('[data-era="'+era+'"]').click()
                checked(f'{family} intersects {era} with {per_era} characters',page.locator('.sprite-card').count()==per_era)
            page.locator('[data-era=all]').click()
        page.locator('[data-family=all]').click()
        revised=['AME-P03','AME-P05','AME-P08','AME-P10','AME-I02','AME-I03','AME-I07','AME-I08']
        for identity in revised:
            page.locator('.sprite-card[data-person="'+identity+'"]').click()
            page.locator('.revision-comparison summary').click()
            page.locator('.revision-comparison img').first.wait_for()
            page.wait_for_function("Array.from(document.querySelectorAll('.revision-comparison img')).every(i=>i.complete&&i.naturalWidth>0)")
            checked(identity+' exposes both its archived and revised image',page.locator('.revision-comparison img').count()==2)
            if identity=='AME-P05':
                checked('visible shield equipment remains separate from future attachment states',page.get_by_role('heading',name='Équipement visible',exact=True).count()==1 and page.get_by_role('heading',name='Accessoires à produire',exact=True).count()==1)
                page.locator('.comparison-grid').scroll_into_view_if_needed()
                capture(page,'07-alpha-revision-comparison.png',True)
            page.keyboard.press('Escape')
        page.locator('.sprite-card[data-person="AME-P01"]').click()
        checked('retained statue character has no fictitious previous version',page.locator('.revision-comparison').count()==0)
        page.keyboard.press('Escape')
        page.get_by_role('button',name='Parias · 10',exact=True).click()
        checked('present filter contains ten parias',page.locator('.sprite-card').count()==10)
        page.get_by_role('button',name='Ancien régime · 10',exact=True).click()
        checked('ancestral filter contains ten imperial characters',page.locator('.sprite-card').count()==10)
        page.get_by_role('searchbox').fill('regent de la fosse')
        checked('accent-insensitive role search',page.locator('.sprite-card').count()==1)
        page.locator('.sprite-card').click();page.locator('#character[open]').wait_for()
        checked('regent file and role use the same individual ID','AME-I10' in page.locator('#character-id').inner_text() and 'AME-I10.png' in page.get_by_role('link',name='PNG original').get_attribute('href'))
        checked('separate WebP download',page.get_by_role('link',name='Télécharger le WebP').get_attribute('download')=='AME-I10.webp')
        capture(page,'02-regent-detail.png')
        page.keyboard.press('Escape');page.get_by_role('searchbox').fill('');page.get_by_role('button',name='Tous · 20',exact=True).click()
        page.get_by_role('combobox',name='Fond des sprites').select_option('light')
        checked('light background works',page.locator('body').get_attribute('data-stage')=='light')
        capture(page,'03-light-alpha-review.png')
        page.get_by_role('combobox',name='Fond des sprites').select_option('checker')
        checked('checkerboard background works',page.locator('body').get_attribute('data-stage')=='checker')
        page.get_by_role('tab',name='Sous les idoles',exact=True).click()
        checked('ten present missions',page.locator('#present .mission').count()==10)
        page.locator('#present .mission summary').first.click()
        checked('mission has steps, assets, animation and dialogue',all(page.locator('#present .mission-body').first.get_by_role('heading',name=x,exact=True).is_visible() for x in ['Déroulement','Décors et objets à produire','Animations à produire','Dialogue original']))
        capture(page,'04-present-mission.png',True)
        page.locator('#present .cast button').first.click()
        checked('mission links to its actual character','AME-P01' in page.locator('#character-id').inner_text())
        page.keyboard.press('ArrowRight');checked('character next control', 'AME-P02' in page.locator('#character-id').inner_text())
        page.keyboard.press('Escape');page.get_by_role('tab',name='La Première Chasse',exact=True).click()
        checked('ten ancestral missions',page.locator('#ancestral .mission').count()==10)
        page.get_by_role('tab',name='Bible complète',exact=True).click()
        expected_headings=[match[1] for line in (ROOT/'docs/campagne/amengi/BIBLE_AMENGI.md').read_text().splitlines() if (match:=re.match(r'^#{1,4}\s+(.+)$',line))]
        checked('all bible sections embedded in source order',page.locator('#bible h2, #bible h3, #bible h4, #bible h5').all_text_contents()==expected_headings)
        report['bibleRenderedWords']=len(page.locator('#bible').inner_text().split())
        checked('mission status explicitly visible','non jouables' in page.locator('body').inner_text())
        mobile=browser.new_context(viewport={'width':390,'height':844},locale='fr-FR')
        mp=mobile.new_page();mp.on('pageerror',lambda e:report['pageErrors'].append(str(e)))
        mp.goto(HTML.as_uri());mp.locator('body[data-ready=true]').wait_for()
        size=mp.evaluate('({width:innerWidth,scroll:document.documentElement.scrollWidth})')
        checked('390 pixel gallery has no document overflow',size['scroll']<=size['width']+1)
        capture(mp,'05-mobile-gallery.png')
        mp.locator('.sprite-card').first.click()
        checked('mobile character dialog fits',mp.locator('#character').evaluate('(d)=>d.getBoundingClientRect().width<=innerWidth'))
        capture(mp,'06-mobile-character.png')
        mp.keyboard.press('Escape');mp.get_by_role('tab',name='Bible complète',exact=True).click()
        size=mp.evaluate('({width:innerWidth,scroll:document.documentElement.scrollWidth})')
        checked('bible tables scroll inside mobile page',size['scroll']<=size['width']+1)
        checked('no external dependency requested',not report['externalRequests'])
        checked('no JavaScript page error',not report['pageErrors'])
        report['passed']=True
        mobile.close();context.close();browser.close()
except Exception as error:
    report['failure']=str(error)
    raise
finally:
    report['finishedAt']=datetime.now(timezone.utc).isoformat()
    (OUT/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
    print(json.dumps({k:report[k] for k in ['passed','checks','pageErrors','captures']},ensure_ascii=False,indent=2))
