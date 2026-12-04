import { heritageStyle as baseStyle, addTourLayers as addBaseLayers } from '/webtour/heritage-style.js?v=20261204g';

export const walkColor = '#0755a0';
export const bikeColor = '#953875';
const navy = '#153455';
const white = '#fffcf5';
const pinRing = '#68c7ff';

export function heritageStyle() {
  const style = baseStyle();
  const paint = (id, values) => Object.assign(style.layers.find(layer => layer.id === id).paint, values);
  style.light = {...style.light, color:'#f2f6ff', intensity:.37};
  paint('paper', {'background-color':'#dbe8ec'});
  paint('districts', {'fill-color':['match',['get','class'],
    'residential','#e6edf1',['commercial','retail'],'#d5dce8',
    ['school','university','college'],'#dcdce8','cemetery','#d1e4d7','industrial','#cdd6e2','#dde6ec']});
  paint('trees', {'fill-color':['match',['get','class'],'wood','#80ad9d','#afcdb8']});
  paint('parks', {'fill-color':'#a3cab6'});
  paint('lake', {'fill-color':'#66a9d0','fill-outline-color':'#477fa4'});
  paint('creeks', {'line-color':'#5e97ba'});
  paint('footprints', {'fill-color':'#aebfcd','fill-outline-color':'#97afc1'});
  paint('road-casing', {'line-color':'#a7b8c3'});
  paint('streets', {'line-color':['match',['get','class'],['motorway','trunk','primary','secondary','tertiary'],
    '#fff3df',['path','track','service'],'#f5f6ef','#fffdf5']});
  paint('rail', {'line-color':'#7b8295'});
  paint('buildings', {'fill-extrusion-color':['interpolate',['linear'],['to-number',['get','render_height'],5],
    3,'#d5dfea',9,'#bfcedd',22,'#a4b8cf',50,'#9cacc9',90,'#8995b4']});
  paint('street-names', {'text-color':'#384d61','text-halo-color':white});
  paint('places', {'text-color':'#374b68','text-halo-color':white});
  return style;
}

// A transparent overcheck lets the park or district color show through the weave.
function districtWeave() {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 48;
  const ctx = tile.getContext('2d');
  for (const [offset, width, color] of [[0,5,'#174b7145'],[7,1,'#174b7155'],[23,2,'#ffffffad'],[34,1,'#87385c66']]) {
    ctx.fillStyle = color;
    ctx.fillRect(offset,0,width,48);
    ctx.fillRect(0,offset,48,width);
  }
  return ctx.getImageData(0,0,48,48);
}

export function addTourLayers(map, areas, stops, routes) {
  addBaseLayers(map, areas, stops, routes);
  map.addImage('district-sett', districtWeave(), {pixelRatio:2});
  map.addLayer({id:'district-weave',type:'fill',source:'communities',paint:{
    'fill-pattern':'district-sett','fill-opacity':['interpolate',['linear'],['zoom'],10,.38,14,.55,17,.34]
  }},'footprints');
  map.setPaintProperty('community-fill','fill-opacity',['interpolate',['linear'],['zoom'],11,.28,16,.14]);
  map.setPaintProperty('route-edge','line-color',white);
  map.setPaintProperty('outing-pins','circle-color',pinRing);
  map.setPaintProperty('outing-pins','circle-stroke-color',navy);
  map.setPaintProperty('groups','circle-color',navy);
  map.setPaintProperty('groups','circle-stroke-color',pinRing);
  map.setPaintProperty('group-count','text-color',white);
  map.setPaintProperty('pins','circle-stroke-color',white);
  map.setPaintProperty('numbers','text-color',white);
  map.setPaintProperty('area-names','text-color','#324d69');
  map.setPaintProperty('area-names','text-halo-color',white);
  map.setPaintProperty('stop-names','text-color',navy);
  map.setPaintProperty('stop-names','text-halo-color',white);
  map.addSource('bike-approaches',{type:'geojson',data:new URL('approaches.geojson',document.baseURI).href});
  map.addLayer({id:'bike-walk-link',source:'bike-approaches',type:'line',filter:['==',['get','route'],''],
    paint:{'line-color':'#273951','line-width':4,'line-dasharray':[1,1.4]},layout:{'line-cap':'round'}},'street-names');
}
