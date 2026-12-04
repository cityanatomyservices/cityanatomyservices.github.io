import { mountHeritageAtlas, mapUnavailable } from '/webtour/heritage-atlas.js?v=20261204g';
import { heritageStyle, addTourLayers, walkColor, bikeColor } from './style.js?v=20261204s';

mountHeritageAtlas({
  style: heritageStyle, layers: addTourLayers, center: [-97.7410,30.2738],
  storageKey: 'austin-scottish-history-visits-v1', walkColor, bikeColor,
  areaFile: 'areas.geojson', areaPath: 'areas', areaParameter: 'area',
  areaKind: 'District or park', areaAction: 'Explore this place'
}).catch(mapUnavailable);
