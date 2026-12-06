import {heritageStyle, addTourLayers} from '/webtour/heritage-style.js?v=20261205a';

export const talavera = '#1c4587';
export const papel = '#e4007c';
export const marigold = '#ff8200';
const ivory = '#fff8e8';
const indigo = '#192e4d';

export function trailStyle() {
  const style = heritageStyle();
  const paint = (id, changes) => Object.assign(style.layers.find(layer => layer.id === id).paint, changes);
  // The tile's building ID keeps each roof the same glaze in plan and perspective.
  const buildingId = ['to-number',['id'],['get','render_height'],5];
  const glaze = ['match',['%',buildingId,7],
    0,talavera, 1,'#4876ac', 2,'#81a4c7', 3,'#c96943', 4,'#d58b62', 5,'#efa649', '#e8bb88'];
  style.light.color = '#fff3df';
  paint('paper', {'background-color':'#e8ac81'});
  paint('districts', {'fill-color':['match',['get','class'],
    'residential','#efbc96',['commercial','retail'],'#e5a092',['school','university','college'],'#efc77d',
    'cemetery','#a4b486','industrial','#d79c7b','#eab38e']});
  paint('trees', {'fill-color':['match',['get','class'],'wood','#708a60','#a9bb89']});
  paint('parks', {'fill-color':'#90aa74'});
  paint('lake', {'fill-color':'#6a9dc4','fill-outline-color':'#40749e'});
  paint('creeks', {'line-color':'#477ca9'});
  paint('footprints', {'fill-color':glaze,'fill-outline-color':'#98694f'});
  paint('buildings', {'fill-extrusion-color':glaze,'fill-extrusion-opacity':0.97});
  paint('road-casing', {'line-color':'#b58164'});
  paint('streets', {'line-color':['match',['get','class'],
    ['motorway','trunk','primary','secondary','tertiary'],'#ffdf9c',['path','track','service'],'#f8ddbf',ivory]});
  paint('rail', {'line-color':'#78596a'});
  paint('street-names', {'text-color':indigo,'text-halo-color':ivory});
  paint('places', {'text-color':talavera,'text-halo-color':ivory});
  return style;
}

export function addTrailLayers(map, points, routes) {
  addTourLayers(map, null, points, routes, 15);
  map.setPaintProperty('route-edge','line-color',['match',['get','mode'],'music',indigo,ivory]);
  map.setPaintProperty('route-path','line-color',['match',['get','name'],'Walking loop 1A',papel,'Walking loop 1B',talavera,marigold]);
  map.setPaintProperty('route-path','line-dasharray',['match',['get','name'],'Walking loop 1B',
    ['literal',[2.5,2]],['literal',[1,0]]]);
  map.setPaintProperty('outing-pins','circle-color',marigold);
  map.setPaintProperty('outing-pins','circle-stroke-color',indigo);
  map.setPaintProperty('groups','circle-color','#173863');
  map.setPaintProperty('groups','circle-stroke-color',ivory);
  map.setPaintProperty('group-count','text-color',ivory);
  map.setPaintProperty('pins','circle-stroke-color',ivory);
  map.setPaintProperty('numbers','text-color','#ffffff');
  map.setPaintProperty('stop-names','text-color',indigo);
  map.setPaintProperty('stop-names','text-halo-color',ivory);
}
