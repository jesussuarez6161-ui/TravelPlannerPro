/* ============================================================
   WEATHER.JS
   Integración con Open-Meteo API
   https://open-meteo.com
   ============================================================ */

const WEATHER_API_BASE = "https://api.open-meteo.com/v1/forecast";

/**
 * Obtiene el clima actual usando coordenadas (lat, lon).
 * @param {number} lat - Latitud
 * @param {number} lon - Longitud
 * @returns {Promise<object>} - Información climática normalizada
 */
async function fetchWeatherInfo(lat, lon) {
  try {
    const url = `${WEATHER_API_BASE}?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code`;

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error("No se pudo obtener el clima");
    }

    const data = await response.json();
    return normalizeWeatherData(data.current);
  } catch (error) {
    console.error("Error al obtener el clima:", error);
    throw error;
  }
}

/**
 * Normaliza la respuesta de Open-Meteo a un formato simple.
 */
function normalizeWeatherData(current) {
  return {
    temperature: current.temperature_2m,
    humidity: current.relative_humidity_2m,
    windSpeed: current.wind_speed_10m,
    condition: getWeatherCondition(current.weather_code),
    icon: getWeatherIcon(current.weather_code),
  };
}

/**
 * Convierte el código numérico de clima (WMO Weather Code)
 * a una descripción legible en español.
 * Referencia: https://open-meteo.com/en/docs
 */
function getWeatherCondition(code) {
  const conditions = {
    0: "Despejado",
    1: "Mayormente despejado",
    2: "Parcialmente nublado",
    3: "Nublado",
    45: "Niebla",
    48: "Niebla con escarcha",
    51: "Llovizna ligera",
    53: "Llovizna moderada",
    55: "Llovizna densa",
    61: "Lluvia ligera",
    63: "Lluvia moderada",
    65: "Lluvia fuerte",
    71: "Nevada ligera",
    73: "Nevada moderada",
    75: "Nevada fuerte",
    80: "Lluvias aisladas",
    81: "Lluvias moderadas",
    82: "Lluvias intensas",
    95: "Tormenta",
    96: "Tormenta con granizo ligero",
    99: "Tormenta con granizo fuerte",
  };

  return conditions[code] || "Condición desconocida";
}

/**
 * Devuelve un emoji representativo según el código de clima.
 */
function getWeatherIcon(code) {
  if (code === 0) return "☀️";
  if (code === 1 || code === 2) return "🌤️";
  if (code === 3) return "☁️";
  if (code === 45 || code === 48) return "🌫️";
  if (code >= 51 && code <= 65) return "🌧️";
  if (code >= 71 && code <= 75) return "❄️";
  if (code >= 80 && code <= 82) return "🌦️";
  if (code >= 95) return "⛈️";
  return "🌡️";
}
