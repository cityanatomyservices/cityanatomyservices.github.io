# Austin shopping guides, December 25, 2026

## [Independent Coffee Shops](https://austin.chat/shopping-guides/austin-independent-coffee/)

The 24-page field book covers 42 locations from 22 independent operators. The [full map](https://austin.chat/apps/austin-independent-coffee-shops/) includes all 42. The [local coffee map](https://austin.chat/apps/austin-local-coffee-roasters/) includes 29 locations, including cafés serving a named local roaster. The [walk-up map](https://austin.chat/apps/austin-coffee-trailers/) includes six trailers and two fixed windows. The maps share branch IDs.

- All 42 points fall inside Austin FULL polygons in the repository’s `AISD/data/city_limits.geojson` snapshot. The check admits FULL and LTD under the [city jurisdiction definitions](https://maps.austintexas.gov/arcgis/rest/services/Shared/JurisdictionsFill/MapServer/0). No selected point falls in LTD or the ETJ. A second check against `apps/shared/Council_Districts.geojson` found locations in all ten districts.
- The December 19 [BBBike Austin extract](https://download.bbbike.org/osm/bbbike/Austin/) yielded 458 broad coffee leads, including name matches. Data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. Forty listings use coffee features. Desnudo at Fareground and South Lamar use the Ellis frontage and Frond host building respectively. Operator pages, [ATX Coffee World](https://atxcoffeeworld.com/spotlights), [ATX Coffee Collective](https://www.atxcc.com/) and a [public health sample](https://data.austintexas.gov/resource/ecmv-9xxi.json) of 1,000 inspections covering 927 facility IDs informed the review. Inspections alone cannot establish ownership or current service.
- The Webberville walk covers about 55 m along the south frontage. A gap in the mapped sidewalk required interpolation. The Congress Avenue walk follows about 260 m of mapped sidewalks and crossings to Ellis. Allow extra time for crossing signals.
- Recheck western and southwestern coverage, El Tigre’s move, Fleet’s Rainey opening and the Cuernavaca address before adding pins. No Starbucks, Jo’s Coffee or Dunkin’ branch appears in this edition.

## [Birthday & Celebration Cakes](https://austin.chat/shopping-guides/austin-birthday-celebration-cakes/)

The 16-page book and [map](https://austin.chat/apps/austin-celebration-cakes/) cover 16 Greater Austin records. Fourteen have public pins. Crazy Cakes and Bat City Bakes arrange visits or delivery directly. The overlapping filters return six same-day leads, ten party options and twelve custom inquiries.

The OSM extract yielded 117 bakery and dessert leads. Each published record links to the operator and an order or inquiry channel. [Quack’s](https://quacksbakery.com/custom-cake/) distinguishes case inscriptions from custom orders. Recheck [Latin Bakery’s tres leches](https://latinbakeryaustin.com/products/tres-leches-8x8) and [OMG Squee’s bear cheesecake](https://www.squeeclub.com/product/6-classic-bear-j-cheesecake/105), both unavailable when checked. Same-day listings require confirmation. The book links to [Gather in Austin](https://austin.chat/shopping-guides/austin-parties-weddings-events/).

## Refresh and proof

Run the following from the repository root with a scratch output folder outside the published site.

```sh
python tools/research-independent-coffee.py apps/austin-independent-coffee-shops/data.geojson --out ../coffee-review
```

The script refreshes Overpass nodes, ways and relations, city polygons and inspection data. Live counts will vary. Review the queue against branch-specific operator sources, distinguish tenants from host buildings and keep unconfirmed contacts off the map. The two books have 24 and 16 bookmarks respectively. The PDF link check matched all 79 coffee and 16 cake map targets against the edition records, including all 16 bakery ordering links. Dates refer to online checks. Holiday hours, stock and event bookings require direct confirmation.
