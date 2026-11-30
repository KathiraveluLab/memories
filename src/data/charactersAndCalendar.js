export const MILESTONE_MEMORIES = {
  taste: {
    id: 'mem-milestone-taste',
    title: 'First Taste of Lisboa',
    category: 'milestone',
    neighborhood: 'Lisboa',
    caption: 'Warm pastries, salt cod, or grilled sardines shared across neighborhood counters.'
  },
  keepsake: {
    id: 'mem-milestone-keepsake',
    title: 'A Keepsake for the Road',
    category: 'milestone',
    neighborhood: 'Lisboa',
    caption: 'A small Lisbon treasure tucked safely in your satchel to remember these hills.'
  }
};

// Distinct Lisboa traveler clothing styles so every multiplayer participant looks clearly different
export const PLAYER_OUTFITS = [
  {
    id: 'lisbon-trench',
    name: 'Chiado Trench & Scarf',
    styleType: 'trench',
    primaryColor: '#1b4d89',
    secondaryColor: '#d4583b',
    accentColor: '#eab308',
    pantsColor: '#1e293b',
    hairColor: '#2d211b',
    skinColor: '#f2cfb2',
    ringColor: '#d4583b',
    hatType: 'none',
    description: 'Cobalt double-breasted trench coat with a warm terracotta scarf and satchel strap.'
  },
  {
    id: 'alfama-dress',
    name: 'Alfama Sundress & Sun Hat',
    styleType: 'sundress',
    primaryColor: '#c9433b',
    secondaryColor: '#fff7ed',
    accentColor: '#1b4d89',
    pantsColor: '#f5ebe0',
    hairColor: '#5a3622',
    skinColor: '#e8bc98',
    ringColor: '#c9433b',
    hatType: 'sunhat',
    description: 'Flared coral-crimson Mediterranean sundress with white sash and straw sun hat.'
  },
  {
    id: 'maritime-striped',
    name: 'Tagus Sailor Knit & Beret',
    styleType: 'sailor',
    primaryColor: '#f8fafc',
    secondaryColor: '#1e3a5f',
    accentColor: '#d97706',
    pantsColor: '#a89070',
    hairColor: '#3b2b20',
    skinColor: '#f0cbb0',
    ringColor: '#0284c7',
    hatType: 'beret',
    description: 'Navy-and-cream Breton striped sweater, ochre neckerchief, and dark wool beret.'
  },
  {
    id: 'bohemian-poncho',
    name: 'Bairro Alto Woven Poncho',
    styleType: 'poncho',
    primaryColor: '#157a64',
    secondaryColor: '#f59e0b',
    accentColor: '#fef3c7',
    pantsColor: '#475569',
    hairColor: '#6e3422',
    skinColor: '#dfa980',
    ringColor: '#157a64',
    hatType: 'headband',
    description: 'Emerald fringed woven poncho with golden diamond trim and braided headband.'
  },
  {
    id: 'tile-artisan',
    name: 'Azulejo Overalls & Flat Cap',
    styleType: 'overalls',
    primaryColor: '#315b8c',
    secondaryColor: '#eab308',
    accentColor: '#f8fafc',
    pantsColor: '#26466d',
    hairColor: '#231c18',
    skinColor: '#c98e68',
    ringColor: '#ca8a04',
    hatType: 'flatcap',
    description: 'Indigo denim dungaree overalls over an ochre collared shirt with a tweed flat cap.'
  },
  {
    id: 'fado-blazer',
    name: 'Linen Blazer & Fedora',
    styleType: 'blazer',
    primaryColor: '#ede4d3',
    secondaryColor: '#6d3257',
    accentColor: '#d97706',
    pantsColor: '#334155',
    hairColor: '#453429',
    skinColor: '#ebd0b6',
    ringColor: '#7e3a64',
    hatType: 'fedora',
    description: 'Tailored cream summer linen blazer over a plum waistcoat with a classic fedora.'
  }
];

export const MULTIPLAYER_SPAWN_POINTS = [
  { x: 946, y: 544 },
  { x: 884, y: 544 },
  { x: 822, y: 544 },
  { x: 756, y: 544 },
  { x: 946, y: 676 },
  { x: 880, y: 676 },
  { x: 1008, y: 676 },
  { x: 1380, y: 996 }
];

// Verified obstacle-free sidewalk corridors across all Lisboa neighborhoods for randomized pedestrian placement
export const LISBOA_RANDOM_NPC_CORRIDORS = [
  { patrolAxis: 'x', y: 676, min: 1055, max: 1305 },
  { patrolAxis: 'x', y: 214, min: 1055, max: 1305 },
  { patrolAxis: 'x', y: 676, min: 1815, max: 2070 },
  { patrolAxis: 'x', y: 996, min: 1050, max: 1860 },
  { patrolAxis: 'x', y: 676, min: 245, max: 448 },
  { patrolAxis: 'x', y: 996, min: 255, max: 585 },
  { patrolAxis: 'x', y: 352, min: 870, max: 1020 },
  { patrolAxis: 'x', y: 676, min: 585, max: 795 },
  { patrolAxis: 'x', y: 996, min: -1220, max: -640 },
  { patrolAxis: 'x', y: -316, min: 580, max: 860 },
  { patrolAxis: 'x', y: -1134, min: 1020, max: 1340 },
  { patrolAxis: 'x', y: -1814, min: 1020, max: 1340 },
  { patrolAxis: 'x', y: -316, min: 1820, max: 2120 },
  { patrolAxis: 'x', y: -316, min: 3440, max: 3960 },
  { patrolAxis: 'y', x: 3426, min: -120, max: 210 },
  { patrolAxis: 'x', y: 542, min: 3445, max: 3980 },
  { patrolAxis: 'x', y: -460, min: 3440, max: 3830 },
  { patrolAxis: 'x', y: 678, min: 3445, max: 3980 },
  { patrolAxis: 'x', y: 996, min: 2940, max: 4020 }
];

// Verified continuous Tagus Waterfront & Parque Tejo promenade corridors for randomized jogger placement
export const LISBOA_RANDOM_JOGGER_CORRIDORS = [
  { patrolAxis: 'x', y: 992, min: -1220, max: -640 },
  { patrolAxis: 'x', y: 992, min: 235, max: 585 },
  { patrolAxis: 'x', y: 992, min: 855, max: 1380 },
  { patrolAxis: 'x', y: 992, min: 1465, max: 2115 },
  { patrolAxis: 'x', y: 992, min: 2260, max: 2820 },
  { patrolAxis: 'x', y: 992, min: 2940, max: 3520 },
  { patrolAxis: 'x', y: 992, min: 3560, max: 4040 }
];

export function getOutfitById(id) {
  return PLAYER_OUTFITS.find((o) => o.id === id) || PLAYER_OUTFITS[0];
}

// All ambient Lisbon locals patrol strictly on limestone sidewalks (never in the middle of streets or vehicle lanes)
export const AMBIENT_NPCS = [
  { id: 'npc-1', name: 'Local Artist', x: 640, y: 544, patrolAxis: 'x', min: 590, max: 805, speed: 18, shirt: '#3b6ea5', hair: '#3b2b20', outfitId: 'tile-artisan' },
  { id: 'npc-2', name: 'Chiado Musician', x: 1140, y: 676, patrolAxis: 'x', min: 1055, max: 1305, speed: 16, shirt: '#9f4438', hair: '#2a221e', outfitId: 'fado-blazer' },
  { id: 'npc-3', name: 'Rua Garrett Reader', x: 1130, y: 214, patrolAxis: 'x', min: 1055, max: 1305, speed: 17, shirt: '#2b6e59', hair: '#5a3d28', outfitId: 'alfama-dress' },
  { id: 'npc-4', name: 'Alfama Neighbor', x: 1910, y: 544, patrolAxis: 'x', min: 1825, max: 2075, speed: 18, shirt: '#c68a1e', hair: '#2c2521', outfitId: 'bohemian-poncho' },
  { id: 'npc-5', name: 'Tagus Stroller', x: 1420, y: 996, patrolAxis: 'x', min: 1050, max: 1860, speed: 20, shirt: '#6a4c7a', hair: '#40312a', outfitId: 'maritime-striped' },
  { id: 'npc-6', name: 'Bairro Alto Stroller', x: 340, y: 676, patrolAxis: 'x', min: 245, max: 448, speed: 17, shirt: '#2c5f8a', hair: '#3b2e26', outfitId: 'lisbon-trench' },
  // Lively Parque das Nacoes (Expo '98) promenade strollers, commuters & Oceanario visitors
  { id: 'npc-7', name: 'Expo 98 Promenade Stroller', x: 3560, y: -316, patrolAxis: 'x', min: 3440, max: 3960, speed: 20, shirt: '#0284c7', hair: '#2a221e', outfitId: 'maritime-striped' },
  { id: 'npc-8', name: 'Alameda dos Oceanos Walker', x: 3426, y: 80, patrolAxis: 'y', min: -120, max: 210, speed: 18, shirt: '#16a34a', hair: '#3b2b20', outfitId: 'tile-artisan' },
  { id: 'npc-9', name: 'Oceanario Family Visitor', x: 3640, y: 542, patrolAxis: 'x', min: 3445, max: 3980, speed: 19, shirt: '#ea580c', hair: '#4a3222', outfitId: 'alfama-dress' },
  { id: 'npc-10', name: 'Gare do Oriente Commuter', x: 3580, y: -460, patrolAxis: 'x', min: 3440, max: 3830, speed: 22, shirt: '#334155', hair: '#2c2521', outfitId: 'lisbon-trench' },
  { id: 'npc-11', name: 'Marina das Nacoes Local', x: 3590, y: 678, patrolAxis: 'x', min: 3445, max: 3980, speed: 18, shirt: '#7c3aed', hair: '#3d2b1f', outfitId: 'bohemian-poncho' },
  { id: 'npc-12', name: 'Passeio das Tagides Stroller', x: 3480, y: 996, patrolAxis: 'x', min: 2940, max: 4020, speed: 20, shirt: '#0ea5e9', hair: '#5a3d28', outfitId: 'fado-blazer' }
];

// Additional seasonal Lisbon crowds & festival strollers patrolling strictly on safe limestone sidewalks
export const SEASONAL_CROWD_NPCS = [
  { id: 'crowd-1', name: 'Camoes Visitor', x: 960, y: 676, patrolAxis: 'x', min: 865, max: 1030, speed: 17, shirt: '#e07a5f', hair: '#3b2b20', outfitId: 'alfama-dress', seasonal: true },
  { id: 'crowd-2', name: 'Alfama Reveler', x: 1915, y: 676, patrolAxis: 'x', min: 1815, max: 2070, speed: 18, shirt: '#d97706', hair: '#2c2521', outfitId: 'bohemian-poncho', seasonal: true },
  { id: 'crowd-3', name: 'Ribeira Stroller', x: 430, y: 996, patrolAxis: 'x', min: 255, max: 585, speed: 19, shirt: '#0284c7', hair: '#4a3222', outfitId: 'maritime-striped', seasonal: true },
  { id: 'crowd-4', name: 'Chiado Flaneur', x: 935, y: 352, patrolAxis: 'x', min: 870, max: 1020, speed: 16, shirt: '#157a64', hair: '#2a221e', outfitId: 'fado-blazer', seasonal: true },
  { id: 'crowd-5', name: 'Santa Apolonia Guest', x: 1960, y: 996, patrolAxis: 'x', min: 1880, max: 2135, speed: 18, shirt: '#b84a32', hair: '#3d2b1f', outfitId: 'tile-artisan', seasonal: true },
  { id: 'crowd-6', name: 'Loreto Traveler', x: 660, y: 676, patrolAxis: 'x', min: 585, max: 795, speed: 17, shirt: '#6d3257', hair: '#453429', outfitId: 'lisbon-trench', seasonal: true },
  { id: 'crowd-7', name: 'Rossio dos Olivais Visitor', x: 3760, y: -316, patrolAxis: 'x', min: 3460, max: 4010, speed: 19, shirt: '#f59e0b', hair: '#3b2b20', outfitId: 'alfama-dress', seasonal: true },
  { id: 'crowd-8', name: 'Jardins da Agua Explorer', x: 3210, y: 214, patrolAxis: 'x', min: 2960, max: 3295, speed: 17, shirt: '#0d9488', hair: '#2a221e', outfitId: 'tile-artisan', seasonal: true }
];

export const DEFAULT_MONTH = 5; // May (Peak Jacaranda bloom & warm luminous Lisbon spring)

// Warm-month athletic joggers running strictly along the sunlit Tagus waterfront promenade (May - Oct only!)
export const RIVERSIDE_JOGGERS = [
  { id: 'jogger-1', name: 'Ribeira Jogger', x: 340, y: 992, patrolAxis: 'x', min: 235, max: 585, minX: 235, maxX: 585, speed: 78, shirt: '#0ea5e9', shorts: '#0f172a', hair: '#3b2b20', isJogger: true },
  { id: 'jogger-2', name: 'Tejo Runner', x: 1020, y: 992, patrolAxis: 'x', min: 855, max: 1380, minX: 855, maxX: 1380, speed: 82, shirt: '#ef4444', shorts: '#1e293b', hair: '#2a221e', isJogger: true },
  { id: 'jogger-3', name: 'Alfama Sprinter', x: 1620, y: 992, patrolAxis: 'x', min: 1465, max: 2115, minX: 1465, maxX: 2115, speed: 80, shirt: '#10b981', shorts: '#1e293b', hair: '#5a3d28', isJogger: true },
  { id: 'jogger-4', name: 'Parque das Nacoes Runner', x: 3240, y: 992, patrolAxis: 'x', min: 2940, max: 3520, minX: 2940, maxX: 3520, speed: 82, shirt: '#f97316', shorts: '#0f172a', hair: '#2c2521', isJogger: true },
  { id: 'jogger-5', name: 'Parque Tejo Sprinter', x: 3740, y: 992, patrolAxis: 'x', min: 3560, max: 4040, minX: 3560, maxX: 4040, speed: 84, shirt: '#06b6d4', shorts: '#1e293b', hair: '#3b2b20', isJogger: true }
];

// Evening Bairro Alto hilltop street-party revelers enjoying drinks outside Bar da Noite & Sao Pedro (Golden Hour & Evening)
export const BAIRRO_ALTO_PARTY_REVELERS = [
  { id: 'party-1', name: 'Ines & Friends', x: 82, y: 214, outfitId: 'alfama-dress', drinkColor: '#f59e0b', drinkType: 'imperial', toastPhrase: 'Saude!', phaseOffset: 0.2 },
  { id: 'party-2', name: 'Tomas', x: 168, y: 216, outfitId: 'fado-blazer', drinkColor: '#dc2626', drinkType: 'ginjinha', toastPhrase: 'Ginjinha!', phaseOffset: 1.4 },
  { id: 'party-3', name: 'Sofia B.', x: 194, y: 238, outfitId: 'bohemian-poncho', drinkColor: '#10b981', drinkType: 'caipirinha', toastPhrase: 'Viva o Bairro Alto!', phaseOffset: 2.5 },
  { id: 'party-4', name: 'Miguel R.', x: 266, y: 228, outfitId: 'maritime-striped', drinkColor: '#f59e0b', drinkType: 'imperial', toastPhrase: 'Mais uma imperial!', phaseOffset: 3.6 },
  { id: 'party-5', name: 'Clara M.', x: 406, y: 222, outfitId: 'lisbon-trench', drinkColor: '#e11d48', drinkType: 'sangria', toastPhrase: 'Boa noite!', phaseOffset: 4.8 },
  { id: 'party-6', name: 'Andre', x: 564, y: 218, outfitId: 'tile-artisan', drinkColor: '#f59e0b', drinkType: 'imperial', toastPhrase: 'Que festa!', phaseOffset: 5.7 },
  { id: 'party-7', name: 'Joana', x: 642, y: 224, outfitId: 'alfama-dress', drinkColor: '#10b981', drinkType: 'caipirinha', toastPhrase: 'A nossa!', phaseOffset: 6.4 }
];

export function isBairroAltoPartyTime(minutesOfDay) {
  const m = ((Math.floor(Number(minutesOfDay) || 0) % 1440) + 1440) % 1440;
  return m >= 17 * 60 || m < 4 * 60;
}

// Wooden & Lioz limestone benches lining the Ribeira das Naus / Tagus waterfront seawall

export const LISBOA_MONTHS = [
  {
    month: 1,
    id: 'jan',
    name: 'January',
    shortName: 'Jan',
    ptName: 'Janeiro',
    season: 'Winter',
    avgHighC: 15,
    avgLowC: 9,
    rainfallMm: 97,
    weatherId: 'winter-showers',
    weatherLabel: 'Cool Atlantic Showers',
    rainIntensity: 0.45,
    cloudiness: 0.62,
    sunBrightness: 0.82,
    wetGround: 0.45,
    jacarandaBloom: 0,
    foliageMode: 'winter',
    crowdExtra: 0,
    warmJoggersCount: 0,
    hasCastanhaVendors: true,
    decorStyle: 'janeiras-stars',
    eventTitle: 'Dia de Reis & Janeiras',
    eventTag: 'DIA DE REIS',
    eventNote: 'Cool 15C winter air with passing Atlantic showers, Epiphany gold stars over Chiado, and warm castanhas assadas.'
  },
  {
    month: 2,
    id: 'feb',
    name: 'February',
    shortName: 'Feb',
    ptName: 'Fevereiro',
    season: 'Winter',
    avgHighC: 16,
    avgLowC: 9,
    rainfallMm: 90,
    weatherId: 'carnaval-breeze',
    weatherLabel: 'Breezy & Mild Showers',
    rainIntensity: 0.3,
    cloudiness: 0.52,
    sunBrightness: 0.88,
    wetGround: 0.28,
    jacarandaBloom: 0,
    foliageMode: 'winter',
    crowdExtra: 2,
    warmJoggersCount: 0,
    hasCastanhaVendors: true,
    decorStyle: 'carnaval',
    eventTitle: 'Carnaval de Lisboa',
    eventTag: 'CARNAVAL',
    eventNote: 'Vibrant Carnival bunting garlands, fluttering confetti, costumed street revelers, and crisp 16C Atlantic breezes.'
  },
  {
    month: 3,
    id: 'mar',
    name: 'March',
    shortName: 'Mar',
    ptName: 'Marco',
    season: 'Spring',
    avgHighC: 19,
    avgLowC: 11,
    rainfallMm: 51,
    weatherId: 'early-spring',
    weatherLabel: 'Fresh Spring Sun',
    rainIntensity: 0.14,
    cloudiness: 0.36,
    sunBrightness: 0.96,
    wetGround: 0.1,
    jacarandaBloom: 0.15,
    foliageMode: 'spring',
    crowdExtra: 1,
    warmJoggersCount: 0,
    hasCastanhaVendors: false,
    decorStyle: 'marathon-banners',
    eventTitle: 'Meia Maratona de Lisboa',
    eventTag: 'MEIA MARATONA',
    eventNote: 'Fresh 19C spring sunshine and blue-and-gold Lisbon Half Marathon banners celebrating the Ponte 25 de Abril crossing.'
  },
  {
    month: 4,
    id: 'apr',
    name: 'April',
    shortName: 'Apr',
    ptName: 'Abril',
    season: 'Spring',
    avgHighC: 20,
    avgLowC: 12,
    rainfallMm: 65,
    weatherId: 'april-spring',
    weatherLabel: 'Spring Sun & Light Showers',
    rainIntensity: 0.18,
    cloudiness: 0.4,
    sunBrightness: 0.98,
    wetGround: 0.15,
    jacarandaBloom: 0.35,
    foliageMode: 'spring',
    crowdExtra: 3,
    warmJoggersCount: 0,
    hasCastanhaVendors: false,
    decorStyle: 'cravos-25-abril',
    eventTitle: '25 de Abril - Dia da Liberdade',
    eventTag: '25 DE ABRIL',
    eventNote: 'Carnation Revolution celebrations: red carnations (cravos vermelhos), Portuguese green-red banners, and drifting red petals across Chiado and Alfama.'
  },
  {
    month: 5,
    id: 'may',
    name: 'May',
    shortName: 'May',
    ptName: 'Maio',
    season: 'Spring',
    avgHighC: 23,
    avgLowC: 14,
    rainfallMm: 56,
    weatherId: 'sunny-spring',
    weatherLabel: 'Luminous Spring Sun',
    rainIntensity: 0,
    cloudiness: 0.22,
    sunBrightness: 1.05,
    wetGround: 0,
    jacarandaBloom: 1.0,
    foliageMode: 'bloom',
    crowdExtra: 0,
    warmJoggersCount: 2,
    hasCastanhaVendors: false,
    decorStyle: 'jacaranda-bloom',
    eventTitle: 'Floracao dos Jacarandas & Feira do Livro',
    eventTag: 'JACARANDAS',
    eventNote: 'Iconic 23C Lisbon spring when violet Jacaranda canopies carpet Bairro Alto, Chiado, and the Tagus promenade in purple blossoms.'
  },
  {
    month: 6,
    id: 'jun',
    name: 'June',
    shortName: 'Jun',
    ptName: 'Junho',
    season: 'Summer',
    avgHighC: 26,
    avgLowC: 17,
    rainfallMm: 17,
    weatherId: 'warm-festive',
    weatherLabel: 'Warm Sunny & Festive',
    rainIntensity: 0,
    cloudiness: 0.14,
    sunBrightness: 1.12,
    wetGround: 0,
    jacarandaBloom: 0.85,
    foliageMode: 'bloom',
    crowdExtra: 5,
    warmJoggersCount: 3,
    hasCastanhaVendors: false,
    decorStyle: 'santos-populares',
    eventTitle: 'Festas de Lisboa & Santo Antonio',
    eventTag: 'SANTOS POPULARES',
    eventNote: 'Peak Lisbon festival month: colorful overhead arraiais garlands, glowing lanterns, sweet basil manjericos, grilled sardines, and festive Alfama crowds.'
  },
  {
    month: 7,
    id: 'jul',
    name: 'July',
    shortName: 'Jul',
    ptName: 'Julho',
    season: 'Summer',
    avgHighC: 28,
    avgLowC: 18,
    rainfallMm: 6,
    weatherId: 'bright-summer',
    weatherLabel: 'Dazzling Summer Sun',
    rainIntensity: 0,
    cloudiness: 0.08,
    sunBrightness: 1.22,
    wetGround: 0,
    jacarandaBloom: 0.15,
    foliageMode: 'lush',
    crowdExtra: 6,
    warmJoggersCount: 3,
    hasCastanhaVendors: false,
    decorStyle: 'summer-sun',
    eventTitle: 'Verao de Lisboa & Atlantic Sun',
    eventTag: 'VERAO BRIGHT',
    eventNote: 'Dry 28C summer brilliance with 350 hours of clear cobalt sky, radiant Tagus sunlight, riverside joggers, terrace parasols, and bustling summer crowds.'
  },
  {
    month: 8,
    id: 'aug',
    name: 'August',
    shortName: 'Aug',
    ptName: 'Agosto',
    season: 'Summer',
    avgHighC: 29,
    avgLowC: 19,
    rainfallMm: 7,
    weatherId: 'hot-summer',
    weatherLabel: 'Hot Golden Summer',
    rainIntensity: 0,
    cloudiness: 0.1,
    sunBrightness: 1.2,
    wetGround: 0,
    jacarandaBloom: 0,
    foliageMode: 'lush',
    crowdExtra: 5,
    warmJoggersCount: 3,
    hasCastanhaVendors: false,
    decorStyle: 'summer-festival',
    eventTitle: 'Calor de Agosto & Jazz em Agosto',
    eventTag: 'JAZZ EM AGOSTO',
    eventNote: 'Lisbon warmest 29C dry summer glow with golden Mediterranean haze, riverside runners, lively waterfront terraces, and evening open-air jazz lanterns.'
  },
  {
    month: 9,
    id: 'sep',
    name: 'September',
    shortName: 'Sep',
    ptName: 'Setembro',
    season: 'Autumn',
    avgHighC: 27,
    avgLowC: 18,
    rainfallMm: 29,
    weatherId: 'late-summer',
    weatherLabel: 'Warm Golden Late Summer',
    rainIntensity: 0.08,
    cloudiness: 0.24,
    sunBrightness: 1.06,
    wetGround: 0.05,
    jacarandaBloom: 0,
    foliageMode: 'lush',
    crowdExtra: 3,
    warmJoggersCount: 3,
    hasCastanhaVendors: false,
    decorStyle: 'alfama-fado',
    eventTitle: 'Caixa Alfama Fado & Vindimas',
    eventTag: 'CAIXA ALFAMA',
    eventNote: 'Golden 27C late-summer warmth with deep burgundy-and-gold Fado festival pennants draped across Alfama and Chiado.'
  },
  {
    month: 10,
    id: 'oct',
    name: 'October',
    shortName: 'Oct',
    ptName: 'Outubro',
    season: 'Autumn',
    avgHighC: 23,
    avgLowC: 15,
    rainfallMm: 80,
    weatherId: 'autumn-showers',
    weatherLabel: 'Golden Autumn & Showers',
    rainIntensity: 0.42,
    cloudiness: 0.54,
    sunBrightness: 0.88,
    wetGround: 0.4,
    jacarandaBloom: 0,
    foliageMode: 'autumn',
    crowdExtra: 1,
    warmJoggersCount: 2,
    hasCastanhaVendors: true,
    decorStyle: 'autumn-leaves',
    eventTitle: 'Outono & Primeiras Castanhas',
    eventTag: 'OUTONO DOURADO',
    eventNote: 'Mild 23C amber autumn light with swirling golden leaves, occasional Atlantic rain showers, and the season first roasted chestnut carts.'
  },
  {
    month: 11,
    id: 'nov',
    name: 'November',
    shortName: 'Nov',
    ptName: 'Novembro',
    season: 'Autumn',
    avgHighC: 18,
    avgLowC: 12,
    rainfallMm: 107,
    weatherId: 'atlantic-rain',
    weatherLabel: 'Rainy Atlantic & Castanhas',
    rainIntensity: 0.92,
    cloudiness: 0.86,
    sunBrightness: 0.68,
    wetGround: 0.9,
    jacarandaBloom: 0,
    foliageMode: 'autumn',
    crowdExtra: 0,
    warmJoggersCount: 0,
    hasCastanhaVendors: true,
    decorStyle: 'november-rain',
    eventTitle: 'Sao Martinho & Atlantic Rain',
    eventTag: 'SAO MARTINHO',
    eventNote: 'Rainy 18C November skies (107mm rainfall) with glistening wet calcada, umbrellas, and smoking Castanhas Assadas chestnut roasters.'
  },
  {
    month: 12,
    id: 'dec',
    name: 'December',
    shortName: 'Dec',
    ptName: 'Dezembro',
    season: 'Winter',
    avgHighC: 15,
    avgLowC: 9,
    rainfallMm: 122,
    weatherId: 'festive-winter',
    weatherLabel: 'Crisp Winter & Light Rain',
    rainIntensity: 0.48,
    cloudiness: 0.72,
    sunBrightness: 0.74,
    wetGround: 0.55,
    jacarandaBloom: 0,
    foliageMode: 'winter',
    crowdExtra: 3,
    warmJoggersCount: 0,
    hasCastanhaVendors: true,
    decorStyle: 'christmas-lights',
    eventTitle: 'Luzes de Natal & Passagem de Ano',
    eventTag: 'NATAL EM LISBOA',
    eventNote: 'Iconic 15C December holiday atmosphere: golden Christmas light arches across streets, glowing stars, a Camoes Christmas tree, chestnut vendors, and winter rain.'
  }
];

export function getMonthInfo(monthNumber = DEFAULT_MONTH) {
  const n = Math.floor(Number(monthNumber));
  return LISBOA_MONTHS.find((m) => m.month === n) || LISBOA_MONTHS[DEFAULT_MONTH - 1];
}

