// Local OpenMapTiles style. Keep the tour drawing order independent of vendor themes.
export function heritageStyle() {
  const source = 'basemap';
  const tile = (id, type, tileLayer, paint, settings = {}) =>
    ({id, type, source, 'source-layer':tileLayer, paint, ...settings});
  const zoom = (a, b, c) => ['interpolate',['linear'],['zoom'],11,a,15,b,18,c];
  const roadSize = (major, minor, path) => ['match',['get','class'],
    ['motorway','trunk','primary','secondary','tertiary'],major,['path','track','service'],path,minor];
  const street = {filter:['!=',['get','class'],'rail'],layout:{'line-join':'round','line-cap':'round'}};
  const name = ['coalesce',['get','name:en'],['get','name']];
  const height = ['to-number',['get','render_height'],5];
  return { version:8, glyphs:'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources:{[source]:{type:'vector',url:'https://tiles.openfreemap.org/planet'}},
    light:{anchor:'map',position:[1.3,220,39],color:'#fff8e9',intensity:0.36},
    layers:[
      {id:'paper',type:'background',paint:{'background-color':'#f4e5c3'}},
      tile('districts','fill','landuse',{'fill-color':['match',['get','class'],
        'residential','#f4e8ce',['commercial','retail'],'#f2dab1',['school','university','college'],'#ecdcb7',
        'cemetery','#ccdbba','industrial','#e0d6c2','#eadfc5']}),
      tile('trees','fill','landcover',{'fill-color':['match',['get','class'],'wood','#a4c8a5','#c7d8ad'],'fill-opacity':0.82}),
      tile('parks','fill','park',{'fill-color':'#a4caa7','fill-opacity':0.78}),
      tile('lake','fill','water',{'fill-color':'#68afaa','fill-outline-color':'#589997'}),
      tile('creeks','line','waterway',{'line-color':'#69a9a3','line-width':zoom(0.9,2.1,5)}),
      tile('footprints','fill','building',{'fill-color':'#d9ba8d','fill-outline-color':'#cbb28f'}),
      tile('road-casing','line','transportation',{'line-color':'#c9ae8c','line-width':zoom(0.9,roadSize(5.8,3.3,1.2),roadSize(18,10,3.8))},street),
      tile('streets','line','transportation',{'line-color':roadSize('#f9d998','#fff6dd','#f6efd9'),
        'line-width':zoom(0.5,roadSize(4.3,2.2,0.8),roadSize(15,7.8,2.5))},street),
      tile('rail','line','transportation',{'line-color':'#a28b80','line-width':zoom(.5,1.4,2.5),'line-dasharray':[3,2]},
        {filter:['==',['get','class'],'rail']}),
      tile('buildings','fill-extrusion','building',{'fill-extrusion-color':['interpolate',['linear'],height,
        3,'#e5c68d',9,'#e7b67b',18,'#d29b71',45,'#b09175',85,'#86a8a0'],
        'fill-extrusion-height':height,'fill-extrusion-base':['to-number',['get','render_min_height'],0],
        'fill-extrusion-opacity':.88,'fill-extrusion-vertical-gradient':true},{minzoom:13}),
      tile('street-names','symbol','transportation_name',{'text-color':'#60533d','text-halo-color':'#fff2d9','text-halo-width':1.5},
        {minzoom:13,layout:{'symbol-placement':'line','symbol-spacing':240,'text-max-angle':35,'text-field':name,
          'text-size':zoom(10,11,13),'text-font':['Noto Sans Regular']}}),
      tile('places','symbol','place',{'text-color':'#47634d','text-halo-color':'#fff2d9','text-halo-width':1.5},
        {maxzoom:13,layout:{'text-field':name,'text-font':['Noto Sans Regular'],'text-size':12}})
    ]};
}

export function addTourLayers(map, areas, stops, routes, clusterMaxZoom = 12) {
  const geo = (id, data) => map.addSource(id,{type:'geojson',data});
  if (areas) {
    geo('communities',areas);
    geo('community-centers',{type:'FeatureCollection',features:areas.features.map(({properties})=>({
      type:'Feature',properties:{id:properties.id,title:properties.title},geometry:{type:'Point',coordinates:properties.labelAt}
    }))});
  }
  geo('outings',routes);
  map.addSource('stops',{type:'geojson',data:{type:'FeatureCollection',features:stops},cluster:true,clusterMaxZoom,clusterRadius:23});
  const individual=['!',['has','point_count']], cluster=['has','point_count'];
  const add = (id,type,source,paint,extra={},before) => map.addLayer({id,type,source,paint,...extra},before);
  const round = {'line-join':'round','line-cap':'round'};
  const color = ['get','color'];
  if (areas) {
    add('community-fill','fill','communities',{'fill-color':color,'fill-opacity':['interpolate',['linear'],['zoom'],11,.39,16,.29]}, {},'footprints');
    add('community-edge','line','communities',{'line-color':color,'line-width':2.4,'line-opacity':.92,'line-dasharray':[3,2]}, {},'street-names');
  }
  add('route-edge','line','outings',{'line-color':'#fff9d8','line-width':['interpolate',['linear'],['zoom'],10,3.7,16,8.5]},
    {layout:round},'street-names');
  add('route-path','line','outings',{'line-color':'#13725e','line-width':['interpolate',['linear'],['zoom'],10,2,16,4.9]},
    {layout:round},'street-names');
  if (areas) add('area-names','symbol','community-centers',{'text-color':'#4b5437','text-halo-color':'#fff0cf','text-halo-width':1.9},{
    maxzoom:16,layout:{'text-field':['upcase',['get','title']],'text-font':['Noto Sans Bold'],'text-letter-spacing':.14,
    'text-max-width':12,'text-size':['interpolate',['linear'],['zoom'],11,10,15,14]}});
  add('outing-pins','circle','stops',{'circle-color':'#ffc64d','circle-stroke-width':1,'circle-stroke-color':'#745629',
    'circle-radius':['interpolate',['linear'],['zoom'],10,12,13,15,16,18]});
  add('groups','circle','stops',{'circle-radius':17,'circle-color':'#263e53','circle-stroke-color':'#ffcf63','circle-stroke-width':2.5},{filter:cluster});
  add('group-count','symbol','stops',{'text-color':'#fff8da'},{filter:cluster,layout:{
    'text-field':['concat',['to-string',['get','point_count']],'\nstops'],'text-font':['Noto Sans Bold'],'text-size':9.5,
    'text-line-height':1.05,'text-allow-overlap':true,'text-ignore-placement':true}});
  add('pins','circle','stops',{'circle-color':color,'circle-stroke-color':'#fff8df','circle-stroke-width':2.5,
    'circle-radius':['interpolate',['linear'],['zoom'],10,8,13,11,16,14]},{filter:individual});
  add('numbers','symbol','stops',{'text-color':'#fffdf0'},{filter:individual,layout:{'text-field':['to-string',['get','number']],
    'text-font':['Noto Sans Bold'],'text-allow-overlap':true,'text-ignore-placement':true,'text-size':12}});
  add('stop-names','symbol','stops',{'text-color':'#243b32','text-halo-color':'#fff7dc','text-halo-width':2.2},{
    minzoom:14.25,layout:{'text-field':['get','name'],'text-font':['Noto Sans Bold'],'text-size':12,'text-max-width':13,
    'text-variable-anchor':['left','right','bottom','top'],'text-radial-offset':1.55,'text-padding':5}});
}
