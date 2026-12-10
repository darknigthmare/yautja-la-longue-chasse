#!/usr/bin/env python3
from playwright.sync_api import sync_playwright
from pathlib import Path
import json, shutil
ROOT=Path(__file__).resolve().parents[1]
HTML=(ROOT/'JOUER_PREDATOR_HOPPER_V0_5.html').read_text(encoding='utf-8')
SHOT=ROOT/'report/screenshots'
if SHOT.exists():
    for p in SHOT.glob('*.png'): p.unlink()
SHOT.mkdir(parents=True,exist_ok=True)
results={'version':'0.5.0','engine':{},'interaction':{},'screenshots':[],'errors':[]}

def page_with(browser, viewport=(1440,900)):
    page=browser.new_page(viewport={'width':viewport[0],'height':viewport[1]})
    errs=[]
    page.on('console',lambda m: errs.append('console:'+m.text) if m.type=='error' else None)
    page.on('pageerror',lambda e: errs.append('pageerror:'+str(e)))
    page.set_content(HTML,wait_until='load'); page.wait_for_timeout(160)
    return page,errs

def shot(page,name,selector=None):
    p=SHOT/f'{name}.png'
    if selector: page.locator(selector).screenshot(path=str(p))
    else: page.screenshot(path=str(p),full_page=True)
    results['screenshots'].append(str(p.relative_to(ROOT)))

with sync_playwright() as p:
    browser=p.chromium.launch(headless=True, executable_path='/usr/bin/chromium', args=['--no-sandbox','--disable-dev-shm-usage'])
    # Full locked outcomes.
    for mode in ['human','predator']:
        page,errs=page_with(browser)
        ok=page.evaluate(f"window.__HOPPER_DLC__.qaAutoplay('{mode}')")
        st=page.evaluate('window.__HOPPER_DLC__.getState()')
        results['engine'][mode]={'pass':bool(ok),'finished':st['finished'],'chapter':st['chapter']+1,'squadStatus':st['squadStatus'],'noise':st.get('noise'),'heat':st.get('heat'),'errors':errs}
        results['errors']+=errs; page.close()

    # Existing human systems: formation, track, patrol penalty.
    page,errs=page_with(browser); page.click('#startHuman'); page.keyboard.press('KeyQ'); page.keyboard.press('KeyT')
    page.evaluate("window.__HOPPER_DLC__.setScene({campaign:'human',chapter:5,room:'r21',x:900,lane:1})")
    before=page.evaluate('window.__HOPPER_DLC__.getState()'); page.keyboard.press('Space'); page.wait_for_timeout(50); after=page.evaluate('window.__HOPPER_DLC__.getState()')
    results['interaction']['human_controls']={'formationChanged':after['formation']!='serrée','trackCount':after['trackCount'],'patrolShots':after['patrolShots'],'disciplineDelta':round(after['discipline']-before['discipline'],2),'noise':round(after['noise'],2)}
    shot(page,'03_hopper_patrol','.stage'); results['errors']+=errs; page.close()

    # Radio ridge.
    page,errs=page_with(browser); page.click('#startHuman'); page.evaluate("window.__HOPPER_DLC__.setScene({campaign:'human',chapter:15,room:'r76',x:760,lane:1,radioIntegrity:100})")
    page.keyboard.press('KeyB'); page.wait_for_timeout(50); st=page.evaluate('window.__HOPPER_DLC__.getState()')
    results['interaction']['radio']={'bursts':st['radioBursts'],'attempts':st['radioAttempts'],'integrity':st['radioIntegrity']}
    shot(page,'05_hopper_radio','.stage'); results['errors']+=errs; page.close()

    # Cover reduces a locked hit.
    page,errs=page_with(browser); page.click('#startHuman'); page.evaluate("window.__HOPPER_DLC__.setScene({campaign:'human',chapter:21,room:'r93',x:720,lane:1,pressure:82,braced:true,noise:70})")
    page.wait_for_timeout(1800); st=page.evaluate('window.__HOPPER_DLC__.getState()')
    results['interaction']['cover']={'braced':st['braced'],'hitsTaken':st['hitsTaken'],'health':round(st['health'],2),'noise':round(st['noise'],2)}
    shot(page,'08_hopper_mobile_perimeter','.stage'); results['errors']+=errs; page.close()

    # Field triage.
    page,errs=page_with(browser); page.click('#startHuman'); page.evaluate("window.__HOPPER_DLC__.setScene({campaign:'human',chapter:19,room:'r87',x:760,lane:1,wounds:{keller:2}})")
    page.keyboard.press('KeyH'); page.wait_for_timeout(40); st=page.evaluate('window.__HOPPER_DLC__.getState()')
    results['interaction']['triage']={'kellerWounds':st['squadWounds']['keller'],'treatments':st['squadTreatments'],'medkits':st['medkits']}
    shot(page,'07_hopper_triage','.stage'); results['errors']+=errs; page.close()

    # V0.5 listen/noise system.
    page,errs=page_with(browser); page.click('#startHuman'); page.evaluate("window.__HOPPER_DLC__.setScene({campaign:'human',chapter:22,room:'r99',x:760,lane:1,noise:64,pressure:74})")
    before=page.evaluate('window.__HOPPER_DLC__.getState()'); page.keyboard.press('KeyL'); page.wait_for_timeout(50); after=page.evaluate('window.__HOPPER_DLC__.getState()')
    results['interaction']['listen']={'listenCount':after['listenCount'],'threatReads':after['threatReads'],'noiseDelta':round(after['noise']-before['noise'],2),'pressureDelta':round(after['pressure']-before['pressure'],2)}
    shot(page,'09_hopper_echo','.stage'); results['errors']+=errs; page.close()

    # V0.5 rally consumes command and increases morale/noise.
    page,errs=page_with(browser); page.click('#startHuman'); page.evaluate("window.__HOPPER_DLC__.setScene({campaign:'human',chapter:25,room:'r108',x:760,lane:1,noise:30,commandPoints:3})")
    before=page.evaluate('window.__HOPPER_DLC__.getState()'); page.keyboard.press('KeyC'); page.wait_for_timeout(50); after=page.evaluate('window.__HOPPER_DLC__.getState()')
    results['interaction']['rally']={'rallyUses':after['rallyUses'],'commandPoints':after['commandPoints'],'moraleDelta':round(after['morale']-before['morale'],2),'noiseDelta':round(after['noise']-before['noise'],2)}
    shot(page,'10_hopper_rain','.stage'); results['errors']+=errs; page.close()

    # Rain passively damps human noise.
    page,errs=page_with(browser); page.click('#startHuman'); page.evaluate("window.__HOPPER_DLC__.setScene({campaign:'human',chapter:24,room:'r105',x:760,lane:1,noise:75})")
    n0=page.evaluate('window.__HOPPER_DLC__.getState().noise'); page.wait_for_timeout(700); n1=page.evaluate('window.__HOPPER_DLC__.getState().noise')
    results['interaction']['rain_noise']={'before':round(n0,2),'after':round(n1,2),'delta':round(n1-n0,2)}
    results['errors']+=errs; page.close()

    # V0.5 route joins + depth shortcut.
    page,errs=page_with(browser); page.click('#startHuman'); page.evaluate("window.__HOPPER_DLC__.setScene({campaign:'human',chapter:22,room:'r96',x:1390,lane:1})")
    page.keyboard.down('KeyD'); page.wait_for_timeout(330); page.keyboard.up('KeyD'); a=page.evaluate('window.__HOPPER_DLC__.getState().room')
    page.evaluate("window.__HOPPER_DLC__.setScene({campaign:'human',chapter:28,room:'r120',x:1390,lane:1})"); page.keyboard.down('KeyD'); page.wait_for_timeout(330); page.keyboard.up('KeyD'); b=page.evaluate('window.__HOPPER_DLC__.getState().room')
    page.evaluate("window.__HOPPER_DLC__.setScene({campaign:'human',chapter:22,room:'r99',x:700,lane:1})"); page.keyboard.press('KeyG'); page.wait_for_timeout(50); c=page.evaluate('window.__HOPPER_DLC__.getState().room')
    results['interaction']['route_v05']={'after_r96':a,'after_r120':b,'depth_r99':c}; results['errors']+=errs; page.close()

    # Existing Predator focus / perch.
    page,errs=page_with(browser); page.click('#startPredator'); page.evaluate("window.__HOPPER_DLC__.setScene({campaign:'predator',chapter:16,room:'r78',x:700,lane:0,vision:'target',cloak:true,preyFocus:'hopper'})")
    for _ in range(4): page.keyboard.press('KeyB')
    page.keyboard.press('KeyX'); page.wait_for_timeout(40); st=page.evaluate('window.__HOPPER_DLC__.getState()')
    results['interaction']['predator_focus']={'focus':st['preyFocus'],'focusCycles':st['focusCycles'],'perch':st['perch']}
    results['errors']+=errs; page.close()

    # Medicomp now raises heat.
    page,errs=page_with(browser); page.click('#startPredator'); page.evaluate("window.__HOPPER_DLC__.setScene({campaign:'predator',chapter:19,room:'r87',x:650,lane:0,vision:'thermal',cloak:true,alert:25,health:52,medicompUses:2,heat:5})")
    page.keyboard.press('KeyH'); page.wait_for_timeout(40); st=page.evaluate('window.__HOPPER_DLC__.getState()')
    results['interaction']['medicomp']={'health':st['health'],'uses':st['medicompUses'],'cloak':st['cloak'],'alert':round(st['alert'],2),'heat':round(st['heat'],2)}
    results['errors']+=errs; page.close()

    # Bioscan & plasma heat.
    page,errs=page_with(browser); page.click('#startPredator'); page.evaluate("window.__HOPPER_DLC__.setScene({campaign:'predator',chapter:22,room:'r99',x:600,lane:0,vision:'thermal',energy:100,heat:8})")
    # energy isn't settable through setScene, but starts at 100.
    page.keyboard.press('KeyT'); page.wait_for_timeout(30); mid=page.evaluate('window.__HOPPER_DLC__.getState()'); page.keyboard.press('KeyK'); page.wait_for_timeout(30); st=page.evaluate('window.__HOPPER_DLC__.getState()')
    results['interaction']['bioscan_heat']={'bioScans':mid['bioScans'],'energyAfterScan':round(mid['energy'],2),'heatAfterScan':round(mid['heat'],2),'heatAfterPlasma':round(st['heat'],2),'plasmaCount':st['plasmaCount']}
    shot(page,'13_predator_echo','.stage'); results['errors']+=errs; page.close()

    # Rain forces cloak short and cools heat.
    page,errs=page_with(browser); page.click('#startPredator'); page.evaluate("window.__HOPPER_DLC__.setScene({campaign:'predator',chapter:24,room:'r105',x:650,lane:1,vision:'thermal',cloak:true,alert:30,heat:82,cloakStability:18})")
    page.wait_for_timeout(260); st=page.evaluate('window.__HOPPER_DLC__.getState()')
    results['interaction']['rain_cloak']={'cloak':st['cloak'],'waterShorts':st['waterShorts'],'heat':round(st['heat'],2),'stability':round(st['cloakStability'],2),'alert':round(st['alert'],2)}
    shot(page,'14_predator_rain','.stage'); results['errors']+=errs; page.close()

    # Canopy remains Predator-only.
    page,errs=page_with(browser); page.click('#startPredator'); page.evaluate("window.__HOPPER_DLC__.setScene({campaign:'predator',chapter:12,room:'r44',x:800,lane:0,vision:'thermal',cloak:true,alert:20})")
    page.keyboard.press('KeyF'); page.wait_for_timeout(50); st=page.evaluate('window.__HOPPER_DLC__.getState()')
    results['interaction']['canopy']={'room':st['room'],'uses':st['canopyUses']}; results['errors']+=errs; page.close()

    # Ritual prep at shifted final staging.
    page,errs=page_with(browser); page.click('#startPredator'); page.evaluate("window.__HOPPER_DLC__.setScene({campaign:'predator',chapter:30,room:'r67',x:760,lane:0,vision:'thermal',cloak:true})")
    page.keyboard.press('KeyP'); page.wait_for_timeout(40); st=page.evaluate('window.__HOPPER_DLC__.getState()')
    results['interaction']['ritual']={'prep':st['ritualPrep'],'cloak':st['cloak']}
    results['errors']+=errs; page.close()

    # Visual scenes.
    scenes=[
      ('01_menu',None),
      ('02_hopper_wreck',"{campaign:'human',chapter:2,room:'r11',x:760,lane:1}"),
      ('04_hopper_contact',"{campaign:'human',chapter:11,room:'r41',x:700,lane:1,pressure:82,noise:68}"),
      ('06_hopper_spiral',"{campaign:'human',chapter:18,room:'r84',x:720,lane:1,pressure:76,noise:45}"),
      ('11_hopper_ring',"{campaign:'human',chapter:27,room:'r114',x:720,lane:1,pressure:88,noise:46,rallyUses:2}"),
      ('12_predator_thermal',"{campaign:'predator',chapter:4,room:'r18',x:420,lane:0,vision:'thermal',alert:18}"),
      ('15_predator_ring',"{campaign:'predator',chapter:27,room:'r114',x:560,lane:0,vision:'target',cloak:true,bioScans:2,preyFocus:'hopper',heat:24}"),
      ('17_final_grove',"{campaign:'human',chapter:31,room:'r68',x:740,lane:1,final:true}")]
    for name,obj in scenes:
        page,errs=page_with(browser)
        if obj: page.evaluate(f"window.__HOPPER_DLC__.setScene({obj})")
        page.wait_for_timeout(100); shot(page,name,'.stage' if obj else None); results['errors']+=errs; page.close()

    # Map and end screen.
    page,errs=page_with(browser); page.click('#startHuman'); page.evaluate("window.__HOPPER_DLC__.setScene({campaign:'human',chapter:27,room:'r114',x:700,lane:1})"); page.evaluate('window.__HOPPER_DLC__.map()'); page.wait_for_timeout(120); shot(page,'16_map_120','#mapModal'); results['errors']+=errs; page.close()
    page,errs=page_with(browser); page.evaluate("window.__HOPPER_DLC__.qaAutoplay('human')"); page.wait_for_timeout(80); shot(page,'18_end_human'); results['errors']+=errs; page.close()

    # Responsive load.
    page,errs=page_with(browser,(390,844)); page.click('#startHuman'); page.wait_for_timeout(100); box=page.locator('#sidebar').bounding_box(); results['interaction']['mobile_sidebar']={'width':round(box['width']) if box else None,'viewport':390}; results['errors']+=errs; page.close()
    browser.close()

# Assertions.
results['pass']=all(x['pass'] and not x['errors'] and x['chapter']==32 for x in results['engine'].values()) and not results['errors']
results['pass']=results['pass'] and results['interaction']['human_controls']['patrolShots']==1 and results['interaction']['human_controls']['disciplineDelta']<0 and results['interaction']['human_controls']['noise']>18
results['pass']=results['pass'] and results['interaction']['radio']['bursts']==1 and results['interaction']['radio']['integrity']<100
results['pass']=results['pass'] and results['interaction']['triage']['kellerWounds']==1 and results['interaction']['triage']['treatments']==1
results['pass']=results['pass'] and results['interaction']['listen']['listenCount']==1 and results['interaction']['listen']['noiseDelta']<0 and results['interaction']['listen']['pressureDelta']<0
results['pass']=results['pass'] and results['interaction']['rally']['rallyUses']==1 and results['interaction']['rally']['commandPoints']==2 and results['interaction']['rally']['noiseDelta']>0
results['pass']=results['pass'] and results['interaction']['rain_noise']['delta']<0
results['pass']=results['pass'] and results['interaction']['route_v05']=={'after_r96':'r97','after_r120':'r55','depth_r99':'r111'}
results['pass']=results['pass'] and results['interaction']['predator_focus']['focus']=='maddox' and results['interaction']['predator_focus']['perch']
results['pass']=results['pass'] and results['interaction']['medicomp']['health']>52 and results['interaction']['medicomp']['uses']==1 and not results['interaction']['medicomp']['cloak'] and results['interaction']['medicomp']['heat']>5
results['pass']=results['pass'] and results['interaction']['bioscan_heat']['bioScans']==1 and results['interaction']['bioscan_heat']['heatAfterPlasma']>results['interaction']['bioscan_heat']['heatAfterScan']
results['pass']=results['pass'] and not results['interaction']['rain_cloak']['cloak'] and results['interaction']['rain_cloak']['waterShorts']>=1 and results['interaction']['rain_cloak']['heat']<82
results['pass']=results['pass'] and results['interaction']['canopy']['room']=='r54'
results['pass']=results['pass'] and results['interaction']['ritual']['prep']==1 and not results['interaction']['ritual']['cloak']
(ROOT/'docs/QA_BROWSER_V0_5.json').write_text(json.dumps(results,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps(results,ensure_ascii=False,indent=2))
raise SystemExit(0 if results['pass'] else 1)
