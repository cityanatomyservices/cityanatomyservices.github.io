const buildingLayer = 'tour-buildings-3d';

export function historicTourStyle(baseStyle, mode, tilted) {
  const style = JSON.parse(JSON.stringify(baseStyle));
  const footprintIndex = style.layers.findIndex(layer => layer.id === 'building');
  const footprint = style.layers[footprintIndex];
  if (!footprint) return style;
  const night = mode === 'night';
  const height = ['to-number', ['get', 'render_height'], 5];

  style.light = { anchor: 'map', position: [1.3, 220, 39], intensity: 0.36 };
  style.layers.splice(footprintIndex + 1, 0, {
    id: buildingLayer,
    type: 'fill-extrusion',
    source: footprint.source,
    'source-layer': footprint['source-layer'],
    minzoom: footprint.minzoom,
    layout: { visibility: tilted ? 'visible' : 'none' },
    paint: {
      'fill-extrusion-height': height,
      'fill-extrusion-base': ['to-number', ['get', 'render_min_height'], 0],
      'fill-extrusion-color': ['interpolate', ['linear'], height,
        5, night ? '#536071' : '#dacdbb', 85, night ? '#8093ab' : '#b6c2c8'],
      'fill-extrusion-opacity': 0.88,
      'fill-extrusion-vertical-gradient': true
    }
  });
  return style;
}

export function showHistoricBuildings(map, tilted) {
  const visibility = tilted ? 'visible' : 'none';
  if (map.getLayer(buildingLayer) && map.getLayoutProperty(buildingLayer, 'visibility') !== visibility) {
    map.setLayoutProperty(buildingLayer, 'visibility', visibility);
  }
}
