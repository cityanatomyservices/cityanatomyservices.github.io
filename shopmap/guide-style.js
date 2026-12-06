import {heritageStyle} from '/webtour/heritage-style.js?v=20261205a';

export function guideStyle(palette, features) {
  const style = heritageStyle();
  const p = Object.fromEntries(style.layers.map(layer => [layer.id,layer.paint]));
  p.paper['background-color'] = palette.paper;
  p.districts['fill-color'] = ['match',['get','class'],['commercial','retail'],palette.district,palette.tint];
  p.parks['fill-color'] = palette.park;
  p.trees['fill-color'] = palette.park;
  p.lake['fill-color'] = palette.water;
  p.creeks['line-color'] = palette.water;
  p.footprints['fill-color'] = ['match',['%', ['to-number',['id'],0],3],0,palette.district,1,palette.building,palette.tint];
  p.footprints['fill-outline-color'] = palette.border;
  p.buildings['fill-extrusion-color'] = ['interpolate',['linear'],['to-number',['get','render_height'],5],3,palette.district,18,palette.building,80,palette.border];
  p.streets['line-color'] = ['match',['get','class'],['motorway','primary','trunk'],palette.paper,'#ffffff'];
  for (const id of ['places','street-names']) {
    p[id]['text-color'] = palette.ink;
    p[id]['text-halo-color'] = palette.paper;
  }
  style.sources.placesGuide = {type:'geojson',data:features,cluster:true,clusterRadius:23,clusterMaxZoom:15,
    attribution:'Locations © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'};
  const group=['has','point_count'], single=['!',group];
  const label={'text-font':['Noto Sans Bold'],'text-allow-overlap':true,'text-ignore-placement':true};
  style.layers.push(
    {id:'venue-groups',source:'placesGuide',type:'circle',filter:group,paint:{'circle-radius':15,'circle-color':palette.raised,'circle-stroke-color':'#fff','circle-stroke-width':2.5}},
    {id:'venue-count',source:'placesGuide',type:'symbol',filter:group,layout:{...label,'text-field':['to-string',['get','point_count']],'text-size':13},paint:{'text-color':'#fff'}},
    {id:'venue-pins',source:'placesGuide',type:'circle',filter:single,paint:{'circle-radius':9,'circle-color':['get','color'],'circle-stroke-color':'#fff','circle-stroke-width':2.5}},
    {id:'venue-names',source:'placesGuide',type:'symbol',filter:single,minzoom:12.2,
      layout:{'text-field':['get','name'],'text-font':['Noto Sans Bold'],'text-size':12,'text-max-width':15,
        'text-variable-anchor':['left','right','bottom','top'],'text-radial-offset':1.1,'text-padding':4},
      paint:{'text-color':palette.ink,'text-halo-color':palette.paper,'text-halo-width':2}}
  );
  return style;
}
