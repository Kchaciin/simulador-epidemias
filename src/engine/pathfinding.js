// ============================================
// Pathfinding y Movimiento
// Responsable: Kendall Chacín
// Fuente: Modelado §2.2 Rutinas + §5.0 Motor
// ============================================

import * as turf from '@turf/turf';

/**
 * Endpoint público de OSRM (peatonal).
 * Se usa para pre-calcular rutas reales de calles
 * entre todos los pares de nodos del mapa.
 */
const OSRM_BASE = 'https://router.project-osrm.org/route/v1/foot';

/**
 * Cache de rutas pre-calculadas.
 * Clave: "fromId→toId"
 * Valor: { coords: [[lng,lat],...], distanceKm: number }
 */
const _routeCache = new Map();

/** Referencia a los nodos (para fallback en getRoute) */
let _nodes = [];

// ─────────────────────────────────────────
// API pública
// ─────────────────────────────────────────

/**
 * Pre-calcula todas las rutas entre nodos usando OSRM.
 * Se ejecuta UNA VEZ en Simulation.start() antes de iniciar el loop.
 * Fallback a línea recta si OSRM no responde.
 *
 * @param {Array} nodes - Array de nodos del mapa (de config/nodes.js)
 * @returns {Promise<Map>} Cache de rutas llenada
 */
export async function preCalculateRoutes(nodes) {
    _nodes = [...nodes];

    // Generar todos los pares origen → destino (sin duplicados invertidos)
    const pairs = [];
    for (let i = 0; i < nodes.length; i++) {
        for (let j = 0; j < nodes.length; j++) {
            if (i !== j) pairs.push([nodes[i], nodes[j]]);
        }
    }

    console.log(`[Pathfinding] Pre-calculando ${pairs.length} rutas...`);

    // Fetch en lotes de 5 para no saturar la API pública
    const CHUNK = 5;
    for (let i = 0; i < pairs.length; i += CHUNK) {
        const chunk = pairs.slice(i, i + CHUNK);
        await Promise.all(chunk.map(([from, to]) => _fetchRoute(from, to)));
    }

    const ok  = [..._routeCache.values()].filter(r => r.fromOSRM).length;
    const fb  = _routeCache.size - ok;
    console.log(`[Pathfinding] Listo. ${ok} vía OSRM, ${fb} con fallback lineal.`);

    return _routeCache;
}

/**
 * Retorna la ruta pre-calculada entre dos nodos.
 * Si no existe en caché, regresa línea recta como fallback.
 *
 * @param {string} fromId - ID del nodo origen
 * @param {string} toId   - ID del nodo destino
 * @returns {{ coords: Array<[lng,lat]>, distanceKm: number }}
 */
export function getRoute(fromId, toId) {
    const key = `${fromId}→${toId}`;
    if (_routeCache.has(key)) return _routeCache.get(key);

    // Fallback: línea recta si la ruta no está en caché
    const from = _nodes.find(n => n.id === fromId);
    const to   = _nodes.find(n => n.id === toId);
    if (!from || !to) return { coords: [], distanceKm: 0, fromOSRM: false };

    return {
        coords: [[from.lng, from.lat], [to.lng, to.lat]],
        distanceKm: _haversineKm(from.lat, from.lng, to.lat, to.lng),
        fromOSRM: false,
    };
}

/**
 * Calcula la posición del agente a lo largo de una ruta usando turf.along().
 * La ruta son coordenadas [[lng, lat], ...] (formato OSRM/GeoJSON).
 *
 * @param {Array<[number,number]>} routeCoords - Coordenadas de la ruta
 * @param {number} distanceKm  - Distancia recorrida desde el inicio
 * @returns {{ lat: number, lng: number } | null}
 */
export function getPositionAlongRoute(routeCoords, distanceKm) {
    if (!routeCoords || routeCoords.length < 2) return null;

    try {
        const line    = turf.lineString(routeCoords);
        const totalKm = turf.length(line, { units: 'kilometers' });
        const clamped = Math.min(Math.max(0, distanceKm), totalKm);
        const pt      = turf.along(line, clamped, { units: 'kilometers' });
        const [lng, lat] = pt.geometry.coordinates;
        return { lat, lng };
    } catch {
        // Fallback si turf falla
        return _polylineFallback(routeCoords, distanceKm);
    }
}

/**
 * Genera un punto aleatorio dentro del radio de un nodo.
 * Usa turf para garantizar que el punto esté dentro del círculo.
 *
 * @param {number} lng      - Longitud del centro
 * @param {number} lat      - Latitud del centro
 * @param {number} radiusKm - Radio en kilómetros
 * @returns {{ lat: number, lng: number }}
 */
export function randomPointInRadius(lng, lat, radiusKm) {
    try {
        const center   = turf.point([lng, lat]);
        const circle   = turf.circle(center, radiusKm, { steps: 32, units: 'kilometers' });
        const bbox     = turf.bbox(circle);

        let candidate;
        let tries = 0;
        do {
            candidate = turf.randomPoint(1, { bbox }).features[0];
            tries++;
        } while (!turf.booleanPointInPolygon(candidate, circle) && tries < 20);

        const [pLng, pLat] = candidate.geometry.coordinates;
        return { lat: pLat, lng: pLng };
    } catch {
        // Fallback simple
        const DEG   = radiusKm / 111;
        const angle = Math.random() * 2 * Math.PI;
        const r     = Math.sqrt(Math.random()) * DEG;
        return {
            lat: lat + Math.cos(angle) * r,
            lng: lng + Math.sin(angle) * r,
        };
    }
}

/**
 * Pre-computa los datos de segmentos de una ruta [[lng,lat],...].
 * Usado por Human.startTransit() para interpolación eficiente.
 *
 * @param {Array<[number,number]>} coords
 * @returns {{ cumDist: number[], total: number }}
 */
export function buildSegmentData(coords) {
    const cumDist = [0];
    let total = 0;
    for (let i = 1; i < coords.length; i++) {
        const [lng1, lat1] = coords[i - 1];
        const [lng2, lat2] = coords[i];
        total += _haversineKm(lat1, lng1, lat2, lng2);
        cumDist.push(total);
    }
    return { cumDist, total };
}

/**
 * Interpola una posición sobre una polilínea dado el progreso (0.0 → 1.0).
 * No requiere turf — se usa dentro de Human.advanceRoute() para rendimiento.
 *
 * @param {Array<[number,number]>} coords   - Coordenadas [[lng,lat],...]
 * @param {{ cumDist: number[], total: number }} segData - Pre-calculado
 * @param {number} progress - Progreso de la ruta (0.0 → 1.0)
 * @returns {{ lat: number, lng: number } | null}
 */
export function samplePolyline(coords, segData, progress) {
    if (!coords || coords.length < 2 || !segData || segData.total <= 0) return null;

    const targetDist = segData.total * Math.min(1, Math.max(0, progress));
    const { cumDist } = segData;

    // Buscar el segmento donde cae targetDist
    let seg = cumDist.length - 2;
    for (let i = 0; i < cumDist.length - 1; i++) {
        if (targetDist <= cumDist[i + 1]) {
            seg = i;
            break;
        }
    }

    const segLen = cumDist[seg + 1] - cumDist[seg];
    const t = segLen > 0 ? (targetDist - cumDist[seg]) / segLen : 0;

    const [lng1, lat1] = coords[seg];
    const [lng2, lat2] = coords[seg + 1];

    return {
        lat: lat1 + (lat2 - lat1) * t,
        lng: lng1 + (lng2 - lng1) * t,
    };
}

// ─────────────────────────────────────────
// Helpers privados
// ─────────────────────────────────────────

/**
 * Llama a OSRM para obtener la ruta entre dos nodos.
 * Almacena el resultado en _routeCache.
 * En caso de error, usa línea recta como fallback.
 */
async function _fetchRoute(from, to) {
    const key = `${from.id}→${to.id}`;
    if (_routeCache.has(key)) return;

    try {
        const url = `${OSRM_BASE}/${from.lng},${from.lat};${to.lng},${to.lat}?geometries=geojson&overview=full`;
        const res = await fetch(url, { signal: AbortSignal.timeout(8000) });

        if (!res.ok) throw new Error(`HTTP ${res.status}`);

        const data = await res.json();
        if (data.code !== 'Ok' || !data.routes?.[0]) throw new Error('No route found');

        const coords      = data.routes[0].geometry.coordinates; // [[lng,lat],...]
        const distanceKm  = data.routes[0].distance / 1000;

        _routeCache.set(key, { coords, distanceKm, fromOSRM: true });

    } catch (err) {
        // Fallback: línea recta Haversine
        _routeCache.set(key, {
            coords:     [[from.lng, from.lat], [to.lng, to.lat]],
            distanceKm: _haversineKm(from.lat, from.lng, to.lat, to.lng),
            fromOSRM:   false,
        });
    }
}

/** Distancia Haversine en kilómetros entre dos coordenadas */
function _haversineKm(lat1, lng1, lat2, lng2) {
    const R    = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a    = Math.sin(dLat / 2) ** 2
        + Math.cos(lat1 * Math.PI / 180)
        * Math.cos(lat2 * Math.PI / 180)
        * Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Fallback de interpolación cuando turf.along() falla.
 * Recorre los segmentos manualmente.
 */
function _polylineFallback(coords, distanceKm) {
    let traveled = 0;
    for (let i = 0; i < coords.length - 1; i++) {
        const [lng1, lat1] = coords[i];
        const [lng2, lat2] = coords[i + 1];
        const segLen = _haversineKm(lat1, lng1, lat2, lng2);
        if (traveled + segLen >= distanceKm) {
            const t = segLen > 0 ? (distanceKm - traveled) / segLen : 0;
            return {
                lat: lat1 + (lat2 - lat1) * t,
                lng: lng1 + (lng2 - lng1) * t,
            };
        }
        traveled += segLen;
    }
    // Más allá del fin de la ruta → último punto
    const last = coords[coords.length - 1];
    return { lat: last[1], lng: last[0] };
}
