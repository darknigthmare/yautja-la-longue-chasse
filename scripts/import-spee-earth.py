"""Extract the SPEE field reference from the campaign workbook and the register.

The region centres are game-design placements, not locations from a film or
precise survey data. Change them only together with the walkability tests.
"""
import json
import re
import sys
from pathlib import Path
from openpyxl import load_workbook

root = Path(__file__).resolve().parents[1]
book = load_workbook(Path(sys.argv[1]) if len(sys.argv)>1 else root/'docs/YAUTJA_TERRE_ISLES_SUIVI_20261122.xlsx', data_only=True, read_only=True)
source = Path(sys.argv[2]) if len(sys.argv)>2 else root/'docs/campagne/TERRE_MONDE_LEVEL_DESIGN_20261122.md'
places = [
    (-19.33,22.88),(22.04,89.38),(-17.48,-56.78),(-16.52,126.28),
    (25.52,-80.84),(45.57,25.34),(-1.85,21.82),(-0.49,114.02),
    (-5.85,144.1),(55.04,159.77),(-20.53,13.43),(20.79,17.74),
    (43.62,102.23),(21.426,72.192),(28.97,83.8),(-20.23,-67.43),
    (68.21,-150.7),(63.03,129.62),(69.346,88.19),(-49.32,-72.94)
]
def rows(tab, count, names):
    items=[]
    for row in book[tab].iter_rows(min_row=9,max_row=8+count,values_only=True):
        items.append({key:v for key,v in zip(names.split(),row) if key})
    assert len(items)==count and all(x['id'] for x in items)
    return items

sites=rows('Terre_Sites',20,'id name tier rank season layout apex opponents rule trophy sensitivity evolution')
marks=re.findall(r'^\| (\d+) [^|]+\| ([^|]+)\| ([^|]+)\|$',source.read_text().split('## 3. Le Registre')[1].split('## 4.')[0],re.M)
assert len(marks)==20
for i,(site,(lat,lon),(n,story,mark)) in enumerate(zip(sites,places,marks),1):
    assert i==int(n)==int(site['id'])
    site.update(id=i,lat=lat,lon=lon,history=story.strip().replace('**',''),mark=mark.strip())
data=dict(sites=sites,contracts=rows('Terre_Contrats',59,'id site name objective honor'),threads=rows('Terre_Annexes',28,'id site name reward'))
path=root/'app/game/spee/data/earthRegister.json'
path.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
print(path, {key:len(value) for key,value in data.items()})
