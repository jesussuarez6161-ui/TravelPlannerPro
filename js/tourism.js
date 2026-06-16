/* ============================================================
   TOURISM.JS
   Integración con OpenTripMap API
   https://opentripmap.io
   ============================================================ */

// ⚠️ IMPORTANTE: Reemplaza esta key con la tuya de OpenTripMap.
// La obtienes registrándote en: https://opentripmap.io/product
const OPENTRIPMAP_API_KEY = "TU_API_KEY_AQUI";

const TOURISM_API_BASE = "https://api.opentripmap.com/0.1/en/places";

/**
 * Obtiene atracciones turísticas cercanas a unas coordenadas.
 * @param {number} lat - Latitud
 * @param {number} lon - Longitud
 * @param {number} limit - Cantidad mínima de atracciones a mostrar (default 5)
 * @returns {Promise<Array>} - Lista de atracciones normalizadas
 */
async function fetchAttractions(lat, lon, limit = 5) {
  try {
    // 1. Buscar lugares cercanos (radio 15km, ordenados por relevancia)
    const radiusUrl = `${TOURISM_API_BASE}/radius?radius=15000&lon=${lon}&lat=${lat}&rate=2&limit=${limit + 5}&apikey=${OPENTRIPMAP_API_KEY}`;

    const radiusResponse = await fetch(radiusUrl);

    if (!radiusResponse.ok) {
      throw new Error("No se pudieron obtener las atracciones");
    }

    const radiusData = await radiusResponse.json();
    const features = radiusData.features || [];

    if (features.length === 0) {
      return [];
    }

    // 2. Para cada lugar, obtener detalles (nombre, imagen, descripción, categoría)
    const detailPromises = features
      .slice(0, limit)
      .map((feature) => fetchAttractionDetails(feature.properties.xid));

    const details = await Promise.all(detailPromises);

    // Filtramos resultados nulos (lugares sin info suficiente)
    return details.filter((item) => item !== null);
  } catch (error) {
    console.error("Error al obtener atracciones:", error);
    throw error;
  }
}

/**
 * Obtiene los detalles de una atracción específica por su xid.
 * @param {string} xid - Identificador único del lugar en OpenTripMap
 * @returns {Promise<object|null>} - Atracción normalizada o null
 */
async function fetchAttractionDetails(xid) {
  try {
    const url = `${TOURISM_API_BASE}/xid/${xid}?apikey=${OPENTRIPMAP_API_KEY}`;
    const response = await fetch(url);

    if (!response.ok) return null;

    const data = await response.json();

    return normalizeAttractionData(data);
  } catch (error) {
    console.error("Error al obtener detalle de atracción:", error);
    return null;
  }
}

/**
 * Normaliza los datos de una atracción al formato usado en la app.
 */
function normalizeAttractionData(data) {
  // Categoría principal (kinds viene como string separado por comas)
  const kinds = data.kinds ? data.kinds.split(",") : ["lugar de interés"];
  const category = kinds[0].replace(/_/g, " ");

  // Descripción: usamos el extracto en inglés/español si existe
  let description = "Sin descripción disponible.";
  if (data.wikipedia_extracts && data.wikipedia_extracts.text) {
    description = data.wikipedia_extracts.text;
  } else if (data.info && data.info.descr) {
    description = data.info.descr;
  }

  // Imagen: preview de la API o imagen genérica
  const image =
    data.preview && data.preview.source
      ? data.preview.source
      : "https://via.placeholder.com/300x180?text=Sin+imagen";

  return {
    id: data.xid,
    name: data.name || "Lugar sin nombre",
    image: image,
    category: category,
    description: truncateText(description, 150),
  };
}

/**
 * Acorta un texto a un máximo de caracteres, agregando "..." si se corta.
 */
function truncateText(text, maxLength) {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength).trim() + "...";
}
