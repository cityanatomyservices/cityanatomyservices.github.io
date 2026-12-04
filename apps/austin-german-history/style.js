import { heritageStyle as baseStyle, addTourLayers as baseLayers } from '/webtour/heritage-style.js?v=20261204g';

// Pale limestone and zinc keep street names legible alongside madder, ink and gold tour markings.
export function heritageStyle() {
  const style=baseStyle();
  const paint=(id,values)=>Object.assign(style.layers.find(layer=>layer.id===id).paint,values);
  paint('paper',{'background-color':'#ede9db'});
  paint('districts',{'fill-color':['match',['get','class'],'residential','#f0ede2',['commercial','retail'],'#e5d9ca',
    ['school','college','university'],'#e6d8b8','cemetery','#d2dfc3','industrial','#d6d5d1','#e8e4d8']});
  paint('trees',{'fill-color':['match',['get','class'],'wood','#93af99','#bed1aa']});
  paint('parks',{'fill-color':'#aec6a0'});
  paint('lake',{'fill-color':'#77aec1','fill-outline-color':'#5c8fa5'});
  paint('creeks',{'line-color':'#74a9ba'});
  paint('footprints',{'fill-color':'#c9baad','fill-outline-color':'#bcaa97'});
  paint('road-casing',{'line-color':'#c4b4a5'});
  paint('streets',{'line-color':['match',['get','class'],['motorway','trunk','primary','secondary','tertiary'],'#f7ddaa',
    ['path','track','service'],'#f8f4e9','#fffaf1']});
  paint('buildings',{'fill-extrusion-color':['interpolate',['linear'],['to-number',['get','render_height'],5],
    3,'#dfcfb7',10,'#d9b7a6',23,'#c89a84',42,'#b49382',85,'#9aa7b4']});
  paint('street-names',{'text-color':'#514e48','text-halo-color':'#fff9e9'});
  return style;
}

export function addTourLayers(map,areas,stops,routes) {
  baseLayers(map,areas,stops,routes);
  map.addSource('bike-approaches',{type:'geojson',data:new URL('approaches.geojson',document.baseURI).href});
  map.addLayer({id:'bike-walk-link',source:'bike-approaches',type:'line',filter:['==',['get','route'],''],
    paint:{'line-color':'#244c65','line-width':4,'line-dasharray':[1,1.4]},layout:{'line-cap':'round'}},'street-names');
}
