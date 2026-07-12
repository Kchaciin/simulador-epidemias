import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import * as turf from '@turf/turf';

// ============================================================
// Colores por tipo de nodo
// ============================================================
export const NODE_COLORS = {
    'Residencial': { fill: 'rgba(100, 149, 255, 0.18)', stroke: 'rgba(100, 149, 255, 0.9)' },
    'Educativo/Laboral': { fill: 'rgba(255, 220, 60, 0.18)', stroke: 'rgba(255, 220, 60, 0.9)' },
    'Salud': { fill: 'rgba(80, 220, 130, 0.18)', stroke: 'rgba(80, 220, 130, 0.9)' },
    'Público': { fill: 'rgba(190, 120, 255, 0.18)', stroke: 'rgba(190, 120, 255, 0.9)' },
    'Tránsito': { fill: 'rgba(210, 210, 210, 0.12)', stroke: 'rgba(210, 210, 210, 0.75)' },
    'Comercial': { fill: 'rgba(255, 154, 60, 0.18)', stroke: 'rgba(255, 154, 60, 0.9)' },
    'Gubernamental': { fill: 'rgba(255, 208, 96, 0.18)', stroke: 'rgba(255, 208, 96, 0.9)' },
    'Gastronómico': { fill: 'rgba(255, 107, 157, 0.18)', stroke: 'rgba(255, 107, 157, 0.9)' },
};

// Radio visual por tipo (px @ zoom 14)
const NODE_RADIUS = {
    'Residencial': 20,
    'Educativo/Laboral': 17,
    'Salud': 16,
    'Público': 14,
    'Tránsito': 13,
    'Comercial': 16,
    'Gubernamental': 14,
    'Gastronómico': 11,
};

let _map = null;
let _onNodeClick = null;
// Almacena {marker, node, dot} para todos los nodos label markers
const _labelMarkers = new Map();
// Referencia a todos los pares de ruta (para actualizar al arrastrar)
let _allPairsRef = [];
let _nodeMapRef = {};
// IDs de capas de nodos (para control de opacidad)
const _nodeLayers = [];
// Markers de casas por nodo residencial: nodeId → [{marker, dLng, dLat}]
const _houseMarkersByNode = new Map();

// ============================================================
// initMap
// ============================================================
export function initMap(containerId) {
    _map = new maplibregl.Map({
        container: containerId,
        style: 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json',
        center: [-68.7425, 10.3380],  // centro urbano San Felipe + Independencia
        zoom: 13.4,
        attributionControl: false
    });
    _map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right');
    return _map;
}

export function setNodeClickHandler(fn) {
    _onNodeClick = fn;
}

// ============================================================
// addNodeMarkers — Dibuja círculos GeoJSON + labels clicables
// ============================================================
export function addNodeMarkers(map, nodes) {
    const byType = {};
    nodes.forEach(n => {
        if (!byType[n.tipo]) byType[n.tipo] = [];
        byType[n.tipo].push(n);
    });

    Object.entries(byType).forEach(([tipo, tipoNodes]) => {
        const colors = NODE_COLORS[tipo] || { fill: 'rgba(255,255,255,0.12)', stroke: 'rgba(255,255,255,0.6)' };
        const radius = NODE_RADIUS[tipo] || 13;
        const sourceId = `nodes-${tipo.replace(/[\s/]/g, '-')}`;
        const layerId = `fill-${sourceId}`;
        _nodeLayers.push(layerId);

        map.addSource(sourceId, {
            type: 'geojson',
            data: {
                type: 'FeatureCollection',
                features: tipoNodes.map(n => ({
                    type: 'Feature',
                    properties: { id: n.id, nombre: n.nombre, tipo: n.tipo },
                    geometry: { type: 'Point', coordinates: [n.lng, n.lat] }
                }))
            }
        });

        map.addLayer({
            id: layerId,
            type: 'circle',
            source: sourceId,
            paint: {
                'circle-radius': [
                    'interpolate', ['linear'], ['zoom'],
                    12, radius * 0.7,
                    14, radius,
                    16, radius * 1.4
                ],
                'circle-color': colors.fill,
                'circle-stroke-width': 1.5,
                'circle-stroke-color': colors.stroke,
                'circle-blur': 0.25,
                'circle-opacity': [
                    'case', ['boolean', ['feature-state', 'hover'], false], 1, 0.9
                ],
            }
        });

        // Hover: cursor pointer
        map.on('mouseenter', layerId, () => { map.getCanvas().style.cursor = 'pointer'; });
        map.on('mouseleave', layerId, () => { map.getCanvas().style.cursor = ''; });

        // Click en la capa GeoJSON → disparar callback
        map.on('click', layerId, e => {
            const nodeId = e.features[0]?.properties?.id;
            if (nodeId && _onNodeClick) {
                const fullNode = nodes.find(n => n.id === nodeId);
                if (fullNode) _onNodeClick(fullNode);
            }
        });
    });

    // Labels con nombre — también clicables
    nodes.forEach(node => {
        const colors = NODE_COLORS[node.tipo] || { stroke: 'rgba(255,255,255,0.6)' };

        const wrapper = document.createElement('div');
        wrapper.style.cssText = 'cursor: pointer; display: flex; flex-direction: column; align-items: center;';

        const dot = document.createElement('div');
        dot.style.cssText = `
            width: 8px; height: 8px;
            border-radius: 50%;
            background: ${colors.stroke};
            margin-bottom: 3px;
            box-shadow: 0 0 6px ${colors.stroke};
            transition: transform 0.15s;
        `;

        const label = document.createElement('div');
        label.textContent = node.nombre;
        label.style.cssText = `
            background: rgba(10, 12, 22, 0.88);
            color: ${colors.stroke};
            font: 600 9.5px/1.2 'Inter', sans-serif;
            padding: 2px 6px;
            border-radius: 4px;
            white-space: nowrap;
            border: 1px solid ${colors.stroke.replace('0.9', '0.4')};
            pointer-events: none;
            letter-spacing: 0.02em;
        `;

        wrapper.appendChild(dot);
        wrapper.appendChild(label);

        wrapper.addEventListener('click', () => {
            if (_onNodeClick) _onNodeClick(node);
        });
        wrapper.addEventListener('mouseenter', () => {
            dot.style.transform = 'scale(1.5)';
            label.style.background = `rgba(${_typeRgb(node.tipo)}, 0.2)`;
        });
        wrapper.addEventListener('mouseleave', () => {
            dot.style.transform = 'scale(1)';
            label.style.background = 'rgba(10, 12, 22, 0.88)';
        });

        const marker = new maplibregl.Marker({ element: wrapper, anchor: 'bottom', offset: [0, -4] })
            .setLngLat([node.lng, node.lat])
            .addTo(map);

        // Guardar referencia para drag/drop y actualización de label
        _labelMarkers.set(node.id, { marker, node, dot, wrapper, label });
    });
}

// Actualiza el GeoJSON de route-lines con las posiciones actuales
export function updateRouteLinesSource(map, pairs, nodeMap) {
    const src = map.getSource('route-lines');
    if (!src) return;
    const features = (pairs || _allPairsRef).map(({ from, to }) => {
        const f = (nodeMap || _nodeMapRef)[from];
        const t = (nodeMap || _nodeMapRef)[to];
        if (!f || !t) return null;
        return {
            type: 'Feature',
            geometry: { type: 'LineString', coordinates: [[f.lng, f.lat], [t.lng, t.lat]] }
        };
    }).filter(Boolean);
    src.setData({ type: 'FeatureCollection', features });

    // También actualizar el GeoJSON de cada tipo de nodo
    const byType = {};
    Object.values(nodeMap || _nodeMapRef).forEach(n => {
        if (!n.tipo) return;
        if (!byType[n.tipo]) byType[n.tipo] = [];
        byType[n.tipo].push(n);
    });
    Object.entries(byType).forEach(([tipo, ns]) => {
        const sourceId = `nodes-${tipo.replace(/[\s/]/g, '-')}`;
        const s = map.getSource(sourceId);
        if (s) s.setData({
            type: 'FeatureCollection', features:
                ns.map(n => ({
                    type: 'Feature',
                    properties: { id: n.id, nombre: n.nombre, tipo: n.tipo },
                    geometry: { type: 'Point', coordinates: [n.lng, n.lat] }
                }))
        });
    });
}

// ============================================================
// addRouteLines — Líneas tenues entre nodos conectados
// ============================================================
export function addRouteLines(map, routePairs, nodeMap) {
    _allPairsRef = routePairs;   // guardar para actualizaciones
    _nodeMapRef = nodeMap;
    const features = routePairs.map(({ from, to }) => {
        const f = nodeMap[from];
        const t = nodeMap[to];
        if (!f || !t) return null;
        return {
            type: 'Feature',
            geometry: { type: 'LineString', coordinates: [[f.lng, f.lat], [t.lng, t.lat]] }
        };
    }).filter(Boolean);

    map.addSource('route-lines', {
        type: 'geojson', data: { type: 'FeatureCollection', features }
    });
    map.addLayer({
        id: 'route-lines-layer', type: 'line', source: 'route-lines',
        paint: { 'line-color': 'rgba(180,200,255,0.07)', 'line-width': 1.2, 'line-dasharray': [3, 5] }
    });
}

// ── Helper: devuelve el "r, g, b" del color de un tipo ──────
function _typeRgb(tipo) {
    const stroke = (NODE_COLORS[tipo] || { stroke: '255,255,255' }).stroke;
    const m = stroke.match(/[\d.]+/g);
    return m ? `${m[0]}, ${m[1]}, ${m[2]}` : '255,255,255';
}

// ============================================================
// addResidentialZones — Zonas residenciales como contenedores
//   visuales con iconos de casas. No son nodos de simulación,
//   son solo capas visuales que muestran dónde vive la gente.
// ============================================================
export function addResidentialZones(map, residentialNodes) {
    // Capa de área difuminada (halo de la zona)
    map.addSource('res-zones', {
        type: 'geojson',
        data: {
            type: 'FeatureCollection',
            features: residentialNodes.map(n => ({
                type: 'Feature',
                properties: { id: n.id, nombre: n.nombre },
                geometry: { type: 'Point', coordinates: [n.lng, n.lat] }
            }))
        }
    });

    map.addLayer({
        id: 'res-zones-halo',
        type: 'circle',
        source: 'res-zones',
        paint: {
            'circle-radius': [
                'interpolate', ['linear'], ['zoom'],
                12, 30,
                14, 55,
                16, 90
            ],
            'circle-color': 'rgba(100, 149, 255, 0.06)',
            'circle-blur': 1.0,
            'circle-stroke-width': 1,
            'circle-stroke-color': 'rgba(100, 149, 255, 0.18)',
        }
    });

    // Casitas: HTML Markers con emoji 🏠 — se renderizan bien en cualquier tileset
    residentialNodes.forEach(node => {
        const zoneKm = (node.radio ?? 180) / 1000;
        const spread = zoneKm * 0.72;
        const count = Math.min(14, Math.round(node.capacidad * 0.28) + 5);
        const center = turf.point([node.lng, node.lat]);
        let seed = node.id.split('').reduce((s, c) => s + c.charCodeAt(0), 0);

        const nodeHouses = [];

        for (let i = 0; i < count; i++) {
            seed = (seed * 16807 + i * 31) % 2147483647;
            const r1 = (seed % 1000) / 1000;
            seed = (seed * 16807 + 17) % 2147483647;
            const r2 = (seed % 1000) / 1000;
            const bearing = r1 * 360;
            const distKm = (0.18 + r2 * 0.82) * spread;
            const pt = turf.destination(center, distKm, bearing, { units: 'kilometers' });
            const [lng, lat] = pt.geometry.coordinates;

            // Guardar offset relativo al centro del nodo para poder moverlas al arrastrar
            const dLng = lng - node.lng;
            const dLat = lat - node.lat;

            const el = document.createElement('div');
            el.className = 'house-marker';
            el.textContent = '🏠';
            el.style.cssText = `
                font-size: 13px;
                line-height: 1;
                filter: drop-shadow(0 0 3px rgba(100,149,255,0.7));
                cursor: default;
                pointer-events: none;
                transition: opacity 0.4s;
            `;

            const m = new maplibregl.Marker({ element: el, anchor: 'center' })
                .setLngLat([lng, lat])
                .addTo(map);

            nodeHouses.push({ marker: m, dLng, dLat });
        }

        _houseMarkersByNode.set(node.id, nodeHouses);
    });

    // Escalar las casitas suavemente (lineal) según el zoom
    map.on('zoom', () => {
        const zoom = map.getZoom();
        // Crecimiento suave: a zoom 13.5 ~ 14px, a zoom 16.5 ~ 26px
        const size = Math.max(10, (zoom - 10) * 4);
        
        document.querySelectorAll('.house-marker').forEach(el => {
            el.style.fontSize = `${size}px`;
        });
    });

    map.fire('zoom');
}

// ============================================================
// enableDraggableNodes — Reutiliza _labelMarkers de addNodeMarkers.
//   NO crea marcadores nuevos → elimina el zoom bug.
//   Al arrastrar: actualiza node.lng/lat + route-lines + círculos.
// ============================================================
export function enableDraggableNodes(map, enabled, _nodes, onDragEnd) {
    _labelMarkers.forEach(({ marker, node, wrapper }) => {
        marker.setDraggable(enabled);
        wrapper.style.cursor = enabled ? 'grab' : 'pointer';
        wrapper.style.outline = enabled ? '1.5px dashed rgba(255,220,60,0.6)' : 'none';
        wrapper.style.borderRadius = '4px';

        if (!enabled) return;

        const isResidential = node.tipo === 'Residencial';
        const houses = isResidential ? (_houseMarkersByNode.get(node.id) ?? []) : [];

        const onDrag = () => {
            const { lng, lat } = marker.getLngLat();
            node.lng = lng; node.lat = lat;
            updateRouteLinesSource(map);
            // Mover las casitas junto con el nodo
            houses.forEach(({ marker: hm, dLng, dLat }) => {
                hm.setLngLat([lng + dLng, lat + dLat]);
            });
        };
        const onEnd = () => {
            const { lng, lat } = marker.getLngLat();
            node.lng = lng; node.lat = lat;
            updateRouteLinesSource(map);
            houses.forEach(({ marker: hm, dLng, dLat }) => {
                hm.setLngLat([lng + dLng, lat + dLat]);
            });
            if (onDragEnd) onDragEnd(node);
        };
        // Limpiar y re-registrar (MapLibre no acumula duplicados con off+on)
        marker.off('drag', onDrag);
        marker.off('dragend', onEnd);
        marker.on('drag', onDrag);
        marker.on('dragend', onEnd);
    });
}



// ============================================================
// addAreaBoundary (stub)
// ============================================================
export function addAreaBoundary(map) {
    // Si hay un GeoJSON del área de San Felipe, se añade aquí.
    // De momento, función vacía para evitar errores.
}

// ============================================================
// addSingleNodeMarker
// ============================================================
export function addSingleNodeMarker(map, node) {
    const colors = NODE_COLORS[node.tipo] || { stroke: 'rgba(255,255,255,0.6)' };

    const wrapper = document.createElement('div');
    wrapper.style.cssText = 'cursor: pointer; display: flex; flex-direction: column; align-items: center;';

    const dot = document.createElement('div');
    dot.style.cssText = `
        width: 8px; height: 8px;
        border-radius: 50%;
        background: ${colors.stroke};
        margin-bottom: 3px;
        box-shadow: 0 0 6px ${colors.stroke};
        transition: transform 0.15s;
    `;

    const label = document.createElement('div');
    label.textContent = node.nombre;
    label.style.cssText = `
        background: rgba(10, 12, 22, 0.88);
        color: ${colors.stroke};
        font: 600 9.5px/1.2 'Inter', sans-serif;
        padding: 2px 6px;
        border-radius: 4px;
        white-space: nowrap;
        border: 1px solid ${colors.stroke.replace('0.9', '0.4')};
        pointer-events: none;
        letter-spacing: 0.02em;
    `;

    wrapper.appendChild(dot);
    wrapper.appendChild(label);

    wrapper.addEventListener('click', () => {
        if (_onNodeClick) _onNodeClick(node);
    });
    wrapper.addEventListener('mouseenter', () => {
        dot.style.transform = 'scale(1.5)';
        label.style.background = `rgba(${_typeRgb(node.tipo)}, 0.2)`;
    });
    wrapper.addEventListener('mouseleave', () => {
        dot.style.transform = 'scale(1)';
        label.style.background = 'rgba(10, 12, 22, 0.88)';
    });

    const marker = new maplibregl.Marker({ element: wrapper, anchor: 'bottom', offset: [0, -4] })
        .setLngLat([node.lng, node.lat])
        .addTo(map);

    _labelMarkers.set(node.id, { marker, node, dot, wrapper, label });

    updateRouteLinesSource(map);
}

// ============================================================
// addDynamicRoute
// ============================================================
export function addDynamicRoute(map, nodeA, nodeB) {
    _allPairsRef.push({ from: nodeA.id, to: nodeB.id });
    updateRouteLinesSource(map);
}

// ============================================================
// setNodesOpacity — Alterna transparencia de nodos (sin casas)
//   fade=true  → nodos casi invisibles para ver agentes
//   fade=false → opacidad normal
// ============================================================
export function setNodesOpacity(map, fade) {
    const circleOpacity = fade ? 0.06 : 0.9;
    const strokeOpacity = fade ? 0.08 : 1.0;
    const haloOpacity = fade ? 0.02 : 0.06;

    // Capas GeoJSON de círculos de nodos
    _nodeLayers.forEach(layerId => {
        if (!map.getLayer(layerId)) return;
        map.setPaintProperty(layerId, 'circle-opacity', circleOpacity);
        map.setPaintProperty(layerId, 'circle-stroke-opacity', strokeOpacity);
    });

    // Halo de zonas residenciales
    if (map.getLayer('res-zones-halo')) {
        map.setPaintProperty('res-zones-halo', 'circle-opacity', haloOpacity);
        map.setPaintProperty('res-zones-halo', 'circle-stroke-opacity', fade ? 0.04 : 0.18);
    }

    // Labels HTML de nodos (menos las casas, que tienen pointer-events:none)
    _labelMarkers.forEach(({ wrapper }) => {
        wrapper.style.opacity = fade ? '0.08' : '1';
    });
}

// ============================================================
// refreshNodeLabel — Actualiza el texto del label HTML de un
//   nodo en el mapa tras editar su nombre desde el panel.
// ============================================================
export function refreshNodeLabel(nodeId, nombre) {
    const entry = _labelMarkers.get(nodeId);
    if (entry?.label) entry.label.textContent = nombre;
}
