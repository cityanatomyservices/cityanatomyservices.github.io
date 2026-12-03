// OpenMapTiles vector layers for the permanent night palette.
export function nightStyle() {
  const source = 'openmaptiles';
  const layer = (id, type, tileLayer, paint, extra = {}) =>
    ({id, type, source, 'source-layer':tileLayer, paint, ...extra});
  const roads = ['match', ['get','class'],
    ['motorway','trunk'],'#87648a', ['primary','secondary','tertiary'],'#796488',
    ['path','track','service'],'#53405e', '#5e516e'];
  return {
    version:8,
    glyphs:'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources:{[source]:{type:'vector',url:'https://tiles.openfreemap.org/planet'}},
    layers:[
      {id:'night-sky',type:'background',paint:{'background-color':'#171625'}},
      layer('parks','fill','park',{'fill-color':'#183136'}),
      layer('water','fill','water',{'fill-color':'#174750'}),
      layer('creeks','line','waterway',{'line-color':'#337d82','line-width':['interpolate',['linear'],['zoom'],13,1,18,4]}),
      layer('footprints','fill','building',{'fill-color':'#30283e','fill-outline-color':'#493a57'}),
      layer('streets','line','transportation',{'line-color':roads,'line-width':['interpolate',['linear'],['zoom'],11,.55,
        15,['match',['get','class'],['path','track','service'],1,2.8],18,['match',['get','class'],['path','track','service'],2,8]]},
        {layout:{'line-join':'round','line-cap':'round'}}),
      layer('street-names','symbol','transportation_name',{'text-color':'#c8bbc9','text-halo-color':'#181525','text-halo-width':1.6},
        {minzoom:13,layout:{'symbol-placement':'line','text-field':['coalesce',['get','name:en'],['get','name']],
          'text-font':['Noto Sans Regular'],'text-size':12,'symbol-spacing':230}}),
      layer('places','symbol','place',{'text-color':'#beaccc','text-halo-color':'#181525','text-halo-width':2},
        {maxzoom:14,layout:{'text-field':['get','name'],'text-font':['Noto Sans Regular'],'text-size':13}}),
      layer('night-buildings','fill-extrusion','building',{'fill-extrusion-color':'#615272','fill-extrusion-opacity':.65,
        'fill-extrusion-height':['coalesce',['get','render_height'],6],'fill-extrusion-base':['coalesce',['get','render_min_height'],0]},
        {minzoom:14,layout:{visibility:'none'}})
    ]
  };
}
