import {heritageStyle, addTourLayers} from '/webtour/heritage-style.js?v=20261205a';

export const green = '#006847';
export const red = '#ce1126';
const white = '#ffffff';

export function trailStyle() {
  const style = heritageStyle();
  const paint = (id, changes) => Object.assign(style.layers.find(layer => layer.id === id).paint, changes);
  style.light.color = '#fffdf8';
  paint('paper', {'background-color':'#f7f7f1'});
  paint('districts', {'fill-color':['match',['get','class'],
    'residential','#f2f4ee',['commercial','retail'],'#f3e7e4',['school','university','college'],'#e4eae1',
    'cemetery','#d3e2d5','industrial','#e5e4df','#edeee8']});
  paint('trees', {'fill-color':['match',['get','class'],'wood','#91b89c','#c2d9c3']});
  paint('parks', {'fill-color':'#aed1b7'});
  paint('lake', {'fill-color':'#89c1c1','fill-outline-color':'#72a7a9'});
  paint('creeks', {'line-color':'#72a7a9'});
  paint('footprints', {'fill-color':'#d4d4c9','fill-outline-color':'#afb5aa'});
  paint('road-casing', {'line-color':'#b9c1b8'});
  paint('streets', {'line-color':['match',['get','class'],
    ['motorway','trunk','primary','secondary','tertiary'],'#f1d6d1',['path','track','service'],'#f7faf3',white]});
  paint('rail', {'line-color':'#978a8b'});
  paint('buildings', {'fill-extrusion-color':['interpolate',['linear'],['to-number',['get','render_height'],5],
    3,'#e1e2d7',9,'#d7d2c4',18,'#d1bab0',45,'#bfa69e',85,'#91aaa0']});
  paint('street-names', {'text-color':'#445149','text-halo-color':white});
  paint('places', {'text-color':'#275d4a','text-halo-color':white});
  return style;
}

export function addTrailLayers(map, points, routes) {
  addTourLayers(map, null, points, routes, 15);
  map.setPaintProperty('route-edge','line-color',white);
  map.setPaintProperty('route-path','line-color',['match',['get','name'],'Walking loop 1A',green,red]);
  map.setPaintProperty('route-path','line-dasharray',['match',['get','name'],'Walking loop 1B',
    ['literal',[2.5,2]],['literal',[1,0]]]);
  map.setPaintProperty('outing-pins','circle-color',red);
  map.setPaintProperty('outing-pins','circle-stroke-color','#76212f');
  map.setPaintProperty('groups','circle-color','#004d36');
  map.setPaintProperty('groups','circle-stroke-color',white);
  map.setPaintProperty('group-count','text-color',white);
  map.setPaintProperty('pins','circle-stroke-color',white);
  map.setPaintProperty('numbers','text-color',white);
  map.setPaintProperty('stop-names','text-color','#1c3930');
  map.setPaintProperty('stop-names','text-halo-color',white);
}
