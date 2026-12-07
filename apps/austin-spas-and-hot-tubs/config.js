window.SHOP_CONFIG = {
  slug: 'austin-spas-and-hot-tubs',
  heading: 'Austin Soaks',
  subtitle: 'Spas, hot tubs & swim spas',
  noun: 'Place',
  palette: {
    raised: '#173d3e', pine: '#205a53', ink: '#213635', paper: '#faf9f1', accent: '#ad7958',
    tint: '#e8eee5', district: '#cfdbd2', building: '#afc1b8', border: '#758881',
    park: '#c4d6b8', water: '#81bab6'
  },
  markers: ['#116763', '#88523b', '#624263', '#a05b28', '#365674', '#39764c', '#6c6038'],
  column: ['purpose','Plan'],
  filters: [
    ['purpose','What would you like to do?'], ['water','Water & amenities'], ['access','How to get in'],
    ['privacy','Shared or private'], ['soakPrice','Soak price per person'], ['age','Published age minimum'],
    ['product','Tub type'], ['brand','Brand'], ['condition','New, used or custom'],
    ['dealerService','Showroom services'], ['buyPrice','Tub purchase budget'], ['kind','Place type'], ['town','Town or city']
  ],
  filterGroups: {
    field: 'purpose', allLabel: 'All shops & soaking places',
    choices: {
      'Find a place to soak': ['water','access','privacy','soakPrice','age'],
      'Shop for a tub': ['product','brand','condition','dealerService','buyPrice']
    }
  },
  offerFilters: ['water','access','privacy','soakPrice','age','product','brand','condition','buyPrice'],
  details: [
    ['product','Tub types'], ['brand','Brands'], ['condition','Condition'], ['dealerService','Dealer services'],
    ['water','Water & amenities'], ['access','Access'], ['privacy','Shared or private'], ['age','Published age minimum'],
    ['priceNote','Price examples'], ['phone','Phone'], ['position','Map pin']
  ],
  opening: {
    bounds: [[-97.7419,30.2611],[-97.7365,30.2698]],
    description: 'Start downtown between the Fairmont’s spa solariums, the Hilton rooftop and the indoor hot tub at the Stephen F Austin. Fit map shows the whole region.'
  },
  visitor: 'Open Filters & table and pick what you want to do. Find a place to soak reveals pass prices, private baths and amenities. Shop for a tub reveals brands, used models and wet tests. A wet test is a dealer appointment to try a tub before buying.',
  coverage: 'Checked December 6, 2026 against operators, manufacturer directories, booking pages and OpenStreetMap. Soak prices are per-person examples for the matching pass or treatment. Dealer prices are catalog examples or quotes. Confirm your date, access rules and availability with the venue. A hotel pin may be at its main entrance.',
  sources: [
    ['Bathe soak passes','https://www.batheaustin.com/first-timers'],
    ['Spa Viata private baths','https://www.hotelviata.com/wellness/signature-spa-suite/'],
    ['Folklore amenities passes','https://folklorespa.com/classes/'],
    ['Central Texas Y hot tub status','https://status.ymcactx.org/'],
    ['Jacuzzi Austin showroom and wet tests','https://www.jacuzzi.com/en-us/hot-tubs/dealer-list/big-star-backyards-austin-texas'],
    ['A-TEX showrooms','https://atexfun.com/locations/'],
    ['Longhorn pre-owned tubs','https://longhornhottubs.com/'],
    ['Austin Spas and Pools mobile repair','https://austinhottubsandspas.com/']
  ]
};
