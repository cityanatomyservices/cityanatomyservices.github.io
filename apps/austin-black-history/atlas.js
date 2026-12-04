import { mountHeritageAtlas, mapUnavailable } from '/webtour/heritage-atlas.js?v=20261204g';
import { heritageStyle, addTourLayers } from './style.js?v=20261204g';

mountHeritageAtlas({
  style:heritageStyle, layers:addTourLayers, center:[-97.7297,30.26968], storageKey:'austin-black-history-visits-v1',
  walkColor:'#13725e', bikeColor:'#ab442c', areaFile:'communities.geojson', areaPath:'communities', areaParameter:'community',
  areaKind:'Historic freedom community', areaAction:'Explore this community'
}).catch(mapUnavailable);
