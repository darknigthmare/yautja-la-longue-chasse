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
HTML=Path(os.environ.get('AMENGI_GUIDE_HTML',str(ROOT/'public/game/amengi-v1/index.html'))).resolve()
OUT=Path(os.environ.get('AMENGI_QA_OUTPUT',str(ROOT/'docs/qa/badlands-amengi-20261209/amengi')))
OUT.mkdir(parents=True,exist_ok=True)
report={'scope':'Offline production guide, twenty masters, native objective documentation and supplemental art links; this recipe does not qualify mission gameplay',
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
        checked('mission separates implemented objectives from full scenario, assets, animation and dialogue',all(page.locator('#present .mission-body').first.get_by_role('heading',name=x,exact=True).is_visible() for x in ['Objectifs natifs implémentés','Scénario intégral spécifié','Déroulement intégral prévu','Décors et objets à produire','Animations à produire','Dialogue original']))
        checked('all twenty native objective lists contain the 128 required IDs',page.locator('.native-objectives').count()==20 and page.locator('[data-native-objective]').count()==128)
        expected_native=[o['id'] for c in json.loads((ROOT/'docs/campagne/amengi/campaigns.json').read_text())['campaigns'] for m in c['missions'] for o in m['nativeRuntimeV1']['objectives']]
        checked('native objective IDs and source order match the catalogue',page.locator('[data-native-objective]').evaluate_all('(nodes)=>nodes.map(n=>n.dataset.nativeObjective)')==expected_native)
        capture(page,'04-present-mission.png',True)
        page.locator('#present .cast button').first.click()
        checked('mission links to its actual character','AME-P01' in page.locator('#character-id').inner_text())
        page.keyboard.press('ArrowRight');checked('character next control', 'AME-P02' in page.locator('#character-id').inner_text())
        page.keyboard.press('Escape');page.get_by_role('tab',name='La Première Chasse',exact=True).click()
        checked('ten ancestral missions',page.locator('#ancestral .mission').count()==10)
        page.get_by_role('tab',name='Bible complète',exact=True).click()
        def headings(relative):
            return [match[1] for line in (ROOT/relative).read_text().splitlines() if (match:=re.match(r'^#{1,4}\s+(.+)$',line))]
        expected_headings=headings('docs/campagne/amengi/BIBLE_AMENGI.md')+['Production V3 : conduite et assemblage']+headings('docs/campagne/amengi/PRODUCTION_V3.md')
        checked('all bible sections embedded in source order',page.locator('#bible h2, #bible h3, #bible h4, #bible h5').all_text_contents()==expected_headings)
        report['bibleRenderedWords']=len(page.locator('#bible').inner_text().split())
        status=page.locator('[data-native-status]').inner_text()
        catalogue=json.loads((ROOT/'docs/campagne/amengi/campaigns.json').read_text())
        current_qualification=catalogue['nativeRuntimeV1'].get('browserQualificationV3',{})
        qualified=set(current_qualification.get('qualifiedMissionIds',[])) if current_qualification.get('successClaimed') is True else set()
        ordered_ids=[m['id'] for c in catalogue['campaigns'] for m in c['missions']]
        expected_qualified=[identity for identity in ordered_ids if identity in qualified]
        checked('native adaptations and integral scenario keep distinct explicit statuses','20 adaptations natives implémentées' in status and 'La mise en scène intégrale' in status and page.locator('.mission-body').first.get_by_role('heading',name='Scénario intégral spécifié',exact=True,include_hidden=True).count()==1)
        if current_qualification.get('successClaimed') is not True:
            checked('pending V3 qualification and historical V2 evidence are explicit','Qualification navigateur V3 en cours' in status and 'V2 restent des preuves historiques' in status)
        else:
            checked('successful V3 route count follows the qualification data',f'{len(expected_qualified)} parcours vérifiés sur cette révision' in status)
        checked('current route badges exactly follow the V3 qualification data',page.locator('.mission .note[data-browser-qualified=true]').evaluate_all('(nodes)=>nodes.map(n=>n.closest(".mission").id)')==expected_qualified and page.locator('.mission .note[data-browser-qualified=false]').count()==20-len(expected_qualified))
        for campaign in catalogue['campaigns']:
            count=sum(m['id'] in qualified for m in campaign['missions'])
            header=page.locator('#'+campaign['era']+' .campaign-head aside').inner_text()
            checked(campaign['id']+' current route counter follows V3 data',f'{count} parcours complet' in header and 'sur 10 pour cette révision' in header)
        historical=catalogue['nativeRuntimeV1'].get('browserQualification',{})
        historical_ids=historical.get('qualifiedMissionIds',[]) if historical.get('appliesToCurrentSource') is False else []
        for identity in historical_ids:
            if identity not in qualified:
                note=page.locator('#'+identity+' .note').inner_text()
                checked(identity+' prior route proof is explicitly historical V2','vérifié en V2' in note and 'preuve historique ne qualifie pas les changements V3' in note)
        checked('partial checkpoint is not claimed in the implemented scope','sans checkpoint partiel' in page.locator('#present .native-scope').first.inner_text())
        checked('supplemental pose and prop gallery is linked',page.locator('#bible [data-amengi-production-link]').get_attribute('href')=='./production-v2/index.html')
        page.locator('#bible [data-amengi-production-link]').click()
        page.wait_for_function("document.documentElement.dataset.galleryStatus==='ready'")
        checked('linked supplemental gallery has four masters, eight poses and three props',page.locator('.card').count()==15 and page.locator('#props .card').count()==3)
        checked('supplemental image decoding completed',page.evaluate('galleryStatus.loaded===15 && galleryStatus.errors.length===0') and page.locator('.error').count()==0)
        capture_geometry=page.evaluate('({width:innerWidth,height:innerHeight,documentWidth:document.documentElement.scrollWidth,documentHeight:document.documentElement.scrollHeight,dpr:devicePixelRatio})')
        capture_geometry['fullPagePixelCount']=capture_geometry['documentWidth']*capture_geometry['documentHeight']*capture_geometry['dpr']**2
        report['supplementalCaptureGeometry']=capture_geometry
        report['supplementalCaptureScope']='Sequential viewport captures after scrolling; no full-page screenshot claimed.'
        for capture_index,top in enumerate(range(0,capture_geometry['documentHeight'],capture_geometry['height']),1):
            page.evaluate('(y)=>scrollTo(0,y)',top)
            page.wait_for_timeout(60)
            capture(page,f'08-supplemental-poses-props-{capture_index:02d}.png')
        for href in page.locator('a[href]').evaluate_all("nodes=>nodes.filter(n=>!n.hidden).map(n=>n.getAttribute('href'))"):
            if href.startswith(('./','../')):
                from urllib.parse import unquote,urlparse
                checked('local supplemental link resolves: '+href,(Path(unquote(urlparse(page.url).path)).parent/href.split('#')[0]).resolve().is_file())
        page.goto(HTML.as_uri());page.locator('body[data-ready=true]').wait_for()
        page.get_by_role('tab',name='Bible complète',exact=True).click()
        checked('V3 locomotion and assembly gallery is linked',page.locator('#bible').get_by_role('link',name='Marche et atelier V3',exact=True).get_attribute('href')=='./production-v3/index.html')
        page.locator('#bible').get_by_role('link',name='Marche et atelier V3',exact=True).click()
        page.locator('#play').wait_for()
        checked('linked V3 gallery exposes playback and frame controls',page.locator('#frame').get_attribute('max')=='7' and page.locator('#next').count()==1 and page.locator('#previous').count()==1)
        capture(page,'09-linked-v3-gallery.png')
        mobile=browser.new_context(viewport={'width':390,'height':844},locale='fr-FR')
        mobile.route('http://**/*',lambda route:(report['externalRequests'].append(route.request.url),route.abort()))
        mobile.route('https://**/*',lambda route:(report['externalRequests'].append(route.request.url),route.abort()))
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
