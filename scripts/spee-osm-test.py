"""Contrôles des extraits de production et import XML isolé. Aucune requête HTTP."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

import shapely as geom

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'app/game/spee/data'
IMPORT = ROOT / 'scripts/spee-osm-import.py'
# A synthetic courtyard inside a building; a footway crosses both bounds.
XML = """<osm version="0.6" generator="SPEE">
<node id="1" lat="1" lon="1"/><node id="2" lat="1" lon="2"/>
<node id="3" lat="2" lon="2"/><node id="4" lat="2" lon="1"/>
<node id="5" lat="1.3" lon="1.3"/><node id="6" lat="1.3" lon="1.7"/>
<node id="7" lat="1.7" lon="1.7"/><node id="8" lat="1.7" lon="1.3"/>
<node id="9" lat="0.75" lon="-1"/><node id="10" lat="0.75" lon="4"/>
<node id="11" lat="0.85" lon="1.5"><tag k="natural" v="tree"/></node>
<way id="21"><nd ref="1"/><nd ref="2"/><nd ref="3"/><nd ref="4"/><nd ref="1"/></way>
<way id="22"><nd ref="5"/><nd ref="6"/><nd ref="7"/><nd ref="8"/><nd ref="5"/></way>
<way id="23"><nd ref="9"/><nd ref="10"/><tag k="highway" v="footway"/><tag k="width" v="2.4 m"/></way>
<relation id="42"><member type="way" ref="21" role="outer"/><member type="way" ref="22" role="inner"/>
<tag k="type" v="multipolygon"/><tag k="building" v="yes"/><tag k="building:levels" v="4"/>
<tag k="addr:street" v="SECRET"/></relation>
</osm>"""


class TestOSM(unittest.TestCase):
    def test_embedded(self):
        manifest = json.loads((DATA / 'osm-sources.json').read_bytes())
        self.assertEqual([m['id'] for m in manifest], ['monaco', 'cap-d-ail', 'roquebrune',
                                                       'new-york', 'singapore', 'vaduz', 'baltimore'])
        for m in manifest:
            raw = (DATA / m['file']).read_bytes()
            self.assertEqual(hashlib.sha256(raw).hexdigest(), m['sha256'])
            zone = json.loads(raw)
            for key, value in m.items():
                if key not in ('sha256', 'counts'):
                    self.assertEqual(zone[key], value)
            self.assertEqual(zone['licence'], 'ODbL-1.0')
            self.assertTrue(zone['buildings'] and zone['roads'])
            self.assertEqual(bool(zone['coast']), zone['id'] not in ('singapore', 'vaduz'))
            self.assertEqual(any(f.get('kind') == 'sea' for f in zone['water']), bool(zone['coast']))
            if zone['id'] == 'singapore':
                self.assertEqual(sum(f['id'].startswith('r95.') for f in zone['water']), 2)
            bounds = geom.box(*zone['bounds'])
            origin = geom.Point(zone['origin'])
            self.assertTrue(bounds.contains(origin))
            for layer, count in m['counts'].items():
                features = zone[layer]
                self.assertEqual(len(features), count)
                if layer == 'trees':
                    self.assertTrue(all(bounds.covers(geom.Point(p)) for p in features))
                    continue
                self.assertEqual(len({f['id'] for f in features}), count)
                for f in features:
                    shape = (geom.LineString(f['line']) if 'line' in f else
                             geom.Polygon(f['ring'], f.get('holes')))
                    self.assertTrue(shape.is_valid and not shape.is_empty and bounds.covers(shape), f['id'])
                    if layer in ('water', 'buildings'):
                        self.assertFalse(shape.covers(origin), f['id'])
                    if layer == 'roads':
                        self.assertGreater(f['width'], 0)
                    if layer == 'buildings':
                        self.assertGreater(f['height'], 0)

    def test_xml(self):
        with tempfile.TemporaryDirectory() as tmp:
            src = Path(tmp) / 'sample.osm'
            src.write_text(XML, encoding='utf-8')
            cmd = [sys.executable, str(IMPORT), str(src), '--id', 'test', '--name', 'Test',
                   '--url', 'https://www.openstreetmap.org/', '--date', '2020-01-01', '--out', tmp,
                   '--bbox', '0', '0', '3', '3', '--origin']
            subprocess.run([*cmd, '1.5', '1.5'], check=True)
            out = Path(tmp) / 'osm-test.json'
            snapshot = out.read_bytes()
            self.assertNotIn(b'SECRET', snapshot)
            zone = json.loads(snapshot)
            self.assertEqual(zone['roads'][0]['line'], [[0, 0.75], [3, 0.75]])
            self.assertEqual(zone['roads'][0]['width'], 2.4)
            self.assertEqual(zone['trees'], [[1.5, 0.85]])
            self.assertEqual(len(zone['buildings']), 1)
            self.assertEqual(len(zone['buildings'][0]['holes']), 1)
            self.assertEqual(zone['buildings'][0]['height'], 12)
            bad = subprocess.run([*cmd, '1.1', '1.1'], capture_output=True, text=True)
            self.assertNotEqual(bad.returncode, 0)
            self.assertIn('Origine bloquée', bad.stderr)
            self.assertEqual(out.read_bytes(), snapshot)


if __name__ == '__main__':
    unittest.main()
