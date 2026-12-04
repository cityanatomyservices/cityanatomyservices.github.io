import { heritageStyle as baseStyle, addTourLayers as baseLayers } from '/webtour/heritage-style.js?v=20261204g';

// An ink-ground atlas. Reserve the brightest red and gold for the active outing.
export const walkColor = '#ff5955';
export const bikeColor = '#ffce45';
const ink = '#191e23';
const ivory = '#fffaeb';

export function heritageStyle() {
  const style=baseStyle();
  const paint=(id,values)=>Object.assign(style.layers.find(layer=>layer.id===id).paint,values);
  style.light={...style.light,color:'#f3f6fa',intensity:.42};
  paint('paper',{'background-color':'#30363c'});
  paint('districts',{'fill-color':['match',['get','class'],'residential','#32383f',['commercial','retail'],'#3d3e44',
    ['school','college','university'],'#414247','cemetery','#344943','industrial','#3d4149','#353c42']});
  paint('trees',{'fill-color':['match',['get','class'],'wood','#354f48','#455d50']});
  paint('parks',{'fill-color':'#425a4d'});
  paint('lake',{'fill-color':'#285a70','fill-outline-color':'#558398'});
  paint('creeks',{'line-color':'#6196a7'});
  paint('footprints',{'fill-color':'#606970','fill-outline-color':'#444d55'});
  paint('road-casing',{'line-color':'#252b30'});
  paint('streets',{'line-color':['match',['get','class'],['motorway','trunk','primary','secondary','tertiary'],'#b3a898',
    ['path','track','service'],'#636d71','#858b8e']});
  paint('rail',{'line-color':'#9d9097'});
  paint('buildings',{'fill-extrusion-color':['interpolate',['linear'],['to-number',['get','render_height'],5],
    3,'#828d94',10,'#9ba7ae',23,'#adbac0',42,'#c2cbd0',85,'#d2d9db']});
  paint('street-names',{'text-color':'#e0e5e6','text-halo-color':'#30363c'});
  paint('places',{'text-color':'#e4dbbf','text-halo-color':ink});
  return style;
}

export function addTourLayers(map,areas,stops,routes) {
  baseLayers(map,areas,stops,routes);
  // Lift the districts' existing hues off the dark ground without changing the category key.
  const areaColor=['to-color',['get','color']];
  const tintArea=amount=>['interpolate',['linear'],amount,0,areaColor,1,ivory];
  map.setPaintProperty('community-fill','fill-color',tintArea(.18));
  map.setPaintProperty('community-edge','line-color',tintArea(.48));
  map.setPaintProperty('route-edge','line-color',ink);
  map.setPaintProperty('outing-pins','circle-color',bikeColor);
  map.setPaintProperty('outing-pins','circle-stroke-color',ink);
  map.setPaintProperty('groups','circle-color',ink);
  map.setPaintProperty('groups','circle-stroke-color',bikeColor);
  map.setPaintProperty('group-count','text-color',ivory);
  map.setPaintProperty('pins','circle-stroke-color',ivory);
  map.setPaintProperty('numbers','text-color',ivory);
  map.setPaintProperty('area-names','text-color','#f3da97');
  map.setPaintProperty('area-names','text-halo-color',ink);
  map.setPaintProperty('stop-names','text-color',ivory);
  map.setPaintProperty('stop-names','text-halo-color',ink);
  map.addSource('bike-approaches',{type:'geojson',data:new URL('approaches.geojson',document.baseURI).href});
  map.addLayer({id:'bike-walk-link',source:'bike-approaches',type:'line',filter:['==',['get','route'],''],
    paint:{'line-color':'#8cdaf7','line-width':4,'line-dasharray':[1,1.4]},layout:{'line-cap':'round'}},'street-names');
}
