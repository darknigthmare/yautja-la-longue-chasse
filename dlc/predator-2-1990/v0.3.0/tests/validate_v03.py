from pathlib import Path
import json
r=Path(__file__).parents[1]
h=(r/'JOUER_PREDATOR_2_V0_3.html').read_text()
checks=['scanTarget','physical_trophy_gallery','Smart Disc rappelé','Net Gun : cible immobilisée','OWLF','bras gauche sectionné','localStorage']
for x in checks: assert x in h or x in (r/'data/systems_v03.json').read_text(),x
assert len(list((r/'assets/environment').glob('*.svg')))>=18
print('PASS v0.3:',len(checks),'mechanic checks,',len(list((r/'assets/environment').glob('*.svg'))),'environment assets')
