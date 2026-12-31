# memories: Cidade de Lisboa (Full-City Walking & Public Transit RPG)

**memories: Cidade de Lisboa** is a zero-dependency HTML5 Canvas 3D and 2.5D RPG spanning the entire city of Lisbon, Portugal on a **true 1-to-1 OpenStreetMap street network** (zero teleportation portals). Built on **8,885 bundled real OpenStreetMap Lisbon roads** (`src/data/osmRoads.js`) projected through an exact isotropic Web Mercator GPS coordinate system (`2.0 world units = 1.0 real meter`, anchored at Baixa-Chiado `38.7107, -9.1400`), the world maps directly onto real Lisbon streets and the curved north bank of the Tagus River. Explore all **50 official Metropolitano de Lisboa stations** across **4 lines** (*Linha Azul*, *Linha Amarela*, *Linha Verde*, and *Linha Vermelha*) with live train arrival/boarding cycles and underground transfers, **9 Carris bus and tram routes** (44 stops), **2 historic Carris cable funiculars** (*Elevador da Bica (1892)* and *Elevador da Gloria (1885)*), **Elevador de Santa Justa (1902)**, **3 boardable aerial cable car lines** (*Telecabine Lisboa — Parque das Nacoes*, *Telecabine Passeio das Tagides*, and *Teleferico do Jardim Zoologico (1994)*), **Transtejo Tagus ferries** (Cais do Sodre to Cacilhas, Seixal, and Montijo), **183 enterable venues and landmarks** (16 historic core venues across Bairro Alto, Chiado, and Alfama plus 167 Greater Lisboa landmark and supermarket interiors), dense city-wide non-enterable Lisbon residential blocks aligned along real OSM streets across 5 architectural eras, smooth Seven-Hills terrain elevation with walkable stone staircases (including the hilltop climb from Martim Moniz up to *Castelo de Sao Jorge*), miradouro compass signposts, A* pathfinding over real OSM road intersections, and a **live interactive OpenStreetMap** navigator with a directional heading cone and three travel modes (Walk there, Public transport, and Jump / teleport).

## Screenshots

### Live 3D Street View & Interactive OpenStreetMap Navigator
![Live 3D Street View in Chiado and Interactive OpenStreetMap of Lisboa](./docs/screenshots/lisboa_live_osm_ui.png)

### Distinct Tagus Estuary Horizons: Ponte Vasco da Gama (Oriente) vs. Ponte 25 de Abril (Western Lisbon)
| Parque das Nacoes / Oriente (Ponte Vasco da Gama) | Western & Central Waterfront (Ponte 25 de Abril & Cristo Rei) |
| :---: | :---: |
| ![Oriente Ponte Vasco da Gama 3D](./docs/screenshots/oriente_vasco_da_gama_3d.png) | ![Belem Ponte 25 de Abril 3D](./docs/screenshots/belem_25_de_abril_3d.png) |

### Enterable Landmarks, Suburban Metro Corridors & Expo 98 Waterfront
| Aeroporto Humberto Delgado Terminal 1 Interior | Praca Francisco Sa Carneiro & Metro Areeiro | Parque das Nacoes: Gil, Water Volcanoes & Expo 98 |
| :---: | :---: | :---: |
| ![Aeroporto Terminal 1 Interior 3D](./docs/screenshots/aeroporto_terminal1_interior_3d.png) | ![Praca Francisco Sa Carneiro and Metro Areeiro 3D](./docs/screenshots/roma_areeiro_boulevard_3d.png) | ![Parque das Nacoes Gil Water Volcanoes Expo 98 3D](./docs/screenshots/parque_nacoes_expo98_3d.png) |

### Aerial Cable Cars (View From Above) & Live Metropolitano de Lisboa
| Telecabine Lisboa Aerial View (Parque das Nacoes) | Teleferico do Jardim Zoologico Aerial View (Sete Rios) | Metropolitano de Lisboa Platform & ML99/ML20 Train |
| :---: | :---: | :---: |
| ![Telecabine Lisboa Aerial 3D](./docs/screenshots/telecabine_lisboa_aerial_3d.png) | ![Teleferico do Jardim Zoologico Aerial 3D](./docs/screenshots/zoo_teleferico_aerial_3d.png) | ![Metropolitano de Lisboa Platform ML99 ML20 3D](./docs/screenshots/metro_lisboa_platform_3d.png) |

## Features

- **True 1-to-1 OpenStreetMap Street Network (`src/data/osmRoads.js`, `src/data/lisboaProjection.js`, `src/data/applyOsmLayout.js`)**: All 8,885 real bundled Lisbon roads (including diagonal *Avenida da Liberdade*, *Rua Garrett*, *Avenida Almirante Reis*, *Avenida da Republica*, and *Alameda dos Oceanos*) and the curved Tagus River coastline render in both **3D Street View** and **2D Overhead View (`[V]`)**, with exact bijective `latLonToWorld` / `worldToLatLon` mapping (`<= 0.00001` deg round-trip accuracy), real OSM street names in the 3D HUD, A* road-intersection walking routing (`src/app/pathfinding.js`), and a live directional heading cone on the interactive OpenStreetMap insert (`src/app/osmMap.js`).
- **Full 3D Street View, 3D Interiors, 3D Metro, 3D Tagus Ferries & Aerial 3D Cable Car Views (`[V]` Toggle)**: Explore all of Lisboa from an immersive eye-level 3D perspective: outdoor cobblestone streets with multi-story *azulejo* facades, Juliet balconies, pitched terracotta roofs, and *Se de Lisboa* twin towers; custom 3D interiors across all **183 enterable venues and landmarks** (with brick bread ovens, glass pastry vitrines, espresso machines, bookshelves, stained-glass rose windows, aquariums, malls, university halls, station concourses, and uniformed staff behind counters); 3D underground Metro escalators, vaulted platforms, arriving trainsets, and tunnel rides; 3D ferry piers, Tagus bow-deck crossings, and walkable south-bank towns (Cacilhas, Seixal, Montijo); and elevated panoramic **aerial 3D cable car views** from inside gliding gondolas. Press `[V]` anytime to switch cleanly to the 2D overhead plan.
- **Boardable Aerial Cable Cars (View From Above)**:
  - **Telecabine Lisboa (Parque das Nacoes)** (`4.50 EUR`): Glass gondola soaring above *Pavilhao do Conhecimento*, *Oceanario de Lisboa*, *Pavilhao de Portugal*, *Centro Comercial Vasco da Gama*, *MEO Arena*, and *Torre Vasco da Gama*.
  - **Telecabine Passeio das Tagides (Tagus Riverfront)** (`4.50 EUR`): Waterfront gondola line gliding along the eastern Tagus boardwalk pier.
  - **Teleferico do Jardim Zoologico (1994)** (`3.50 EUR`): Colorful open-air Sete Rios baskets gliding high above the giraffes, African elephants, and pink flamingo lagoon.
  - Walk up to any boarding pavilion or click a station or passing gondola in 3D or 2D, press `[E]` (or click **Board Cable Car [E]**) to ride with a slender glass cabin frame, gentle wind sway, downward-tilted 360-degree camera, extended view distance, and live altitude/progress HUD, and press `[E]` or `Esc` anytime to step off at the nearest valid station platform.
- **Authentic Lisboa Landmarks, Districts & Smooth Terrain**: Continuous street-level map with smooth cubic elevation transitions (eliminating abrupt terrain cliffs) linking **Bairro Alto**, **Chiado** (*Praca Luis de Camoes*, *Livraria Bertrand 1732*, *Cafe A Brasileira* with Fernando Pessoa's terrace statue), **Alfama** (*Se de Lisboa 1147*, *Portas do Sol*), the hilltop climb from Martim Moniz up to **Castelo de Sao Jorge**, **Parque das Nacoes / Expo 98** (solid *Gil* mascot, *Water Volcanoes*, *As Tagides* fountain, *Iberian Lynx*, *Torres Sao Gabriel & Sao Rafael* twin sail towers, curved golden-ochre tensile shade sails, turquoise waterfront pier kiosk, *Oceanario de Lisboa* with Indo-Pacific coral reef and Japanese spider crab, *Casino Lisboa*, *Gare do Oriente*, and *Torre Vasco da Gama*), **Avenida Almirante Reis** (*Martim Moniz*, *Intendente*, *Anjos / Cervejaria Ramiro*, *Arroios*, *Alameda / IST & Fonte Luminosa*, *Areeiro*), **Avenida da Republica** (*Picoas*, *Saldanha*, *Campo Pequeno*, *Entre Campos*, and *Campo Grande / Estadio Jose Alvalade*), **Sete Rios Jardim Zoologico**, **Marques de Pombal & Parque Eduardo VII** (*Estufa Fria*), **Rossio**, **Belem** (*Mosteiro dos Jeronimos*, *Museu de Marinha* with *Galeotas Reais* and *Santa Cruz* seaplane, *Padrao dos Descobrimentos* & *Rosa dos Ventos*, *Fabrica dos Pasteis de Belem (1837)*, *Pavilhao Sala Thai*, *CCB*, *Planetario de Marinha*, and *Museu Nacional dos Coches*), and **Aeroporto Humberto Delgado (LIS)**. Includes true 3D perspective scaling on outdoor sculptures and solid collision around plazas, mascots, pavilions, and fountains.
- **Live Surface Transit, Realistic Metro Arrivals, Historic Funiculars & Tagus Ferries**:
  - **Distinct Vintage Trams vs. Modern Carris Buses (`src/engine/vehiclePhysics.js`)**: Historic 1930s *Remodelado* wooden streetcars (`28E`, `15E`, `24E`) feature clerestory monitor roofs, rail bogies, cowcatchers, and pantographs, while modern low-floor yellow-and-charcoal Carris coaches (`737/758`, `736`, `728`, `746`, `706`, `744`) feature sleek full-width windshields and right-hand lane discipline. Vehicles use oriented bounding-box (OBB) collision checks, intersection courtesy yielding, and pedestrian braking so buses, trams, and travelers pass cleanly without overlapping or getting stuck.
  - **Onboard Stop Bell & Portuguese Announcements**: Pressing `[E]` while riding inside a bus or tram rings the STOP bell and triggers a spoken European Portuguese `"Proxima Paragem: <Next Stop>"` announcement.
  - **Metropolitano de Lisboa (All 50 Stations, 4 Lines)**: Realistic platform cycle (`waiting -> arriving -> boarding -> departing`) with 3-car articulated stainless-steel ML99/ML20 trainsets, pleated gangways, royal-blue stripes, animated red sliding double doors opening to lit vestibules, approaching tunnel headlight glow, waiting commuters, and live *Proximo Comboio* LED countdowns. Supports single-line boarding and free underground *Correspondencia* transfers across *Linha Azul*, *Linha Amarela*, *Linha Verde*, and *Linha Vermelha*.
  - **Historic Cable Funiculars & Elevador de Santa Justa (1902)**: Board **Elevador da Bica (1892)** and **Elevador da Gloria (1885)** (`2.10 EUR`) from either lower or upper stations with counterbalancing yellow hillside cars, plus the enterable **Elevador de Santa Justa** tower lift with its 45m Lisbon panorama.
  - **Cais do Sodre Ferry Terminal (`Transtejo`) & South-Bank Towns**: Connects to **Cacilhas (Almada)** (`1.55 EUR`), **Seixal Bay** (`2.65 EUR`), and **Montijo** (`3.00 EUR`) with animated bow-deck river crossings and walkable south-bank waterfront promenades.
- **Native European Portuguese (`pt-PT`) Spoken Audio & Realistic Dining**:
  - All conversations with shopkeepers, waiters, bartenders, and street vendors are spoken in native European Portuguese (`pt-PT`) backed by **750 bundled neural `pt-PT` audio clips** under `assets/audio/pt/` (zero canvas text speech bubbles, working identically when hosted statically on GitHub Pages).
  - Realistic dining flow: food and drinks appear on your table only after the spoken order conversation completes, rendered with dish- and glass-specific 3D geometry across all cafes, bakeries, taverns, and restaurants.
- **12-Month Lisbon Calendar, Weather & Seasonal Events**:
  - Dynamic lighting, temperature, rainfall, and street decorations across all 12 months, including **May and June Jacaranda blossom petal drift** along *Avenida da Liberdade* and *Parque Eduardo VII*, autumn roasted *Castanhas Assadas* street carts, winter holiday lights, and the **Bairro Alto Evening Party** around *Bar da Noite*.
- **All 16 Historic Core Venues + 167 Greater Lisboa Landmarks & Supermarkets (183 Enterable Total) & Residential Infill**:
  - **Bairro Alto (7)**: *Quiosque de Sao Pedro*, *Pensao Residencial do Alto*, *Tasca do Fado*, *Casa da Rosa - Padaria*, *Palacete do Loreto*, *Vinil & Gravuras do Alto*, *Bar da Noite*.
  - **Chiado (5)**: *Livraria Bertrand (1732)*, *Galeria Pombalina*, *Cafe A Brasileira*, *Arcadas do Chiado*, *Atelier de Cortica & Luvas*.
  - **Alfama (4)**: *Se de Lisboa (1147 Cathedral)*, *Oficina de Azulejos*, *Taberna da Sardinha*, *Mercearia & Conservas de Alfama*.
  - **Greater Lisboa Landmarks (158)**: Enterable interiors spanning *Mosteiro dos Jeronimos*, *Museu de Marinha*, *Fabrica dos Pasteis de Belem (1837)*, *CCB*, *Planetario de Marinha*, *Museu Nacional dos Coches*, *MAAT*, *Central Tejo*, *LX Factory*, *Museu Nacional de Arte Antiga*, *Palacio Nacional da Ajuda*, *Basilica da Estrela*, *Palacio de Sao Bento (Assembleia da Republica)*, *Torres das Amoreiras*, *Mercado de Campo de Ourique*, *Parque Florestal de Monsanto*, *Estacao do Rossio (1890)*, *Teatro Nacional D. Maria II*, *Coliseu dos Recreios*, *Mesquita Central de Lisboa*, *El Corte Ingles*, *ISCTE-IUL*, *Universidade Catolica*, *Panteao Nacional*, *Museu Nacional do Azulejo*, *Convento da Graca*, *Fabrica Braco de Prata*, *FIL*, *Oceanario de Lisboa*, *Jardim Zoologico de Lisboa*, *Castelo de Sao Jorge*, *Instituto Superior Tecnico*, *Centro Comercial Vasco da Gama*, *Colombo*, *Atrium Saldanha*, *Gare do Oriente*, *MEO Arena*, *Campo Pequeno*, and *Aeroporto Humberto Delgado Terminal 1*.
  - **Portuguese Supermarkets (9 Enterable Stores with Real Logos & Photos)**: 3 **Pingo Doce**, 3 **Continente / Continente Bom Dia**, and 3 **Minipreco** branches featuring bundled Wikimedia Commons logos and Lisbon/Portugal storefront photographs (attributed in [assets/SOURCES.md](./assets/SOURCES.md)), stocked grocery aisles, chilled drinks coolers, checkout lanes, and Portuguese grocery items.
  - **City-Wide Dense Residential & Commercial Infill (`src/data/applyOsmLayout.js`, `src/data/residential.js`)**: Over **3,200** solid, non-overlapping Lisbon apartment and mixed-use commercial blocks packed along real OpenStreetMap streets (especially dense around all 50 Metro neighborhoods including *Telheiras*, *Lumiar*, *Benfica*, *Alvalade*, *Olivais*, *Chiado*, *Alfama*, *Belém*, and *Parque das Nações*) across 5 era-authentic styles (*Pombaline Azulejo*, *Avenidas Novas*, *Alvalade Modernist*, *Olivais Suburban*, and *Expo '98 Contemporary*), with **60% mixed-use ground-floor Portuguese shops** (*Pastelaria*, *Padaria*, *Cafetaria*, *Restaurante*, *Tasca*, *Farmacia*, *Mercearia*, *Talho*, *Papelaria*, *Florista*, and more), striped awnings, pale Lioz stone window surrounds, and wrought-iron balconies, plus **4,000 roadside trees** (including blooming Jacarandas), **3,200 cast-iron streetlamps**, **2,200 sidewalk props** (*esplanadas*, green Lisbon *quiosques*, and parked European cars/táxis), and dynamic local neighborhood walkers and calm cruising Lisbon black-and-green/cream táxis everywhere you go.
- **LAN Multiplayer, Shared Global Sky Clock & 6 Distinct Outfits**:
  - Run `npm start` on one computer and share the displayed network address (such as `http://192.168.x.x:3000`) with another computer on the same Wi-Fi or LAN.
  - Players explore independently across all of Lisboa, see each other live in 3D streets, shared interiors, Metro platforms, and ferry piers, appear on the radar mini-map, and can wave with `[G]`.
  - The central server maintains an authoritative **Global Lisboa Clock** (`[SYNC]`), synchronized public transit (trams, buses, Metro door chimes, Transtejo foghorns), miradouro street-musician performances, shared `"Saude!"` toasts, *Se de Lisboa* hourly chimes, shared Lisboa Postcard snapshots (`[P]`), and synchronized Fado track selection.
  - Auto-assigns distinct traveler styles from 6 Lisboa outfits (*Chiado Trench & Scarf*, *Alfama Sundress & Sun Hat*, *Tagus Sailor Knit & Beret*, *Bairro Alto Woven Poncho*, *Azulejo Overalls & Flat Cap*, and *Linen Blazer & Fedora*).
- **Atmospheric Lisboa Soundscapes & Cultural Music (Web Audio API)**:
  - Distinct acoustic profiles for bakeries (wood-fired brick ovens), Fado taverns and vinyl shops (rotating Public Domain 1916-1922 Portuguese Fado recordings cited in [assets/SOURCES.md](./assets/SOURCES.md) with procedural fallback), Alfama charcoal sardine grills, historic espresso cafes, underground Metro vaults and arriving ML99/ML20 trains, *Se de Lisboa* pipe organ, streetcar bells, Tagus riverfront waves, and aerial cable car breeze (toggle anytime with `Sound: ON / OFF` or `[M]`).
- **Resource Loop, 27 Collectible Memories & Game Over Scorecard**:
  - Manage **Wallet (EUR)**, **Energy**, and **Fullness** from Morning through Afternoon, Golden Hour, and Lantern Evening, with proportional fatigue slowdown when Energy or Fullness runs low (`<= 20` triggers an exhausted crawl until you eat or rest).
  - Capture **27 Memories** and unlock contextual **European Portuguese phrases** with phonetic pronunciation guides.
  - When your **Wallet** reaches `0.00 EUR`, a **Game Over & Final Lisboa Memories Scorecard** popup summarizes your score, rank, venues visited, dishes tasted, keepsakes, transit rides, postcards, LAN companion comparison, and full checklist of all 27 Memories (also exportable as `.txt` or clipboard copy).

## Project Structure

- `server.js`: Zero-dependency Node.js HTTP and Server-Sent Events (SSE) LAN multiplayer server binding to `0.0.0.0`, sharing the authoritative clock, transit state, and live peer positions.
- `index.html` & `styles.css`: Main RPG viewport shell, HUD metrics, LAN Multiplayer & Cloth Style panel, interactive OpenStreetMap drawer, and responsive Lisboa styling.
- `.nojekyll`: Ensures static GitHub Pages deployments serve all assets cleanly.
- `src/data.js` & `src/data/`: Modular Lisboa datasets (`osmRoads.js`, `lisboaProjection.js`, `applyOsmLayout.js`, `world.js`, `residential.js`, `transit.js`, `metro.js`, `ferryAndLifts.js`, `districts.js`, `landmarks.js`, `walkingNetwork.js`, `venues.js`, `charactersAndCalendar.js`) anchored to true WGS84 GPS coordinates.
- `src/engine.js` & `src/engine/`: Headless simulation engine (`constants.js`, `vehiclePhysics.js`, `movement.js`, `transitModes.js`, `interactions.js`, `multiplayerSync.js`) handling movement, zero-collision OBB vehicle physics, Metro arrival cycles, funiculars, boardable aerial cable cars, ferries, resource loops, and LAN sync.
- `src/streetview3d.js`, `src/scenes3d.js`, `src/renderer.js` & `src/render/`: Modular 3D and 2D HTML5 Canvas renderers covering sloped terrain street view (`street3d/`), interiors/Metro/ferries (`scenes3d/`), and overhead 2D cartography (`2d/`).
- `src/audio.js` & `src/audio/`: Web Audio API procedural soundscape engine, Fado playback, and bundled European Portuguese (`pt-PT`) speech playback (`assets/audio/pt/`).
- `src/app.js`, `src/app/`, `src/multiplayer.js` & `src/shared/`: Browser controller, OpenStreetMap navigation (`osmMap.js`, `pathfinding.js`), LAN SSE client with automatic solo fallback, and shared geometry helpers.
- `tests/engine.test.js`, `tests/multiplayer.test.js` & `tests/world.test.js`: Automated unit, integration, LAN multi-client SSE, collision-safety, cable car, Metro, renderer, spatial-connectivity, and compliance test suites using `node --test`.

## Running Locally (LAN Multiplayer)

Requires Node.js 20+. Start the built-in LAN multiplayer server:

```bash
npm start
```

Open `http://localhost:3000` on the host computer, and open the printed **Network** address (for example `http://192.168.1.42:3000`) on another computer in the same Wi-Fi or local network. You can also choose a custom port via `PORT=8080 npm start`.

For static single-player hosting (such as GitHub Pages or `python -m http.server 8000`), the app gracefully runs in Solo Mode while retaining full cloth-style customization and bundled `pt-PT` audio.

## Running Tests

Requires Node.js 20+. Runs all 3 test suites (`tests/engine.test.js`, `tests/multiplayer.test.js`, and `tests/world.test.js` — 38 automated tests including dense living-neighborhood checks, 1-to-1 OpenStreetMap street fidelity, supermarkets, urban infill, geographic integrity, spatial reachability, and compliance checks):

```bash
npm test
```

or run an individual suite directly:

```bash
node --test --import ./tests/seed.js tests/engine.test.js
```
