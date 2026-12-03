"""Read the weekly Austin OSM extract when the Overpass servers are unavailable."""
import shutil
import urllib.request
from datetime import date

import osmium

URL = 'https://download.bbbike.org/osm/bbbike/Austin/Austin.osm.pbf'


def load_extract(cache, bounds, categories, today):
    path = cache / 'Austin.osm.pbf'
    print(f'Downloading regional OpenStreetMap extract: {URL}', flush=True)
    with urllib.request.urlopen(URL, timeout=120) as response, path.open('wb') as output:
        shutil.copyfileobj(response, output)
    return read_extract(path, bounds, categories, today)


def read_extract(path, bounds, categories, today):
    data = osmium.FileProcessor(path)
    w, s, e, n = bounds
    box = data.header.box()
    if not all(box.contains(osmium.osm.Location(x, y)) for x, y in [(w, s), (e, n)]):
        raise ValueError('Austin extract does not cover the directory')
    timestamp = data.header.get('osmosis_replication_timestamp')
    if not timestamp or not 0 <= (today - date.fromisoformat(timestamp[:10])).days <= 14:
        raise ValueError('Austin extract is missing a current OSM timestamp')

    tags = [(key, value) for key, values in categories.items() if key not in ('groups', '_comment') for value in values]
    # Resolve the actual member geometry of matching relations, including site
    # relations with multiple buildings. Their pin is the center of the bounds.
    relations = {}
    for rel in osmium.FileProcessor(path, osmium.osm.RELATION):
        relations[rel.id] = [(m.type, m.ref) for m in rel.members]
    members = set()

    def include_members(rel_id):
        for member in relations.get(rel_id, []):
            if member not in members:
                members.add(member)
                if member[0] == 'r':
                    include_members(member[1])

    for rel in osmium.FileProcessor(path, osmium.osm.RELATION).with_filter(osmium.filter.TagFilter(*tags)):
        include_members(rel.id)
    positions = {}
    targets = []
    unset = osmium.osm.Location()
    id_filter = osmium.filter.IdFilter([ref for _, ref in members])

    def record(obj):
        key = (obj.type_str(), obj.id)
        if key in positions or obj.is_relation():
            return
        box = osmium.osm.Box(unset, unset)
        if obj.is_node():
            box.extend(obj.location)
        else:
            for node in obj.nodes:
                box.extend(node.location)
        positions[key] = box

    for obj in data.with_locations().with_filter(osmium.filter.TagFilter(*tags)):
        targets.append((obj.type_str(), obj.id, dict(obj.tags)))
        record(obj)
    for obj in osmium.FileProcessor(path).with_locations().with_filter(id_filter):
        if (obj.type_str(), obj.id) in members:
            record(obj)

    def extent(key, visiting):
        if key in positions:
            return positions[key]
        box = osmium.osm.Box(unset, unset)
        if key[0] == 'r' and key not in visiting:
            for member in relations.get(key[1], []):
                box.extend(extent(member, visiting | {key}))
        return box

    elements = []
    types = {'n': 'node', 'w': 'way', 'r': 'relation'}
    for kind, ref, values in targets:
        box = extent((kind, ref), set())
        if not box.valid():
            continue
        lo, hi = box.bottom_left, box.top_right
        lon, lat = (lo.lon + hi.lon) / 2, (lo.lat + hi.lat) / 2
        if w <= lon <= e and s <= lat <= n:
            elements.append(dict(type=types[kind], id=ref, tags=values, center=dict(lon=lon, lat=lat)))
    print(f'OSM extract {timestamp}: {len(elements)} directory candidates', flush=True)
    return {'elements': elements}
