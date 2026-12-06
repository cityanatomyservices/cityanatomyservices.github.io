import {heritageStyle} from '/webtour/heritage-style.js?v=20261205a';

export function golfStyle() {
  const style = heritageStyle();
  const layers = Object.fromEntries(style.layers.map(layer => [layer.id, layer.paint]));
  layers.paper['background-color'] = '#e6eddc';
  layers.districts['fill-color'] = ['match', ['get','class'],
    'residential','#e4eddf', ['commercial','retail'],'#e9e8df',
    ['school','university','college'],'#e0e5dd', 'cemetery','#c7dac3', 'industrial','#dbe1db', '#e2e8d7'];
  layers.trees['fill-color'] = ['match',['get','class'],'wood','#a6c69c','#c7dbb2'];
  layers.parks['fill-color'] = '#a9cfa6';
  layers.lake['fill-color'] = '#91b8cf';
  layers.lake['fill-outline-color'] = '#709eb7';
  layers.creeks['line-color'] = '#80abc1';
  layers.footprints['fill-color'] = '#c8d2c7';
  layers.footprints['fill-outline-color'] = '#acbbaf';
  layers['road-casing']['line-color'] = '#b1b9ab';
  layers.streets['line-color'] = ['match',['get','class'],['motorway','trunk','primary'],'#fffbed','#ffffff'];
  layers.rail['line-color'] = '#9b7771';
  layers.buildings['fill-extrusion-color'] = ['interpolate',['linear'],['to-number',['get','render_height'],5],
    3,'#e9e9da',12,'#d0dccb',38,'#adbfb4',85,'#809dad'];
  for (const id of ['street-names','places']) {
    layers[id]['text-color'] = id === 'places' ? '#354e42' : '#4d5c54';
    layers[id]['text-halo-color'] = '#fffef6';
  }
  return style;
}

export function addGolfLayers(map, points, outlines) {
  map.addSource('outlines',{type:'geojson',data:outlines,attribution:'Golf outlines © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>'});
  map.addLayer({id:'golf-grounds',source:'outlines',type:'fill',minzoom:9,
    paint:{'fill-color':'#6ead74','fill-opacity':.43}},'footprints');
  map.addLayer({id:'golf-boundaries',source:'outlines',type:'line',minzoom:9,
    paint:{'line-color':'#588e5e','line-width':['interpolate',['linear'],['zoom'],9,.65,15,1.8]}},'street-names');
  map.addSource('venues',{type:'geojson',data:points,cluster:true,clusterRadius:25,clusterMaxZoom:14});
  const group = ['has','point_count'];
  const individual = ['!',group];
  const text = {'text-font':['Noto Sans Bold'],'text-allow-overlap':true,'text-ignore-placement':true};
  map.addLayer({id:'groups',source:'venues',type:'circle',filter:group,paint:{
    'circle-radius':15,'circle-color':'#143d2f','circle-stroke-color':'#fffef4','circle-stroke-width':2.5}});
  map.addLayer({id:'group-count',source:'venues',type:'symbol',filter:group,
    layout:{...text,'text-field':['to-string',['get','point_count']],'text-size':13},paint:{'text-color':'#fff'}});
  map.addLayer({id:'pins',source:'venues',type:'circle',filter:individual,paint:{
    'circle-color':['match',['get','category'],'range','#235c86','restricted','#b3323b','#216544'],
    'circle-radius':10,'circle-stroke-color':'#fffef4','circle-stroke-width':2}});
  map.addLayer({id:'pin-type',source:'venues',type:'symbol',filter:individual,
    layout:{...text,'text-field':['get','glyph'],'text-size':10},paint:{'text-color':'#fff'}});
  map.addLayer({id:'venue-names',source:'venues',type:'symbol',filter:individual,minzoom:11.25,
    layout:{'text-field':['get','name'],'text-font':['Noto Sans Bold'],'text-size':12,'text-max-width':13,
      'text-variable-anchor':['right','left','bottom','top'],'text-radial-offset':1.3,'text-padding':5},
    paint:{'text-color':'#163e2a','text-halo-color':'#fffef8','text-halo-width':2}});
}
