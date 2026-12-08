#!/usr/bin/env python3
import json, pathlib, shutil, subprocess, tempfile
ROOT=pathlib.Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory(prefix='hopper-v05-install-') as tmp:
    host=pathlib.Path(tmp)
    pkg={'name':'yautja-la-longue-chasse','version':'qa-fixture','private':True}
    (host/'package.json').write_text(json.dumps(pkg)+'\n')
    before=(host/'package.json').read_bytes()
    subprocess.run(['node',str(ROOT/'install/INSTALLER_LOCAL.mjs'),str(host)],check=True,capture_output=True,text=True)
    target=host/'private-dlc/gameplay/predator-hopper-1987'
    manifest=json.loads((target/'manifest.json').read_text())
    rooms=json.loads((target/'data/rooms.json').read_text())
    campaigns=json.loads((target/'data/campaigns.json').read_text())
    result={
        'installed': target.exists(),
        'manifestVersion': manifest.get('version'),
        'rooms': len(rooms),
        'chapters': len(campaigns['human'])+len(campaigns['predator']),
        'hostPackageUnchanged': before==(host/'package.json').read_bytes(),
        'standalonePresent': (target/'JOUER_PREDATOR_HOPPER_V0_5.html').exists(),
        'legacyV04StandaloneAbsent': not (target/'JOUER_PREDATOR_HOPPER_V0_4.html').exists(),
    }
    subprocess.run(['node',str(ROOT/'install/DESINSTALLER_LOCAL.mjs'),str(host)],check=True,capture_output=True,text=True)
    result['removedAfterUninstall']=not target.exists()
    result['pass']=all([
        result['installed'], result['manifestVersion']=='0.5.0', result['rooms']==120,
        result['chapters']==64, result['hostPackageUnchanged'], result['standalonePresent'],
        result['legacyV04StandaloneAbsent'], result['removedAfterUninstall']
    ])
    out=ROOT/'docs/QA_INSTALL_V0_5.json'
    out.write_text(json.dumps(result,indent=2,ensure_ascii=False)+'\n')
    print(json.dumps(result,indent=2,ensure_ascii=False))
    raise SystemExit(0 if result['pass'] else 1)
