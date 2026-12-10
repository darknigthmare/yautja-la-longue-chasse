#!/usr/bin/env python3
import json, pathlib, sys
R=pathlib.Path(__file__).resolve().parents[1]
load=lambda n: json.loads((R/n).read_text(encoding='utf-8'))
manifest=load('manifest.json'); rooms=load('data/rooms.json'); campaigns=load('data/campaigns.json'); squad=load('data/squad.json'); canon=load('data/canon.json'); intel=load('data/intel.json'); kit=load('data/predator-kit.json'); regions=load('data/regions.json'); mirror=load('data/event-mirror.json'); assets=load('assets/manifest.json'); achievements=load('data/achievements.json'); encounters=load('data/encounters.json'); optional=load('data/optional-objectives.json')
errs=[]
def ck(c,m):
    if not c: errs.append(m)
ck(manifest['version']=='0.5.0','manifest version')
ck(len(rooms)==120,'120 rooms required'); ck(len(regions)==20,'20 regions required'); ck(len(campaigns['human'])==32 and len(campaigns['predator'])==32,'32+32 chapters required'); ck(len(intel)==40,'40 intel required'); ck(len(squad)==6,'six-man Hopper unit required'); ck(len(mirror)==32,'32 mirror events required'); ck(len(assets.get('assets',[]))==96,'96 planned assets required'); ck(len(achievements)==16,'16 achievements required'); ck(len(encounters)==12,'12 encounters required'); ck(len(optional)==12,'12 optional groups required')
ids={r['id'] for r in rooms}; by={r['id']:r for r in rooms}; ck(len(ids)==120,'unique room ids')
indices=[r['index'] for r in rooms]; ck(sorted(indices)==list(range(1,121)),'room route indices must cover 1..120')
for r in rooms:
    for v in r.get('neighbors',{}).values(): ck(v in ids,f'{r["id"]} bad neighbor {v}')
    for k in ('depthLink','canopyLink','groundLink'):
        if r.get(k): ck(r[k] in ids,f'{r["id"]} bad {k}')
for a,b in [(r['id'],r.get('depthLink')) for r in rooms if r.get('depthLink')]: ck(by[b].get('depthLink')==a,f'depth link not reciprocal {a}->{b}')
ck(by['r48']['neighbors'].get('right')=='r73','r48 must enter radio ridge')
ck(by['r96']['neighbors'].get('right')=='r97' and by['r97']['neighbors'].get('left')=='r96','r96->r97 V0.5 join broken')
ck(by['r120']['neighbors'].get('right')=='r55' and by['r55']['neighbors'].get('left')=='r120','r120 must rejoin old perimeter')
ck(all(by[f'r{i:02d}']['predatorOnly'] for i in range(49,55)),'r49-r54 must remain predator only')
ck(all(not by[f'r{i:02d}']['predatorOnly'] for i in range(97,121)),'V0.5 late rooms must be ground-accessible')
ck(by['r99'].get('depthLink')=='r111' and by['r111'].get('depthLink')=='r99','echo/ring shortcut missing')
ck(by['r104'].get('depthLink')=='r116' and by['r116'].get('depthLink')=='r104','rain/trophy shortcut missing')
ck(all(by[f'r{i:02d}'].get('water') for i in range(104,109)),'rain water flags missing')
events_h=[c['event'] for c in campaigns['human']]; events_p=[c['event'] for c in campaigns['predator']]
ck(events_h==events_p,'campaign event mirrors differ'); ck(len(set(events_h))==32,'events must be unique')
for mode,chs in campaigns.items():
    for c in chs:
        ck(c['target'] in ids,f'{mode} target missing {c["target"]}')
        if mode=='human': ck(not by[c['target']]['predatorOnly'],f'human target in predator-only room {c["target"]}')
ck(campaigns['human'][-1]['id']=='h32' and campaigns['human'][-1]['action']=='fate','human final not locked')
ck(campaigns['predator'][-1]['id']=='p32' and campaigns['predator'][-1]['action']=='ritual','predator final not locked')
for action in ['listenhard','silentadvance','rainmask','rally','fallback','rallylast']:
    ck(any(c['action']==action for c in campaigns['human']),f'human V0.5 action missing {action}')
for action in ['acoustics','echobait','raincloak','heatmanage','ringherd','isolateleader']:
    ck(any(c['action']==action for c in campaigns['predator']),f'predator V0.5 action missing {action}')
ck(any(x['status']=='film' and 'Fort Bragg' in x['claim'] for x in canon),'Fort Bragg canon fact missing')
ck(any('medicomp' in x['claim'].lower() for x in canon),'medicomp film fact missing')
allowed={x['id'] for x in kit if x['allowed']}; banned={x['id'] for x in kit if not x['allowed']}
ck({'cloak','biomask','plasma','wrist','wristcomputer','mimic','medicomp'}<=allowed,'1987 Predator kit incomplete')
ck({'smartdisc','netgun','combistick','hound'}<=banned,'post-1987 kit exclusions incomplete')
def reach(start,predator):
    q=[start]; seen={start}
    while q:
        u=q.pop(0); r=by[u]; links=list(r.get('neighbors',{}).values())
        if r.get('depthLink'): links.append(r['depthLink'])
        if predator:
            if r.get('canopyLink'): links.append(r['canopyLink'])
            if r.get('groundLink'): links.append(r['groundLink'])
        for v in links:
            if not predator and by[v]['predatorOnly']: continue
            if v not in seen: seen.add(v); q.append(v)
    return seen
hr=reach('r01',False); pr=reach('r03',True)
for c in campaigns['human']: ck(c['target'] in hr,f'human target unreachable {c["target"]}')
for c in campaigns['predator']: ck(c['target'] in pr,f'pred target unreachable {c["target"]}')
ck(all(f'r{i:02d}' in pr for i in range(49,55)),'Predator cannot reach all canopy rooms')
ck(all(f'r{i:02d}' in hr for i in range(97,121)),'Human cannot reach V0.5 rooms')
ck({s['id'] for s in squad}=={'hopper','keller','alvarez','durant','maddox','ramsey'},'squad ids changed unexpectedly')
if errs:
    print('\n'.join('ERROR '+e for e in errs)); print(f'FAIL {len(errs)}'); sys.exit(1)
print(f'PASS rooms={len(rooms)} regions={len(regions)} chapters={sum(len(v) for v in campaigns.values())} intel={len(intel)} events={len(events_h)} encounters={len(encounters)} assets={len(assets["assets"])} achievements={len(achievements)} optional={len(optional)}')
