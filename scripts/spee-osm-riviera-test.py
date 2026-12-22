"""Contrôle des géométries et de la continuité des voies de la carte régionale."""
from collections import defaultdict
import heapq
import json
import math
import os
from pathlib import Path
import unittest

import shapely as geom

DATA = Path(__file__).resolve().parents[1] / 'app/game/spee/data'
MAP = json.loads((DATA / 'osm-riviera.json').read_bytes())
SITES = {m['id']: m['origin'] for m in json.loads((DATA / 'osm-sources.json').read_bytes())
         if m['id'] in ('monaco', 'cap-d-ail', 'roquebrune')}


def ecef(point):
    lon, lat = map(math.radians, point)
    f = 1 / 298.257223563
    e2 = f * (2 - f)
    radius = 6378137 / math.sqrt(1 - e2 * math.sin(lat)**2)
    return (radius * math.cos(lat) * math.cos(lon), radius * math.cos(lat) * math.sin(lon),
            radius * (1 - e2) * math.sin(lat))


LON, LAT = map(math.radians, MAP['origin'])
X, Y, Z = ecef(MAP['origin'])


def local(point):
    x, y, z = ecef(point)
    east = -math.sin(LON) * (x - X) + math.cos(LON) * (y - Y)
    south = math.sin(LAT) * (math.cos(LON) * (x - X) + math.sin(LON) * (y - Y)) - math.cos(LAT) * (z - Z)
    return east, south


def polygon(feature, project):
    return geom.Polygon(list(map(project, feature['ring'])),
                        [list(map(project, hole)) for hole in feature.get('holes', [])])


def shortest(network, start, end):
    pending, visited = [(0., start, start)], {}
    while pending:
        distance, point, previous = heapq.heappop(pending)
        if point in visited:
            continue
        visited[point] = previous
        if point == end:
            path = [point]
            while path[-1] != start:
                path.append(visited[path[-1]])
            return distance, path[::-1]
        for neighbor, cost in network[point].items():
            if neighbor not in visited:
                heapq.heappush(pending, (distance + cost, neighbor, point))
    return math.inf, []


class TestRiviera(unittest.TestCase):
    def test_geometry(self):
        frame = geom.box(*MAP['bounds'])
        for layer in ('buildings', 'parks', 'roads', 'water', 'coast'):
            features = [geom.LineString(f['line']) if 'line' in f else polygon(f, tuple) for f in MAP[layer]]
            self.assertTrue(all(geom.is_valid(features)), layer)
            self.assertFalse(any(geom.is_empty(features)), layer)
            self.assertTrue(all(geom.covers(frame, features)), layer)
            if layer in ('water', 'buildings'):
                for name, anchor in SITES.items():
                    self.assertFalse(any(geom.covers(features, geom.Point(anchor))), name)
        sea = polygon(next(f for f in MAP['water'] if f.get('kind') == 'sea'), tuple)
        for point in [(7.4251594, 43.7352572), (7.4158643, 43.7246994), (7.419, 43.7292), (7.463, 43.7566)]:
            self.assertTrue(sea.contains(geom.Point(point)), point)
        self.assertFalse(sea.contains(geom.Point(7.4235993, 43.7298775)))

    def test_continuity(self):
        # A planar connectivity proof, independent of elevation or gameplay.
        # Only exactly shared vertices connect two ways. No automatic snaps.
        solids = geom.STRtree([polygon(f, local) for f in MAP['buildings'] + MAP['water']])
        trees = geom.STRtree([geom.Point(local(p)) for p in MAP['trees']])
        network = defaultdict(dict)
        for road in MAP['roads']:
            if road['kind'] in ('motorway', 'motorway_link', 'raceway'):
                continue
            points = list(map(local, road['line']))
            for a, b in zip(points, points[1:]):
                line = geom.LineString([a, b])
                if len(solids.query(line, 'dwithin', distance=.4)) or len(trees.query(line, 'dwithin', distance=.8)):
                    continue
                network[a][b] = network[b][a] = math.dist(a, b)
        nearest = {}
        for name, location in SITES.items():
            anchor = local(location)
            nearest[name] = min(network, key=lambda p: math.dist(p, anchor))
            self.assertLess(math.dist(nearest[name], anchor), 21, name)
        paths = {}
        for a, b, low, high in [('monaco', 'cap-d-ail', 2500, 2800), ('monaco', 'roquebrune', 5600, 6100),
                                ('cap-d-ail', 'roquebrune', 8000, 8500)]:
            length, path = shortest(network, nearest[a], nearest[b])
            print(f'{a} → {b} · {length:.1f} m')
            self.assertTrue(low < length < high, (a, b, length))
            if a == 'monaco':
                paths[b] = [local(SITES[a]), *path, local(SITES[b])]
        if os.environ.get('SPEE_RIVIERA_PATHS') == '1':
            target = DATA.parents[3] / 'work/spee-osm/riviera-paths.json'
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text(json.dumps(paths, separators=(',', ':')) + '\n')


if __name__ == '__main__':
    unittest.main()
