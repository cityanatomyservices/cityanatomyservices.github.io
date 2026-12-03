import tempfile
import unittest
from datetime import date
from pathlib import Path

import osmium
from osm_extract import read_extract


class ExtractTests(unittest.TestCase):
    def test_bounds_source_date_and_nested_member_coordinates(self):
        header = osmium.io.Header()
        header.add_box(osmium.osm.Box(-98, 30, -97, 31))
        header.set('osmosis_replication_timestamp', '2026-12-01T00:00:00Z')
        tags = {'shop': 'books'}
        categories = {'shop': {'books': 'Bookstores'}}
        today = date(2026, 12, 3)
        bounds = (-97.9, 30.1, -97.1, 30.9)
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / 'sample.osm.pbf'
            with osmium.SimpleWriter(path, header=header) as writer:
                writer.add_node(osmium.osm.mutable.Node(id=1, location=(-97.8, 30.2), tags=tags))
                writer.add_node(osmium.osm.mutable.Node(id=2, location=(-97.2, 30.8)))
                writer.add_node(osmium.osm.mutable.Node(id=3, location=(-97.01, 30.2), tags=tags))
                writer.add_way(osmium.osm.mutable.Way(id=7, nodes=[1, 2]))
                writer.add_relation(osmium.osm.mutable.Relation(id=8, members=[('w', 7, '')]))
                writer.add_relation(osmium.osm.mutable.Relation(id=9, members=[('r', 8, '')], tags=tags))
            rows = read_extract(path, bounds, categories, today)['elements']
            self.assertEqual([(x['type'], x['id']) for x in rows], [('node', 1), ('relation', 9)])
            self.assertEqual(rows[1]['center'], {'lon': -97.5, 'lat': 30.5})
            with self.assertRaisesRegex(ValueError, 'cover'):
                read_extract(path, (-99, 30, -97, 31), categories, today)
            with self.assertRaisesRegex(ValueError, 'timestamp'):
                read_extract(path, bounds, categories, date(2027, 1, 1))
