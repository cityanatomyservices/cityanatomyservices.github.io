import {heritageStyle} from '/webtour/heritage-style.js?v=20261205a';

export const colors = {Vintage:'#a14427',Thrift:'#28655a',Resale:'#734267'};

export function shoppingStyle() {
  const style = heritageStyle();
  const paint = Object.fromEntries(style.layers.map(layer => [layer.id,layer.paint]));
  paint.paper['background-color'] = '#f2e8d3';
  paint.districts['fill-color'] = ['match',['get','class'],'residential','#f4ead9',
    ['commercial','retail'],'#efd6b8',['school','university','college'],'#e7d8b6','industrial','#e0d2bd','#eee2ce'];
  paint.trees['fill-color'] = ['match',['get','class'],'wood','#b8c193','#d0d5aa'];
  paint.parks['fill-color'] = '#b7c798';
  paint.lake['fill-color'] = '#8bbcb4';
  paint.lake['fill-outline-color'] = '#75a59f';
  paint.creeks['line-color'] = '#80aaa6';
  paint.footprints['fill-color'] = '#d8ba9a';
  paint.footprints['fill-outline-color'] = '#be9d84';
  paint.buildings['fill-extrusion-color'] = ['interpolate',['linear'],['to-number',['get','render_height'],5],
    3,'#ead2a5',12,'#dcb38a',25,'#c98b69',52,'#ac7c78',85,'#83738a'];
  paint['road-casing']['line-color'] = '#c8af96';
  paint.streets['line-color'] = ['match',['get','class'],['motorway','trunk','primary'],'#fbdb99','#fffbec'];
  paint.rail['line-color'] = '#9c8383';
  for (const id of ['places','street-names']) {
    paint[id]['text-color'] = '#59483c';
    paint[id]['text-halo-color'] = '#fff7e6';
  }
  style.sources.shops = {type:'geojson',data:{type:'FeatureCollection',features:[]},cluster:true,clusterRadius:24,clusterMaxZoom:16,
    attribution:'Locations © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>'};
  const group = ['has','point_count'], single = ['!',group];
  const typeColor = ['match',['get','kind'],'Vintage',colors.Vintage,'Thrift',colors.Thrift,colors.Resale];
  const labels = {'text-font':['Noto Sans Bold'],'text-allow-overlap':true,'text-ignore-placement':true};
  style.layers.push(
    {id:'shop-groups',source:'shops',type:'circle',filter:group,paint:{'circle-radius':15,'circle-color':'#4d2d37','circle-stroke-width':2.5,'circle-stroke-color':'#ffedbb'}},
    {id:'shop-count',source:'shops',type:'symbol',filter:group,layout:{...labels,'text-field':['to-string',['get','point_count']],'text-size':13},paint:{'text-color':'#fff9e6'}},
    {id:'shop-pins',source:'shops',type:'circle',filter:single,paint:{'circle-radius':10,'circle-color':typeColor,'circle-stroke-width':2,'circle-stroke-color':'#fff9e6'}},
    {id:'shop-letter',source:'shops',type:'symbol',filter:single,layout:{...labels,'text-field':['get','letter'],'text-size':11},paint:{'text-color':'#fff'}},
    {id:'shop-names',source:'shops',type:'symbol',filter:single,minzoom:12.2,
      layout:{'text-field':['get','name'],'text-font':['Noto Sans Bold'],'text-size':12,'text-max-width':12,
        'text-variable-anchor':['left','right','bottom','top'],'text-radial-offset':1.3,'text-padding':4},
      paint:{'text-color':'#503338','text-halo-color':'#fff9e9','text-halo-width':2}}
  );
  return style;
}
