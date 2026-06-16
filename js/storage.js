/* ============================================================
   STORAGE.JS
   Maneja toda la persistencia con LocalStorage:
   - Usuario (nombre, correo, país)
   - Destinos favoritos
   - Atracciones favoritas
   - Historial de consultas
   - Preferencia de tema
   ============================================================ */

const STORAGE_KEYS = {
  USER: "tpp_user",
  FAVORITE_COUNTRIES: "tpp_favorite_countries",
  FAVORITE_ATTRACTIONS: "tpp_favorite_attractions",
  HISTORY: "tpp_history",
  THEME: "tpp_theme",
};

/* ============================================================
   USUARIO
   ============================================================ */

// Guarda los datos del usuario registrado
function saveUser(userData) {
  localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(userData));
}

// Obtiene los datos del usuario (o null si no existe)
function getUser() {
  const data = localStorage.getItem(STORAGE_KEYS.USER);
  return data ? JSON.parse(data) : null;
}

/* ============================================================
   FAVORITOS - PAÍSES
   ============================================================ */

function getFavoriteCountries() {
  const data = localStorage.getItem(STORAGE_KEYS.FAVORITE_COUNTRIES);
  return data ? JSON.parse(data) : [];
}

function isCountryFavorite(countryCode) {
  const favorites = getFavoriteCountries();
  return favorites.some((c) => c.code === countryCode);
}

function addFavoriteCountry(country) {
  const favorites = getFavoriteCountries();
  if (!isCountryFavorite(country.code)) {
    favorites.push(country);
    localStorage.setItem(STORAGE_KEYS.FAVORITE_COUNTRIES, JSON.stringify(favorites));
  }
}

function removeFavoriteCountry(countryCode) {
  let favorites = getFavoriteCountries();
  favorites = favorites.filter((c) => c.code !== countryCode);
  localStorage.setItem(STORAGE_KEYS.FAVORITE_COUNTRIES, JSON.stringify(favorites));
}

/* ============================================================
   FAVORITOS - ATRACCIONES
   ============================================================ */

function getFavoriteAttractions() {
  const data = localStorage.getItem(STORAGE_KEYS.FAVORITE_ATTRACTIONS);
  return data ? JSON.parse(data) : [];
}

function isAttractionFavorite(attractionId) {
  const favorites = getFavoriteAttractions();
  return favorites.some((a) => a.id === attractionId);
}

function addFavoriteAttraction(attraction) {
  const favorites = getFavoriteAttractions();
  if (!isAttractionFavorite(attraction.id)) {
    favorites.push(attraction);
    localStorage.setItem(STORAGE_KEYS.FAVORITE_ATTRACTIONS, JSON.stringify(favorites));
  }
}

function removeFavoriteAttraction(attractionId) {
  let favorites = getFavoriteAttractions();
  favorites = favorites.filter((a) => a.id !== attractionId);
  localStorage.setItem(STORAGE_KEYS.FAVORITE_ATTRACTIONS, JSON.stringify(favorites));
}

function toggleFavoriteAttraction(attraction) {
  if (isAttractionFavorite(attraction.id)) {
    removeFavoriteAttraction(attraction.id);
    return false; // ya no es favorito
  } else {
    addFavoriteAttraction(attraction);
    return true; // ahora es favorito
  }
}

/* ============================================================
   HISTORIAL DE CONSULTAS
   ============================================================ */

function getHistory() {
  const data = localStorage.getItem(STORAGE_KEYS.HISTORY);
  return data ? JSON.parse(data) : [];
}

// Agrega un país consultado al historial con fecha y hora actuales
function addHistoryEntry(countryName) {
  const history = getHistory();
  const now = new Date();

  const entry = {
    country: countryName,
    date: now.toLocaleDateString(),
    time: now.toLocaleTimeString(),
    timestamp: now.getTime(),
  };

  // Se agrega al inicio (más reciente primero)
  history.unshift(entry);
  localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(history));
}

function clearHistory() {
  localStorage.removeItem(STORAGE_KEYS.HISTORY);
}

// Cuenta cuántos países distintos se han consultado (para el dashboard)
function getUniqueCountriesConsultedCount() {
  const history = getHistory();
  const uniqueCountries = new Set(history.map((h) => h.country));
  return uniqueCountries.size;
}

/* ============================================================
   TEMA (Claro / Oscuro)
   ============================================================ */

function saveThemePreference(theme) {
  localStorage.setItem(STORAGE_KEYS.THEME, theme);
}

function getThemePreference() {
  return localStorage.getItem(STORAGE_KEYS.THEME) || "light";
}
