# Media & Audio Sources Attribution

This document cites the original source locations, historical metadata, and public-domain rights status for all external audio files bundled under `assets/audio/` in this repository.

## Public Domain Portuguese Fado Recordings (`assets/audio/`)

All three historical Portuguese Fado recordings below are digitized 78 rpm discs preserved by the **Library of Congress Packard Campus for Audio Visual Conservation (National Jukebox)** and hosted on the **Internet Archive** under **Public Domain Mark 1.0** (`https://creativecommons.org/publicdomain/mark/1.0/`). Because each sound recording was published between 1916 and 1922 (over 100 years old), it is in the public domain with no copyright restrictions.

| Local File | Title | Performers / Credits | Recording Date | Rights Status | Source Pages |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `assets/audio/fado-sentimental-1922.mp3` | *Fado sentimental* | Eugenio Cibelli, Salgado do Carmo | 1922-04-24 | Public Domain Mark 1.0 (`https://creativecommons.org/publicdomain/mark/1.0/`) | Item: `https://archive.org/details/loc-jukebox-61784-fado-sentimental`<br>Direct file: `https://archive.org/download/loc-jukebox-61784-fado-sentimental/jukebox-61784_fado-sentimental.mp3` |
| `assets/audio/fado-1919.mp3` | *Fado* | Jose Coelho da Cunha | 1919-08-08 | Public Domain Mark 1.0 (`https://creativecommons.org/publicdomain/mark/1.0/`) | Item: `https://archive.org/details/loc-jukebox-33787-fado`<br>Direct file: `https://archive.org/download/loc-jukebox-33787-fado/jukebox-33787_fado.mp3` |
| `assets/audio/fado-hilario-1916.mp3` | *Fado do hylario* | Manuel Carvalho, Edward T. King, King's Orchestra | 1916-10-31 | Public Domain Mark 1.0 (`https://creativecommons.org/publicdomain/mark/1.0/`) | Item: `https://archive.org/details/loc-jukebox-20280-fado-do-hylario`<br>Direct file: `https://archive.org/download/loc-jukebox-20280-fado-do-hylario/jukebox-20280_fado-do-hylario.mp3` |

## Supermarket Logos & Store Photographs (`assets/supermarkets/`)

Bundled visual branding and storefront photographs for Lisbon's three major supermarket chains (**Pingo Doce**, **Continente**, and **Minipreco**) retrieved from **Wikimedia Commons**:

| Local File | Subject | Rights Status | Source Page |
| :--- | :--- | :--- | :--- |
| `assets/supermarkets/pingo-doce-logo.png` | Pingo Doce official logo | Wikimedia Commons (attribution per source page) | `https://commons.wikimedia.org/wiki/File:Pingo_Doce_logo.png` |
| `assets/supermarkets/continente-logo.png` | Continente official logo | Wikimedia Commons (attribution per source page) | `https://commons.wikimedia.org/wiki/File:Logo_Continente.svg` |
| `assets/supermarkets/minipreco-logo.png` | Minipreco official logo | Wikimedia Commons (attribution per source page) | `https://commons.wikimedia.org/wiki/File:Logo_Minipre%C3%A7o.svg` |
| `assets/supermarkets/pingo-doce-store.jpg` | Pingo Doce Comida Fresca inside Royal Cine, Largo da Graca, Lisbon | Wikimedia Commons (attribution per source page) | `https://commons.wikimedia.org/wiki/File:Old_cinema_architecture_inside_Royal_Cine_now_converted_to_food_market_on_Largo_da_Gra%C3%A7a_in_Lisbon,_Portugal_(55139032178).jpg` |
| `assets/supermarkets/continente-store.jpg` | Continente Bom Dia storefront, Portugal | Wikimedia Commons (attribution per source page) | `https://commons.wikimedia.org/wiki/File:Continente_Bom_Dia_Canidelo.jpg` |
| `assets/supermarkets/minipreco-store.jpg` | Minipreco Family entrance, Mercado de Santos, Lisbon | Wikimedia Commons (attribution per source page) | `https://commons.wikimedia.org/wiki/File:Minipre%C3%A7o_supermarket,_Lisbon,_Portugal.jpg` |

## Procedural Assets

- All other environmental soundscapes (bakery wood-fired oven crackle, charcoal sardine grill sizzle, espresso steam and porcelain clinks, underground Metro train rumble, Transtejo ferry engine and horn, Se de Lisboa pipe organ, Portuguese folk guitar, and Tagus river waves) are generated procedurally in real time using the browser Web Audio API in `src/audio.js`.
- All visual scenes and `assets/screenshot.png` are procedurally rendered in HTML5 2D Canvas by `src/renderer.js`.
