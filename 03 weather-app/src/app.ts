/* =========================================================
   ✅ Code Overview (TypeScript Part)
   ---------------------------------------------------------
   ✅ Goal:
      - Convert city name → coordinates (lat/lon)
      - Fetch weather using coordinates
      - Update the UI safely (loading, error, results)

   ✅ Why AbortController?
      - If user searches quickly many times:
        old request may finish after new request
        and overwrite the UI with wrong results
      - AbortController cancels old request to prevent that ✅
   ========================================================= */

interface Place {
  name: string;
  country?: string;
  latitude: number;
  longitude: number;
}

interface GeocodingResponse {
  results?: Place[];
}

interface Forecast {
  timezone: string;
  current: {
    time: string;
    temperature_2m: number | null;
    relative_humidity_2m: number | null;
    wind_speed_10m: number | null;
  };
  current_units: {
    temperature_2m: string;
    relative_humidity_2m: string;
    wind_speed_10m: string;
  };
  daily: {
    time: string[];
    temperature_2m_min: (number | null)[];
    temperature_2m_max: (number | null)[];
    precipitation_sum: (number | null)[];
  };
  daily_units: {
    temperature_2m_min: string;
    temperature_2m_max: string;
    precipitation_sum: string;
  };
}

function requireElement<T extends HTMLElement>(
  id: string,
  elementType: { new (): T }
): T {
  const element = document.getElementById(id);
  if (!(element instanceof elementType)) {
    throw new Error(`Missing or unexpected element: #${id}`);
  }
  return element;
}

// =========================================================
// ✅ 1) API Endpoints (Open-Meteo)
// =========================================================
// ✅ Geocoding: city name → lat/lon
const GEO_URL = "https://geocoding-api.open-meteo.com/v1/search";

// ✅ Forecast: lat/lon → current + daily forecast
const FC_URL = "https://api.open-meteo.com/v1/forecast";

// =========================================================
// ✅ 2) DOM References (UI object)
// ---------------------------------------------------------
// ✅ Instead of writing document.getElementById(...) everywhere,
//    we store them once inside UI for easy reuse.
// =========================================================
const UI = {
  // Search controls
  city: requireElement("city", HTMLInputElement),
  btnSearch: requireElement("btnSearch", HTMLButtonElement),
  btnUseAmman: requireElement("btnUseAmman", HTMLButtonElement),

  // UI state areas
  loading: requireElement("loading", HTMLElement),
  error: requireElement("error", HTMLElement),
  results: requireElement("results", HTMLElement),

  // Current weather display
  placeName: requireElement("placeName", HTMLElement),
  placeMeta: requireElement("placeMeta", HTMLElement),
  tempNow: requireElement("tempNow", HTMLElement),
  humidityPill: requireElement("humidityPill", HTMLElement),
  windPill: requireElement("windPill", HTMLElement),
  timeMeta: requireElement("timeMeta", HTMLElement),

  // Forecast table body
  forecastBody: requireElement("forecastBody", HTMLTableSectionElement),
};

// =========================================================
// ✅ 3) App State
// ---------------------------------------------------------
// ✅ We keep the latest AbortController here so we can cancel
//    any previous request if user searches again quickly.
// =========================================================
let currentController: AbortController | null = null;

// =========================================================
// ✅ 4) UI Helpers (Loading + Error)
// =========================================================

// ✅ Show/hide loading spinner and disable buttons while loading
function setLoading(isLoading: boolean): void {
  UI.loading.style.display = isLoading ? "flex" : "none";
  UI.btnSearch.disabled = isLoading;
  UI.btnUseAmman.disabled = isLoading;
}

// ✅ Show/hide error message box
function setError(message: string): void {
  // ✅ If message is empty/null → hide error box
  if (!message) {
    UI.error.style.display = "none";
    UI.error.textContent = "";
    return;
  }

  // ✅ Else show it
  UI.error.style.display = "block";
  UI.error.textContent = message;
}

// =========================================================
// ✅ 5) Fetch Helper (JSON + HTTP error checking)
// ---------------------------------------------------------
// ✅ fetch() only throws for network failures (no internet, etc.)
// ✅ But if server responds 404/500, fetch() still "succeeds"
//    so we must check res.ok manually ✅
// =========================================================
async function apiFetchJson<T>(url: URL, signal: AbortSignal): Promise<T> {
  const res = await fetch(url, { signal });

  // ✅ Throw a readable error for HTTP failures
  if (!res.ok) throw new Error(`HTTP ${res.status} (${res.statusText})`);

  // ✅ Return JSON response body
  return res.json();
}

// =========================================================
// ✅ 6) Step 1: Geocode (City → lat/lon)
// ---------------------------------------------------------
// ✅ We request:
//   name=CityName
//   count=1 → only the best match
//   language=en
// =========================================================
async function geocodeCity(name: string, signal: AbortSignal): Promise<Place> {
  const url = new URL(GEO_URL);

  // ✅ Build query parameters safely
  url.searchParams.set("name", name);
  url.searchParams.set("count", "1");
  url.searchParams.set("language", "en");
  url.searchParams.set("format", "json");

  // ✅ Call API
  const data = await apiFetchJson<GeocodingResponse>(url, signal);

  // ✅ If no results → show a meaningful error
  if (!data.results || data.results.length === 0) {
    throw new Error(`City not found: ${name}`);
  }

  // ✅ Return the first match (best match)
  return data.results[0];
}

// =========================================================
// ✅ 7) Step 2: Forecast (lat/lon → weather data)
// ---------------------------------------------------------
// ✅ We request:
//   current: temperature + humidity + wind
//   daily: min/max temp + precipitation
//   timezone=auto (so times match the city local time)
// =========================================================
async function getForecast(lat: number, lon: number, signal: AbortSignal): Promise<Forecast> {
  const url = new URL(FC_URL);

  // ✅ Coordinates
  url.searchParams.set("latitude", String(lat));
  url.searchParams.set("longitude", String(lon));

  // ✅ Current weather fields
  url.searchParams.set(
    "current",
    "temperature_2m,relative_humidity_2m,wind_speed_10m"
  );

  // ✅ 7-day daily summary fields
  url.searchParams.set(
    "daily",
    "temperature_2m_min,temperature_2m_max,precipitation_sum"
  );

  // ✅ API returns local time based on coordinates
  url.searchParams.set("timezone", "auto");

  // ✅ Call API and return JSON
  return apiFetchJson<Forecast>(url, signal);
}

// =========================================================
// ✅ 8) Render (Put results into the UI)
// =========================================================
function render(place: Place, data: Forecast): void {
  // ✅ Show results section
  UI.results.style.display = "grid";

  // ✅ City name + country
  UI.placeName.textContent = [place.name, place.country].filter(Boolean).join(", ");

  // ✅ Show coordinates for transparency/debugging
  UI.placeMeta.textContent = `Lat/Lon: ${place.latitude}, ${place.longitude}`;

  // ✅ Current temperature + its unit (°C, °F)
  const t = data.current.temperature_2m;
  const tUnit = data.current_units.temperature_2m;
  UI.tempNow.textContent = `${t}${tUnit}`;

  // ✅ Humidity pill (includes unit %)
  UI.humidityPill.textContent = `Humidity: ${data.current.relative_humidity_2m}${data.current_units.relative_humidity_2m}`;

  // ✅ Wind pill (includes unit like km/h)
  UI.windPill.textContent = `Wind: ${data.current.wind_speed_10m} ${data.current_units.wind_speed_10m}`;

  // ✅ Current local time of city (from API)
  UI.timeMeta.textContent = `Local time: ${data.current.time} (${data.timezone})`;

  // ✅ Build forecast table rows from daily arrays
  const days = data.daily.time;

  UI.forecastBody.replaceChildren();
  days.forEach((day, i) => {
    const row = UI.forecastBody.insertRow();
    const daily = data.daily;
    const units = data.daily_units;
    const cells = [
      day,
      `${daily.temperature_2m_min[i]}${units.temperature_2m_min}`,
      `${daily.temperature_2m_max[i]}${units.temperature_2m_max}`,
      `${daily.precipitation_sum[i]} ${units.precipitation_sum}`,
    ];
    for (const value of cells) row.insertCell().textContent = value;
  });
}

// =========================================================
// ✅ 9) Main Search Action (The "Controller" function)
// ---------------------------------------------------------
// ✅ This is the main function that runs when user searches.
// It connects everything:
//   cancel old request → loading on → geocode → forecast → render → loading off
// =========================================================
async function runSearch(cityName: string): Promise<void> {
  // ✅ Cancel previous request if it exists
  // This prevents old results overwriting new ones
  if (currentController) currentController.abort();

  // ✅ Create a new AbortController for this new search
  const controller = new AbortController();
  currentController = controller;

  // ✅ Reset UI state
  setError("");
  setLoading(true);

  try {
    // ✅ 1) City name → place object (lat/lon/country)
    const place = await geocodeCity(cityName, controller.signal);

    // ✅ 2) lat/lon → weather data
    const data = await getForecast(
      place.latitude,
      place.longitude,
      controller.signal
    );

    // ✅ 3) Render results to UI
    render(place, data);
  } catch (err) {
    // ✅ AbortError means we canceled the request on purpose (not a real failure)
    if (controller.signal.aborted) return;

    // ✅ Show error message
    setError(`❌ ${err instanceof Error ? err.message : String(err)}`);

    // ✅ Hide results if error happens (so old results don't remain visible)
    UI.results.style.display = "none";
  } finally {
    // ✅ Always stop loading spinner (success OR failure)
    if (controller === currentController) setLoading(false);
  }
}

// =========================================================
// ✅ 10) Wire UI Events (Buttons + Enter Key)
// =========================================================

// ✅ Search button click
UI.btnSearch.addEventListener("click", () => {
  const name = UI.city.value.trim();

  // ✅ Simple validation: city must not be empty
  if (!name) return setError("❌ Please enter a city name.");

  runSearch(name);
});

// ✅ Pressing Enter in the input triggers search
UI.city.addEventListener("keydown", (e) => {
  if (e.key === "Enter") UI.btnSearch.click();
});

// ✅ Quick demo button: instantly search for Amman
UI.btnUseAmman.addEventListener("click", () => {
  UI.city.value = "Amman";
  runSearch("Amman");
});

// =========================================================
// ✅ 11) Auto-run (Initial Demo on Page Load)
// =========================================================
UI.city.value = "Amman";
runSearch("Amman");
