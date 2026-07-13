import * as turf from '@turf/turf';

// ============================================================
// pathfinding.js — Pre-cálculo de rutas OSRM + velocidad
//   variable según tipo de vía (avenidas, Calle 32 vs calles).
//
//   Sistema de zonas de velocidad:
//   • Avenida / Av. →  multiplicador 2.5x  (carros/colectivos)
//   • Calle 32      →  multiplicador 2.0x  (vía principal)
//   • Vía normal    →  multiplicador 1.0x  (a pie por calles)
// ============================================================

// Diccionario de rutas: "A→B" → { coords, speedZones, length }
const routes = {};

// ── Palabras clave que identifican vías rápidas ─────────────
const AVENUE_PATTERNS   = [/^av(enida|\.?\s)/i, /\bav\b/i, /boulevard/i, /blvd/i];
const CALLE32_PATTERNS  = [/calle\s*32\b/i, /c\.?\s*32\b/i, /cl\.?\s*32\b/i];

function getMultiplierForRoadName(name = '') {
    if (CALLE32_PATTERNS.some(re => re.test(name)))  return 2.0;
    if (AVENUE_PATTERNS.some(re => re.test(name)))   return 2.5;
    return 1.0;
}

// ============================================================
// _buildSpeedZones — Construye el array de zonas de velocidad
//   a partir de los steps de OSRM (cada step tiene road name).
//   Devuelve: [{ fromKm, toKm, multiplier }, ...]
// ============================================================
function _buildSpeedZones(steps) {
    const zones = [];
    let cumKm = 0;

    steps.forEach(step => {
        const distKm = (step.distance || 0) / 1000;
        const mult   = getMultiplierForRoadName(step.name || '');

        // Fusionar con zona anterior si el multiplicador es igual
        if (zones.length > 0 && zones[zones.length - 1].multiplier === mult) {
            zones[zones.length - 1].toKm = cumKm + distKm;
        } else {
            zones.push({ fromKm: cumKm, toKm: cumKm + distKm, multiplier: mult });
        }
        cumKm += distKm;
    });

    return zones;
}

// ============================================================
// preCalculateRoutes — Llama a OSRM para cada par.
//   Pide steps=true para obtener nombres de vías.
// ============================================================
export async function preCalculateRoutes(routePairs, nodeMap, onProgress) {
    let completed = 0;
    const total = routePairs.length;

    // Procesar en lotes de 5 para no saturar al servidor OSRM (anti-DDoS)
    const chunkSize = 5;
    
    for (let i = 0; i < total; i += chunkSize) {
        const chunk = routePairs.slice(i, i + chunkSize);
        
        const chunkPromises = chunk.map(({ from, to }) => {
            const f = nodeMap[from];
            const t = nodeMap[to];
            if (!f || !t) return Promise.resolve();

            const keyFwd = `${from}→${to}`;
            const keyBwd = `${to}→${from}`;

            const url = `https://router.project-osrm.org/route/v1/foot/${f.lng},${f.lat};${t.lng},${t.lat}?geometries=geojson&overview=full&steps=true&alternatives=true`;

            return fetch(url)
                .then(res => res.json())
                .then(data => {
                    if (data?.routes?.[0]) {
                        const allRoutes = data.routes;
                        const pick   = allRoutes.length > 1 && Math.random() < 0.55 ? 1 : 0;
                        const route  = allRoutes[pick];
                        const coords = route.geometry.coordinates;
                        const steps  = route.legs?.[0]?.steps ?? [];

                        const speedZonesFwd = _buildSpeedZones(steps);
                        const totalKm = coords.length >= 2
                            ? turf.length(turf.lineString(coords), { units: 'kilometers' }) : 0;
                        const speedZonesBwd = [...speedZonesFwd].reverse()
                            .map(z => ({ fromKm: totalKm - z.toKm, toKm: totalKm - z.fromKm, multiplier: z.multiplier }));

                        routes[keyFwd] = { coords, speedZones: speedZonesFwd, length: totalKm };
                        routes[keyBwd] = { coords: [...coords].reverse(), speedZones: speedZonesBwd, length: totalKm };
                    } else {
                        _storeStraightLine(keyFwd, keyBwd, f, t);
                    }
                })
                .catch(() => _storeStraightLine(keyFwd, keyBwd, f, t))
                .finally(() => {
                    completed++;
                    if (onProgress) onProgress(completed, total);
                });
        });

        await Promise.all(chunkPromises);
        
        // Pequeño descanso entre lotes para evitar bloqueos del servidor
        if (i + chunkSize < total) {
            await new Promise(r => setTimeout(r, 250));
        }
    }

    console.log(`[pathfinding] ${Object.keys(routes).length} rutas listas (${total} pares × 2 sentidos).`);
}

// ── Fallback línea recta sin zonas de velocidad ─────────────
function _storeStraightLine(keyFwd, keyBwd, f, t) {
    const coords = [[f.lng, f.lat], [t.lng, t.lat]];
    const len    = turf.length(turf.lineString(coords), { units: 'kilometers' });
    const zone   = [{ fromKm: 0, toKm: len, multiplier: 1.0 }];
    routes[keyFwd] = { coords, speedZones: zone, length: len };
    routes[keyBwd] = { coords: [...coords].reverse(), speedZones: zone, length: len };
}

// ============================================================
// getRoute — Objeto completo {coords, speedZones, length}
// ============================================================
export function getRoute(fromNodeId, toNodeId) {
    return routes[`${fromNodeId}→${toNodeId}`] || null;
}

// ============================================================
// hasRoute — true si la ruta existe y tiene al menos 2 puntos
// ============================================================
export function hasRoute(fromNodeId, toNodeId) {
    const r = routes[`${fromNodeId}→${toNodeId}`];
    return !!(r && r.coords && r.coords.length >= 2);
}

// ============================================================
// getValidDestinations — IDs de nodos alcanzables desde fromId
//   Llamar DESPUÉS de preCalculateRoutes.
// ============================================================
export function getValidDestinations(fromNodeId, allNodeIds) {
    return allNodeIds.filter(id => id !== fromNodeId && hasRoute(fromNodeId, id));
}

// ============================================================
// getSpeedMultiplier — Multiplicador para vehículos/buses
// ============================================================
export function getSpeedMultiplier(route, distanceKm) {
    if (!route?.speedZones) return 1.0;
    const zone = route.speedZones.find(z => distanceKm >= z.fromKm && distanceKm < z.toKm);
    return zone ? zone.multiplier : 1.0;
}

// ============================================================
// getWalkingMultiplier — Peatones EVITAN avenidas principales.
//   Avenues dan factor < 1 (van más despacio/las evitan);
//   calles normales dan 1.0 (paso normal).
// ============================================================
export function getWalkingMultiplier(route, distanceKm) {
    if (!route?.speedZones) return 1.0;
    const zone = route.speedZones.find(z => distanceKm >= z.fromKm && distanceKm < z.toKm);
    if (!zone) return 1.0;
    if (zone.multiplier >= 2.5) return 0.80; // Avenida → peatón la evita
    if (zone.multiplier >= 2.0) return 0.88; // Calle 32 → levemente más lento
    return 1.0;
}

// ============================================================
// getPositionAlongRoute — Coordenada exacta a X km del inicio
// ============================================================
export function getPositionAlongRoute(route, distanceKm) {
    const coords = route?.coords ?? route; // acepta objeto o array legacy
    if (!coords || coords.length < 2) return null;
    try {
        const line    = turf.lineString(coords);
        const totalKm = turf.length(line, { units: 'kilometers' });
        const clamped = Math.min(distanceKm, totalKm * 0.9999);
        const point   = turf.along(line, clamped, { units: 'kilometers' });
        return point.geometry.coordinates; // [lng, lat]
    } catch {
        return coords[0];
    }
}

// ============================================================
// getRouteLength — Distancia total en km
// ============================================================
export function getRouteLength(route) {
    if (route?.length != null) return route.length;   // objeto con .length
    const coords = route?.coords ?? route;             // legacy
    if (!coords || coords.length < 2) return 0;
    try {
        return turf.length(turf.lineString(coords), { units: 'kilometers' });
    } catch { return 0; }
}

// ============================================================
// buildSegmentData — Pre-calcula longitudes acumuladas de la
//   polilínea para que samplePolyline() no llame a turf por tick.
//   @param {Array} coords - [[lng,lat],...]
//   @returns {{ cumDists: number[], totalLen: number }}
// ============================================================
export function buildSegmentData(coords) {
    if (!coords || coords.length < 2) return { cumDists: [0], totalLen: 0 };
    const cumDists = [0];
    let totalLen = 0;
    for (let i = 1; i < coords.length; i++) {
        const [lng1, lat1] = coords[i - 1];
        const [lng2, lat2] = coords[i];
        // Distancia rápida en grados (aproximación euclídea —
        // suficiente para interpolación visual dentro de una ciudad)
        const d = Math.sqrt((lng2 - lng1) ** 2 + (lat2 - lat1) ** 2);
        totalLen += d;
        cumDists.push(totalLen);
    }
    return { cumDists, totalLen };
}

// ============================================================
// samplePolyline — Devuelve la posición {lat,lng} en un
//   progreso t ∈ [0,1] sobre la polilínea, usando los datos
//   pre-calculados por buildSegmentData().
//   @param {Array}  coords       - [[lng,lat],...]
//   @param {Object} segmentData  - { cumDists, totalLen }
//   @param {number} t            - Progreso 0→1
//   @returns {{ lat: number, lng: number } | null}
// ============================================================
export function samplePolyline(coords, segmentData, t) {
    if (!coords || !segmentData || segmentData.totalLen === 0) return null;
    const target = Math.min(t, 0.9999) * segmentData.totalLen;
    const { cumDists } = segmentData;
    // Búsqueda lineal del segmento correspondiente
    let i = 1;
    while (i < cumDists.length - 1 && cumDists[i] < target) i++;
    const segStart = cumDists[i - 1];
    const segEnd   = cumDists[i];
    const segLen   = segEnd - segStart;
    const frac     = segLen > 0 ? (target - segStart) / segLen : 0;
    const [lng1, lat1] = coords[i - 1];
    const [lng2, lat2] = coords[i];
    return {
        lat: lat1 + (lat2 - lat1) * frac,
        lng: lng1 + (lng2 - lng1) * frac,
    };
}

// ============================================================
// randomPointInRadius — Spawn de agentes en zona residencial
// ============================================================
export function randomPointInRadius(centerLng, centerLat, radiusKm) {
    const center = turf.point([centerLng, centerLat]);
    const circle = turf.circle(center, radiusKm, { steps: 32 });
    const bbox   = turf.bbox(circle);
    let point;
    do {
        point = turf.randomPoint(1, { bbox }).features[0];
    } while (!turf.booleanPointInPolygon(point, circle));
    return point.geometry.coordinates;
}
