import { mountHeritageAtlas, mapUnavailable } from '/webtour/heritage-atlas.js?v=20261204g';
import { heritageStyle, addTourLayers, walkColor, bikeColor } from './style.js?v=20261204h';

mountHeritageAtlas({
  style:heritageStyle, layers:addTourLayers, center:[-97.73803,30.27677], storageKey:'austin-german-history-visits-v1',
  walkColor, bikeColor, areaFile:'areas.geojson', areaPath:'areas', areaParameter:'area',
  areaKind:'Historic district or park', areaAction:'Explore this area'
}).catch(mapUnavailable);
