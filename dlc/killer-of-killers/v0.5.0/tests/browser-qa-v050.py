from pathlib import Path
import json
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
HTML=(ROOT/'JOUER_PREDATOR_KILLER_OF_KILLERS_V0_5_0_STANDALONE.html').read_text(encoding='utf-8')
OUT=ROOT/'screenshots-v050'; OUT.mkdir(exist_ok=True)
results=[]; browser_errors=[]

def check(name, cond, detail=''):
    ok=bool(cond); results.append({'name':name,'ok':ok,'detail':detail})
    if not ok: raise AssertionError(f'{name}: {detail}')

def shim(page, initial=None):
    init=json.dumps(initial or {},ensure_ascii=False)
    page.evaluate(f"""() => {{const seed={init};const m=new Map(Object.entries(seed));Object.defineProperty(window,'localStorage',{{configurable:true,value:{{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),clear:()=>m.clear(),key:i=>[...m.keys()][i]||null,get length(){{return m.size}}}}}});window.__TEST_STORAGE__=m;}}""")

with sync_playwright() as p:
    browser=p.chromium.launch(headless=True, executable_path='/usr/bin/chromium', args=['--no-sandbox','--disable-dev-shm-usage'])
    page=browser.new_page(viewport={'width':1440,'height':900})
    page.on('pageerror',lambda e: browser_errors.append({'kind':'pageerror','text':str(e)}))
    page.on('console',lambda m: browser_errors.append({'kind':'console','text':m.text}) if m.type=='error' else None)
    shim(page)
    page.set_content(HTML,wait_until='load',timeout=120000);page.wait_for_timeout(800)

    check('title v0.5','v0.5.0' in page.title(),page.title())
    st=json.loads(page.locator('#testStatus').inner_text())
    for name,key,val in [
        ('version','version','0.5.0'),('total rooms','totalRooms',181),('human rooms','rooms',137),('codex','codex',100),('achievements','achievements',44),('gallery','gallery',66),('challenges','challenges',78),('tactical','tactical',52),('trials','trials',10)]:
        check(name,st.get(key)==val,str(st.get(key)))
    check('intro visible','show' in (page.locator('#introOverlay').get_attribute('class') or ''))
    check('new nav buttons',all(page.locator(x).count()==1 for x in ['#directorBtn','#recordsBtn','#tacticalBtn','#trialsBtn','#backupBtn']))

    page.click('#startBtn');page.wait_for_timeout(100)
    # v0.4 chapter intro scene may open; close it.
    if 'show' in (page.locator('#sceneOverlay').get_attribute('class') or ''): page.click('#sceneContinue')
    page.wait_for_timeout(120)
    check('game started',json.loads(page.locator('#testStatus').inner_text())['started'] is True)
    check('H01 companion active',page.evaluate('window.__KOK_TEST__.state.companions.length')>=1)
    page.screenshot(path=str(OUT/'01_v050_h01_director.png'),full_page=True)

    # Director overlay and profiles.
    page.click('#directorBtn');page.wait_for_timeout(60)
    check('4 director profiles',page.locator('#directorProfiles [data-director]').count()==4,str(page.locator('#directorProfiles [data-director]').count()))
    page.click('[data-director="relentless"]');
    check('director switches',page.evaluate('window.__KOK_TEST__.state.directorMode')=='relentless')
    page.screenshot(path=str(OUT/'02_director_profiles.png'),full_page=True)
    page.click('#directorClose')

    # Tactical overlay.
    page.click('#tacticalBtn');page.wait_for_timeout(50)
    check('2 tactical objectives current chapter',page.locator('#tacticalList .tacticalcard').count()==2)
    page.screenshot(path=str(OUT/'03_tactical_h01.png'),full_page=True)
    page.click('#tacticalClose')

    # Records/trials empty/full lists.
    page.click('#recordsBtn');page.wait_for_timeout(50)
    check('26 record cards',page.locator('#recordsList .recordcard').count()==26,str(page.locator('#recordsList .recordcard').count()))
    page.click('#recordsClose')
    page.click('#trialsBtn');page.wait_for_timeout(50)
    check('10 trial cards',page.locator('#trialsList .trialcard').count()==10)
    page.screenshot(path=str(OUT/'04_trials.png'),full_page=True)
    page.click('#trialsClose')

    # Backup export/import.
    page.click('#backupBtn');page.click('#exportBtn');page.wait_for_timeout(30)
    txt=page.locator('#backupText').input_value()
    check('backup exports JSON',txt.startswith('{') and '0.5.0' in txt,txt[:60])
    check('backup achievement',page.evaluate("!!window.__KOK_TEST__.state.achievements['A44']"))
    obj=json.loads(txt);obj['score']=4321;page.locator('#backupText').fill(json.dumps(obj));page.click('#importBtn');page.wait_for_timeout(50)
    check('backup import score',page.evaluate('window.__KOK_TEST__.state.score')==4321,str(page.evaluate('window.__KOK_TEST__.state.score')))
    page.click('#backupClose')

    # Accessibility.
    page.click('#optionsBtn');page.select_option('#uiScaleSelect','1.15');page.check('#contrastToggle');page.check('#pauseBlurToggle');page.click('#optionsClose');page.wait_for_timeout(30)
    check('ui scale state',abs(page.evaluate('window.__KOK_TEST__.state.uiScale')-1.15)<.001)
    check('ui scale class','ui-scale-115' in (page.locator('html').get_attribute('class') or ''))
    check('contrast class','high-contrast' in (page.locator('body').get_attribute('class') or ''))

    # Quick restart.
    r0=page.evaluate('window.__KOK_TEST__.state.stats.restarts');page.keyboard.press('r');page.wait_for_timeout(50);r1=page.evaluate('window.__KOK_TEST__.state.stats.restarts')
    check('quick restart increments stat',r1==r0+1,f'{r0}->{r1}')

    # Movement + combat + director pressure.
    page.evaluate("window.__KOK_TEST__.state.directorMode='adaptive'; window.__KOK_TEST__.state.directorPressure=35")
    x0=page.evaluate('window.__KOK_TEST__.state.player.x');page.keyboard.down('d');page.wait_for_timeout(250);page.keyboard.up('d');page.wait_for_timeout(50);x1=page.evaluate('window.__KOK_TEST__.state.player.x')
    check('movement',x1>x0,f'{x0}->{x1}')
    page.evaluate("() => {const s=window.__KOK_TEST__.state;if(s.enemies[0]){s.player.x=s.enemies[0].x-40;s.player.y=s.enemies[0].y;}}")
    hp0=page.evaluate('window.__KOK_TEST__.state.enemies[0]?.hp');page.keyboard.press('j');page.wait_for_timeout(80);hp1=page.evaluate('window.__KOK_TEST__.state.enemies[0]?.hp')
    check('melee damage',hp1<hp0,f'{hp0}->{hp1}')
    p0=page.evaluate('window.__KOK_TEST__.state.directorPressure');page.wait_for_timeout(800);p1=page.evaluate('window.__KOK_TEST__.state.directorPressure')
    check('director pressure updates',p1!=p0,f'{p0}->{p1}')

    # Noise -> investigate/engage.
    page.evaluate("() => {const s=window.__KOK_TEST__.state;if(s.enemies[0]){s.enemies[0].x=s.player.x+160;s.enemies[0].aiState='patrol';s.noise=60;}}")
    page.wait_for_timeout(120)
    ai=page.evaluate('window.__KOK_TEST__.state.enemies[0]?.aiState')
    check('AI reacts to noise',ai in ['investigate','engage'],str(ai))

    # Hazard room H05_R02.
    page.evaluate("""() => {const t=window.__KOK_TEST__;t.state.campaign='human';t.state.unlocked.human=19;const i=t.CONTENT.campaigns.find(c=>c.id==='human').chapters.findIndex(c=>c.id==='H05');t.state.chapterIndex=i;const ch=t.CONTENT.campaigns.find(c=>c.id==='human').chapters[i];t.state.roomIndex=ch.rooms.findIndex(r=>r.id==='H05_R02');t.loadRoom();}""")
    page.wait_for_timeout(60)
    hz=page.evaluate("window.__KOK_TEST__.CONTENT.campaigns.find(c=>c.id==='human').chapters[window.__KOK_TEST__.state.chapterIndex].rooms[window.__KOK_TEST__.state.roomIndex].hazards")
    check('thin ice tagged','thin_ice' in hz,str(hz))
    hp0=page.evaluate('window.__KOK_TEST__.state.player.hp')
    page.evaluate("() => {const s=window.__KOK_TEST__.state;const W=document.querySelector('#game').getBoundingClientRect().width;s.player.x=W*.6;s.player.y=document.querySelector('#game').getBoundingClientRect().height-116;s.hazardCooldown=0;updateHazards(.1)}")
    hp1=page.evaluate('window.__KOK_TEST__.state.player.hp')
    check('thin ice hazard damages',hp1<hp0,f'{hp0}->{hp1}')
    page.screenshot(path=str(OUT/'05_thin_ice_hazard.png'),full_page=True)

    # Flak spawn deterministic.
    page.evaluate("""() => {const t=window.__KOK_TEST__;const i=t.CONTENT.campaigns.find(c=>c.id==='human').chapters.findIndex(c=>c.id==='H14');t.state.chapterIndex=i;const ch=t.CONTENT.campaigns.find(c=>c.id==='human').chapters[i];t.state.roomIndex=ch.rooms.findIndex(r=>r.id==='H14_R03');t.loadRoom();Math.random=()=>0;t.state.hazardCooldown=0;}""")
    s0=page.evaluate('window.__KOK_TEST__.state.shots.length');page.evaluate('updateHazards(.1)');s1=page.evaluate('window.__KOK_TEST__.state.shots.length')
    check('flak hazard spawns projectile',s1>s0,f'{s0}->{s1}')
    page.screenshot(path=str(OUT/'06_flak_hazard.png'),full_page=True)

    # Boss advanced pattern - Grendel.
    page.evaluate("""() => {const t=window.__KOK_TEST__;const i=t.CONTENT.campaigns.find(c=>c.id==='human').chapters.findIndex(c=>c.id==='H05');t.state.chapterIndex=i;const ch=t.CONTENT.campaigns.find(c=>c.id==='human').chapters[i];t.state.roomIndex=ch.rooms.findIndex(r=>r.id==='H05_V030_03');t.loadRoom();t.state.advancedBossClock=128;}""")
    page.wait_for_timeout(30);s0=page.evaluate('window.__KOK_TEST__.state.shots.length');page.evaluate('for(let i=0;i<220;i++)bossPatterns()');s1=page.evaluate('window.__KOK_TEST__.state.shots.length')
    check('Grendel advanced pattern active',s1>s0,f'{s0}->{s1}')

    # Oni pattern.
    page.evaluate("""() => {const t=window.__KOK_TEST__;const i=t.CONTENT.campaigns.find(c=>c.id==='human').chapters.findIndex(c=>c.id==='H10');t.state.chapterIndex=i;const ch=t.CONTENT.campaigns.find(c=>c.id==='human').chapters[i];t.state.roomIndex=ch.rooms.findIndex(r=>r.id==='H10_V030_03');t.loadRoom();t.state.advancedBossClock=143;}""")
    s0=page.evaluate('window.__KOK_TEST__.state.shots.length');page.evaluate('for(let i=0;i<220;i++)bossPatterns()');s1=page.evaluate('window.__KOK_TEST__.state.shots.length')
    check('Oni advanced pattern active',s1>s0,f'{s0}->{s1}')

    # Warlord pattern and screenshot.
    page.evaluate("""() => {const t=window.__KOK_TEST__;const i=t.CONTENT.campaigns.find(c=>c.id==='human').chapters.findIndex(c=>c.id==='H19');t.state.chapterIndex=i;const ch=t.CONTENT.campaigns.find(c=>c.id==='human').chapters[i];t.state.roomIndex=ch.rooms.findIndex(r=>r.id==='H19_V030_02');t.loadRoom();t.state.advancedBossClock=136;}""")
    s0=page.evaluate('window.__KOK_TEST__.state.shots.length');page.evaluate('for(let i=0;i<220;i++)bossPatterns()');s1=page.evaluate('window.__KOK_TEST__.state.shots.length')
    check('Warlord advanced pattern active',s1>s0,f'{s0}->{s1}')
    page.screenshot(path=str(OUT/'07_warlord_advanced.png'),full_page=True)

    # Trial launch and completion.
    page.click('#trialsBtn');page.click('[data-trial="TRIAL_GRENDEL"]');page.wait_for_timeout(80)
    st=json.loads(page.locator('#testStatus').inner_text())
    check('trial launches',st['trialActive']=='TRIAL_GRENDEL',str(st['trialActive']))
    check('trial room',st['room']=='H05_V030_03',str(st['room']))
    check('trial director relentless',page.evaluate('window.__KOK_TEST__.state.directorMode')=='relentless')
    page.evaluate('window.__KOK_TEST__.state.roomComplete=true');page.evaluate('nextRoom()');page.wait_for_timeout(60)
    check('trial result saved',page.evaluate("!!window.__KOK_TEST__.state.trialResults['TRIAL_GRENDEL']?.success"))
    check('trial exits',page.evaluate('window.__KOK_TEST__.state.trialActive') is None)

    # Chapter summary/rank/tactical on H01 final room.
    page.click('#trialsClose') if 'show' in (page.locator('#trialsOverlay').get_attribute('class') or '') else None
    page.evaluate("""() => {const t=window.__KOK_TEST__;t.state.campaign='human';t.state.chapterIndex=0;t.state.unlocked.human=19;const ch=t.CONTENT.campaigns.find(c=>c.id==='human').chapters[0];t.state.roomIndex=ch.rooms.length-1;t.loadRoom();t.state.chapterRun={chapter:'H01',start:performance.now()-10000,damage:t.state.stats.damageTaken,alerts:t.state.stats.alerts,deaths:t.state.stats.deaths,collectibles:t.state.stats.collectibles-1,kills:t.state.stats.kills,honorStart:100};t.state.roomComplete=true;}""")
    page.evaluate('nextRoom()');page.wait_for_timeout(50)
    check('chapter summary opens','show' in (page.locator('#summaryOverlay').get_attribute('class') or ''))
    rank=page.locator('#summaryRank').inner_text();check('chapter rank valid',rank in ['S','A','B','C'],rank)
    check('2 tactical summary cards',page.locator('#summaryTactics .tacticalcard').count()==2)
    check('record stored H01',page.evaluate("!!window.__KOK_TEST__.state.chapterRecords['H01']"))
    page.screenshot(path=str(OUT/'08_chapter_summary.png'),full_page=True)
    page.click('#summaryContinue');page.wait_for_timeout(50)
    if 'show' in (page.locator('#sceneOverlay').get_attribute('class') or ''): page.click('#sceneContinue')

    # Records now show a rank.
    page.click('#recordsBtn');page.wait_for_timeout(30)
    check('records render stored rank','H01' in page.locator('#recordsList').inner_text() and rank in page.locator('#recordsList').inner_text())
    page.screenshot(path=str(OUT/'09_records.png'),full_page=True);page.click('#recordsClose')

    # Every chapter loads and has exactly 2 tactical objectives.
    all_chapters=page.evaluate("window.__KOK_TEST__.CONTENT.campaigns.flatMap(c=>c.chapters.map(ch=>({id:ch.id,campaign:c.id})))")
    check('26 chapters present',len(all_chapters)==26,str(len(all_chapters)))
    for item in all_chapters:
        page.evaluate("""({id,campaign}) => {const t=window.__KOK_TEST__;t.state.campaign=campaign;const cc=t.CONTENT.campaigns.find(c=>c.id===campaign);const i=cc.chapters.findIndex(c=>c.id===id);t.state.unlocked[campaign]=Math.max(t.state.unlocked[campaign]||0,i);t.state.chapterIndex=i;t.state.roomIndex=0;t.loadRoom();}""",item)
        st=json.loads(page.locator('#testStatus').inner_text())
        check(f"load {item['id']}",st['chapter']==item['id'],st['chapter'])
        n=page.evaluate("id=>window.__KOK_TEST__.CONTENT.tacticalObjectives.filter(x=>x.chapter===id).length",item['id'])
        check(f"2 tactics {item['id']}",n==2,str(n))

    # Canon predator resolution still works.
    page.evaluate("""() => {const t=window.__KOK_TEST__;t.state.campaign='predator';const cc=t.CONTENT.campaigns.find(c=>c.id==='predator');const i=cc.chapters.findIndex(c=>c.id==='P01');t.state.chapterIndex=i;t.state.roomIndex=cc.chapters[i].rooms.length-1;t.loadRoom();const s=t.state;s.started=true;if(s.enemies[0]){s.player.x=s.enemies[0].x-40;s.player.y=s.enemies[0].y;s.enemies[0].hp=11;}}""")
    page.keyboard.press('j');page.wait_for_timeout(180)
    check('canon predator defeat room complete',page.evaluate('window.__KOK_TEST__.state.roomComplete') is True)
    check('canon overlay shown','show' in (page.locator('#canonOverlay').get_attribute('class') or ''))
    page.screenshot(path=str(OUT/'10_canon_predator_resolution.png'),full_page=True)
    page.click('#canonClose')

    # Mobile controls.
    page.set_viewport_size({'width':390,'height':844});page.wait_for_timeout(120)
    check('touch controls visible',page.locator('.touch').evaluate('(e)=>getComputedStyle(e).display')=='flex')
    page.screenshot(path=str(OUT/'11_mobile_v050.png'),full_page=True)

    # Separate migration page: v0.4 -> v0.5.
    old={'version':'0.4.0','score':987,'unlocked':{'human':3,'predator':1},'completed':{},'collectibles':{},'achievements':{},'gallery':{},'mirrors':{},'sceneSeen':{},'replays':{},'challenges':{},'mastery':{},'stats':{'rooms':12},'settings':{'difficulty':'hunter'}}
    page2=browser.new_page(viewport={'width':1200,'height':800});errs2=[]
    page2.on('pageerror',lambda e: errs2.append(str(e)));shim(page2,{'tantalus.kok.v040.slot1':json.dumps(old)})
    page2.set_content(HTML,wait_until='load',timeout=120000);page2.wait_for_timeout(300)
    check('migration v0.4 score',page2.evaluate('window.__KOK_TEST__.state.score')==987)
    check('migration v0.4 unlock',page2.evaluate('window.__KOK_TEST__.state.unlocked.human')==3)
    check('migration new save exists',page2.evaluate("localStorage.getItem('tantalus.kok.v050.slot1')!==null"))
    check('migration no errors',len(errs2)==0,str(errs2))
    page2.close()

    check('no browser console/page errors',len(browser_errors)==0,json.dumps(browser_errors,ensure_ascii=False))
    browser.close()

summary={'version':'0.5.0','checks':len(results),'passed':sum(x['ok'] for x in results),'failed':sum(not x['ok'] for x in results),'errors':browser_errors,'results':results}
(ROOT/'tests/browser-qa-v050-results.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps({k:summary[k] for k in ['checks','passed','failed']},ensure_ascii=False))
