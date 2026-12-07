window.SHOP_CONFIG = {
  slug: 'austin-hifi',
  heading: 'Austin Hi-Fi',
  subtitle: 'Listening rooms, stereo shops & repair',
  noun: 'Shop or service',
  palette: {
    raised: '#302823', pine: '#573621', ink: '#272423', paper: '#fbf7ee', accent: '#bb7531',
    tint: '#eeeae1', district: '#d6c6b0', building: '#bda488', border: '#817366',
    park: '#c7cfb9', water: '#9ebbc1'
  },
  markers: ['#484d69', '#575b5f', '#a35c18', '#73503b', '#425a65', '#4c6550', '#7a4358', '#8c4227', '#52382d'],
  column: ['purpose', 'What you can do'],
  filters: [
    ['purpose', 'What brings you in?'], ['equipment', 'Equipment or part'], ['budget', 'Budget'],
    ['condition', 'Gear for sale'], ['visit', 'How to visit'], ['kind', 'Shop type'], ['town', 'Town or city']
  ],
  // Each equipment match and budget applies to the activity the visitor selected.
  filterScopes: {
    equipment: {by: 'purpose', fields: {
      'Shop for gear': 'sales', 'Listen before buying': 'demos', 'Find parts': 'parts', 'Get a repair': 'repairs'
    }},
    budget: {by: 'purpose', fields: {
      'Shop for gear': 'gearBudget', 'Listen before buying': 'gearBudget', 'Find parts': 'partsBudget', 'Get a repair': 'benchBudget'
    }}
  },
  details: [
    ['sales','Gear for sale'], ['demos','Hear in person'], ['parts','Parts available'], ['repairs','Repairs offered'],
    ['condition','Gear condition'], ['gearBudget','Gear budget'], ['priceNote','Price examples'],
    ['visit','Visiting'], ['phone','Phone'], ['position','Map pin']
  ],
  opening: {
    bounds: [[-97.7421,30.32725],[-97.7379,30.3437]],
    description: 'Start on Burnet Road in North Central Austin. Browse restored receivers at Austin Stereo, find TexaSound’s appointment area at Koenig or visit Telstar farther north. Fit map shows all eight communities.'
  },
  visitor: 'Choose an errand, then an item. For a replacement needle, choose Find parts and Cartridges & styli. For a speaker audition, choose Listen before buying and Speakers. Call with your model before dropping off a repair.',
  coverage: 'Checked December 6, 2026 using shop sites, manufacturer directories, local listings and the Texas OpenStreetMap extract. Budget bands use published examples for the selected activity. Catalog prices and used stock can change. TexaSound gives visitors the exact meeting address by appointment.',
  sources: [
    ['Focal listening rooms','https://www.focalpoweredbynaim.com/stores/austin'],
    ['Austin Stereo service and restoration','https://www.austinstereo.com/copy-of-service-restoration'],
    ['Breakaway turntables and parts','https://breakawayrecordshop.com/gear'],
    ['Round Rock listening lounge','https://avconnectonline.com/experience-center'],
    ['Bang & Olufsen Austin partners','https://stores.bang-olufsen.com/en_us/united-states/tx/austin'],
    ['Vinyl Around Austin directory','https://vinylaroundaustin.com/'],
    ['Ne Plus Ultra private listening appointments (contact for location)','https://www.neplusultrainc.com/'],
    ['Restored HiFi (contact for service location)','https://www.restoredhifi.com/']
  ]
};
