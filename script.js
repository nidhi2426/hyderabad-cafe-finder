/* ============================================================
   1. CONFIGURATION: values we use throughout the file
   ============================================================ */
const HYDERABAD = [17.385, 78.4867];               // [latitude, longitude]
const BBOX = "17.2,78.2,17.6,78.7";                // south,west,north,east box we ask OSM about
// Free Overpass servers. If one is busy we try the next.
const OVERPASS_SERVERS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];
const CACHE_KEY = "hyd-cafes-v1", CACHE_HOURS = 24;

// Neighbourhood centres. We label each cafe with its NEAREST one.
const AREAS = {
  "Banjara Hills": [17.4126, 78.4482], "Jubilee Hills": [17.4326, 78.4071],
  "Madhapur": [17.4435, 78.3772],      "Gachibowli": [17.4401, 78.3489],
  "Kondapur": [17.4693, 78.3568],      "Secunderabad": [17.4399, 78.4983],
  "Begumpet": [17.4440, 78.4676],      "Kukatpally": [17.4849, 78.4138],
  "Old City": [17.3616, 78.4747],      "Punjagutta": [17.4239, 78.4573],
};
/* ============================================================
   2. STATE: the data that changes while the site runs
   ============================================================ */
let cafes = [];        // every cafe we loaded
let userLocation = null;
const filters = { text: "", area: "", speciality: "" };

/* ============================================================
   3. MAP SETUP
   ============================================================ */
const map = L.map("map").setView(HYDERABAD, 12);   // centre + zoom level
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: "© OpenStreetMap contributors",     // required by OSM's licence
}).addTo(map);
const pins = L.layerGroup().addTo(map);            // a box we can empty and refill

/* ============================================================
   4. LOADING DATA from OpenStreetMap (Overpass API)
   ============================================================ */
async function fetchElements() {
  // Best case: a saved cafes.json sits next to this page (made by update_cafes.py). Instant, no servers.
  try {
    const res = await fetch("cafes.json");
    if (res.ok) return (await res.json()).elements;
  } catch (e) { /* no file, fall back to Overpass below */ }

  // Saved copy from an earlier visit? Use it, so we don't hammer the free servers.
  try {
    const saved = JSON.parse(localStorage.getItem(CACHE_KEY));
    if (saved && Date.now() - saved.time < CACHE_HOURS * 3600 * 1000) return saved.elements;
  } catch (e) { /* no cache, carry on */ }

  // Overpass has its own query language: "find nodes tagged amenity=cafe inside the box".
  const query = `[out:json][timeout:25];node["amenity"="cafe"](${BBOX});out;`;
  let lastError = "";
  for (const url of OVERPASS_SERVERS) {            // try each server until one works
    try {
      setStatus("Loading cafes…");
      const res = await fetch(url, { method: "POST", body: "data=" + encodeURIComponent(query) });
      if (!res.ok) throw new Error("status " + res.status);
      const elements = (await res.json()).elements;
      localStorage.setItem(CACHE_KEY, JSON.stringify({ time: Date.now(), elements }));
      return elements;
    } catch (err) { lastError = err.message; console.warn(url, "failed:", err.message); }
  }
  throw new Error("all servers failed, last error: " + lastError);
}

async function loadCafes() {
  try {
    const elements = await fetchElements();
    cafes = elements.filter(e => e.tags && e.tags.name).map(toCafe);
    buildFilterOptions();
    render();
  } catch (err) {
    setStatus("Couldn't load cafes (" + err.message + "). Make sure you opened the site via localhost, then refresh.");
  }
}

// Turn a raw OSM element into a tidy object our code prefers.
function toCafe(el) {
  const t = el.tags;
  const cuisines = (t.cuisine || "").split(";").map(s => s.trim().replace(/_/g, " ")).filter(Boolean);
  return {
    id: el.id, name: t.name, lat: el.lat, lng: el.lon,
    area: nearestArea(el.lat, el.lon),
    hours: t.opening_hours, phone: t.phone || t["contact:phone"],
    website: t.website || t["contact:website"],
    specialities: cuisines,                         // from the cafe's OpenStreetMap "cuisine" tag
  };
}

/* ============================================================
   5. HELPER FUNCTIONS
   ============================================================ */
// Distance in km between two lat/lng points (haversine formula).
function distanceKm(a, b) {
  const rad = d => d * Math.PI / 180, R = 6371;
  const dLat = rad(b[0] - a[0]), dLng = rad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
function nearestArea(lat, lng) {
  return Object.entries(AREAS).reduce((best, [name, pos]) => {
    const d = distanceKm([lat, lng], pos);
    return d < best.d ? { name, d } : best;
  }, { name: "Other", d: Infinity }).name;
}
// Names come from the internet, so never paste them into HTML raw.
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const setStatus = msg => document.getElementById("status").textContent = msg;

/* ============================================================
   6. FILTERS and RENDERING PINS
   ============================================================ */
function buildFilterOptions() {
  const fill = (id, values) => {
    const sel = document.getElementById(id);
    [...new Set(values)].sort().forEach(v => sel.add(new Option(v, v)));
  };
  fill("area", cafes.map(c => c.area));
  fill("speciality", cafes.flatMap(c => c.specialities));
}

function matches(c) {
  return c.name.toLowerCase().includes(filters.text.toLowerCase())
    && (!filters.area || c.area === filters.area)
    && (!filters.speciality || c.specialities.includes(filters.speciality));
}

function render() {
  pins.clearLayers();
  const shown = cafes.filter(matches);
  shown.forEach(c => {
    L.circleMarker([c.lat, c.lng], { radius: 7, color: "#2a1b14", weight: 2, fillColor: "#c47a2c", fillOpacity: .9 })
      .on("click", () => showDetails(c))          // run showDetails when this pin is clicked
      .bindTooltip(c.name)                        // name appears on hover
      .addTo(pins);
  });
  setStatus(`${shown.length} of ${cafes.length} cafes shown`);
}

/* ============================================================
   7. DETAILS PANEL
   ============================================================ */
function showDetails(c) {
  const dist = userLocation ? ` · ${distanceKm(userLocation, [c.lat, c.lng]).toFixed(1)} km away` : "";
  const dir = `https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lng}`;
  const chips = c.specialities.length
    ? `<ul class="chips">${c.specialities.map(s => `<li>${esc(s)}</li>`).join("")}</ul>`
    : `<p class="note">No specialities listed yet.</p>`;
  document.getElementById("details").innerHTML = `
    <h2>${esc(c.name)}</h2>
    <p class="meta">${esc(c.area)}${dist}</p>
    ${c.hours ? `<p><strong>Hours:</strong> ${esc(c.hours)}</p>` : ""}
    ${c.phone ? `<p><strong>Phone:</strong> ${esc(c.phone)}</p>` : ""}
    ${chips}
    <p><a href="${dir}" target="_blank" rel="noopener">Get directions</a>
    ${c.website && /^https?:\/\//.test(c.website) ? ` · <a href="${esc(c.website)}" target="_blank" rel="noopener">Website</a>` : ""}</p>`;
  map.flyTo([c.lat, c.lng], Math.max(map.getZoom(), 15));
}

/* ============================================================
   8. EVENT LISTENERS: connect the controls to our code
   ============================================================ */
document.getElementById("search").addEventListener("input", e => { filters.text = e.target.value; render(); });
document.getElementById("area").addEventListener("change", e => { filters.area = e.target.value; render(); });
document.getElementById("speciality").addEventListener("change", e => { filters.speciality = e.target.value; render(); });

document.getElementById("nearme").addEventListener("click", () => {
  if (!navigator.geolocation) return setStatus("Your browser doesn't support location.");
  navigator.geolocation.getCurrentPosition(pos => {
    userLocation = [pos.coords.latitude, pos.coords.longitude];
    L.circleMarker(userLocation, { radius: 9, color: "#fff", weight: 3, fillColor: "#2b5fd9", fillOpacity: 1 })
      .addTo(map).bindTooltip("You are here");
    map.flyTo(userLocation, 15);
  }, () => setStatus("Location blocked. Allow location access in your browser and try again."));
});

loadCafes();   // go!
