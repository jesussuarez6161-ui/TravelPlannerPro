/* ============================================================
   APP.JS
   Lógica principal de Travel Planner Pro
   Conecta: storage.js, countries.js, weather.js,
            currency.js, tourism.js
   ============================================================ */

// Guarda la info del país actualmente mostrado (para favoritos, etc.)
let currentCountry = null;
let currentAttractions = [];

/* ============================================================
   INICIALIZACIÓN
   ============================================================ */

document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  initRegistration();
  initNavigation();
  initSearch();
  initCurrencyConverter();
  initHistory();
  initAttractionModal();

  renderDashboard();
  renderFavorites();
  renderHistory();
});

/* ============================================================
   MÓDULO 1 - REGISTRO DEL VIAJERO
   ============================================================ */

function initRegistration() {
  const user = getUser();
  const modal = document.getElementById("register-modal");
  const form = document.getElementById("register-form");

  if (!user) {
    modal.classList.remove("hidden");
  } else {
    showWelcomeMessage(user);
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();

    const name = document.getElementById("user-name").value.trim();
    const email = document.getElementById("user-email").value.trim();
    const country = document.getElementById("user-country").value.trim();

    if (!validateRegistrationForm(name, email, country)) return;

    const userData = { name, email, country };
    saveUser(userData);

    modal.classList.add("hidden");
    showWelcomeMessage(userData);
    renderDashboard();
  });
}

/**
 * Valida el formulario de registro y muestra mensajes de error amigables.
 */
function validateRegistrationForm(name, email, country) {
  let isValid = true;

  const errorName = document.getElementById("error-name");
  const errorEmail = document.getElementById("error-email");
  const errorCountry = document.getElementById("error-country");

  errorName.textContent = "";
  errorEmail.textContent = "";
  errorCountry.textContent = "";

  if (name.length < 3) {
    errorName.textContent = "El nombre debe tener al menos 3 caracteres.";
    isValid = false;
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    errorEmail.textContent = "Por favor ingresa un correo electrónico válido.";
    isValid = false;
  }

  if (country.length < 3) {
    errorCountry.textContent = "Por favor ingresa un país válido.";
    isValid = false;
  }

  return isValid;
}

/**
 * Muestra el mensaje de bienvenida personalizado en la navbar y dashboard.
 */
function showWelcomeMessage(user) {
  const firstName = user.name.split(" ")[0];
  document.getElementById("welcome-message").textContent = `👋 Bienvenido, ${firstName}`;
  document.getElementById("dashboard-greeting").textContent =
    `Bienvenido nuevamente, ${user.name}. Aquí tienes un resumen de tu actividad.`;
}

/* ============================================================
   NAVEGACIÓN ENTRE SECCIONES
   ============================================================ */

function initNavigation() {
  const navButtons = document.querySelectorAll(".nav-btn");
  const sections = document.querySelectorAll(".content-section");

  navButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.dataset.section;
      switchSection(targetId);
    });
  });

  // Botón de acceso rápido en el dashboard
  document.getElementById("dashboard-search-btn").addEventListener("click", () => {
    switchSection("search-section");
  });
}

function switchSection(sectionId) {
  document.querySelectorAll(".content-section").forEach((section) => {
    section.classList.toggle("active", section.id === sectionId);
  });

  document.querySelectorAll(".nav-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.section === sectionId);
  });

  // Refrescar datos al cambiar de sección
  if (sectionId === "dashboard-section") renderDashboard();
  if (sectionId === "favorites-section") renderFavorites();
  if (sectionId === "history-section") renderHistory();
}

/* ============================================================
   MÓDULO 10 - TEMA OSCURO / CLARO
   ============================================================ */

function initTheme() {
  const savedTheme = getThemePreference();
  applyTheme(savedTheme);

  document.getElementById("theme-toggle").addEventListener("click", () => {
    const isDark = document.body.classList.contains("dark-theme");
    const newTheme = isDark ? "light" : "dark";
    applyTheme(newTheme);
    saveThemePreference(newTheme);
  });
}

function applyTheme(theme) {
  const toggleBtn = document.getElementById("theme-toggle");
  if (theme === "dark") {
    document.body.classList.add("dark-theme");
    toggleBtn.textContent = "☀️";
  } else {
    document.body.classList.remove("dark-theme");
    toggleBtn.textContent = "🌙";
  }
}

/* ============================================================
   MÓDULO 2, 3, 4, 6 - BUSCADOR Y RESULTADOS
   ============================================================ */

function initSearch() {
  const searchBtn = document.getElementById("search-btn");
  const searchInput = document.getElementById("country-search-input");

  searchBtn.addEventListener("click", () => handleCountrySearch());

  searchInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") handleCountrySearch();
  });
}

/**
 * Maneja la búsqueda completa de un país:
 * 1. Info general (REST Countries)
 * 2. Clima (Open-Meteo)
 * 3. Atracciones (OpenTripMap)
 * Además registra la consulta en el historial.
 */
async function handleCountrySearch() {
  const input = document.getElementById("country-search-input");
  const errorEl = document.getElementById("error-search");
  const countryName = input.value.trim();

  errorEl.textContent = "";

  if (countryName.length < 2) {
    errorEl.textContent = "Por favor escribe el nombre de un país.";
    return;
  }

  showLoader();

  try {
    // 1. Información del país
    const country = await fetchCountryInfo(countryName);
    currentCountry = country;

    // Registrar en historial
    addHistoryEntry(country.name);

    // 2. Clima (usamos las coordenadas del país)
    const weatherPromise = fetchWeatherInfo(country.latlng[0], country.latlng[1]);

    // 3. Atracciones turísticas (mínimo 5)
    const attractionsPromise = fetchAttractions(country.latlng[0], country.latlng[1], 5);

    const [weather, attractions] = await Promise.all([
      weatherPromise.catch((err) => {
        console.error(err);
        return null;
      }),
      attractionsPromise.catch((err) => {
        console.error(err);
        return [];
      }),
    ]);

    currentAttractions = attractions;

    // Renderizar todo
    renderCountryCard(country);
    renderWeatherCard(weather);
    renderCurrencyCard(country);
    renderAttractions(attractions);

    document.getElementById("search-results").classList.remove("hidden");

    // Actualizar dashboard e historial (por si el usuario los visita después)
    renderDashboard();
    renderHistory();
  } catch (error) {
    errorEl.textContent =
      "No pudimos encontrar ese país. Verifica el nombre e intenta nuevamente.";
    document.getElementById("search-results").classList.add("hidden");
  } finally {
    hideLoader();
  }
}

/* ---------- Render: Tarjeta de información del país (Módulo 3) ---------- */

function renderCountryCard(country) {
  const card = document.getElementById("country-card");
  const isFav = isCountryFavorite(country.code);

  card.innerHTML = `
    <img src="${country.flag}" alt="Bandera de ${country.name}" class="country-flag" />
    ${country.simulated ? `<div style="background:#f59e0b22;border:1px solid #f59e0b;border-radius:8px;padding:0.5rem 1rem;margin-bottom:0.5rem;font-size:0.85rem;color:#92400e;">⚠️ Datos de respaldo: la API REST Countries está bloqueada por CORS. Evidencia registrada.</div>` : ""}
    <div class="country-info">
      <h3>${country.name}</h3>
      <p><strong>Capital:</strong> ${country.capital}</p>
      <p><strong>Región:</strong> ${country.region}</p>
      <p><strong>Subregión:</strong> ${country.subregion}</p>
      <p><strong>Población:</strong> ${country.population.toLocaleString()}</p>
      <p><strong>Moneda:</strong> ${country.currencyName} (${country.currencyCode})</p>
      <p><strong>Idioma principal:</strong> ${country.language}</p>
    </div>
    <div class="country-actions">
      <button class="btn ${isFav ? "btn-danger" : "btn-primary"}" id="toggle-fav-country-btn">
        ${isFav ? "💔 Quitar de favoritos" : "⭐ Agregar a favoritos"}
      </button>
    </div>
  `;

  document.getElementById("toggle-fav-country-btn").addEventListener("click", () => {
    toggleFavoriteCountry(country);
  });
}

function toggleFavoriteCountry(country) {
  if (isCountryFavorite(country.code)) {
    removeFavoriteCountry(country.code);
  } else {
    addFavoriteCountry({ code: country.code, name: country.name, flag: country.flag });
  }
  renderCountryCard(country);
  renderFavorites();
  renderDashboard();
}

/* ---------- Render: Tarjeta de clima (Módulo 4) ---------- */

function renderWeatherCard(weather) {
  const card = document.getElementById("weather-card");

  if (!weather) {
    card.innerHTML = `
      <h3>🌤️ Clima Actual</h3>
      <p class="empty-message">No se pudo obtener la información del clima en este momento.</p>
    `;
    return;
  }

  card.innerHTML = `
    <h3>🌤️ Clima Actual</h3>
    <div class="weather-main">
      <span class="weather-icon">${weather.icon}</span>
      <span class="weather-temp">${weather.temperature}°C</span>
      <span>${weather.condition}</span>
    </div>
    <div class="weather-details">
      <div class="weather-detail-item">
        <span class="label">Humedad</span>
        <span>${weather.humidity}%</span>
      </div>
      <div class="weather-detail-item">
        <span class="label">Viento</span>
        <span>${weather.windSpeed} km/h</span>
      </div>
    </div>
  `;
}

/* ---------- Render: Atracciones turísticas (Módulo 6) ---------- */

function renderAttractions(attractions) {
  const grid = document.getElementById("attractions-grid");

  if (!attractions || attractions.length === 0) {
    grid.innerHTML = `<p class="empty-message">No se encontraron atracciones turísticas para este destino. Verifica que tu API key de OpenTripMap sea válida.</p>`;
    return;
  }

  grid.innerHTML = attractions
    .map((attraction) => {
      const isFav = isAttractionFavorite(attraction.id);
      return `
        <div class="attraction-card" data-id="${attraction.id}">
          <img src="${attraction.image}" alt="${attraction.name}" 
               onerror="this.src='https://via.placeholder.com/300x180?text=Sin+imagen'" />
          <div class="attraction-card-body">
            <span class="attraction-category">${attraction.category}</span>
            <h4>${attraction.name}</h4>
            <p class="attraction-description">${attraction.description}</p>
            <button class="attraction-fav-btn ${isFav ? "active" : ""}" data-id="${attraction.id}">
              ${isFav ? "★ En favoritos" : "☆ Agregar a favoritos"}
            </button>
          </div>
        </div>
      `;
    })
    .join("");

  // Eventos: abrir modal de detalle al hacer click en la card
  grid.querySelectorAll(".attraction-card").forEach((cardEl) => {
    cardEl.addEventListener("click", (e) => {
      // Evita abrir el modal si se hizo click en el botón de favorito
      if (e.target.classList.contains("attraction-fav-btn")) return;

      const id = cardEl.dataset.id;
      const attraction = attractions.find((a) => a.id === id);
      openAttractionModal(attraction);
    });
  });

  // Eventos: botón de favorito (Módulo 8)
  grid.querySelectorAll(".attraction-fav-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const id = btn.dataset.id;
      const attraction = attractions.find((a) => a.id === id);
      const isFavNow = toggleFavoriteAttraction(attraction);

      btn.classList.toggle("active", isFavNow);
      btn.textContent = isFavNow ? "★ En favoritos" : "☆ Agregar a favoritos";

      renderDashboard();
      renderFavorites();
    });
  });
}

/* ============================================================
   MODAL DE DETALLE DE ATRACCIÓN
   ============================================================ */

function initAttractionModal() {
  document.getElementById("close-attraction-modal").addEventListener("click", () => {
    document.getElementById("attraction-modal").classList.add("hidden");
  });

  // Cerrar al hacer click fuera del contenido
  document.getElementById("attraction-modal").addEventListener("click", (e) => {
    if (e.target.id === "attraction-modal") {
      e.target.classList.add("hidden");
    }
  });
}

function openAttractionModal(attraction) {
  const body = document.getElementById("attraction-modal-body");

  body.innerHTML = `
    <img src="${attraction.image}" alt="${attraction.name}" 
         onerror="this.src='https://via.placeholder.com/300x180?text=Sin+imagen'" />
    <span class="attraction-category">${attraction.category}</span>
    <h3>${attraction.name}</h3>
    <p>${attraction.description}</p>
  `;

  document.getElementById("attraction-modal").classList.remove("hidden");
}

/* ============================================================
   MÓDULO 5 - CONVERSOR DE MONEDA
   ============================================================ */

function initCurrencyConverter() {
  document.getElementById("convert-btn").addEventListener("click", handleCurrencyConversion);
}

/* ---------- Render: Tarjeta de conversor (se actualiza con cada país) ---------- */

function renderCurrencyCard(country) {
  // Actualiza el campo de "moneda destino" con la moneda del país consultado
  document.getElementById("currency-to").value = country.currencyCode;
  document.getElementById("currency-result").textContent = "";
}

async function handleCurrencyConversion() {
  if (!currentCountry) return;

  const amount = parseFloat(document.getElementById("currency-amount").value);
  const from = document.getElementById("currency-from").value;
  const to = currentCountry.currencyCode;
  const resultEl = document.getElementById("currency-result");

  if (isNaN(amount) || amount <= 0) {
    resultEl.textContent = "Por favor ingresa una cantidad válida.";
    resultEl.style.color = "var(--color-danger)";
    return;
  }

  showLoader();

  try {
    const conversion = await convertCurrency(amount, from, to);

    resultEl.style.color = "var(--color-success)";
    const simNote = conversion.simulated
      ? '<br><small style="color:#92400e;background:#f59e0b22;border:1px solid #f59e0b;border-radius:6px;padding:2px 8px;">⚠️ Tasa de respaldo (API Frankfurter bloqueada por CORS)</small>'
      : '';
    resultEl.innerHTML = formatNumber(conversion.amount) + ' ' + from + ' = ' + formatNumber(conversion.result) + ' ' + to + simNote;
  } catch (error) {
    resultEl.style.color = "var(--color-danger)";
    resultEl.textContent = "No se pudo realizar la conversión. Intenta nuevamente.";
  } finally {
    hideLoader();
  }
}

function formatNumber(num) {
  return new Intl.NumberFormat("es-CO", { maximumFractionDigits: 2 }).format(num);
}

/* ============================================================
   MÓDULO 7 y 8 - FAVORITOS (PAÍSES Y ATRACCIONES)
   ============================================================ */

function renderFavorites() {
  renderFavoriteCountries();
  renderFavoriteAttractions();
}

function renderFavoriteCountries() {
  const grid = document.getElementById("favorite-countries-grid");
  const favorites = getFavoriteCountries();

  if (favorites.length === 0) {
    grid.innerHTML = `<p class="empty-message">Aún no tienes países favoritos. ¡Busca un destino y agrégalo!</p>`;
    return;
  }

  grid.innerHTML = favorites
    .map(
      (country) => `
      <div class="favorite-country-card" data-code="${country.code}">
        <img src="${country.flag}" alt="Bandera de ${country.name}" />
        <h4>${country.name}</h4>
        <button class="remove-favorite-btn" data-code="${country.code}">Eliminar</button>
      </div>
    `
    )
    .join("");

  grid.querySelectorAll(".remove-favorite-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      removeFavoriteCountry(btn.dataset.code);
      renderFavorites();
      renderDashboard();

      // Si el país eliminado es el que está en pantalla, actualizar su tarjeta
      if (currentCountry && currentCountry.code === btn.dataset.code) {
        renderCountryCard(currentCountry);
      }
    });
  });
}

function renderFavoriteAttractions() {
  const grid = document.getElementById("favorite-attractions-grid");
  const favorites = getFavoriteAttractions();

  if (favorites.length === 0) {
    grid.innerHTML = `<p class="empty-message">Aún no tienes atracciones favoritas guardadas.</p>`;
    return;
  }

  grid.innerHTML = favorites
    .map(
      (attraction) => `
      <div class="attraction-card" data-id="${attraction.id}">
        <img src="${attraction.image}" alt="${attraction.name}" 
             onerror="this.src='https://via.placeholder.com/300x180?text=Sin+imagen'" />
        <div class="attraction-card-body">
          <span class="attraction-category">${attraction.category}</span>
          <h4>${attraction.name}</h4>
          <p class="attraction-description">${attraction.description}</p>
          <button class="attraction-fav-btn active" data-id="${attraction.id}">★ Quitar de favoritos</button>
        </div>
      </div>
    `
    )
    .join("");

  grid.querySelectorAll(".attraction-fav-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      removeFavoriteAttraction(btn.dataset.id);
      renderFavorites();
      renderDashboard();

      // Si la atracción está visible en resultados de búsqueda, actualizar su botón también
      const searchBtn = document.querySelector(
        `#attractions-grid .attraction-fav-btn[data-id="${btn.dataset.id}"]`
      );
      if (searchBtn) {
        searchBtn.classList.remove("active");
        searchBtn.textContent = "☆ Agregar a favoritos";
      }
    });
  });
}

/* ============================================================
   MÓDULO 9 - HISTORIAL DE CONSULTAS
   ============================================================ */

function initHistory() {
  document.getElementById("clear-history-btn").addEventListener("click", () => {
    clearHistory();
    renderHistory();
    renderDashboard();
  });
}

function renderHistory() {
  const list = document.getElementById("history-list");
  const history = getHistory();

  if (history.length === 0) {
    list.innerHTML = `<p class="empty-message">Aún no has consultado ningún país.</p>`;
    return;
  }

  list.innerHTML = history
    .map(
      (entry) => `
      <div class="history-item">
        <span>🌍 ${entry.country}</span>
        <span class="history-date">${entry.date} - ${entry.time}</span>
      </div>
    `
    )
    .join("");
}

/* ============================================================
   MÓDULO 11 - DASHBOARD PRINCIPAL
   ============================================================ */

function renderDashboard() {
  const user = getUser();

  if (user) {
    showWelcomeMessage(user);
  }

  document.getElementById("stat-countries").textContent = getUniqueCountriesConsultedCount();
  document.getElementById("stat-favorites").textContent = getFavoriteCountries().length;
  document.getElementById("stat-attractions").textContent = getFavoriteAttractions().length;
}

/* ============================================================
   LOADER (UTILIDADES)
   ============================================================ */

function showLoader() {
  document.getElementById("loader").classList.remove("hidden");
}

function hideLoader() {
  document.getElementById("loader").classList.add("hidden");
}