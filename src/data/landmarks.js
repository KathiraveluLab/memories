import { CITY_DISTRICT_SPOTS } from './districts.js';

// so every single Metro station stands inside its true historic or modern Lisbon neighborhood (zero bland station clusters!).
export const LISBOA_CORRIDOR_LANDMARKS = [
  // Row 7 (Outer Northern Suburban Ring: Amadora Este / Alfornelos / Pontinha / Odivelas / Senhor Roubado / Ameixoeira)
  {
    id: 'site-parque-central-amadora',
    kind: 'landmark',
    name: 'Parque Central da Amadora & Aqueduto',
    badge: '[AMADORA PARK]',
    worldX: -4090,
    worldY: -3344,
    w: 205,
    h: 140,
    accentColor: '#2563eb',
    skylineStyle: 'park-pavilion',
    note: 'Lush civic park, amphitheatre lake, and historic Gargantada aqueduct arches immediately beside Metro Amadora Este.'
  },
  {
    id: 'site-mercado-amadora',
    kind: 'eatery',
    name: 'Mercado & Esplanada da Amadora',
    badge: '[AMADORA PLAZA]',
    host: 'Dona Carla',
    worldX: -3940,
    worldY: -3010,
    w: 200,
    h: 140,
    doorSide: 'north',
    accentColor: '#2563eb',
    skylineStyle: 'pombaline-grand',
    note: 'Sunlit neighborhood market and coffee terrace directly across from Metro Amadora Este.'
  },
  {
    id: 'site-centro-cultural-alfornelos',
    kind: 'landmark',
    name: 'Centro Cultural & Biblioteca de Alfornelos',
    badge: '[AMADORA CULTURE]',
    worldX: -2770,
    worldY: -3344,
    w: 185,
    h: 140,
    accentColor: '#2563eb',
    skylineStyle: 'pombaline-grand',
    note: 'Neighborhood cultural center, library, and pastelarias right beside Metro Alfornelos.'
  },
  {
    id: 'site-parque-brandoa-alfornelos',
    kind: 'landmark',
    name: 'Parque Urbano & Praca de Alfornelos',
    badge: '[ALFORNELOS PLAZA]',
    worldX: -2930,
    worldY: -3010,
    w: 195,
    h: 140,
    doorSide: 'north',
    accentColor: '#2563eb',
    skylineStyle: 'park-pavilion',
    note: 'Tree-shaded civic plaza and pedestrian gardens directly opposite Metro Alfornelos.'
  },
  {
    id: 'site-estrada-militar-pontinha',
    kind: 'landmark',
    name: 'Quartel de Engenharia & Estrada Militar (Pontinha)',
    badge: '[1974 HERITAGE]',
    worldX: -1870,
    worldY: -3344,
    w: 200,
    h: 140,
    accentColor: '#2563eb',
    skylineStyle: 'historic-manor',
    note: 'Historic Pontinha engineering command post of the April 1974 Carnation Revolution right beside Metro Pontinha.'
  },
  {
    id: 'site-mercado-pontinha',
    kind: 'eatery',
    name: 'Mercado & Jardim da Pontinha',
    badge: '[PONTINHA MARKET]',
    host: 'Senhora Rosa',
    worldX: -2040,
    worldY: -3010,
    w: 215,
    h: 140,
    doorSide: 'north',
    accentColor: '#2563eb',
    skylineStyle: 'pombaline-grand',
    note: 'Lively neighborhood market square and cafe terrace directly across from Metro Pontinha.'
  },
  {
    id: 'site-mosteiro-odivelas',
    kind: 'landmark',
    name: 'Mosteiro de Sao Dinis (1295)',
    badge: '[ROYAL MONASTERY]',
    worldX: -290,
    worldY: -3344,
    w: 200,
    h: 140,
    accentColor: '#ca8a04',
    skylineStyle: 'monastery-gothic',
    note: 'Gothic Cistercian monastery founded by King Dinis I in 1295, housing the royal tomb beside Metro Odivelas.'
  },
  {
    id: 'site-memorial-odivelas',
    kind: 'landmark',
    name: 'Memorial de Odivelas (14th-c Monument)',
    badge: '[GOTHIC ARCH]',
    worldX: -450,
    worldY: -3010,
    w: 210,
    h: 140,
    doorSide: 'north',
    accentColor: '#ca8a04',
    skylineStyle: 'monastery-gothic',
    note: '14th-century medieval stone monument and historic square opposite Metro Odivelas.'
  },
  {
    id: 'site-quinta-senhor-roubado',
    kind: 'landmark',
    name: 'Miradouro & Viaduto do Senhor Roubado',
    badge: '[ODIVELAS GATEWAY]',
    worldX: 470,
    worldY: -3344,
    w: 195,
    h: 140,
    accentColor: '#ca8a04',
    skylineStyle: 'historic-manor',
    note: 'Elevated hillside viewpoint and historic stone gateway immediately beside Metro Senhor Roubado.'
  },
  {
    id: 'site-fonte-senhor-roubado',
    kind: 'landmark',
    name: 'Padrao & Azulejos do Senhor Roubado (1744)',
    badge: '[1744 MONUMENT]',
    worldX: 310,
    worldY: -3010,
    w: 210,
    h: 140,
    doorSide: 'north',
    accentColor: '#ca8a04',
    skylineStyle: 'viuva-lamego',
    note: '18th-century tiled roadside sanctuary and historic landmark giving Metro Senhor Roubado its name.'
  },
  {
    id: 'site-igreja-ameixoeira',
    kind: 'landmark',
    name: 'Largo & Igreja da Ameixoeira',
    badge: '[HISTORIC PARISH]',
    worldX: 1310,
    worldY: -3344,
    w: 190,
    h: 140,
    accentColor: '#ca8a04',
    skylineStyle: 'historic-manor',
    note: '17th-century hilltop parish church and calcada square right beside Metro Ameixoeira.'
  },
  {
    id: 'site-forte-ameixoeira',
    kind: 'landmark',
    name: 'Forte da Ameixoeira & Parque Oeste',
    badge: '[1885 FORTRESS]',
    worldX: 1310,
    worldY: -3010,
    w: 220,
    h: 140,
    doorSide: 'north',
    accentColor: '#ca8a04',
    skylineStyle: 'historic-manor',
    note: '19th-century hilltop fortification and green Alta de Lisboa parklands opposite Metro Ameixoeira.'
  },

  // Row 6 (Northern Ring: Reboleira / Carnide / Colegio Militar-Luz / Telheiras / Lumiar / Quinta das Conchas / Encarnacao)
  {
    id: 'site-reboleira-parque-central',
    kind: 'landmark',
    name: 'Estacao CP Reboleira & Parque Central',
    badge: '[RAIL & PARK]',
    worldX: -4130,
    worldY: -2664,
    w: 190,
    h: 140,
    accentColor: '#2563eb',
    skylineStyle: 'pombaline-grand',
    note: 'Intermodal CP Linha de Sintra railway pavilion and green civic plaza immediately beside Metro Reboleira.'
  },
  {
    id: 'site-aqueduto-reboleira',
    kind: 'landmark',
    name: 'Aqueduto das Aguas Livres & Cultura (Reboleira)',
    badge: '[18TH-C AQUEDUCT]',
    worldX: -4280,
    worldY: -2330,
    w: 210,
    h: 140,
    doorSide: 'north',
    accentColor: '#2563eb',
    skylineStyle: 'historic-manor',
    note: 'Stone feeder arches of the Aguas Livres Aqueduct and urban parklands opposite Metro Reboleira.'
  },
  {
    id: 'site-carnide-largo-luz',
    kind: 'landmark',
    name: 'Santuario & Largo da Luz (Carnide)',
    badge: '[HISTORIC VILLAGE]',
    worldX: -2985,
    worldY: -2664,
    w: 200,
    h: 140,
    accentColor: '#2563eb',
    skylineStyle: 'historic-manor',
    note: 'Cobblestone village core of Carnide lined with traditional tascas and 16th-century Manueline stonework beside Metro Carnide.'
  },
  {
    id: 'site-teatro-armando-cortez',
    kind: 'landmark',
    name: 'Teatro Armando Cortez & Tascas de Carnide',
    badge: '[CARNIDE CULTURE]',
    worldX: -2840,
    worldY: -2330,
    w: 210,
    h: 140,
    doorSide: 'north',
    accentColor: '#2563eb',
    skylineStyle: 'teatro-tivoli',
    note: 'Lively Casa do Artista theatre and cobblestone courtyard surrounded by traditional Carnide tascas.'
  },
  {
    id: 'site-pavilhao-fidelidade-luz',
    kind: 'landmark',
    name: 'Museu Benfica Cosme Damiao & Pavilhao da Luz',
    badge: '[SPORTS MUSEUM]',
    worldX: -2060,
    worldY: -2664,
    w: 160,
    h: 140,
    accentColor: '#dc2626',
    skylineStyle: 'estadio-luz',
    note: 'Award-winning Benfica football heritage museum and arena immediately west of Metro Colegio Militar/Luz.'
  },
  {
    id: 'site-estadio-da-luz',
    kind: 'landmark',
    name: 'Estadio da Luz (SL Benfica)',
    badge: '[65,000 STADIUM]',
    worldX: -1790,
    worldY: -2664,
    w: 230,
    h: 140,
    accentColor: '#dc2626',
    skylineStyle: 'estadio-luz',
    note: 'Iconic red-arched Cathedral of Portuguese football immediately east of Metro Colegio Militar/Luz.'
  },
  {
    id: 'site-centro-colombo-benfica',
    kind: 'shop',
    name: 'Centro Comercial Colombo & Av. Lusiada',
    badge: '[BENFICA GALLERIA]',
    host: 'Ines',
    worldX: -2020,
    worldY: -2330,
    w: 230,
    h: 140,
    doorSide: 'north',
    accentColor: '#2563eb',
    skylineStyle: 'colombo-complex',
    note: 'Major Benfica shopping and dining complex themed after the Portuguese Age of Discoveries opposite Estadio da Luz.'
  },
  {
    id: 'site-palacio-baldaya-benfica',
    kind: 'landmark',
    name: 'Palacio Baldaya & Mata de Benfica',
    badge: '[18TH-C PALACE]',
    worldX: -1760,
    worldY: -2330,
    w: 190,
    h: 140,
    doorSide: 'north',
    accentColor: '#2563eb',
    skylineStyle: 'historic-manor',
    note: '18th-century tiled aristocratic estate and cultural gardens serving Benfica and Colegio Militar.'
  },
  {
    id: 'site-quinta-telheiras',
    kind: 'landmark',
    name: 'Quinta de Sao Vicente & Esplanadas de Telheiras',
    badge: '[TELHEIRAS PLAZA]',
    worldX: -290,
    worldY: -2664,
    w: 200,
    h: 140,
    accentColor: '#16a34a',
    skylineStyle: 'historic-manor',
    note: 'Tree-lined neighborhood square, historic manor walls, and neighborhood cafes right beside Metro Telheiras.'
  },
  {
    id: 'site-convento-telheiras',
    kind: 'landmark',
    name: 'Convento da Porta do Ceu & Largo de Telheiras',
    badge: '[17TH-C CONVENT]',
    worldX: -460,
    worldY: -2330,
    w: 220,
    h: 140,
    doorSide: 'north',
    accentColor: '#16a34a',
    skylineStyle: 'monastery-gothic',
    note: '17th-century Franciscan convent and lively cafe-lined pedestrian square opposite Metro Telheiras.'
  },
  {
    id: 'site-museu-traje-lumiar',
    kind: 'landmark',
    name: 'Museu Nacional do Traje (Lumiar)',
    badge: '[PALACE & BOTANICAL]',
    worldX: 670,
    worldY: -2664,
    w: 175,
    h: 140,
    accentColor: '#ca8a04',
    skylineStyle: 'historic-manor',
    note: 'Palacio Angeja-Palmela and Monteiro-Mor Botanical Park preserving centuries of Portuguese costume beside Metro Lumiar.'
  },
  {
    id: 'site-museu-teatro-lumiar',
    kind: 'landmark',
    name: 'Museu Nacional do Teatro e da Danca (Lumiar)',
    badge: '[MONTEIRO-MOR]',
    worldX: 520,
    worldY: -2330,
    w: 220,
    h: 140,
    doorSide: 'north',
    accentColor: '#ca8a04',
    skylineStyle: 'historic-manor',
    note: '18th-century Palacio do Monteiro-Mor preserving Portuguese theatre, opera, and botanical gardens opposite Metro Lumiar.'
  },
  {
    id: 'site-quinta-conchas-pavilion',
    kind: 'landmark',
    name: 'Parque da Quinta das Conchas',
    badge: '[WOODLAND PARK]',
    worldX: 1170,
    worldY: -2664,
    w: 190,
    h: 140,
    accentColor: '#15803d',
    skylineStyle: 'park-pavilion',
    note: 'Lisbon third-largest green park featuring shaded cedar groves, lake terraces, and open-air lawns beside Metro Quinta das Conchas.'
  },
  {
    id: 'site-biblioteca-quinta-conchas',
    kind: 'landmark',
    name: 'Jardim & Biblioteca Quinta das Conchas Sul',
    badge: '[LUMIAR GARDENS]',
    worldX: 1290,
    worldY: -2330,
    w: 220,
    h: 140,
    doorSide: 'north',
    accentColor: '#15803d',
    skylineStyle: 'park-pavilion',
    note: 'Quiet reading pavilion and shaded eucalyptus groves right outside Metro Quinta das Conchas.'
  },
  {
    id: 'site-praca-encarnacao',
    kind: 'landmark',
    name: 'Praca & Mercado da Encarnacao',
    badge: '[1940S GARDEN QUARTER]',
    worldX: 4770,
    worldY: -2664,
    w: 190,
    h: 140,
    accentColor: '#dc2626',
    skylineStyle: 'pombaline-grand',
    note: 'Charming 1940s garden neighborhood and market square immediately beside Metro Encarnacao.'
  },
  {
    id: 'site-jardins-encarnacao',
    kind: 'landmark',
    name: 'Igreja de Santo Eugenio & Jardins da Encarnacao',
    badge: '[GARDEN PARISH]',
    worldX: 4600,
    worldY: -2330,
    w: 215,
    h: 140,
    doorSide: 'north',
    accentColor: '#15803d',
    skylineStyle: 'park-pavilion',
    note: 'Cypress-lined parish church and tranquil neighborhood gardens opposite Metro Encarnacao.'
  },

  // Row 5 (Alto dos Moinhos / Laranjeiras / Cidade Universitaria / Campo Grande / Alvalade / Roma / Areeiro / Olivais)
  {
    id: 'site-museu-musica-moinhos',
    kind: 'landmark',
    name: 'Museu Nacional da Musica',
    badge: '[ROYAL INSTRUMENTS]',
    worldX: -3660,
    worldY: -1984,
    w: 180,
    h: 140,
    accentColor: '#2563eb',
    skylineStyle: 'historic-manor',
    note: 'National collection of historic harpsichords, Stradivarius cello, and Portuguese guitars beside Metro Alto dos Moinhos.'
  },
  {
    id: 'site-pastelaria-califa-benfica',
    kind: 'eatery',
    name: 'Pastelaria Califa (1969) & Igreja de Benfica',
    badge: '[BENFICA CLASSIC]',
    host: 'Senhor Manuel',
    worldX: -3365,
    worldY: -1984,
    w: 220,
    h: 140,
    accentColor: '#dc2626',
    skylineStyle: 'historic-manor',
    note: 'Legendary 1969 Benfica pastelaria famous for freshly baked croissants and pre-match coffee near Alto dos Moinhos.'
  },
  {
    id: 'site-parque-silva-porto-benfica',
    kind: 'landmark',
    name: 'Parque Silva Porto (Mata de Benfica)',
    badge: '[WOODLAND PARK]',
    worldX: -3690,
    worldY: -1650,
    w: 215,
    h: 140,
    doorSide: 'north',
    accentColor: '#15803d',
    skylineStyle: 'park-pavilion',
    note: 'Historic pine forest park with wooden chalets and shaded paths across from Metro Alto dos Moinhos.'
  },
  {
    id: 'site-palacio-fronteira',
    kind: 'landmark',
    name: 'Palacio dos Marqueses de Fronteira (1671)',
    badge: '[AZULEJO PALACE]',
    worldX: -3440,
    worldY: -1650,
    w: 230,
    h: 140,
    doorSide: 'north',
    accentColor: '#2563eb',
    skylineStyle: 'viuva-lamego',
    note: '17th-century royal hunting palace celebrated for its cobalt azulejo Gallery of Kings and formal boxwood gardens opposite Metro Alto dos Moinhos.'
  },
  {
    id: 'site-teatro-thalia-laranjeiras',
    kind: 'landmark',
    name: 'Teatro Thalia & Palacio das Laranjeiras (1842)',
    badge: '[NEOCLASSICAL THEATRE]',
    worldX: -2090,
    worldY: -1984,
    w: 215,
    h: 140,
    accentColor: '#2563eb',
    skylineStyle: 'teatro-tivoli',
    note: 'Restored 1842 neoclassical sphinx-porticoed theatre and royal botanical gardens right beside Metro Laranjeiras.'
  },
  {
    id: 'site-chafariz-laranjeiras',
    kind: 'landmark',
    name: 'Chafariz das Laranjeiras & Estrada da Luz (1791)',
    badge: '[1791 FOUNTAIN]',
    worldX: -2190,
    worldY: -1650,
    w: 205,
    h: 140,
    doorSide: 'north',
    accentColor: '#2563eb',
    skylineStyle: 'historic-manor',
    note: '18th-century Lioz limestone aqueduct fountain and orange-blossom square opposite Metro Laranjeiras.'
  },
  {
    id: 'site-hospital-santa-maria',
    kind: 'landmark',
    name: 'Hospital de Santa Maria & Medicina',
    badge: '[UNIVERSITY CAMPUS]',
    worldX: -10,
    worldY: -1984,
    w: 220,
    h: 140,
    accentColor: '#ca8a04',
    skylineStyle: 'pombaline-grand',
    note: 'Monumental 1953 modernist university medical complex anchoring Metro Cidade Universitaria.'
  },
  {
    id: 'site-estadio-jose-alvalade',
    kind: 'landmark',
    name: 'Estadio Jose Alvalade (Sporting CP)',
    badge: '[50,000 STADIUM]',
    worldX: 1055,
    worldY: -2330,
    w: 215,
    h: 140,
    doorSide: 'north',
    accentColor: '#16a34a',
    skylineStyle: 'estadio-alvalade',
    note: 'Emerald-and-gold tiled stadium designed by Tomas Taveira right beside Metro Campo Grande.'
  },
  {
    id: 'site-biblioteca-nacional-torre-tombo',
    kind: 'landmark',
    name: 'Biblioteca Nacional & Arquivo da Torre do Tombo',
    badge: '[NATIONAL ARCHIVE]',
    worldX: 160,
    worldY: -1650,
    w: 230,
    h: 140,
    doorSide: 'north',
    accentColor: '#ca8a04',
    skylineStyle: 'pombaline-grand',
    note: 'Portugal National Library and the monumental Torre do Tombo royal archive opposite Metro Cidade Universitaria.'
  },
  {
    id: 'site-jardim-campo-grande-lago',
    kind: 'landmark',
    name: 'Jardim do Campo Grande & Casa do Lago',
    badge: '[ROWBOAT LAKE]',
    worldX: 1090,
    worldY: -1650,
    w: 230,
    h: 140,
    doorSide: 'north',
    accentColor: '#15803d',
    skylineStyle: 'park-pavilion',
    note: 'Historic 19th-century landscaped park with shaded plane-tree promenades and lakeside paddleboat pavilion opposite Metro Campo Grande.'
  },
  {
    id: 'site-mercado-alvalade',
    kind: 'landmark',
    name: 'Mercado de Alvalade & Av. da Igreja',
    badge: '[NEIGHBORHOOD MARKET]',
    worldX: 1950,
    worldY: -1984,
    w: 190,
    h: 140,
    accentColor: '#16a34a',
    skylineStyle: 'pombaline-grand',
    note: 'Bustling mid-century Lisbon neighborhood market hall, bookshops, and pastelarias right beside Metro Alvalade.'
  },
  {
    id: 'site-jardim-fernando-pessa',
    kind: 'landmark',
    name: 'Jardim Fernando Pessa & Av. de Roma Sul',
    badge: '[GARDEN & KIOSK]',
    worldX: 1840,
    worldY: -1650,
    w: 210,
    h: 140,
    doorSide: 'north',
    accentColor: '#15803d',
    skylineStyle: 'park-pavilion',
    note: 'Shaded Alvalade neighborhood garden with open-air coffee kiosk and chestnut trees opposite Metro Alvalade.'
  },
  {
    id: 'site-avenida-roma-cinema',
    kind: 'landmark',
    name: 'Avenida de Roma & Cinema City',
    badge: '[1950S BOULEVARD]',
    worldX: 2190,
    worldY: -1984,
    w: 205,
    h: 140,
    accentColor: '#16a34a',
    skylineStyle: 'pombaline-grand',
    note: 'Classic 1950s modernist residential arcades, pastry shops, and cinema marquee right beside Metro Roma.'
  },
  {
    id: 'site-pastelaria-mexicana',
    kind: 'eatery',
    name: 'Pastelaria Mexicana (1946) - Praca de Londres',
    badge: '[MODERNIST CAFE]',
    host: 'Dona Beatriz',
    worldX: 2515,
    worldY: -1984,
    w: 215,
    h: 140,
    accentColor: '#16a34a',
    skylineStyle: 'pombaline-grand',
    note: 'Iconic 1946 modernist Lisbon pastelaria between Metro Roma and Metro Areeiro famous for its stained-glass winter garden, espresso, and fresh bolos.',
    items: [
      { id: 'item-mexicana-bica-glass', name: 'Galao & Sumo de Laranja Natural', kind: 'food', servingType: 'glass', glassStyle: 'limonada', costEur: 3.2, fullnessDelta: 14, energyDelta: 26, description: 'Tall glass of fresh Algarve orange juice or milky Lisbon galao at Pastelaria Mexicana.' },
      { id: 'item-mexicana-tarte-plate', name: 'Tarte de Amendoa & Bola de Berlim', kind: 'food', servingType: 'plate', costEur: 4.5, fullnessDelta: 34, energyDelta: 24, description: 'Warm almond tart and custard-filled Bola de Berlim served on porcelain at Praca de Londres.' }
    ]
  },
  {
    id: 'site-livraria-barata-roma',
    kind: 'shop',
    name: 'Livraria Barata (1957) - Av. de Roma',
    badge: '[HISTORIC BOOKSHOP]',
    host: 'Senhor Artur',
    worldX: 2340,
    worldY: -1650,
    w: 205,
    h: 140,
    doorSide: 'north',
    accentColor: '#16a34a',
    skylineStyle: 'pombaline-grand',
    note: 'Beloved 1957 modernist bookshop and literary landmark on Avenida de Roma directly across from Metro Roma.'
  },
  {
    id: 'site-igreja-sao-joao-de-deus',
    kind: 'landmark',
    name: 'Igreja de Sao Joao de Deus (Praca de Londres)',
    badge: '[1953 CHURCH]',
    worldX: 2590,
    worldY: -1650,
    w: 215,
    h: 140,
    doorSide: 'north',
    accentColor: '#16a34a',
    skylineStyle: 'monastery-gothic',
    note: 'Monumental 1953 limestone parish church with stained-glass lancets anchoring Praca de Londres between Roma and Areeiro.'
  },
  {
    id: 'site-torres-areeiro',
    kind: 'landmark',
    name: 'Torres Monumentais do Areeiro (1943)',
    badge: '[ART DECO TOWERS]',
    worldX: 3075,
    worldY: -1984,
    w: 205,
    h: 140,
    accentColor: '#16a34a',
    skylineStyle: 'areeiro-tower',
    note: 'Monumental 1943 stone-arcade Art Deco clock tower designed by Luis Cristino da Silva immediately beside Metro Areeiro.'
  },
  {
    id: 'site-fonte-monumental-areeiro',
    kind: 'landmark',
    name: 'Praca Francisco Sa Carneiro & Miradouro Areeiro',
    badge: '[ART DECO PLAZA]',
    worldX: 2920,
    worldY: -1650,
    w: 215,
    h: 140,
    doorSide: 'north',
    accentColor: '#16a34a',
    skylineStyle: 'areeiro-arcade',
    note: 'Grand 1940s Art Deco limestone arcades and terraced roundabout directly opposite Metro Areeiro.'
  },
  {
    id: 'site-vale-do-silencio-olivais',
    kind: 'landmark',
    name: 'Jardim Vale do Silencio & Spacio Olivais',
    badge: '[33-HECTARE PARK]',
    worldX: 4770,
    worldY: -1984,
    w: 210,
    h: 140,
    accentColor: '#15803d',
    skylineStyle: 'park-pavilion',
    note: 'Vast green amphitheatre park and modernist neighborhood galleria immediately beside Metro Olivais.'
  },
  {
    id: 'site-quinta-pedagogica-olivais',
    kind: 'landmark',
    name: 'Quinta Pedagogica dos Olivais',
    badge: '[OLIVAIS ORCHARD]',
    worldX: 4600,
    worldY: -1650,
    w: 220,
    h: 140,
    doorSide: 'north',
    accentColor: '#15803d',
    skylineStyle: 'park-pavilion',
    note: 'Beloved Olivais urban farm, orchard, and traditional windmill across from Metro Olivais.'
  },

  // Row 4 (Sete Rios Zoo / Praca de Espanha / Sao Sebastiao / Parque / Marques / Picoas / Saldanha / Campo Pequeno / Entre Campos / Bela Vista / Chelas)
  {
    id: 'site-jardim-zoologico-portico',
    kind: 'landmark',
    name: 'Jardim Zoologico de Lisboa (1884 Main Gate & Teleferico)',
    badge: '[1884 ZOO & CABLE CAR]',
    worldX: -2765,
    worldY: -1304,
    w: 235,
    h: 140,
    accentColor: '#15803d',
    skylineStyle: 'lisbon-zoo-gate',
    note: 'Historic 1884 Moorish-crenellated Sete Rios Zoo entrance, botanical gardens, Giraffe Savanna, Elephant habitat, and overhead Teleferico cable cars right outside Metro Jardim Zoologico.'
  },
  {
    id: 'site-baia-golfinhos-zoo',
    kind: 'landmark',
    name: 'Baia dos Golfinhos & Templo dos Primatas (Zoo)',
    badge: '[DOLPHIN BAY & ZOO]',
    worldX: -2940,
    worldY: -970,
    w: 225,
    h: 140,
    doorSide: 'north',
    accentColor: '#0284c7',
    skylineStyle: 'oceanario-lisboa',
    note: 'Iconic turquoise Dolphin Bay lagoon, sea-lion cove, and lush primate habitats inside the Sete Rios zoological campus.'
  },
  {
    id: 'site-estacao-sete-rios',
    kind: 'landmark',
    name: 'Estacao CP Sete Rios & Chafariz de Sete Rios',
    badge: '[RAIL & AQUEDUCT]',
    worldX: -2680,
    worldY: -970,
    w: 215,
    h: 140,
    doorSide: 'north',
    accentColor: '#2563eb',
    skylineStyle: 'pombaline-grand',
    note: 'Major Sete Rios railway and express coach terminal connecting directly with Metro Jardim Zoologico.'
  },
  {
    id: 'site-teatro-aberto-espanha',
    kind: 'landmark',
    name: 'Teatro Aberto & Praca de Espanha',
    badge: '[MODERN THEATRE]',
    worldX: -1230,
    worldY: -1304,
    w: 170,
    h: 140,
    accentColor: '#2563eb',
    skylineStyle: 'teatro-tivoli',
    note: 'Award-winning blue-and-concrete contemporary theatre pavilion standing right beside Metro Praca de Espanha.'
  },
  {
    id: 'site-parque-praca-espanha',
    kind: 'landmark',
    name: 'Parque Urbano Goncalo Ribeiro Telles & Arco de Sao Bento',
    badge: '[URBAN PARK & ARCH]',
    worldX: -1385,
    worldY: -970,
    w: 215,
    h: 140,
    doorSide: 'north',
    accentColor: '#15803d',
    skylineStyle: 'park-pavilion',
    note: 'Landscaped meadows, rain gardens, and the 1758 neoclassical Arco de Sao Bento opposite Metro Praca de Espanha.'
  },
  {
    id: 'site-pavilhao-carlos-lopes',
    kind: 'landmark',
    name: 'Pavilhao Carlos Lopes (1922)',
    badge: '[AZULEJO PAVILION]',
    worldX: 30,
    worldY: -1304,
    w: 205,
    h: 140,
    accentColor: '#2563eb',
    skylineStyle: 'viuva-lamego',
    note: 'Ornamental blue-and-white tiled exhibition palace in Parque Eduardo VII immediately west of Metro Parque.'
  },
  {
    id: 'site-estufa-fria-conservatory',
    kind: 'landmark',
    name: 'Estufa Fria & Estufa Quente (Parque Eduardo VII)',
    badge: '[1933 CONSERVATORY]',
    worldX: 355,
    worldY: -1304,
    w: 210,
    h: 140,
    accentColor: '#15803d',
    skylineStyle: 'park-pavilion',
    note: 'Slatted botanical lathhouse conservatory sheltering giant tree ferns, waterfalls, and tropical flora in Parque Eduardo VII beside Metro Parque.'
  },
  {
    id: 'site-guimard-picoas',
    kind: 'landmark',
    name: 'Pavilhao Guimard & Fontes Pereira de Melo',
    badge: '[ART NOUVEAU]',
    worldX: 1475,
    worldY: -970,
    w: 185,
    h: 140,
    doorSide: 'north',
    accentColor: '#ca8a04',
    skylineStyle: 'guimard-pavilion',
    note: 'Authentic Paris Metro Art Nouveau wrought-iron arch gifted to Lisbon directly opposite Metro Picoas.'
  },
  {
    id: 'site-palacio-sotto-mayor-picoas',
    kind: 'landmark',
    name: 'Palacio Sotto Mayor (1906) & Forum Picoas',
    badge: '[BELLE EPOQUE PALACE]',
    worldX: 1830,
    worldY: -970,
    w: 195,
    h: 140,
    doorSide: 'north',
    accentColor: '#ca8a04',
    skylineStyle: 'historic-manor',
    note: 'French Belle Epoque aristocratic mansion and palm gardens linking Picoas and Saldanha.'
  },
  {
    id: 'site-atrium-saldanha',
    kind: 'shop',
    name: 'Monumental & Atrium Saldanha',
    badge: '[SALDANHA GALLERIA]',
    host: 'Sofia M.',
    worldX: 2050,
    worldY: -970,
    w: 205,
    h: 140,
    doorSide: 'north',
    accentColor: '#d97706',
    skylineStyle: 'vasco-da-gama-mall',
    note: 'Luminous marble-and-glass architectural atrium, cinema, and cafes directly across from Metro Saldanha.'
  },
  {
    id: 'site-culturgest-campo-pequeno',
    kind: 'landmark',
    name: 'Culturgest & Biblioteca Palacio Galveias',
    badge: '[ART & LIBRARY]',
    worldX: 2085,
    worldY: -1650,
    w: 220,
    h: 140,
    doorSide: 'north',
    accentColor: '#ca8a04',
    skylineStyle: 'historic-manor',
    note: 'Contemporary art auditorium and 17th-century tiled palace library on Avenida Joao XXI between Campo Pequeno and Roma.'
  },
  {
    id: 'site-estacao-entrecampos',
    kind: 'landmark',
    name: 'Estacao CP Entrecampos & Rotunda da Republica',
    badge: '[RAIL INTERCHANGE]',
    worldX: 335,
    worldY: -1984,
    w: 192,
    h: 140,
    accentColor: '#ca8a04',
    skylineStyle: 'pombaline-grand',
    note: 'Major CP and Fertagus elevated railway terminal immediately beside Metro Entre Campos on Avenida da Republica.'
  },
  {
    id: 'site-igreja-fatima-berna',
    kind: 'landmark',
    name: 'Igreja de Nossa Senhora de Fatima (1938)',
    badge: '[MODERNIST CHURCH]',
    worldX: 420,
    worldY: -1650,
    w: 210,
    h: 140,
    doorSide: 'north',
    accentColor: '#ca8a04',
    skylineStyle: 'monastery-gothic',
    note: 'Pioneering 1938 modernist church by Pardal Monteiro with Almada Negreiros stained glass opposite Metro Entre Campos.'
  },
  {
    id: 'site-parque-bela-vista',
    kind: 'landmark',
    name: 'Parque da Bela Vista',
    badge: '[85-HECTARE PARK]',
    worldX: 3975,
    worldY: -1304,
    w: 195,
    h: 140,
    accentColor: '#dc2626',
    skylineStyle: 'park-pavilion',
    note: 'Rolling amphitheatre hills of Parque da Bela Vista overlooking eastern Lisbon immediately beside Metro Bela Vista.'
  },
  {
    id: 'site-miradouro-bela-vista',
    kind: 'landmark',
    name: 'Palco Mundo & Miradouro da Bela Vista',
    badge: '[FESTIVAL LAWN]',
    worldX: 3800,
    worldY: -970,
    w: 220,
    h: 140,
    doorSide: 'north',
    accentColor: '#dc2626',
    skylineStyle: 'park-pavilion',
    note: 'Sweeping amphitheatre ridge in Parque da Bela Vista directly across from Metro Bela Vista.'
  },
  {
    id: 'site-vale-chelas-parque',
    kind: 'landmark',
    name: 'Parque Urbano do Vale de Chelas',
    badge: '[TERRACED GARDENS]',
    worldX: 4775,
    worldY: -1304,
    w: 205,
    h: 140,
    accentColor: '#15803d',
    skylineStyle: 'park-pavilion',
    note: 'Terraced community orchards, olive groves, and pedestrian trails immediately beside Metro Chelas.'
  },
  {
    id: 'site-convento-chelas-isel',
    kind: 'landmark',
    name: 'Convento de Chelas (1192) & ISEL Campus',
    badge: '[CONVENT & ENGINEERING]',
    worldX: 4600,
    worldY: -970,
    w: 220,
    h: 140,
    doorSide: 'north',
    accentColor: '#dc2626',
    skylineStyle: 'monastery-gothic',
    note: 'Medieval 12th-century convent cloister and Lisbon engineering institute opposite Metro Chelas.'
  },

  // Row 3 (Avenida / Restauradores / Alameda / Olaias / Cabo Ruivo / Oriente / Moscavide)
  {
    id: 'site-teatro-tivoli-avenida',
    kind: 'landmark',
    name: 'Teatro Tivoli BBVA (1924)',
    badge: '[AV. LIBERDADE]',
    worldX: -145,
    worldY: -624,
    w: 190,
    h: 140,
    accentColor: '#2563eb',
    skylineStyle: 'teatro-tivoli',
    note: 'Neoclassical 1924 theatre and grand stone mansions lining plane-tree shaded Avenida da Liberdade beside Metro Avenida.'
  },
  {
    id: 'site-parque-mayer-capitolio',
    kind: 'landmark',
    name: 'Parque Mayer & Teatro Capitolio (1931)',
    badge: '[THEATRE QUARTER]',
    worldX: -310,
    worldY: -290,
    w: 205,
    h: 140,
    doorSide: 'north',
    accentColor: '#2563eb',
    skylineStyle: 'teatro-tivoli',
    note: 'Historic 1922 theatre garden and modernist 1931 Capitolio stage directly opposite Metro Avenida.'
  },
  {
    id: 'site-palacio-foz-restauradores',
    kind: 'landmark',
    name: 'Palacio Foz & Obelisco (1886)',
    badge: '[RESTAURADORES]',
    worldX: 205,
    worldY: -624,
    w: 190,
    h: 140,
    accentColor: '#2563eb',
    skylineStyle: 'obelisco-restauradores',
    note: 'Rose-limestone 18th-century Palacio Foz and the 30-meter Independence Obelisk beside Metro Restauradores.'
  },
  {
    id: 'site-hard-rock-restauradores',
    kind: 'eatery',
    name: 'Hard Rock Cafe Lisboa (Restauradores)',
    badge: '[CINEMA CONDES 1951]',
    host: 'Diogo',
    worldX: 230,
    worldY: -290,
    w: 215,
    h: 140,
    doorSide: 'north',
    accentColor: '#dc2626',
    skylineStyle: 'teatro-tivoli',
    note: 'Iconic Hard Rock Cafe housed inside the 1951 Art Deco Cinema Condes landmark directly opposite Metro Restauradores.',
    items: [
      { id: 'item-hrc-burger-plate', name: 'Legendary Lisboa Burger & Fries', kind: 'food', servingType: 'plate', costEur: 13.5, fullnessDelta: 55, energyDelta: 30, description: 'Chargrilled signature burger served on a platter beneath vintage rock guitars at Restauradores.' },
      { id: 'item-hrc-hurricane-glass', name: 'Avenida Citrus Cooler', kind: 'food', servingType: 'glass', glassStyle: 'limonada', costEur: 5.5, fullnessDelta: 12, energyDelta: 24, description: 'Tall chilled citrus mocktail served at the Hard Rock Cafe Restauradores bar.' }
    ]
  },
  {
    id: 'site-ist-alameda',
    kind: 'landmark',
    name: 'Instituto Superior Tecnico (Alameda Campus)',
    badge: '[IST 1911 CAMPUS]',
    worldX: 2735,
    worldY: -970,
    w: 230,
    h: 140,
    doorSide: 'north',
    accentColor: '#2563eb',
    skylineStyle: 'ist-alameda-campus',
    note: 'Portugal premier engineering and science university designed by Porfirio Pardal Monteiro (1936), overlooking Alameda Dom Afonso Henriques directly across from Metro Alameda.'
  },
  {
    id: 'site-pavilhao-olaias-cabo-ruivo',
    kind: 'landmark',
    name: 'Clube das Olaias & Terraco Policromatico',
    badge: '[OLAIAS TERRACE]',
    worldX: 3020,
    worldY: -970,
    w: 220,
    h: 140,
    doorSide: 'north',
    accentColor: '#dc2626',
    skylineStyle: 'pombaline-grand',
    note: 'Modernist terraced overlook and architectural club directly across from Metro Olaias.'
  },
  {
    id: 'site-torres-sao-gabriel-rafael',
    kind: 'landmark',
    name: 'Torres Sao Gabriel & Sao Rafael (1998)',
    badge: '[EXPO 98 CARAVEL TOWERS]',
    worldX: 2930,
    worldY: -290,
    w: 220,
    h: 140,
    doorSide: 'north',
    accentColor: '#0284c7',
    skylineStyle: 'twin-towers-expo',
    note: 'Twin 110-meter nautical caravel-prow glass towers framing Parque das Nacoes opposite Metro Cabo Ruivo.'
  },
  {
    id: 'site-jardim-agua-cabo-ruivo',
    kind: 'landmark',
    name: 'Jardim da Agua & Passeio de Cabo Ruivo',
    badge: '[EXPO 98 WATER]',
    worldX: 3175,
    worldY: -290,
    w: 125,
    h: 140,
    doorSide: 'north',
    accentColor: '#0284c7',
    skylineStyle: 'park-pavilion',
    note: 'Interactive water-sculpture promenade linking Metro Cabo Ruivo to Gare do Oriente.'
  },
  {
    id: 'site-torre-vasco-da-gama',
    kind: 'landmark',
    name: 'Torre Vasco da Gama (145m Sail)',
    badge: '[PARQUE DAS NACOES]',
    worldX: 3855,
    worldY: -624,
    w: 220,
    h: 140,
    accentColor: '#0284c7',
    skylineStyle: 'torre-vasco-da-gama',
    note: 'Lisbon tallest skyscraper: 145-meter steel lattice caravel sail tower beside Metro Oriente gazing at Ponte Vasco da Gama.'
  },
  {
    id: 'site-cc-vasco-da-gama',
    kind: 'shop',
    name: 'Centro Comercial Vasco da Gama',
    badge: '[GLASS GALLERIA]',
    host: 'Mariana',
    worldX: 3460,
    worldY: -290,
    w: 230,
    h: 140,
    doorSide: 'north',
    accentColor: '#0284c7',
    skylineStyle: 'vasco-da-gama-mall',
    note: 'Sunlit glass-roofed maritime galleria directly across from Metro Oriente and Gare do Oriente.'
  },
  {
    id: 'site-meo-arena-parque-nacoes',
    kind: 'landmark',
    name: 'MEO Arena / Pavilhao da Utopia (1998)',
    badge: '[EXPO 98 ARENA]',
    worldX: 3730,
    worldY: -290,
    w: 260,
    h: 140,
    doorSide: 'north',
    accentColor: '#0284c7',
    skylineStyle: 'meo-arena',
    note: 'Iconic Expo 98 caravel-hull timber-ribbed arena hosting international concerts directly opposite Metro Oriente.'
  },
  {
    id: 'site-avenida-moscavide',
    kind: 'landmark',
    name: 'Igreja de Santo Antonio & Avenida de Moscavide',
    badge: '[MOSCAVIDE HEART]',
    worldX: 4775,
    worldY: -624,
    w: 215,
    h: 140,
    accentColor: '#dc2626',
    skylineStyle: 'pombaline-grand',
    note: 'Lively traditional shopping boulevard, pastelarias, and mid-century church immediately beside Metro Moscavide.'
  },
  {
    id: 'site-parque-tejo-moscavide',
    kind: 'landmark',
    name: 'Parque Tejo Norte & Passeio do Trancao',
    badge: '[RIVERFRONT PARK]',
    worldX: 4600,
    worldY: -290,
    w: 220,
    h: 140,
    doorSide: 'north',
    accentColor: '#0284c7',
    skylineStyle: 'park-pavilion',
    note: 'Expansive Tagus Estuary lawns and wooden river boardwalks overlooking Ponte Vasco da Gama opposite Metro Moscavide.'
  },

  // Row 2 East (Martim Moniz / Intendente / Anjos / Arroios / Parque das Nacoes Waterfront)
  {
    id: 'site-praca-martim-moniz',
    kind: 'eatery',
    name: 'Praca Martim Moniz & Mouraria Kiosks',
    badge: '[TRAM 28E TERMINUS]',
    host: 'Tiago',
    worldX: 2380,
    worldY: 370,
    w: 215,
    h: 140,
    doorSide: 'north',
    accentColor: '#16a34a',
    skylineStyle: 'martim-moniz-mundial',
    note: 'Bustling cosmopolitan plaza at the foot of Castelo de Sao Jorge and Mouraria right across from Metro Martim Moniz.'
  },
  {
    id: 'site-castelo-sao-jorge',
    kind: 'landmark',
    name: 'Castelo de Sao Jorge (11th c. Citadel)',
    badge: '[ROYAL CITADEL]',
    worldX: 2635,
    worldY: -115,
    w: 255,
    h: 145,
    doorSide: 'south',
    spawnOutside: { x: 2762, y: 48 },
    accentColor: '#b45309',
    skylineStyle: 'castelo-sao-jorge',
    note: '11th-century Moorish hilltop fortress perched high above the Martim Moniz valley along a steep stone climb, with crenellated limestone keep towers, dry-moat bridge, Dom Afonso Henriques statue, miradouro cannons, stone umbrella pines, and the vaulted-brick Nucleo Museologico.'
  },
  {
    id: 'site-casino-teatro-camoes',
    kind: 'landmark',
    name: 'Casino Lisboa & Teatro Camoes',
    badge: '[EXPO 98 CULTURE]',
    worldX: 4030,
    worldY: 370,
    w: 220,
    h: 140,
    doorSide: 'north',
    accentColor: '#0284c7',
    skylineStyle: 'teatro-tivoli',
    note: 'Home of the National Ballet of Portugal and luminous Expo 98 performance pavilion in Parque das Nacoes.'
  },
  {
    id: 'site-fabrica-viuva-lamego',
    kind: 'landmark',
    name: 'Fabrica Viuva Lamego (1849)',
    badge: '[AZULEJO FACADE]',
    worldX: 1945,
    worldY: -624,
    w: 180,
    h: 140,
    accentColor: '#16a34a',
    skylineStyle: 'viuva-lamego',
    note: 'World-famous 1849 cobalt-and-gold hand-painted tile facade immediately beside Metro Intendente.'
  },
  {
    id: 'site-casa-independente-intendente',
    kind: 'eatery',
    name: 'Largo do Intendente & Casa Independente',
    badge: '[HISTORIC MANSION]',
    host: 'Sofia',
    worldX: 1860,
    worldY: -290,
    w: 220,
    h: 140,
    doorSide: 'north',
    accentColor: '#16a34a',
    skylineStyle: 'historic-manor',
    note: 'Restored 19th-century tiled cultural house and open-air esplanada facing Metro Intendente.'
  },
  {
    id: 'site-pavilhao-conhecimento',
    kind: 'landmark',
    name: 'Pavilhao do Conhecimento & Marina',
    badge: '[EXPO 98 SCIENCE]',
    worldX: 3560,
    worldY: 54,
    w: 220,
    h: 140,
    accentColor: '#0284c7',
    skylineStyle: 'pavilhao-conhecimento',
    note: 'Expo 98 modernist interactive science museum opening onto the Parque das Nacoes promenade.'
  },
  {
    id: 'site-pavilhao-de-portugal',
    kind: 'landmark',
    name: 'Pavilhao de Portugal (Alvaro Siza 1998)',
    badge: '[CATENARY CANOPY]',
    worldX: 3460,
    worldY: 370,
    w: 240,
    h: 140,
    doorSide: 'north',
    accentColor: '#0284c7',
    skylineStyle: 'pavilhao-portugal',
    note: 'Alvaro Siza Vieira iconic sweeping white concrete catenary canopy suspended over the ceremonial Expo 98 plaza.'
  },
  {
    id: 'site-oceanario-de-lisboa',
    kind: 'landmark',
    name: 'Oceanario de Lisboa (1998)',
    badge: '[EUROPE LARGEST AQUARIUM]',
    worldX: 3740,
    worldY: 370,
    w: 250,
    h: 140,
    doorSide: 'north',
    accentColor: '#0284c7',
    skylineStyle: 'oceanario-lisboa',
    note: 'Floating glass-and-limestone marine pavilion built over Doca dos Olivais housing a five-million-liter global ocean tank, sea otters, and sunfish.'
  },
  {
    id: 'site-cervejaria-ramiro-anjos',
    kind: 'eatery',
    name: 'Cervejaria Ramiro (1956) - Av. Almirante Reis',
    badge: '[ICONIC MARISQUEIRA]',
    host: 'Mestre Ramiro',
    worldX: 2455,
    worldY: -624,
    w: 185,
    h: 140,
    accentColor: '#16a34a',
    skylineStyle: 'pombaline-grand',
    note: 'Lisbon legendary 1956 seafood temple on Avenida Almirante Reis right beside Metro Anjos.',
    items: [
      { id: 'item-ramiro-gambas-plate', name: 'Gambas ao Alho & Prego no Pao', kind: 'food', servingType: 'plate', costEur: 14.0, fullnessDelta: 52, energyDelta: 30, description: 'Sizzling garlic prawns followed by the classic Ramiro steak prego.' },
      { id: 'item-ramiro-imperial-glass', name: 'Imperial Bem Tirada (Chilled Draft)', kind: 'food', servingType: 'glass', glassStyle: 'imperial', costEur: 2.8, fullnessDelta: 8, energyDelta: 20, description: 'Frosty Lisbon draft served at the marble counter on Avenida Almirante Reis.' }
    ]
  },
  {
    id: 'site-igreja-anjos-monte-agudo',
    kind: 'landmark',
    name: 'Igreja dos Anjos & Miradouro do Monte Agudo',
    badge: '[ANJOS PANORAMA]',
    worldX: 2320,
    worldY: -290,
    w: 215,
    h: 140,
    doorSide: 'north',
    accentColor: '#16a34a',
    skylineStyle: 'historic-manor',
    note: 'Neoclassical parish church and pine-shaded hilltop viewpoint overlooking Anjos opposite Metro Anjos.'
  },
  {
    id: 'site-mercado-arroios-chile',
    kind: 'landmark',
    name: 'Mercado de Arroios & Almirante Reis',
    badge: '[ARROIOS MARKET]',
    worldX: 2505,
    worldY: -970,
    w: 195,
    h: 140,
    doorSide: 'north',
    accentColor: '#16a34a',
    skylineStyle: 'pombaline-grand',
    note: 'Lively circular cosmopolitan market hall and culinary stalls immediately beside Metro Arroios.'
  },
  {
    id: 'site-praca-chile-arroios',
    kind: 'landmark',
    name: 'Praca do Chile & Estatua de Fernao de Magalhaes',
    badge: '[ARROIOS PLAZA]',
    worldX: 2285,
    worldY: -970,
    w: 195,
    h: 140,
    doorSide: 'north',
    accentColor: '#16a34a',
    skylineStyle: 'obelisco-restauradores',
    note: 'Monumental Avenida Almirante Reis roundabout and bronze navigator statue directly across from Metro Arroios.'
  },

  // Row 0 Waterfront (Belem Monuments, Cais do Sodre, Terreiro do Paco, Santa Apolonia & Expo 98 Marina)
  {
    id: 'site-museu-de-marinha',
    kind: 'landmark',
    name: 'Museu de Marinha & Biblioteca Central da Marinha',
    badge: '[MARITIME MUSEUM]',
    worldX: -2960,
    worldY: 370,
    w: 265,
    h: 145,
    accentColor: '#1d4ed8',
    skylineStyle: 'museu-marinha',
    note: 'Portugal naval museum occupying the western wing of Mosteiro dos Jeronimos and modernist Pavilhao das Galeotas, exhibiting Galeotas Reais, caravels, and the 1922 Santa Cruz seaplane.'
  },
  {
    id: 'site-mosteiro-jeronimos',
    kind: 'landmark',
    name: 'Mosteiro dos Jeronimos & Claustro Manuelino (1501)',
    badge: '[UNESCO MONASTERY]',
    worldX: -2665,
    worldY: 370,
    w: 325,
    h: 145,
    accentColor: '#ca8a04',
    skylineStyle: 'jeronimos-monastery',
    note: 'Masterpiece of Manueline Lioz limestone architecture with two-tier carved cloisters, star-ribbed vaults, Baroque azulejos, and the tombs of Vasco da Gama, Luis de Camoes, and Fernando Pessoa.'
  },
  {
    id: 'site-pasteis-de-belem',
    kind: 'eatery',
    name: 'Fabrica dos Pasteis de Belem (1837)',
    badge: '[1837 BAKERY]',
    host: 'Mestre Pasteleiro Artur',
    worldX: -2175,
    worldY: 370,
    w: 200,
    h: 140,
    accentColor: '#1d4ed8',
    skylineStyle: 'pasteis-belem',
    note: 'Historic blue-and-white azulejo pastry factory baking warm custard tarts from the secret 1837 Mosteiro dos Jeronimos recipe.',
    items: [
      { id: 'item-pasteis-belem-quentes', name: 'Pasteis de Belem Quentes com Canela', kind: 'food', servingType: 'plate', costEur: 4.2, fullnessDelta: 34, energyDelta: 32, description: 'Crisp warm custard tarts dusted with cinnamon and powdered sugar straight from the 1837 ovens.' },
      { id: 'item-galao-de-belem', name: 'Galao de Belem', kind: 'food', servingType: 'glass', glassStyle: 'galao', costEur: 2.6, fullnessDelta: 12, energyDelta: 26, description: 'Silky tall glass of espresso and steamed milk served beneath cobalt-blue Belem azulejos.' }
    ]
  },
  {
    id: 'site-museu-nacional-coches',
    kind: 'landmark',
    name: 'Museu Nacional dos Coches (Belem)',
    badge: '[ROYAL COACHES]',
    worldX: -1720,
    worldY: 370,
    w: 185,
    h: 140,
    accentColor: '#b45309',
    skylineStyle: 'museu-coches',
    note: 'Sleek white architectural gallery preserving gilded 17th- and 18th-century royal Portuguese coaches and ceremonial carriages.'
  },
  {
    id: 'site-ccb-belem',
    kind: 'landmark',
    name: 'Centro Cultural de Belem (CCB)',
    badge: '[ARTS & MUSEUM]',
    worldX: -2960,
    worldY: 700,
    w: 245,
    h: 140,
    accentColor: '#b45309',
    skylineStyle: 'ccb-belem',
    note: 'Modern rose-travertine cultural center housing contemporary art galleries, concert halls, and terraced gardens overlooking Praca do Imperio.'
  },
  {
    id: 'site-planetario-marinha',
    kind: 'landmark',
    name: 'Planetario de Marinha (Calouste Gulbenkian)',
    badge: '[PLANETARIUM]',
    worldX: -2685,
    worldY: 700,
    w: 230,
    h: 140,
    accentColor: '#0284c7',
    skylineStyle: 'planetario-marinha',
    note: 'Iconic 1965 domed planetarium beside Museu de Marinha dedicated to celestial navigation and the stars of the Portuguese voyages.'
  },
  {
    id: 'site-padrao-descobrimentos-belem',
    kind: 'landmark',
    name: 'Padrao dos Descobrimentos (1960)',
    badge: '[UNESCO BELEM]',
    worldX: -2060,
    worldY: 700,
    w: 220,
    h: 140,
    accentColor: '#0284c7',
    skylineStyle: 'padrao-descobrimentos',
    note: 'Soaring 56-meter caravel prow monument on the Tagus quay overlooking the inlaid marble Rosa dos Ventos and Praca do Imperio.'
  },
  {
    id: 'site-timeout-mercado-ribeira',
    kind: 'eatery',
    name: 'Mercado da Ribeira / Time Out Market (1882)',
    badge: '[1882 MARKET HALL]',
    host: 'Chef Rui',
    worldX: -500,
    worldY: 700,
    w: 130,
    h: 140,
    accentColor: '#16a34a',
    skylineStyle: 'historic-manor',
    note: 'Historic 1882 iron-and-dome market hall right beside Metro Cais do Sodre housing Lisbon top culinary stalls and fresh Atlantic fishmongers.',
    items: [
      { id: 'item-ribeira-croquete-plate', name: 'Croquetes de Vitela & Arroz de Pato', kind: 'food', servingType: 'plate', costEur: 9.5, fullnessDelta: 46, energyDelta: 26, description: 'Classic Lisbon duck rice and crisp veal croquettes from Mercado da Ribeira.' },
      { id: 'item-ribeira-sangria-glass', name: 'Sangria de Frutos Vermelhos', kind: 'food', servingType: 'glass', glassStyle: 'wine-red', costEur: 4.5, fullnessDelta: 10, energyDelta: 20, description: 'Chilled berry sangria served at the Cais do Sodre market hall.' }
    ]
  },
  {
    id: 'site-arco-rua-augusta',
    kind: 'landmark',
    name: 'Arco da Rua Augusta & Praca do Comercio (1775)',
    badge: '[POMBALINE ARCH]',
    worldX: 1200,
    worldY: 700,
    w: 125,
    h: 140,
    accentColor: '#ca8a04',
    skylineStyle: 'arco-rua-augusta',
    note: 'Triumphal 18th-century Pombaline limestone arch and royal riverfront arcade linking Metro Terreiro do Paco and Baixa.'
  },
  {
    id: 'site-estacao-santa-apolonia-fado',
    kind: 'landmark',
    name: 'Estacao de Santa Apolonia (1865) & Museu do Fado',
    badge: '[1865 RAIL & FADO]',
    worldX: 2300,
    worldY: 700,
    w: 230,
    h: 140,
    accentColor: '#2563eb',
    skylineStyle: 'santa-apolonia-panteao',
    note: 'Lisbon oldest neoclassical railway terminus (1865) and the nearby Museu do Fado celebrating Alfama musical heritage beside Metro Santa Apolonia.'
  },
  {
    id: 'site-jardim-garcia-de-orta',
    kind: 'landmark',
    name: 'Jardim Garcia de Orta & Passeio das Tagides',
    badge: '[RIVERFRONT GARDENS]',
    worldX: 4020,
    worldY: 700,
    w: 220,
    h: 140,
    accentColor: '#15803d',
    skylineStyle: 'park-pavilion',
    note: 'Botanical Expo 98 gardens showcasing flora from Portugal maritime voyages along the eastern Tagus riverfront.'
  },
  {
    id: 'site-telecabine-jardim-ondas',
    kind: 'landmark',
    name: 'Telecabine Lisboa & Jardim das Ondas',
    badge: '[TAGUS CABLE CAR]',
    worldX: 3740,
    worldY: 700,
    w: 230,
    h: 140,
    accentColor: '#0284c7',
    skylineStyle: 'torre-vasco-da-gama',
    note: 'Riverfront gondola station gliding 30 meters above the Tagus Estuary between Oceanario and Torre Vasco da Gama.'
  },

  // Missing Real-World Lisbon Landmarks (Belem/Ajuda/Alcantara, Estrela/Sao Bento, Amoreiras/Monsanto, Rossio, Sao Sebastiao, ISCTE, Panteao/Azulejo, Graca/Marvila & FIL)
  {
    id: 'site-maat-belem',
    kind: 'landmark',
    name: 'MAAT - Museum of Art, Architecture & Technology (2016)',
    badge: '[WATERFRONT MUSEUM]',
    worldX: -1380,
    worldY: 700,
    w: 215,
    h: 140,
    accentColor: '#0284c7',
    skylineStyle: 'maat-wave',
    note: 'Futuristic white ceramic-tiled wave pavilion on the Tagus waterfront designed by Amanda Levete Architects.'
  },
  {
    id: 'site-central-tejo-eletricidade',
    kind: 'landmark',
    name: 'Central Tejo - Museu da Eletricidade (1908)',
    badge: '[INDUSTRIAL HERITAGE]',
    worldX: -1380,
    worldY: 370,
    w: 225,
    h: 140,
    doorSide: 'north',
    accentColor: '#b45309',
    skylineStyle: 'campo-pequeno',
    note: 'Monumental red-brick 1908 thermoelectric power station beside MAAT preserving historic boilers and turbines.'
  },
  {
    id: 'site-lx-factory-alcantara',
    kind: 'shop',
    name: 'LX Factory & Livraria Ler Devagar (Alcantara)',
    badge: '[CREATIVE HUB]',
    host: 'Beatriz L.',
    worldX: -1120,
    worldY: 370,
    w: 225,
    h: 140,
    doorSide: 'north',
    accentColor: '#b84a32',
    skylineStyle: 'pombaline-grand',
    note: 'Converted 19th-century Alcantara industrial textile complex housing Ler Devagar bookshop, design studios, and rooftop bars beneath Ponte 25 de Abril.'
  },
  {
    id: 'site-museu-arte-antiga',
    kind: 'landmark',
    name: 'Museu Nacional de Arte Antiga (Janelas Verdes, 1884)',
    badge: '[NATIONAL MUSEUM]',
    worldX: -860,
    worldY: 370,
    w: 215,
    h: 140,
    doorSide: 'north',
    accentColor: '#1b4d89',
    skylineStyle: 'historic-manor',
    note: 'Portugal premier historic art museum housing the St. Vincent Panels, Namban screens, and Tagus terrace gardens.'
  },
  {
    id: 'site-palacio-ajuda',
    kind: 'landmark',
    name: 'Palacio Nacional da Ajuda (1796)',
    badge: '[ROYAL PALACE]',
    worldX: -2175,
    worldY: 54,
    w: 240,
    h: 140,
    accentColor: '#ca8a04',
    skylineStyle: 'historic-manor',
    note: 'Grand neoclassical former royal palace crowning the Ajuda ridge overlooking Belem and the Tagus Estuary.'
  },
  {
    id: 'site-basilica-da-estrela',
    kind: 'landmark',
    name: 'Basilica da Estrela (1790) & Jardim da Estrela',
    badge: '[BAROQUE BASILICA]',
    worldX: -980,
    worldY: 54,
    w: 235,
    h: 140,
    accentColor: '#ca8a04',
    skylineStyle: 'basilica-dome',
    note: 'Iconic late-18th-century white-domed royal basilica with twin bell towers facing the lush duck ponds and bandstand of Jardim da Estrela.'
  },
  {
    id: 'site-assembleia-sao-bento',
    kind: 'landmark',
    name: 'Palacio de Sao Bento (Assembleia da Republica)',
    badge: '[PARLIAMENT PALACE]',
    worldX: -480,
    worldY: 54,
    w: 245,
    h: 140,
    accentColor: '#1b4d89',
    skylineStyle: 'pombaline-grand',
    note: 'Monumental neoclassical limestone colonnade and grand ceremonial staircase housing Portugal Assembly of the Republic.'
  },
  {
    id: 'site-santos-design-district',
    kind: 'landmark',
    name: 'Largo de Santos & Igreja de Santos-o-Velho',
    badge: '[DESIGN QUARTER]',
    worldX: -240,
    worldY: 370,
    w: 215,
    h: 140,
    doorSide: 'north',
    accentColor: '#0284c7',
    skylineStyle: 'viuva-lamego',
    note: 'Azulejo-clad riverfront hillside quarter between Santos and Estrela celebrated for design galleries and historic chapels.'
  },
  {
    id: 'site-torres-amoreiras',
    kind: 'shop',
    name: 'Torres das Amoreiras (Tomas Taveira, 1985)',
    badge: '[360 PANORAMA & MALL]',
    host: 'Nuno A.',
    worldX: -1385,
    worldY: -624,
    w: 175,
    h: 140,
    accentColor: '#d97706',
    skylineStyle: 'amoreiras-towers',
    note: 'Distinctive postmodern stepped towers in rose, ochre, and cobalt blue crowned by the Amoreiras 360 panoramic viewpoint and shopping galleria.'
  },
  {
    id: 'site-mercado-campo-ourique',
    kind: 'eatery',
    name: 'Mercado de Campo de Ourique (1934) & Casa Fernando Pessoa',
    badge: '[NEIGHBORHOOD MARKET]',
    host: 'Senhor Joao',
    worldX: -1780,
    worldY: -624,
    w: 220,
    h: 140,
    accentColor: '#16a34a',
    skylineStyle: 'pombaline-grand',
    note: 'Beloved 1934 neighborhood food market and literary quarter beside the last home of poet Fernando Pessoa.',
    items: [
      { id: 'item-ourique-bifana-plate', name: 'Bifana no Pao & Petiscos da Banca', kind: 'food', servingType: 'plate', costEur: 7.5, fullnessDelta: 44, energyDelta: 24, description: 'Savory garlic-marinated pork bifana served hot with market olives and crisp bread.' },
      { id: 'item-ourique-imperial-glass', name: 'Imperial Fresca do Mercado', kind: 'food', servingType: 'glass', glassStyle: 'imperial', costEur: 2.5, fullnessDelta: 8, energyDelta: 18, description: 'Chilled draft beer enjoyed at the bustling Campo de Ourique market counter.' }
    ]
  },
  {
    id: 'site-panoramico-monsanto',
    kind: 'landmark',
    name: 'Parque Florestal de Monsanto & Panoramico (1968)',
    badge: '[FOREST OVERLOOK]',
    worldX: -2780,
    worldY: -624,
    w: 235,
    h: 140,
    accentColor: '#15803d',
    skylineStyle: 'park-pavilion',
    note: 'Lisbon 1,000-hectare green lung of stone pines and eucalyptus crowned by the modernist 1968 Panoramico de Monsanto viewpoint.'
  },
  {
    id: 'site-estacao-rossio-1890',
    kind: 'landmark',
    name: 'Estacao Ferroviaria do Rossio (1890 Neo-Manueline)',
    badge: '[1890 RAIL STATION]',
    worldX: 590,
    worldY: -290,
    w: 230,
    h: 140,
    doorSide: 'north',
    accentColor: '#ca8a04',
    skylineStyle: 'rossio-station',
    note: 'Iconic Neo-Manueline railway station famed for twin horseshoe portals, carved limestone filigree, and direct trains to Sintra.'
  },
  {
    id: 'site-teatro-dona-maria-ii',
    kind: 'landmark',
    name: 'Teatro Nacional D. Maria II (1846)',
    badge: '[NATIONAL THEATRE]',
    worldX: 1065,
    worldY: -290,
    w: 230,
    h: 140,
    doorSide: 'north',
    accentColor: '#b45309',
    skylineStyle: 'teatro-tivoli',
    note: 'Grand 1846 neoclassical Ionic-columned national theatre anchoring the northern edge of Praca Dom Pedro IV (Rossio).'
  },
  {
    id: 'site-coliseu-recreios',
    kind: 'landmark',
    name: 'Coliseu dos Recreios (1890) & Igreja de Sao Domingos',
    badge: '[HISTORIC HALL]',
    worldX: 1455,
    worldY: -290,
    w: 205,
    h: 140,
    doorSide: 'north',
    accentColor: '#b91c1c',
    skylineStyle: 'teatro-tivoli',
    note: 'Beloved 1890 circular concert and circus auditorium on Rua das Portas de Santo Antao beside the evocative Igreja de Sao Domingos.'
  },
  {
    id: 'site-mesquita-central-lisboa',
    kind: 'landmark',
    name: 'Mesquita Central de Lisboa (1985)',
    badge: '[CENTRAL MOSQUE]',
    worldX: -1120,
    worldY: -970,
    w: 225,
    h: 140,
    doorSide: 'north',
    accentColor: '#0284c7',
    skylineStyle: 'mesquita-lisboa',
    note: 'Distinctive white-domed and minareted Islamic cultural center beside Avenida Jose Malhoa and Praca de Espanha.'
  },
  {
    id: 'site-el-corte-ingles-lisboa',
    kind: 'shop',
    name: 'El Corte Ingles Lisboa (Sao Sebastiao)',
    badge: '[DEPARTMENT STORE]',
    host: 'Catarina',
    worldX: -480,
    worldY: -970,
    w: 230,
    h: 140,
    doorSide: 'north',
    accentColor: '#15803d',
    skylineStyle: 'vasco-da-gama-mall',
    note: 'Flagship multi-level Lisbon department store and rooftop gourmet terrace connecting directly to Metro Sao Sebastiao.'
  },
  {
    id: 'site-torreoes-campolide',
    kind: 'landmark',
    name: 'Torreoes Historicos de Campolide (Parque Eduardo VII)',
    badge: '[CAMPOLIDE RIDGE]',
    worldX: -180,
    worldY: -970,
    w: 225,
    h: 140,
    doorSide: 'north',
    accentColor: '#ca8a04',
    skylineStyle: 'historic-manor',
    note: 'Crenellated 19th-century twin limestone towers rising along the western ridge between Campolide and Sao Sebastiao.'
  },
  {
    id: 'site-cinemateca-portuguesa',
    kind: 'landmark',
    name: 'Cinemateca Portuguesa & Museu do Cinema',
    badge: '[FILM ARCHIVE]',
    worldX: 1065,
    worldY: -970,
    w: 225,
    h: 140,
    doorSide: 'north',
    accentColor: '#1d4ed8',
    skylineStyle: 'teatro-tivoli',
    note: 'Beloved national cinema museum and historic repertory screening halls tucked inside a palace off Rua Barata Salgueiro.'
  },
  {
    id: 'site-iscte-iul-entrecampos',
    kind: 'landmark',
    name: 'ISCTE-IUL (Instituto Universitario de Lisboa)',
    badge: '[UNIVERSITY CAMPUS]',
    worldX: -480,
    worldY: -1984,
    w: 235,
    h: 140,
    accentColor: '#1d4ed8',
    skylineStyle: 'pombaline-grand',
    note: 'Modernist university campus celebrated for architecture, business, and technology along Avenida das Forcas Armadas.'
  },
  {
    id: 'site-universidade-catolica-palma',
    kind: 'landmark',
    name: 'Universidade Catolica Portuguesa (Palma de Cima)',
    badge: '[PALMA CAMPUS]',
    worldX: -1380,
    worldY: -1984,
    w: 230,
    h: 140,
    accentColor: '#1b4d89',
    skylineStyle: 'pombaline-grand',
    note: 'Elevated modernist university quadrangle and shaded green campus in Palma de Cima north of Sete Rios.'
  },
  {
    id: 'site-panteao-nacional',
    kind: 'landmark',
    name: 'Panteao Nacional - Igreja de Santa Engracia (1682)',
    badge: '[NATIONAL PANTHEON]',
    worldX: 2580,
    worldY: 700,
    w: 235,
    h: 140,
    accentColor: '#ca8a04',
    skylineStyle: 'basilica-dome',
    note: 'Soaring 17th-century baroque white-domed monument honoring Amalia Rodrigues, Almeida Garrett, and Portuguese presidents high above Alfama.'
  },
  {
    id: 'site-museu-nacional-azulejo',
    kind: 'landmark',
    name: 'Museu Nacional do Azulejo (Madre de Deus, 1509)',
    badge: '[TILE MUSEUM]',
    worldX: 2870,
    worldY: 700,
    w: 240,
    h: 140,
    accentColor: '#1d4ed8',
    skylineStyle: 'viuva-lamego',
    note: 'Housed inside the 1509 Madre de Deus Convent featuring five centuries of ceramic tiles and the 23-meter pre-1755 Lisbon panorama.'
  },
  {
    id: 'site-miradouro-graca-convento',
    kind: 'landmark',
    name: 'Convento & Miradouro da Graca (1271)',
    badge: '[HILLTOP OVERLOOK]',
    worldX: 2640,
    worldY: 370,
    w: 230,
    h: 140,
    doorSide: 'north',
    accentColor: '#b45309',
    skylineStyle: 'monastery-gothic',
    note: 'Historic Augustinian convent and pine-shaded viewpoint terrace surveying Castelo de Sao Jorge, Baixa, and the Tagus River.'
  },
  {
    id: 'site-marvila-fabrica-braco-prata',
    kind: 'landmark',
    name: 'Fabrica Braco de Prata & Marvila Arts Quarter',
    badge: '[MARVILA CULTURE]',
    worldX: 2940,
    worldY: 370,
    w: 230,
    h: 140,
    doorSide: 'north',
    accentColor: '#b84a32',
    skylineStyle: 'pombaline-grand',
    note: 'Independent cultural center, book rooms, and jazz salons inside a grand early-20th-century eastern riverfront factory in Marvila.'
  },
  {
    id: 'site-fil-parque-nacoes',
    kind: 'landmark',
    name: 'FIL - Feira Internacional de Lisboa (Parque das Nacoes)',
    badge: '[EXPO 98 EXHIBITION]',
    worldX: 4440,
    worldY: 370,
    w: 245,
    h: 140,
    doorSide: 'north',
    accentColor: '#0284c7',
    skylineStyle: 'pavilhao-conhecimento',
    note: 'Sleek steel-and-glass Expo 98 international exhibition pavilions extending east along the Parque das Nacoes esplanade.'
  },
  {
    id: 'site-olaias-plaza-parque',
    kind: 'landmark',
    name: 'Olaias Plaza & Parque do Vale Fundao',
    badge: '[EASTERN PARK]',
    worldX: 3460,
    worldY: -1650,
    w: 235,
    h: 140,
    doorSide: 'north',
    accentColor: '#15803d',
    skylineStyle: 'park-pavilion',
    note: 'Green valley slopes, pedestrian trails, and sunlit neighborhood plaza linking Olaias and Bela Vista.'
  },
  {
    id: 'site-parque-oeste-alta-lisboa',
    kind: 'landmark',
    name: 'Parque Oeste & Alta de Lisboa (Lumiar)',
    badge: '[LAKESIDE PARK]',
    worldX: 1850,
    worldY: -2664,
    w: 230,
    h: 140,
    accentColor: '#15803d',
    skylineStyle: 'park-pavilion',
    note: 'Expansive modern urban lakes, shaded meadows, and cycling paths connecting Lumiar and Ameixoeira across northern Lisbon.'
  }
];

// Distinct, memorable interior experiences for Greater Lisboa landmarks.
// Each profile defines the room palette, the host role, the signature exhibit, themed items, and the memory caption.
const EXPERIENCE_BY_ID = {
  'site-jardim-zoologico-portico': 'zoo',
  'site-baia-golfinhos-zoo': 'zoo',
  'site-oceanario-de-lisboa': 'aquarium',
  'oriente-oceanario-loja': 'aquarium',
  'oriente-marina-restaurante': 'oriente_grill',
  'site-castelo-sao-jorge': 'castelo_museum',
  'site-museu-de-marinha': 'marinha',
  'site-mosteiro-jeronimos': 'jeronimos',
  'site-museu-nacional-coches': 'palace',
  'site-ccb-belem': 'museum',
  'site-planetario-marinha': 'science',
  'site-cc-vasco-da-gama': 'mall',
  'site-centro-colombo-benfica': 'mall',
  'site-atrium-saldanha': 'mall',
  'site-ist-alameda': 'university',
  'campo-grande-reitoria-lake': 'university',
  'site-hospital-santa-maria': 'university',
  'site-teatro-tivoli-avenida': 'theatre',
  'site-teatro-armando-cortez': 'theatre',
  'site-casino-teatro-camoes': 'theatre',
  'site-avenida-roma-cinema': 'theatre',
  'site-museu-teatro-lumiar': 'theatre',
  'site-teatro-thalia-laranjeiras': 'theatre',
  'site-teatro-aberto-espanha': 'theatre',
  'site-parque-mayer-capitolio': 'theatre',
  'site-meo-arena-parque-nacoes': 'arena',
  'campo-pequeno-dome': 'arena',
  'site-miradouro-bela-vista': 'arena',
  'site-mercado-alvalade': 'market',
  'site-mercado-arroios-chile': 'market',
  'site-praca-encarnacao': 'market',
  'site-timeout-mercado-ribeira': 'market',
  'site-mercado-amadora': 'market',
  'site-mercado-pontinha': 'market',
  'site-biblioteca-nacional-torre-tombo': 'library',
  'site-biblioteca-quinta-conchas': 'library',
  'site-centro-cultural-alfornelos': 'library',
  'site-culturgest-campo-pequeno': 'library',
  'estufa-fria-boutique': 'garden',
  'site-estufa-fria-conservatory': 'garden',
  'gulbenkian-zoo-teleferico': 'garden',
  'site-pavilhao-conhecimento': 'science',
  'site-estacao-santa-apolonia-fado': 'station',
  'oriente-calatrava-telecabine': 'station',
  'site-reboleira-parque-central': 'station',
  'site-estacao-sete-rios': 'station',
  'site-estacao-entrecampos': 'station',
  'site-palacio-fronteira': 'palace',
  'site-palacio-baldaya-benfica': 'palace',
  'site-palacio-sotto-mayor-picoas': 'palace',
  'site-fabrica-viuva-lamego': 'palace',
  'site-pavilhao-carlos-lopes': 'palace',
  'site-guimard-picoas': 'palace',
  'site-maat-belem': 'museum',
  'site-central-tejo-eletricidade': 'science',
  'site-lx-factory-alcantara': 'mall',
  'site-museu-arte-antiga': 'museum',
  'site-palacio-ajuda': 'palace',
  'site-basilica-da-estrela': 'palace',
  'site-assembleia-sao-bento': 'palace',
  'site-santos-design-district': 'museum',
  'site-torres-amoreiras': 'mall',
  'site-mercado-campo-ourique': 'market',
  'site-panoramico-monsanto': 'garden',
  'site-estacao-rossio-1890': 'station',
  'site-teatro-dona-maria-ii': 'theatre',
  'site-coliseu-recreios': 'theatre',
  'site-mesquita-central-lisboa': 'palace',
  'site-el-corte-ingles-lisboa': 'mall',
  'site-torreoes-campolide': 'palace',
  'site-cinemateca-portuguesa': 'theatre',
  'site-iscte-iul-entrecampos': 'university',
  'site-universidade-catolica-palma': 'university',
  'site-panteao-nacional': 'palace',
  'site-museu-nacional-azulejo': 'museum',
  'site-miradouro-graca-convento': 'palace',
  'site-marvila-fabrica-braco-prata': 'theatre',
  'site-fil-parque-nacoes': 'science',
  'site-olaias-plaza-parque': 'garden',
  'site-parque-oeste-alta-lisboa': 'garden'
};

export const INTERIOR_EXPERIENCE_PROFILES = {
  marinha: {
    theme: {
      floorPrimary: '#d8d2c7',
      floorSecondary: '#c7bfb0',
      wall: '#f1ece2',
      trim: '#1e3a8a',
      counter: '#334155',
      ceiling: '#cbd5e1',
      backdrop: '#1e293b',
      layout: 'museum',
      noBeams: true,
      marinhaMuseum: true
    },
    host: 'Comandante Vasco',
    role: 'Naval Museum Curator',
    displayLabel: 'Galeria das Caravelas & Pavilhao das Galeotas',
    displayNote: 'Beneath the historic 1922 Santa Cruz seaplane, gilded 18th-century Galeotas Reais, Portolan maritime charts, and finely rigged caravel models chronicle Portugal ocean voyages.',
    tagline: 'Galeotas Reais  |  Caravelas  |  Santa Cruz Seaplane  |  Portolan Charts',
    memoryTitle: (n) => `Maritime Hall of ${n}`,
    memoryCaption: (n) => `Walked beneath the suspended 1922 Santa Cruz seaplane and gilded royal barges inside ${n} in Belem.`,
    items: [
      { key: 'caravela-model', name: 'Caravela Portuguesa Scale Model', kind: 'souvenir', costEur: 18.0, energyDelta: 12, description: 'Hand-rigged wooden Portuguese caravel displaying red Order of Christ crosses on its lateen sails.' },
      { key: 'astrolabio-latao', name: 'Astrolabio Nautico de Latao', kind: 'souvenir', costEur: 14.5, energyDelta: 10, description: 'Replica brass mariner astrolabe inspired by the navigational instruments of Museu de Marinha.' }
    ]
  },
  jeronimos: {
    theme: {
      floorPrimary: '#e2d8c5',
      floorSecondary: '#d4c7b0',
      wall: '#efe5d0',
      trim: '#b45309',
      counter: '#78716c',
      ceiling: '#d6cbb5',
      backdrop: '#8a7f6d',
      layout: 'cathedral',
      noBeams: true,
      jeronimosCloister: true
    },
    host: 'Guia Ines',
    role: 'UNESCO Heritage Docent',
    displayLabel: 'Claustro Manuelino & Tumulo de Fernando Pessoa',
    displayNote: 'Two-tier honey-gold Lioz limestone cloisters, ribbed star vaults, Baroque azulejo panels, and quiet memorials to Vasco da Gama, Luis de Camoes, and Fernando Pessoa.',
    tagline: 'Manueline Cloister  |  Star Vaults  |  Baroque Azulejos  |  Tombs',
    memoryTitle: (n) => `Cloister Serenity at ${n}`,
    memoryCaption: (n) => `Admired the lacy Manueline stone arches, blue-and-yellow azulejos, and Fernando Pessoa memorial inside ${n}.`,
    items: [
      { key: 'caderno-claustro', name: 'Caderno do Claustro dos Jeronimos', kind: 'souvenir', costEur: 12.0, energyDelta: 12, description: 'Linen-bound sketchbook stamped with a carved Manueline rosette from the 1501 cloisters.' },
      { key: 'guia-tumulos-belem', name: 'Guia dos Tumulos: Pessoa, Camoes e Vasco da Gama', kind: 'souvenir', costEur: 9.5, energyDelta: 10, description: 'Illustrated guide to the limestone tombs and poetic heritage of Mosteiro dos Jeronimos.' }
    ]
  },
  castelo_museum: {
    theme: {
      floorPrimary: '#47433e',
      floorSecondary: '#3b3733',
      wall: '#b8b0a2',
      trim: '#8b705c',
      counter: '#f1f5f9',
      ceiling: '#9e8470',
      backdrop: '#5c4b3e',
      layout: 'museum',
      noBeams: true,
      casteloMuseum: true
    },
    host: 'Curadora Beatriz',
    role: 'Castle Archaeologist',
    displayLabel: 'Nucleo Museologico da Alcacova',
    displayNote: 'Beneath vaulted raw-brick barrel arches and medieval limestone walls, illuminated white vitrines preserve 11th-century Islamic ceramics and 17th-century cobalt-blue Lisbon azulejos.',
    tagline: 'Vaulted Brick Arches  |  Islamic Ceramics  |  17th c. Azulejos  |  Alcacova',
    memoryTitle: (n) => `Inside the Vaults of ${n}`,
    memoryCaption: (n) => `Explored the vaulted brick archaeological chambers and medieval battlements of ${n} high above Baixa and the Tagus.`,
    items: [
      { key: 'castelo-azulejo', name: '17th c. Castelo Azulejo Replica', kind: 'souvenir', costEur: 14.0, energyDelta: 12, description: 'Cobalt-and-white floral bird tile inspired by the Castelo de Sao Jorge museum collection.' },
      { key: 'castelo-vinho-tinto', name: 'Copo de Vinho Tinto do Miradouro', kind: 'food', servingType: 'glass', glassStyle: 'wine-red', costEur: 4.5, fullnessDelta: 8, energyDelta: 22, description: 'Chilled Portuguese red wine enjoyed overlooking Baixa and the Tagus from the Castelo terrace.' }
    ]
  },
  oriente_grill: {
    theme: {
      floorPrimary: '#3e271c',
      floorSecondary: '#331f16',
      wall: '#7b2a2f',
      trim: '#9a6b3e',
      counter: '#4e2f1a',
      ceiling: '#1f1a18',
      backdrop: '#14100f',
      layout: 'restaurant',
      dark: true,
      noBeams: true,
      orienteGrill: true
    },
    host: 'Chef Pedro',
    role: 'Grill Chef',
    displayLabel: 'Arched Oak Wine Cellar Gallery',
    displayNote: 'Arched warm-oak alcoves lined with Portuguese red and Douro wine bottles glow above burgundy timber walls, framed sailing prints, brass sconces, and dark-wood tables set for sizzling frigideira steaks.',
    tagline: 'Arched Wine Alcoves  |  Burgundy Timber  |  Frigideira Steaks  |  Tagus Dock',
    memoryTitle: (n) => `Dinner at ${n}`,
    memoryCaption: (n) => `Dined beneath arched oak wine alcoves and warm brass sconces at ${n}, savoring sizzling frigideira steaks beside the Parque das Nacoes dock.`,
    items: null
  },
  zoo: {
    theme: { floorPrimary: '#b5c49b', floorSecondary: '#9eb084', wall: '#eef6e6', trim: '#15803d', counter: '#78350f', ceiling: '#d9f99d', backdrop: '#86efac', skylight: true, noBeams: true },
    host: 'Tratador Goncalo',
    role: 'Jardim Zoologico Keeper',
    displayLabel: 'Savana das Girafas & Baia dos Golfinhos',
    displayNote: 'Angolan giraffes stretch toward acacia branches beneath the gliding aerial Teleferico baskets while bottle-nose dolphins arc through the turquoise lagoon of Baia dos Golfinhos.',
    tagline: 'Giraffe Savanna  |  Teleferico Cable Car  |  Dolphin Bay  |  Iberian Lynx Conservation',
    memoryTitle: (n) => `Giraffes and Teleferico at ${n}`,
    memoryCaption: (n) => `Watched giraffes and elephants beneath the gliding cable cars of ${n} in Sete Rios and cheered the dolphins at Baia dos Golfinhos.`,
    items: [
      { key: 'teleferico-pass', name: 'Teleferico do Zoo Panoramic Ticket', kind: 'souvenir', costEur: 7.5, energyDelta: 16, description: 'Aerial cable-car ride ticket gliding above the botanical enclosures of Jardim Zoologico.' },
      { key: 'lynx-plush', name: 'Iberian Lynx Plush', kind: 'souvenir', costEur: 13.0, energyDelta: 12, description: 'Soft keepsake celebrating Lisbon Zoo Iberian Lynx conservation.' },
      { key: 'zoo-gelado', name: 'Sete Rios Gelado Artesanal', kind: 'food', servingType: 'glass', glassStyle: 'limonada', costEur: 3.8, fullnessDelta: 18, energyDelta: 24, description: 'Refreshing artisanal fruit sorbet enjoyed beside the Sete Rios botanical gardens.' }
    ]
  },
  aquarium: {
    theme: { floorPrimary: '#0b2a4a', floorSecondary: '#0e3358', wall: '#0c3b66', trim: '#0284c7', counter: '#0f3a5f', ceiling: '#061a30', backdrop: '#04121f', dark: true, noBeams: true },
    host: 'Marine Biologist Ines',
    role: 'Aquarium Biologist',
    displayLabel: 'Touch Pool (Tanque de Toque)',
    displayNote: 'You dip your fingers into the cool touch pool as a thornback ray glides past, while the five-million-liter Global Ocean tank glows behind you with sharks, rays, and a drifting sunfish.',
    tagline: 'Global Ocean Tank  |  Sea Otters  |  Jellyfish Gallery  |  Touch Pool',
    memoryTitle: (n) => `Face to Face with the Ocean at ${n}`,
    memoryCaption: (n) => `Stood before the vast Global Ocean window of ${n}, watched sea otters float on their backs, and felt a ray brush past in the touch pool.`,
    items: [
      { key: 'otter-plush', name: 'Sea Otter Plush (Lontra)', kind: 'souvenir', costEur: 14.0, energyDelta: 10, description: 'Soft sea otter plush honoring the Oceanario otter pair.' },
      { key: 'ocean-ticket', name: 'Global Ocean Day Ticket', kind: 'souvenir', costEur: 9.0, energyDelta: 14, description: 'Illustrated day ticket featuring the Mola mola sunfish.' },
      { key: 'tide-snack', name: 'Seaside Pastel & Lemonade', kind: 'food', servingType: 'glass', glassStyle: 'limonada', costEur: 4.0, fullnessDelta: 16, energyDelta: 24, description: 'Refreshing lemonade at the aquarium cafe overlooking Doca dos Olivais.' }
    ]
  },
  mall: {
    theme: { floorPrimary: '#f1f5f9', floorSecondary: '#e2e8f0', wall: '#f8fafc', trim: '#475569', counter: '#cbd5e1', ceiling: '#dbeafe', backdrop: '#cbd5e1', skylight: true, noBeams: true },
    host: 'Mall Concierge Rita',
    role: 'Information Desk Concierge',
    displayLabel: 'Fashion Window & Mannequins',
    displayNote: 'Shop windows sparkle across three levels, escalators hum, and the scent of fresh pastries drifts from the food court while families stroll past with shopping bags.',
    tagline: 'Three-Level Atrium  |  Storefronts  |  Escalators  |  Food Court  |  Cinema',
    memoryTitle: (n) => `A Shopping Afternoon at ${n}`,
    memoryCaption: (n) => `Rode the escalators through the bright atrium of ${n}, window-shopped along the storefronts, and shared a snack at the busy food court.`,
    items: [
      { key: 'shopping-bag', name: 'Lisboa Boutique Shopping Bag', kind: 'souvenir', costEur: 18.0, energyDelta: 12, description: 'A crisp paper bag holding a new scarf from the atrium boutiques.' },
      { key: 'food-court', name: 'Food Court Bifana & Sumol', kind: 'food', servingType: 'plate', costEur: 6.5, fullnessDelta: 30, energyDelta: 26, description: 'Classic pork bifana roll with a fizzy orange Sumol at the food court.' },
      { key: 'cinema-ticket', name: 'Cinema Ticket & Pipocas', kind: 'souvenir', costEur: 8.5, energyDelta: 16, description: 'Evening cinema ticket with a box of warm popcorn.' }
    ]
  },
  university: {
    theme: { floorPrimary: '#d6d3d1', floorSecondary: '#cbc5bd', wall: '#f5f5f4', trim: '#0077b6', counter: '#57534e', ceiling: '#e7e5e4', backdrop: '#a8a29e', noBeams: true },
    host: 'Professora Helena',
    role: 'Faculty Professor',
    displayLabel: 'Robotics & Electronics Lab Bench',
    displayNote: 'A student robot arm whirs over a breadboard, an oscilloscope traces a green sine wave, and the lecture hall chalkboard still carries Maxwell equations from the morning class.',
    tagline: 'Lecture Hall  |  Chalkboard  |  Robotics Lab  |  Notice Board  |  Cantina',
    memoryTitle: (n) => `Back in the Lecture Hall at ${n}`,
    memoryCaption: (n) => `Sat among students in the lecture hall of ${n}, read the equations on the chalkboard, and watched a robot arm come alive in the lab.`,
    items: [
      { key: 'hoodie', name: 'University Hoodie', kind: 'souvenir', costEur: 22.0, energyDelta: 12, description: 'Navy campus hoodie with the faculty crest.' },
      { key: 'cantina', name: 'Cantina Prato do Dia', kind: 'food', servingType: 'plate', costEur: 3.2, fullnessDelta: 34, energyDelta: 24, description: 'Subsidized student lunch of soup, bacalhau, and fruit at the campus cantina.' },
      { key: 'bica', name: 'Bar de Estudantes Bica', kind: 'food', servingType: 'glass', costEur: 0.8, fullnessDelta: 6, energyDelta: 28, description: 'A short espresso before the next lecture.' }
    ]
  },
  theatre: {
    theme: { floorPrimary: '#7f1d1d', floorSecondary: '#6b1414', wall: '#3f0d12', trim: '#ca8a04', counter: '#451a03', ceiling: '#1c0a0c', backdrop: '#12060a', dark: true, noBeams: true },
    host: 'Usher Joaquim',
    role: 'Box Office Usher',
    displayLabel: 'Playbill Poster Column',
    displayNote: 'Velvet seats face a gilded proscenium, the crimson curtain glows under warm footlights, and an orchestra tunes up while the house lights dim.',
    tagline: 'Proscenium Stage  |  Velvet Curtain  |  Footlights  |  Box Office',
    memoryTitle: (n) => `Curtain Up at ${n}`,
    memoryCaption: (n) => `Took a velvet seat at ${n} as the crimson curtain rose under golden footlights and the hall fell silent.`,
    items: [
      { key: 'playbill', name: 'Vintage Playbill Programme', kind: 'souvenir', costEur: 5.0, energyDelta: 10, description: 'Printed programme from tonight performance.' },
      { key: 'interval-port', name: 'Interval Glass of Porto', kind: 'food', servingType: 'glass', glassStyle: 'porto', costEur: 4.5, fullnessDelta: 6, energyDelta: 20, description: 'A ruby port served in the foyer during the interval.' }
    ]
  },
  arena: {
    theme: { floorPrimary: '#1f2937', floorSecondary: '#111827', wall: '#111827', trim: '#7c3aed', counter: '#1e293b', ceiling: '#0b0f19', backdrop: '#05070d', dark: true, noBeams: true },
    host: 'Tour Manager Bruno',
    role: 'Event Tour Manager',
    displayLabel: 'Tour Merchandise Stand',
    displayNote: 'Laser beams sweep over a packed crowd, the stage LED wall pulses with color, and the bass rumbles through the floor as the headliner walks on.',
    tagline: 'Main Stage  |  LED Wall  |  Light Rig  |  Crowd  |  Merch Stand',
    memoryTitle: (n) => `Lights Down, Music Up at ${n}`,
    memoryCaption: (n) => `Joined the cheering crowd at ${n} as lasers swept the hall and the stage exploded into color.`,
    items: [
      { key: 'tour-tee', name: 'Concert Tour T-Shirt', kind: 'souvenir', costEur: 25.0, energyDelta: 14, description: 'Black tour t-shirt listing the Lisboa date.' },
      { key: 'arena-beer', name: 'Arena Imperial', kind: 'food', servingType: 'glass', glassStyle: 'imperial', costEur: 4.0, fullnessDelta: 8, energyDelta: 18, description: 'Cold imperial draft beer in a souvenir cup.' }
    ]
  },
  market: {
    theme: { floorPrimary: '#e7e5e4', floorSecondary: '#d6d3d1', wall: '#fefce8', trim: '#15803d', counter: '#78350f', ceiling: '#f5f5f4', backdrop: '#d6d3d1', noBeams: false },
    host: 'Vendedora Dona Graca',
    role: 'Market Vendor',
    displayLabel: 'Fresh Fish on Ice',
    displayNote: 'Vendors call out the price of sardines, crates overflow with oranges from the Algarve and tomatoes from the Ribatejo, and the smell of fresh coriander fills the hall.',
    tagline: 'Produce Stalls  |  Fish on Ice  |  Flower Stand  |  Petiscos',
    memoryTitle: (n) => `Morning Shopping at ${n}`,
    memoryCaption: (n) => `Wandered between fruit crates and fish on ice at ${n}, chatting with vendors as they weighed oranges and sardines.`,
    items: [
      { key: 'oranges', name: 'Bag of Algarve Oranges', kind: 'food', servingType: 'plate', costEur: 2.5, fullnessDelta: 18, energyDelta: 20, description: 'Sweet juicy oranges weighed out by the vendor.' },
      { key: 'petisco', name: 'Petisco Prego no Pao', kind: 'food', servingType: 'plate', costEur: 5.5, fullnessDelta: 30, energyDelta: 22, description: 'Garlic steak sandwich from the market counter.' },
      { key: 'flowers', name: 'Bunch of Market Flowers', kind: 'souvenir', costEur: 6.0, energyDelta: 12, description: 'Fresh carnations wrapped in brown paper.' }
    ]
  },
  library: {
    theme: { floorPrimary: '#7c4a2d', floorSecondary: '#6b3f26', wall: '#f5ebe0', trim: '#5c3a21', counter: '#5c3a21', ceiling: '#e7dccb', backdrop: '#4a2f1c', noBeams: false },
    host: 'Bibliotecario Rui',
    role: 'Head Librarian',
    displayLabel: 'Card Catalogue Cabinet',
    displayNote: 'Tall oak shelves rise to the ceiling, green reading lamps glow over quiet study desks, and the card catalogue drawers smell of old paper and ink.',
    tagline: 'Reading Room  |  Oak Shelves  |  Study Desks  |  Card Catalogue',
    memoryTitle: (n) => `A Quiet Hour at ${n}`,
    memoryCaption: (n) => `Read beneath a green banker lamp in the hushed reading room of ${n}, surrounded by floor-to-ceiling shelves.`,
    items: [
      { key: 'reader-card', name: 'Reader Card', kind: 'souvenir', costEur: 3.0, energyDelta: 10, description: 'Library reader card stamped with today date.' },
      { key: 'poetry', name: 'Pessoa Poetry Volume', kind: 'souvenir', costEur: 9.0, energyDelta: 14, description: 'Pocket edition of Fernando Pessoa poems.' }
    ]
  },
  garden: {
    theme: { floorPrimary: '#a3b18a', floorSecondary: '#94a37b', wall: '#ecfccb', trim: '#166534', counter: '#78350f', ceiling: '#d9f99d', backdrop: '#86efac', skylight: true, noBeams: true },
    host: 'Jardineiro Antonio',
    role: 'Head Gardener',
    displayLabel: 'Lily Pond & Koi',
    displayNote: 'Tree ferns and palms brush the glass roof, koi circle beneath lily pads, and birdsong echoes between the flowerbeds.',
    tagline: 'Glasshouse  |  Tree Ferns  |  Lily Pond  |  Flowerbeds',
    memoryTitle: (n) => `Among the Ferns at ${n}`,
    memoryCaption: (n) => `Strolled beneath the glass roof of ${n} past tree ferns, flowerbeds, and koi gliding under lily pads.`,
    items: [
      { key: 'seed-packet', name: 'Jacaranda Seed Packet', kind: 'souvenir', costEur: 3.5, energyDelta: 10, description: 'Seeds of the purple jacaranda trees that bloom across Lisbon in May.' },
      { key: 'herbal-tea', name: 'Lemon Verbena Tea', kind: 'food', servingType: 'glass', costEur: 2.5, fullnessDelta: 6, energyDelta: 22, description: 'Fragrant lucia-lima tea from the garden kiosk.' }
    ]
  },
  science: {
    theme: { floorPrimary: '#e0e7ff', floorSecondary: '#c7d2fe', wall: '#f8fafc', trim: '#f97316', counter: '#334155', ceiling: '#e2e8f0', backdrop: '#94a3b8', noBeams: true },
    host: 'Explainer Marta',
    role: 'Science Explainer',
    displayLabel: 'Plasma Globe',
    displayNote: 'Purple lightning dances inside the plasma globe at your fingertips, a giant DNA helix spirals overhead, and children race to build bridges at the hands-on tables.',
    tagline: 'Hands-On Exhibits  |  Plasma Globe  |  DNA Helix  |  Planetarium Wall',
    memoryTitle: (n) => `Curious Minds at ${n}`,
    memoryCaption: (n) => `Touched the plasma globe, spun the planets, and gazed up at the giant DNA helix inside ${n}.`,
    items: [
      { key: 'experiment-kit', name: 'Pocket Experiment Kit', kind: 'souvenir', costEur: 12.0, energyDelta: 14, description: 'Crystal-growing kit from the science shop.' },
      { key: 'astronaut-icecream', name: 'Freeze-Dried Astronaut Ice Cream', kind: 'food', servingType: 'plate', costEur: 4.0, fullnessDelta: 10, energyDelta: 18, description: 'Crunchy space-style strawberry ice cream.' }
    ]
  },
  station: {
    theme: { floorPrimary: '#d6d3d1', floorSecondary: '#c4bfb8', wall: '#f5f0e6', trim: '#1e3a5f', counter: '#334155', ceiling: '#e7e5e4', backdrop: '#78716c', noBeams: true },
    host: 'Chefe de Estacao Paulo',
    role: 'Station Master',
    displayLabel: 'Partidas Departure Board',
    displayNote: 'The split-flap board clatters as the Alfa Pendular to Porto is announced, travelers hurry to the platforms, and a train idles beneath the arched canopy.',
    tagline: 'Concourse  |  Departure Board  |  Platforms  |  Ticket Hall',
    memoryTitle: (n) => `Arrivals and Departures at ${n}`,
    memoryCaption: (n) => `Listened to the departure board clatter at ${n} as trains to Porto, Sintra, and the Algarve rolled out beneath the canopy.`,
    items: [
      { key: 'train-ticket', name: 'Alfa Pendular Ticket Stub', kind: 'souvenir', costEur: 6.0, energyDelta: 12, description: 'Keepsake ticket stub for the Lisboa to Porto line.' },
      { key: 'station-bica', name: 'Platform Bica & Pastel', kind: 'food', servingType: 'plate', costEur: 2.6, fullnessDelta: 18, energyDelta: 26, description: 'Espresso and custard tart from the concourse kiosk.' }
    ]
  },
  palace: {
    theme: { floorPrimary: '#e7dcc8', floorSecondary: '#d9c8a9', wall: '#fdf6e3', trim: '#1d4ed8', counter: '#78350f', ceiling: '#f5ecd7', backdrop: '#a8916a', noBeams: true },
    host: 'Guia Margarida',
    role: 'Palace Guide',
    displayLabel: 'Royal Porcelain Vitrine',
    displayNote: 'Blue-and-white azulejo panels tell stories of hunts and battles, a crystal chandelier sparkles overhead, and painted portraits of nobles watch over the gilded salon.',
    tagline: 'Azulejo Salon  |  Crystal Chandelier  |  Portrait Gallery  |  Porcelain',
    memoryTitle: (n) => `Under the Chandelier at ${n}`,
    memoryCaption: (n) => `Walked the gilded salon of ${n}, tracing azulejo hunting scenes beneath a sparkling crystal chandelier.`,
    items: [
      { key: 'azulejo-tile', name: 'Hand-Painted Azulejo Tile', kind: 'souvenir', costEur: 15.0, energyDelta: 12, description: 'Cobalt blue tile painted in the palace workshop style.' },
      { key: 'cha-palacio', name: 'Salon Tea & Queijada', kind: 'food', servingType: 'plate', costEur: 4.5, fullnessDelta: 18, energyDelta: 20, description: 'Afternoon tea with a Sintra queijada.' }
    ]
  },
  museum: {
    theme: { floorPrimary: '#ede6da', floorSecondary: '#e0d7c6', wall: '#fbf8f2', trim: '#1b4d89', counter: '#3f3f46', ceiling: '#f5f1ea', backdrop: '#b8ad9a', noBeams: true },
    host: 'Curador Henrique',
    role: 'Museum Curator',
    displayLabel: 'Sculpture on Plinth',
    displayNote: 'Spotlit paintings line the gallery walls, a marble sculpture stands on its plinth behind velvet ropes, and glass vitrines hold artifacts from centuries of Lisbon history.',
    tagline: 'Spotlit Gallery  |  Sculpture  |  Artifact Vitrines  |  Velvet Ropes',
    memoryTitle: (n) => `Gallery Wanderings at ${n}`,
    memoryCaption: (n) => `Moved slowly between spotlit paintings and artifact vitrines inside ${n}, reading every label.`,
    items: null
  }
};

export function classifyLandmarkExperience(spot, fallbackLayout) {
  if (EXPERIENCE_BY_ID[spot.id]) return EXPERIENCE_BY_ID[spot.id];
  const style = spot.skylineStyle || '';
  if (fallbackLayout === 'museum') {
    if (style === 'park-pavilion') return 'garden';
    return 'museum';
  }
  return null;
}

function buildEnterableLandmarkVenue(spot) {
  const style = spot.skylineStyle || 'pombaline-grand';
  const isAirport = style === 'aeroporto-terminal' || String(spot.id).startsWith('aeroporto-');
  const isStadium = style === 'estadio-luz' || style === 'estadio-alvalade';
  const isTower = style === 'torre-vasco-da-gama' || style === 'belem-tower' || style === 'obelisco-restauradores';
  const isGothic = style === 'monastery-gothic';
  const layout =
    spot.kind === 'eatery'
      ? 'cafe'
      : spot.kind === 'shop'
        ? 'shop'
        : isAirport
          ? 'airport'
          : isStadium
            ? 'stadium'
            : isTower
              ? 'tower'
              : isGothic
                ? 'cathedral'
                : 'museum';

  const interiorTheme = isAirport
    ? { floorPrimary: '#dce4ee', floorSecondary: '#cfd9e6', wall: '#eef3f8', trim: '#b91c1c', counter: '#1e293b', layout: 'airport' }
    : isStadium
      ? {
        floorPrimary: '#e2e8f0',
        floorSecondary: '#cbd5e1',
        wall: style === 'estadio-luz' ? '#fef2f2' : '#f0fdf4',
        trim: style === 'estadio-luz' ? '#dc2626' : '#15803d',
        counter: '#1e293b',
        layout: 'stadium',
        clubColor: style === 'estadio-luz' ? '#dc2626' : '#16a34a'
      }
      : isTower
        ? { floorPrimary: '#e6dfd2', floorSecondary: '#d8cfc0', wall: '#f4efe4', trim: spot.accentColor || '#0284c7', counter: '#334155', layout: 'tower' }
        : isGothic
          ? { floorPrimary: '#d5cdc0', floorSecondary: '#c7beae', wall: '#e8e2d5', trim: '#78716c', counter: '#57534e', layout: 'cathedral' }
          : { floorPrimary: '#e8e0d2', floorSecondary: '#dcd2c0', wall: '#f6f1e7', trim: spot.accentColor || '#1b4d89', counter: '#5c3a21', layout };

  const defaultItems =
    spot.items && spot.items.length > 0
      ? spot.items
      : isAirport
        ? [
          {
            id: `item-${spot.id}-boarding-espresso`,
            name: 'Terminal 1 Gate Espresso & Pastel',
            kind: 'food',
            servingType: 'plate',
            costEur: 3.5,
            fullnessDelta: 22,
            energyDelta: 28,
            description: 'Freshly brewed Portuguese bica and warm custard tart while watching flights depart Runway 03/21.'
          },
          {
            id: `item-${spot.id}-lis-luggage-tag`,
            name: 'Aeroporto LIS Aviation Tag',
            kind: 'souvenir',
            costEur: 7.0,
            fullnessDelta: 0,
            energyDelta: 8,
            description: 'Embroidered red-and-white LIS Humberto Delgado boarding tag keepsake.'
          }
        ]
        : [
          {
            id: `item-${spot.id}-guidebook`,
            name: `${spot.name.split('(')[0].trim()} Visitor Guide`,
            kind: 'souvenir',
            costEur: 4.0,
            fullnessDelta: 0,
            energyDelta: 12,
            description: `Illustrated Lisbon architectural booklet for ${spot.name}.`
          },
          {
            id: `item-${spot.id}-refreshment`,
            name: 'Lisboa Citrus & Mint Refreshment',
            kind: 'food',
            servingType: 'glass',
            glassStyle: 'limonada',
            costEur: 2.5,
            fullnessDelta: 15,
            energyDelta: 25,
            description: 'Chilled Portuguese lemon-mint refreshment served inside the visitor gallery.'
          }
        ];

  const wx = Number.isFinite(spot.worldX) ? spot.worldX : 0;
  const wy = Number.isFinite(spot.worldY) ? spot.worldY : 0;
  const w = spot.w || 180;
  const h = spot.h || 140;
  const doorSide = spot.doorSide === 'north' ? 'north' : 'south';
  const doorX = Number.isFinite(spot.doorX) ? spot.doorX : wx + w * 0.5;
  const doorY = Number.isFinite(spot.doorY) ? spot.doorY : (doorSide === 'north' ? wy : wy + h);
  const spawnOutside = spot.spawnOutside || { x: doorX, y: doorSide === 'north' ? wy - 26 : wy + h + 30 };

  // Distinct experiential interior (aquarium, shopping mall, university, theatre, market, library, garden, etc.)
  const shortName = spot.name.split('(')[0].trim();
  const experience = classifyLandmarkExperience(spot, layout);
  const profile = experience ? INTERIOR_EXPERIENCE_PROFILES[experience] : null;
  const finalTheme = profile
    ? { ...profile.theme, trim: experience === 'museum' ? (spot.accentColor || profile.theme.trim) : profile.theme.trim, layout: profile.theme.layout || experience }
    : interiorTheme;
  const finalItems =
    spot.items && spot.items.length > 0
      ? spot.items
      : profile && profile.items
        ? profile.items.map((it) => ({
          id: `item-${spot.id}-${it.key}`,
          name: it.name,
          kind: it.kind,
          ...(it.servingType ? { servingType: it.servingType } : {}),
          ...(it.glassStyle ? { glassStyle: it.glassStyle } : {}),
          costEur: it.costEur,
          fullnessDelta: it.fullnessDelta || 0,
          energyDelta: it.energyDelta || 0,
          description: it.description
        }))
        : defaultItems;
  const defaultRole = isAirport ? 'Airport Host' : isStadium ? 'Stadium Guide' : spot.kind === 'eatery' ? 'Host' : spot.kind === 'shop' ? 'Shopkeeper' : 'Landmark Curator';

  return {
    id: spot.id,
    name: spot.name,
    shortName,
    category: spot.kind === 'eatery' ? 'cafe' : spot.kind === 'shop' ? 'shop' : 'landmark',
    neighborhood: spot.districtName || 'Lisboa',
    isLandmarkInterior: true,
    isPrivateResidence: false,
    skylineStyle: style,
    badge: spot.badge || '[LANDMARK]',
    x: wx,
    y: wy,
    w,
    h,
    doorSide,
    doorX,
    doorY,
    spawnOutside,
    proprietor: spot.host || (profile ? profile.host : isAirport ? 'Terminal Coordinator Sofia' : 'Curator Henrique'),
    proprietorRole: profile ? profile.role : defaultRole,
    greeting: spot.note || `Welcome inside ${spot.name}.`,
    description: spot.note || `Historic and civic Lisbon landmark: ${spot.name}.`,
    interiorExperience: experience || finalTheme.layout,
    displayLabel: profile ? profile.displayLabel : null,
    displayNote: profile ? profile.displayNote : (spot.note || `A carefully curated display celebrating ${shortName}.`),
    experienceTagline: profile ? profile.tagline : null,
    interiorTheme: finalTheme,
    items: finalItems,
    phrase: {
      pt: `Bem-vindo a ${shortName} em Lisboa!`,
      pronunciation: 'Beym-veen-doo ah Lees-boh-ah!',
      en: `Welcome inside ${shortName} in Lisbon!`
    },
    memory: {
      id: `mem-landmark-${spot.id}`,
      title: profile ? profile.memoryTitle(shortName) : `Inside ${shortName}`,
      category: 'landmark',
      neighborhood: spot.districtName || 'Lisboa',
      caption: profile ? profile.memoryCaption(shortName) : (spot.note || `Explored the interior of ${spot.name}.`)
    }
  };
}

export const ENTERABLE_LANDMARK_VENUES = [
  ...CITY_DISTRICT_SPOTS.filter((s) => s.id !== 'rossio-santa-justa-lift'),
  ...LISBOA_CORRIDOR_LANDMARKS
].map(buildEnterableLandmarkVenue);

