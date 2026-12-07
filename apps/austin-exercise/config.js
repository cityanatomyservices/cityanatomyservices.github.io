window.SHOP_CONFIG = {
  slug: 'austin-exercise',
  heading: 'Austin in Motion',
  subtitle: 'Gyms, martial arts & free workouts',
  noun: 'Place',
  palette: {
    raised: '#183351', pine: '#26476a', ink: '#192b40', paper: '#fffaf0', accent: '#ce492d',
    tint: '#edf1f0', district: '#e5ddc7', building: '#b6bdc4', border: '#738291',
    park: '#bdd2aa', water: '#93bccd'
  },
  markers: ['#22549a','#a13f29','#573c78','#994723','#82385b','#356540','#116576','#71572c','#93443a','#31547a'],
  column: ['cost','Cost'],
  filters: [
    ['activity','Workout or discipline'], ['cost','Cost of this activity'], ['kind','Type of place'],
    ['format','How you exercise'], ['access','How to join'], ['setting','Indoors or outdoors'],
    ['season','Season or closure'], ['options','Program or access detail'], ['town','Town or city']
  ],
  offerFilters: ['activity','cost','format','access','setting','season','options'],
  details: [
    ['activity','Workouts'], ['cost','Cost'], ['format','Workout format'], ['access','How to join'],
    ['setting','Setting'], ['season','Season or closure'], ['options','Program or access details'],
    ['equipment','Exercise stations'], ['routes','Trails at this park'], ['routeLength','Listed trail distance'],
    ['priceNote','Visitor prices'], ['phone','Phone'], ['position','Map pin']
  ],
  opening: {
    bounds: [[-97.7493,30.2640],[-97.7419,30.2684]],
    description: 'Start in the downtown workout district between Ballet Austin, Barry’s, SoulCycle and Gold’s Gym. Fit map shows the full region.'
  },
  visitor: 'Pick a workout in Filters & table. Free ongoing access includes public fitness equipment and scheduled community workouts. Choose Day pass available to find drop-in gyms, or pick a named discipline to find a martial arts class. Show on map frames your matches.',
  coverage: 'Checked December 6, 2026 using facility operators, local organizers, municipal recreation and aquatics pages, Austin park asset inventories and OpenStreetMap. Admission applies to the activity. Parking, equipment rentals or reserved court time can carry separate fees. A listed ADA trail segment may cover only part of a route. Check the facility link for hours, closures and class times.',
  sources: [
    ['Austin park fitness stations','https://services.arcgis.com/0L95CJ0VTaxqcmED/arcgis/rest/services/pard_amenity_points/FeatureServer/0'],
    ['City trail directory','https://www.austintexas.gov/parks/locations/trail-directory'],
    ['Current park closures','https://www.austintexas.gov/parks/parks-and-recreation-facilities-closures'],
    ['City pools and swim seasons','https://www.austintexas.gov/parks/locations/pools-and-splash-pads'],
    ['Community recreation centers','https://www.austintexas.gov/parks/locations/community-recreation-centers'],
    ['Greater Austin YMCA','https://www.austinymca.org/locations/'],
    ['Local martial arts listings','https://grapplr.org/martial-arts/tx/austin'],
    ['Gold’s Gym Austin clubs','https://www.goldsgym.com/markets/austin-tx/'],
    ['November Project Austin','https://november-project.com/austin-tx/']
  ]
};
