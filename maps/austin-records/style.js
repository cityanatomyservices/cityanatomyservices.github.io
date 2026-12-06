import {heritageStyle} from '/webtour/heritage-style.js?v=20261205a';

export const colors = {'Record shop':'#ac402a','Music section':'#176b6f','Album shop':'#634688'};

export function shoppingStyle() {
  const style = heritageStyle();
  const paint = Object.fromEntries(style.layers.map(layer => [layer.id,layer.paint]));
  paint.paper['background-color'] = '#f4eddd';
  paint.districts['fill-color'] = ['match',['get','class'],'residential','#f3edde',
    ['commercial','retail'],'#e5d6bd',['school','university','college'],'#e6dbbd','industrial','#d4d8cf','#eee6d7'];
  paint.trees['fill-color'] = ['match',['get','class'],'wood','#a6bfa3','#c2d4b5'];
  paint.parks['fill-color'] = '#abc9ac';
  paint.lake['fill-color'] = '#77b9c0';
  paint.lake['fill-outline-color'] = '#549baf';
  paint.creeks['line-color'] = '#78adb2';
  paint.footprints['fill-color'] = ['match',['%', ['to-number',['id'],0],4],0,'#cfb7aa',1,'#dfcba6',2,'#b6c9c4','#c7c0ca'];
  paint.footprints['fill-outline-color'] = '#9eaaa3';
  paint.buildings['fill-extrusion-color'] = ['interpolate',['linear'],['to-number',['get','render_height'],5],
    3,'#dfce9e',12,'#d7b67d',25,'#cf8d77',52,'#94859a',85,'#687f95'];
  paint['road-casing']['line-color'] = '#b9aa92';
  paint.streets['line-color'] = ['match',['get','class'],['motorway','trunk','primary'],'#f4d79a','#fffdf0'];
  paint.rail['line-color'] = '#9c8383';
  for (const id of ['places','street-names']) {
    paint[id]['text-color'] = '#59483c';
    paint[id]['text-halo-color'] = '#fff7e6';
  }
  style.sources.shops = {type:'geojson',data:{type:'FeatureCollection',features:[]},cluster:true,clusterRadius:24,clusterMaxZoom:16,
    attribution:'Locations © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>'};
  const group = ['has','point_count'], single = ['!',group];
  const typeColor = ['match',['get','kind'],'Record shop',colors['Record shop'],'Music section',colors['Music section'],colors['Album shop']];
  const labels = {'text-font':['Noto Sans Bold'],'text-allow-overlap':true,'text-ignore-placement':true};
  style.layers.push(
    {id:'shop-groups',source:'shops',type:'circle',filter:group,paint:{'circle-radius':15,'circle-color':'#233f4a','circle-stroke-width':2.5,'circle-stroke-color':'#fadc91'}},
    {id:'shop-count',source:'shops',type:'symbol',filter:group,layout:{...labels,'text-field':['to-string',['get','point_count']],'text-size':13},paint:{'text-color':'#fff9e6'}},
    {id:'shop-pins',source:'shops',type:'circle',filter:single,paint:{'circle-radius':10,'circle-color':typeColor,'circle-stroke-width':2,'circle-stroke-color':'#fff9e6'}},
    {id:'shop-letter',source:'shops',type:'symbol',filter:single,layout:{...labels,'text-field':['get','letter'],'text-size':11},paint:{'text-color':'#fff'}},
    {id:'shop-names',source:'shops',type:'symbol',filter:single,minzoom:12.2,
      layout:{'text-field':['get','name'],'text-font':['Noto Sans Bold'],'text-size':12,'text-max-width':12,
        'text-variable-anchor':['left','right','bottom','top'],'text-radial-offset':1.3,'text-padding':4},
      paint:{'text-color':'#203e48','text-halo-color':'#fff9e9','text-halo-width':2}}
  );
  return style;
}
