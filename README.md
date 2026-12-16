# Hyderabad Cafe Finder

An interactive map of cafes in Hyderabad. Each cafe is a pin on the map. Click a pin to see its details, search by name, filter by area or speciality, or find cafes near you.

Built with plain HTML, CSS and JavaScript. There is no build step, no framework and no API key.

## Features

- Map of Hyderabad with a pin for every cafe found in OpenStreetMap
- Click a pin to see the cafe's name, area, opening hours, phone number, website and specialities (when available)
- Search cafes by name
- Filter by area (Banjara Hills, Jubilee Hills, Madhapur and more) or by speciality
- "Near me" button that centres the map on your location and shows how far each cafe is
- "Get directions" link that opens the route in Google Maps
- Works on phones and desktops

## Project structure

```
index.html   Page structure: header, controls, map, details panel, footer
style.css    All styling, plus the font loading. Colours are variables at the top
script.js    Map setup, loading cafe data, filters, and the details panel
fonts/       Self-hosted Fraunces and DM Sans fonts, with their licences
```

## Run it locally

The site must be served over `http://localhost`, not opened by double-clicking `index.html`. Map tiles and the location feature do not work from `file://` pages.

1. Open a terminal in the project folder.
2. Run `python -m http.server 8000` (on Windows, `py -m http.server 8000` also works).
3. Visit `http://localhost:8000` in your browser.

Alternatively, use the "Live Server" extension in VS Code.

## Deploy on GitHub Pages

1. Put all the files, including the `fonts` folder, in the top level of a **public** repository.
2. Go to **Settings → Pages**.
3. Choose "Deploy from a branch", select `main` and `/ (root)`, then save.
4. After a minute or two, your site is live at `https://<your-username>.github.io/<repo-name>/`.

GitHub Pages is free for public repositories.

## How it works

1. On load, `script.js` asks the [Overpass API](https://overpass-api.de/) for every OpenStreetMap node tagged `amenity=cafe` inside a box around Hyderabad. It tries three Overpass servers in turn, and saves a successful result in the browser for 24 hours.
2. Each cafe is labelled with its nearest neighbourhood from the `AREAS` list in `script.js`.
3. [Leaflet](https://leafletjs.com/) draws the map and the pins.
4. Specialities come from each cafe's OpenStreetMap `cuisine` tag, so cafes without that tag show "No specialities listed yet".

## Customising

- **Colours:** edit the variables in `:root` at the top of `style.css`.
- **Areas:** add or change neighbourhoods and their coordinates in the `AREAS` object in `script.js`.
- **Map region:** change the `BBOX` value in `script.js` (south, west, north, east).

## Known limitations

- Cafes are only included if OpenStreetMap has them tagged as a single point. Cafes drawn as building outlines are missed.
- Opening hours, phone numbers and specialities depend on what OpenStreetMap contributors have added, so many cafes have gaps.
- Area names are approximate, because each cafe is matched to its nearest neighbourhood centre.
- The free Overpass servers are sometimes busy, so the first load can occasionally fail. Refreshing after a minute usually fixes it.

## Credits and licences

- Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under the Open Database Licence.
- Map tiles from OpenStreetMap's tile servers. Please follow the [tile usage policy](https://operations.osmfoundation.org/policies/tiles/) if traffic grows.
- Map library: [Leaflet](https://leafletjs.com/) (BSD 2-Clause).
- Fonts: [Fraunces](https://github.com/undercasetype/Fraunces) and [DM Sans](https://github.com/googlefonts/dm-fonts), both under the SIL Open Font License. Licence files are in the `fonts` folder.
- Directions open in Google Maps when a visitor clicks the link.
