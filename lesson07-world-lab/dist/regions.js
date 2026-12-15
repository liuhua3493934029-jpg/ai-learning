// Tide Post atlas • art anchors (degrees; north +Y, prime meridian +Z, east +X).
// These are focal points, not tile boundaries or dock positions.
export const REGIONS = [
  {id:'port',name:'潮汐邮港',lon:0,lat:8,color:'#ff8663',layer:'land',description:'沿朱红的桥看向邮局，海湾里有船经过。'},
  {id:'kingdom',name:'童话王国',lon:-69,lat:26,color:'#ffcd72',layer:'land',description:'风车之后，石板坡道通往丘顶的城堡。'},
  {id:'east',name:'东方古镇',lon:72,lat:37,color:'#f5a2bd',layer:'land',description:'樱色庭院沿河而下，重檐与朱红木桥相望。'},
  {id:'future',name:'未来都市',lon:73,lat:-31,color:'#52e0e7',layer:'land',description:'跨过海峡，青蓝塔群外是环城高架轻轨。'},
  {id:'polar',name:'极地雪境',lon:169,lat:68,color:'#d6efff',layer:'land',description:'从针叶林的尽头，望见北陆的冰脊。'},
  {id:'desert',name:'沙漠文明',lon:128,lat:-47,color:'#e7ac6a',layer:'land',description:'绿洲连着旧驿道；沙海里露出古老的塔尖。'},
  {id:'volcano',name:'火山禁区',lon:-168,lat:-32,color:'#ed5c4e',layer:'land',description:'玄武岩海岬和熔岩河勾勒南岛的尽头。'},
  {id:'reef',name:'海洋世界',lon:2,lat:-38,color:'#79ebbe',layer:'sea',description:'红桥以南是浅礁，透过海面寻找水下遗迹。'},
  {id:'sky',name:'天空世界',lon:101,lat:-9,color:'#d6b7ff',layer:'sky',description:'沿海峡向上，空邮艇连接云层之上的浮岛。'}
];
// Conceptual corridors only. Fit real splines to terrain/clearance before use.
// "sea" terminates at the destination shoreline; the dot inland is the focal point.
export const LINKS = [
  {from:'port',to:'kingdom',mode:'road',waypoints:[[-10,7.3],[-21,5],[-43,9]]},
  {from:'port',to:'east',mode:'road',waypoints:[[10,9.2],[21,12],[37,23],[59,29]]},
  {from:'east',to:'polar',mode:'rail',waypoints:[[98,40],[127,49]]},
  {from:'polar',to:'kingdom',mode:'rail',waypoints:[[-132,62],[-98,47]]},
  {from:'port',to:'reef',mode:'sea',waypoints:[[0,-18]]},
  {from:'reef',to:'future',mode:'sea',waypoints:[[22,-43],[37,-43],[46,-33]]},
  {from:'future',to:'desert',mode:'rail',waypoints:[[93,-35],[102,-39]]},
  {from:'desert',to:'volcano',mode:'air',waypoints:[[160,-53]]},
  {from:'future',to:'sky',mode:'air',waypoints:[[94,-26]]},
  {from:'sky',to:'east',mode:'air',waypoints:[[95,16]]}
];

