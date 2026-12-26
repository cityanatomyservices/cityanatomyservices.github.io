#!/usr/bin/env python3
"""Research Austin coffee leads without changing any published map.

At repository root, run:
python tools/research-independent-coffee.py apps/<coffee-map>/data.geojson --out <scratch-dir>

Defaults fetch current OSM, City jurisdiction polygons and APH records. To audit
an offline snapshot, supply --osm, --aph and --limits with local JSON paths.
The output is a review queue. Never treat a name or inspection as ownership,
public access or evidence a business is still open. Check the operator, pin,
branch, host, suite and any conflicting sources before editing the directory.
"""

import argparse
import json
import re
import sys
from collections import Counter
from datetime import date
from pathlib import Path
from urllib.parse import urlencode

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools/places"))
from model import Neighborhoods, match_score, normalized
from sources import CITY_URL, get_json

JURIS = "https://maps.austintexas.gov/arcgis/rest/services/Shared/JurisdictionsFill/MapServer/0/query"
OVERPASS = "https://overpass-api.de/api/interpreter"
QUERY = """[out:json][timeout:180][bbox:30.05,-98.05,30.56,-97.5];
(
 nwr["amenity"="cafe"];
 nwr["cuisine"~"(^|;)[ ]*coffee_shop[ ]*(;|$)",i];
 nwr["shop"="coffee"];
);
out center tags;"""
BRANDS = re.compile(r"\b(starbucks|dunkin|jo s coffee|jos coffee)\b")
CAFE = re.compile(r"\b(coffee|cafe|espresso|roasters?|roasting|latte|caffe)\b")


def read(path):
    return path and json.loads(path.read_text(encoding="utf-8-sig"))


def write(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def refresh_boundaries():
    params = {"where": "JURISDICTION_TYPE IN ('FULL','LTD')", "outSR": 4326,
              "outFields": "CITY_NAME,JURISDICTION_TYPE,JURISDICTION_LABEL", "f": "geojson"}
    data = get_json(JURIS + "?" + urlencode(params), timeout=180)
    if data.get("exceededTransferLimit") or data.get("properties", {}).get("exceededTransferLimit"):
        raise RuntimeError("City boundaries truncated")
    return data


def inspections():
    rows = []
    while True:
        query = {"$limit": 5000, "$offset": len(rows), "$order": "inspection_date DESC,inspectionid DESC",
                 "$select": "restaurant_name,facility_id,inspection_date,address,lat,lng,inspectionid"}
        page = get_json(CITY_URL + "?" + urlencode(query))
        if not isinstance(page, list):
            raise ValueError("Unexpected APH response")
        rows.extend(page)
        if len(page) < 5000:
            return rows


def directory(data):
    if isinstance(data, list):
        return [dict(row, lng=row["lon"]) for row in data]
    return [dict(f["properties"], id=f.get("id", f["properties"].get("id")),
                 lng=f["geometry"]["coordinates"][0], lat=f["geometry"]["coordinates"][1])
            for f in data["features"]]


def blocked(row):
    return any(BRANDS.search(normalized(row.get(key))) for key in
               ("name", "operator", "brand", "operatorId"))


def jurisdiction(data):
    areas = []
    for f in data["features"]:
        p = {k.lower(): v for k, v in f["properties"].items()}
        cls = p.get("jurisdiction_type")
        if cls in ("FULL", "LTD") and str(p.get("city_name") or "Austin").upper() == "AUSTIN":
            areas.append(dict(f, properties={"id": cls}))
    if not any(a["properties"]["id"] == "FULL" for a in areas):
        raise RuntimeError("Missing city full-purpose coverage")
    return Neighborhoods(areas)


def candidates(osm, aph):
    # Accept the Overpass JSON response or the equivalent flat local OSM extract.
    for o in osm["elements"] if isinstance(osm, dict) else osm:
        tags = o.get("tags", o)
        center = o.get("center", o)
        address = tags.get("address") or " ".join(
            tags.get(k, "") for k in ("addr:housenumber", "addr:street", "addr:unit")).strip()
        yield dict(name=tags.get("name", ""), brand=tags.get("brand"), operator=tags.get("operator"),
                   address=address, lng=center.get("lon"), lat=center.get("lat"),
                   reference=o.get("osm_key") or f"{o['type']}/{o['id']}", source="OSM")
    seen = set()
    for o in sorted(aph, key=lambda r: r["inspection_date"], reverse=True):
        key = o.get("facility_id") or (o.get("restaurant_name"), o.get("address"))
        if key in seen:
            continue
        seen.add(key)
        name = o.get("restaurant_name", "")
        if not CAFE.search(normalized(name)) and not BRANDS.search(normalized(name)):
            continue
        yield dict(name=name, address=o.get("address"), reference=str(key), source="APH",
                   lng=float(o["lng"]) if o.get("lng") else None,
                   lat=float(o["lat"]) if o.get("lat") else None, inspected=o["inspection_date"][:10])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path)
    parser.add_argument("--out", type=Path, required=True)
    for source in ("limits", "aph", "osm"):
        parser.add_argument("--" + source, type=Path)
    args = parser.parse_args()
    output = args.out
    output.mkdir(exist_ok=True, parents=True)
    shops = directory(read(args.directory))
    if not shops or len({r["id"] for r in shops}) != len(shops) or not all(r["id"] for r in shops):
        raise ValueError("Missing or duplicate branch IDs")
    limits = read(args.limits) if args.limits else refresh_boundaries()
    city = jurisdiction(limits)
    osm = read(args.osm) if args.osm else get_json(OVERPASS, urlencode({"data": QUERY}).encode(), 240)
    aph = read(args.aph) if args.aph else inspections()
    if not aph or not osm or (isinstance(osm, dict) and (osm.get("remark") or not osm.get("elements"))):
        raise ValueError("Missing data or partial OSM response")
    for stem, data in [("limits", limits), ("osm", osm), ("aph", aph)]:
        if not getattr(args, stem):
            write(output / (stem + ".json"), data)
    audit = [{"id": x["id"], "name": x["name"], "class": city.find(x["lng"], x["lat"]),
              "excluded_brand": bool(blocked(x))} for x in shops]
    queue = []
    for lead in candidates(osm, aph):
        coords = lead["lng"] is not None and lead["lat"] is not None
        lead["class"] = city.find(lead["lng"], lead["lat"]) if coords else None
        if blocked(lead):
            status = "Excluded brand"
        elif not coords:
            status = "Needs coordinates"
        elif not lead["class"]:
            status = "Outside FULL and LTD"
        else:
            lead["possible_matches"] = [s["id"] for s in shops if match_score(lead, s) > 0]
            status = "Check existing branch" if lead["possible_matches"] else "Check operator and public service"
        queue.append(dict(lead, review=status))
    summary = {"audit_date": date.today().isoformat(), "branches": len(shops),
               "jurisdiction_counts": dict(Counter(x["class"] or "outside" for x in audit)),
               "inspection_rows": len(aph), "review_counts": dict(Counter(x["review"] for x in queue)),
               "inputs": {k: str(getattr(args, k) or "live") for k in ("limits", "osm", "aph")}}
    write(output / "branch-check.json", audit)
    write(output / "review-queue.json", queue)
    write(output / "summary.json", summary)
    print(json.dumps(summary, indent=2))
    if any(x["excluded_brand"] or not x["class"] for x in audit):
        raise SystemExit("Review out-of-area branches or excluded brands in branch-check.json")


if __name__ == "__main__":
    main()
