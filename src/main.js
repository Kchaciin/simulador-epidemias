import './style.css';
import {
    initMap, addNodeMarkers, addRouteLines, addResidentialZones,
    setNodeClickHandler, enableDraggableNodes,
    addAreaBoundary, addSingleNodeMarker, addDynamicRoute,
    setNodesOpacity, refreshNodeLabel
} from './ui/map.js';
import { Renderer, AGENT_COLORS } from './ui/renderer.js';
import { NodePanel } from './ui/nodePanel.js';
import { GameClock } from './ui/clockWidget.js';
import { NodeAdder } from './ui/nodeAdder.js';
import {
    preCalculateRoutes, getRoute, getPositionAlongRoute,
    getRouteLength, getWalkingMultiplier,
    getValidDestinations, randomPointInRadius, hasRoute
} from './engine/pathfinding.js';
import { NODES, NODE_MAP, ROUTE_PAIRS, RESIDENTIAL_NODES } from './config/nodes.js';

// ── Constantes ───────────────────────────────────────────────
const TOTAL_AGENTS    = 150;
const WALK_SPEED_MIN  = 0.00042;
const WALK_SPEED_MAX  = 0.00060;
const WAIT_MIN        = 80;
const WAIT_MAX        = 320;
const ALL_NODE_IDS    = NODES.map(n => n.id);

// ── Persistencia completa de nodos en localStorage ───────────
const LS_KEY       = 'simulador_node_data_v2';
const LS_KEY_EXTRA = 'simulador_extra_nodes_v1'; // Nodos agregados en runtime

// Campos que se persisten por nodo (atributos editables)
const NODE_FIELDS = ['lat', 'lng', 'nombre', 'descripcion', 'capacidad', 'tiene_agua', 'es_cerrado'];

/** Guarda atributos editables de TODOS los nodos (originales + extra) */
function _saveNodeData() {
    const saved = {};
    NODES.forEach(n => {
        saved[n.id] = {};
        NODE_FIELDS.forEach(f => { saved[n.id][f] = n[f]; });
    });
    localStorage.setItem(LS_KEY, JSON.stringify(saved));
}

/** Guarda nodos extra completos (creados en runtime) + sus pares de ruta */
function _saveExtraNodes(extraNodes, extraPairs) {
    localStorage.setItem(LS_KEY_EXTRA, JSON.stringify({ nodes: extraNodes, pairs: extraPairs }));
}

/** Al arrancar: restaura atributos editables de nodos originales */
function _loadNodeData() {
    try {
        const raw = localStorage.getItem(LS_KEY);
        if (!raw) return;
        const saved = JSON.parse(raw);
        NODES.forEach(n => {
            if (!saved[n.id]) return;
            NODE_FIELDS.forEach(f => {
                if (saved[n.id][f] !== undefined) {
                    n[f] = saved[n.id][f];
                    NODE_MAP[n.id][f] = saved[n.id][f];
                }
            });
        });
        console.log('[simulador] Datos de nodos restaurados desde localStorage.');
    } catch (e) {
        console.warn('[simulador] No se pudieron cargar datos guardados:', e);
    }
}

/**
 * Al arrancar: reconstruye nodos extra en NODES/NODE_MAP/ROUTE_PAIRS.
 * Devuelve { restoredNodes, restoredPairs } para que el mapa los renderice.
 */
function _loadExtraNodes() {
    try {
        const raw = localStorage.getItem(LS_KEY_EXTRA);
        if (!raw) return { restoredNodes: [], restoredPairs: [] };
        const { nodes: savedNodes, pairs: savedPairs } = JSON.parse(raw);
        const restoredNodes = [];
        const restoredPairs = [];
        (savedNodes || []).forEach(n => {
            if (!NODE_MAP[n.id]) {  // evitar duplicados
                NODES.push(n);
                NODE_MAP[n.id] = n;
                restoredNodes.push(n);
            }
        });
        (savedPairs || []).forEach(p => {
            const exists = ROUTE_PAIRS.some(rp => rp.from === p.from && rp.to === p.to);
            if (!exists) {
                ROUTE_PAIRS.push(p);
                restoredPairs.push(p);
            }
        });
        if (restoredNodes.length)
            console.log(`[simulador] ${restoredNodes.length} nodos extra restaurados.`);
        return { restoredNodes, restoredPairs };
    } catch (e) {
        console.warn('[simulador] No se pudieron cargar nodos extra:', e);
        return { restoredNodes: [], restoredPairs: [] };
    }
}

// Aplicar datos guardados ANTES de renderizar
_loadNodeData();
const { restoredNodes: _restoredNodes, restoredPairs: _restoredPairs } = _loadExtraNodes();

// ─── HTML base ──────────────────────────────────────────────
document.querySelector('#app').innerHTML = `
<div id="map"></div>
<div id="loading-overlay">
    <h2>Calculando rutas — San Felipe &amp; Independencia</h2>
    <div id="loading-bar-wrap"><div id="loading-bar"></div></div>
    <span id="loading-text">0 / ${ROUTE_PAIRS.length} rutas</span>
</div>
<div id="clock-widget"></div>
<div id="node-panel">
  <div id="panel-header">
    <div class="panel-header-row">
      <button id="btn-toggle-edit" class="hdr-btn">✏️ Editar</button>
      <button id="node-panel-close" class="hdr-btn close-btn">✕</button>
    </div>
    <div class="panel-icon" id="panel-icon">📍</div>
    <div id="panel-nombre">—</div>
    <span id="panel-badge">—</span>
  </div>
  <div id="panel-body">
    <div id="panel-view-mode" style="display:flex;flex-direction:column;gap:14px">
      <div class="panel-section">
        <div class="panel-section-title">Descripción</div>
        <div id="panel-desc" class="panel-desc-text">—</div>
      </div>
      <div class="panel-section">
        <div class="panel-section-title">Capacidad y entorno</div>
        <div class="panel-stats">
          <div class="stat-card"><div class="stat-label">Capacidad</div><div class="stat-value" id="panel-cap-val">—</div></div>
          <div class="stat-card"><div class="stat-label">Espacio</div><div class="stat-value" id="panel-cerrado-val">—</div></div>
          <div class="stat-card stat-full"><div class="stat-label">Agua estancada</div><div class="stat-value" id="panel-agua-val">—</div></div>
        </div>
      </div>
      <div class="panel-section">
        <div class="panel-section-title">Riesgo por tipo de contagio</div>
        <div id="panel-risks"></div>
      </div>
      <div class="panel-section">
        <div class="panel-section-title">Coordenadas GPS</div>
        <div id="panel-coord" class="panel-coord">—</div>
      </div>
    </div>
    <div id="panel-edit-mode" style="display:none;flex-direction:column;gap:12px">
      <div class="panel-section">
        <div class="panel-section-title">Editar atributos del nodo</div>
        <div class="edit-form">
          <label class="edit-label"><span>Nombre</span><input id="edit-nombre" type="text" class="edit-input"></label>
          <label class="edit-label"><span>Descripción</span><textarea id="edit-desc" class="edit-textarea" rows="3"></textarea></label>
          <label class="edit-label"><span>Capacidad máxima</span><input id="edit-cap" type="number" min="1" max="500" class="edit-input"></label>
          <label class="edit-check"><input id="edit-agua" type="checkbox"><span>Agua estancada <em>(↑ vectorial e hídrico)</em></span></label>
          <label class="edit-check"><input id="edit-cerrado" type="checkbox"><span>Espacio cerrado <em>(↑ aéreo y fómites)</em></span></label>
          <div class="edit-actions">
            <button id="btn-save-node" class="btn-save">💾 Guardar</button>
            <button id="btn-cancel-edit" class="btn-cancel">Cancelar</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>
<div id="legend">
    <h3>Nodos</h3>
    <div class="legend-item"><div class="legend-ring" style="border-color:rgba(100,149,255,0.9)"></div>Residencial</div>
    <div class="legend-item"><div class="legend-ring" style="border-color:rgba(255,220,60,0.9)"></div>Educativo/Laboral</div>
    <div class="legend-item"><div class="legend-ring" style="border-color:rgba(80,220,130,0.9)"></div>Salud</div>
    <div class="legend-item"><div class="legend-ring" style="border-color:rgba(190,120,255,0.9)"></div>Público</div>
    <div class="legend-item"><div class="legend-ring" style="border-color:rgba(210,210,210,0.75)"></div>Tránsito</div>
    <div class="legend-item"><div class="legend-ring" style="border-color:rgba(255,154,60,0.9)"></div>Comercial</div>
    <div class="legend-item"><div class="legend-ring" style="border-color:rgba(255,208,96,0.9)"></div>Gubernamental</div>
    <div class="legend-item"><div class="legend-ring" style="border-color:rgba(255,107,157,0.9)"></div>Gastronómico</div>
    <h3>Agentes</h3>
    <div class="legend-item"><div class="legend-dot" style="background:${AGENT_COLORS.susceptible}"></div>Susceptible</div>
    <div class="legend-item"><div class="legend-dot" style="background:${AGENT_COLORS.expuesto}"></div>Expuesto</div>
    <div class="legend-item"><div class="legend-dot" style="background:${AGENT_COLORS.infectado}"></div>Infectado</div>
    <div class="legend-item"><div class="legend-dot" style="background:${AGENT_COLORS.recuperado}"></div>Recuperado</div>
    <div class="legend-item"><div class="legend-dot" style="background:${AGENT_COLORS.vacunado}"></div>Vacunado</div>
    <div style="margin-top:10px;border-top:1px solid var(--border);padding-top:10px">
      <button id="btn-drag-nodes" class="legend-tool-btn">🖱️ Mover Nodos</button>
      <button id="btn-3d-toggle"  class="legend-tool-btn">🏙️ Vista 3D</button>
      <button id="btn-add-node"   class="legend-tool-btn" style="background:rgba(100,180,255,0.1);border-color:rgba(100,180,255,0.25);">➕ Agregar Nodo</button>
      <button id="btn-node-fade"  class="legend-tool-btn" style="background:rgba(255,200,60,0.08);border-color:rgba(255,200,60,0.25);">👁️ Ocultar Nodos</button>
    </div>
</div>
<div id="save-toast"></div>`;

// ── DOM refs ─────────────────────────────────────────────────
const loadingOverlay = document.getElementById('loading-overlay');
const loadingBar     = document.getElementById('loading-bar');
const loadingText    = document.getElementById('loading-text');
function updateProgress(done, total) {
    loadingBar.style.width  = Math.round((done / total) * 100) + '%';
    loadingText.textContent = `${done} / ${total} rutas`;
}

// ── Toast helper reutilizable ─────────────────────────────────
let _toastTimer = null;
function _showToast(msg) {
    const el = document.getElementById('save-toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('visible');
    clearTimeout(_toastTimer);
    _toastTimer = setTimeout(() => el.classList.remove('visible'), 2500);
}

// ============================================================
// start
// ============================================================
async function start() {
    const map = initMap('map');
    const panel = new NodePanel(node => {
        // Persistir todos los atributos del nodo al guardarlo
        _saveNodeData();
        // Actualizar el label en el mapa si cambió el nombre
        refreshNodeLabel(node.id, node.nombre);
        _showToast(`✅ ${node.nombre} actualizado`);
    });
    setNodeClickHandler(node => panel.show(node));

    await new Promise(resolve => map.on('load', resolve));

    // Orden de capas: primero el contorno del área
    addAreaBoundary(map);
    addRouteLines(map, ROUTE_PAIRS, NODE_MAP);
    addResidentialZones(map, RESIDENTIAL_NODES);
    addNodeMarkers(map, NODES);

    // Renderizar nodos extra guardados en localStorage
    _restoredNodes.forEach(n => addSingleNodeMarker(map, n));

    await preCalculateRoutes(ROUTE_PAIRS, NODE_MAP, updateProgress);
    // Pre-calcular las rutas de nodos extra en silencio (ya estaban guardadas en ROUTE_PAIRS)
    if (_restoredPairs.length)
        await preCalculateRoutes(_restoredPairs, NODE_MAP, null).catch(() => {});
    loadingOverlay.classList.add('hidden');

    const renderer = new Renderer(map);

    // ── Crear agentes ───────────────────────────────────────
    const agents = [];
    for (let i = 0; i < TOTAL_AGENTS; i++) {
        const resNode    = RESIDENTIAL_NODES[i % RESIDENTIAL_NODES.length];
        const validDests = getValidDestinations(resNode.id, ALL_NODE_IDS)
            .filter(id => id !== resNode.id)
            .map(id => NODE_MAP[id])
            .filter(Boolean);
        if (!validDests.length) continue;

        const destNode = validDests[Math.floor(Math.random() * validDests.length)];
        const spawnPos = randomPointInRadius(resNode.lng, resNode.lat, resNode.radio / 1000);
        const route    = getRoute(resNode.id, destNode.id);
        const routeLen = route ? getRouteLength(route) : 0;
        if (!route || routeLen < 0.001) continue;

        agents.push({
            id:           i,
            lng:          spawnPos[0],
            lat:          spawnPos[1],
            estado:       'susceptible',
            color:        AGENT_COLORS.susceptible,
            radius:       3,
            route, routeLen,
            distance:     Math.random() * routeLen * 0.4,
            speed:        WALK_SPEED_MIN + Math.random() * (WALK_SPEED_MAX - WALK_SPEED_MIN),
            fromNode:     resNode.id,
            homeNode:     resNode.id,
            toNode:       destNode.id,
            destLng:      destNode.lng,
            destLat:      destNode.lat,
            // Empiezan dormidos con un despertar escalonado al inicio (7am)
            // wakeDelay: ticks antes de salir de casa la primera vez
            state:        'sleeping',
            wakeDelay:    Math.floor(Math.random() * 1200), // ~0-2.5 min de juego
            waitRemaining: 0,
        });
    }

    // ── Nodos arrastrables ───────────────────────────────────
    let dragActive = false;
    const btnDrag = document.getElementById('btn-drag-nodes');
    btnDrag?.addEventListener('click', () => {
        dragActive = !dragActive;
        enableDraggableNodes(map, dragActive, NODES, node => {
            NODE_MAP[node.id].lat = node.lat;
            NODE_MAP[node.id].lng = node.lng;
            // Guardar todos los datos al soltar
            _saveNodeData();
            _showToast(`💾 ${node.nombre} guardado`);
        });
        btnDrag.textContent  = dragActive ? '✅ Mover Nodos (ON)' : '🖱️ Mover Nodos';
        btnDrag.style.background = dragActive ? 'rgba(100,200,100,0.25)' : '';
        map.getCanvas().style.cursor = dragActive ? 'grab' : '';
    });

    // Doble click en el botón drag → resetear posiciones
    btnDrag?.addEventListener('dblclick', (e) => {
        e.stopPropagation();
        if (confirm('¿Resetear todos los nodos a sus valores originales? (posición, nombre y atributos)')) {
            localStorage.removeItem(LS_KEY);
            localStorage.removeItem(LS_KEY_EXTRA);
            localStorage.removeItem('simulador_node_id_counter');
            location.reload();
        }
    });

    // ── Botón Vista 3D ───────────────────────────────────────
    let is3D = false;
    const btn3D = document.getElementById('btn-3d-toggle');
    btn3D?.addEventListener('click', () => {
        is3D = !is3D;
        map.easeTo({
            pitch:   is3D ? 55 : 0,
            bearing: is3D ? -20 : 0,
            zoom:    is3D ? 15 : 13.3,
            center:  is3D ? [-68.7425, 10.3380] : [-68.7425, 10.3380],
            duration: 1200,
        });
        btn3D.textContent = is3D ? '🗺️ Vista 2D' : '🏙️ Vista 3D';
        btn3D.style.background = is3D ? 'rgba(100,160,255,0.25)' : '';
    });

    // ── Botón Ocultar Nodos (transparencia) ─────────────────
    let nodesFaded = false;
    const btnFade = document.getElementById('btn-node-fade');
    btnFade?.addEventListener('click', () => {
        nodesFaded = !nodesFaded;
        setNodesOpacity(map, nodesFaded);
        btnFade.textContent      = nodesFaded ? '👁️ Mostrar Nodos' : '👁️ Ocultar Nodos';
        btnFade.style.background = nodesFaded ? 'rgba(255,200,60,0.22)' : '';
        btnFade.style.borderColor= nodesFaded ? 'rgba(255,200,60,0.5)' : '';
    });

    // ── NodeAdder — Agregar nodos en tiempo real ─────────────
    const _extraNodes = [..._restoredNodes];
    const _extraPairs = [..._restoredPairs];
    const nodeAdder = new NodeAdder({
        map,
        nodes:      NODES,
        nodeMap:    NODE_MAP,
        routePairs: ROUTE_PAIRS,
        onNodeAdded: async (node, newPairs) => {
            // 1. Agregar visual al mapa
            addSingleNodeMarker(map, node);

            // 2. Dibujar las líneas de ruta nuevas
            const uniquePairs = newPairs.filter(p => p.from === node.id);
            uniquePairs.forEach(pair => {
                const other = NODE_MAP[pair.to];
                if (other) addDynamicRoute(map, node, other);
            });

            // 3. Pre-calcular rutas OSRM para los pares nuevos
            //    (silencioso, sin barra de progreso)
            try {
                await preCalculateRoutes(newPairs, NODE_MAP, null);
            } catch(e) {
                console.warn('[NodeAdder] route calc error:', e);
            }

            // 4. Actualizar los destinos válidos para agentes existentes
            ALL_NODE_IDS.push(node.id);

            // 5. Persistir el nodo extra para sobrevivir recargas
            _extraNodes.push(node);
            newPairs.forEach(p => _extraPairs.push(p));
            _saveExtraNodes(_extraNodes, _extraPairs);
        }
    });

    const btnAdd = document.getElementById('btn-add-node');
    btnAdd?.addEventListener('click', () => {
        const isOpen = nodeAdder.isOpen;
        nodeAdder.toggle();
        btnAdd.textContent       = isOpen ? '➕ Agregar Nodo' : '✕ Cerrar';
        btnAdd.style.background  = isOpen ? 'rgba(100,180,255,0.1)' : 'rgba(100,180,255,0.22)';
        btnAdd.style.borderColor = isOpen ? 'rgba(100,180,255,0.25)' : 'rgba(100,180,255,0.5)';
        // Posicionar el panel encima del botón
        const rect = btnAdd.getBoundingClientRect();
        const panel = document.getElementById('na-panel');
        if (panel) {
            panel.style.left   = rect.left + 'px';
            panel.style.bottom = (window.innerHeight - rect.top + 8) + 'px';
            panel.style.top    = 'auto';
        }
    });

    // ── Reloj ────────────────────────────────────────────────
    const clock = new GameClock('clock-widget');

    // ── Game loop ────────────────────────────────────────────
    function tick() {
        clock.advance();
        renderer.setNight(clock.isNight);

        if (!clock.isPaused) {
            agents.forEach(agent => {
                const staysOut = _agentStaysOutside(clock, agent.id);

                if (clock.isHometime && !staysOut) {
                    if (agent.state !== 'sleeping' && agent.state !== 'going_home') {
                        _sendAgentHome(agent);
                    }
                } else if (agent.state === 'sleeping' && !clock.isHometime) {
                    // Despertar escalonado: cuenta regresiva del wakeDelay
                    if (agent.wakeDelay > 0) {
                        agent.wakeDelay--;
                        // Durante el delay, mantener posición dentro de la casa (no teleportar)
                    } else {
                        // Ya es hora: salir de casa gradualmente
                        const home = NODE_MAP[agent.homeNode];
                        if (home) {
                            const pos = randomPointInRadius(home.lng, home.lat, (home.radio ?? 180) / 1000);
                            agent.lng = pos[0];
                            agent.lat = pos[1];
                        }
                        agent.state         = 'waiting';
                        agent.fromNode      = agent.homeNode || agent.fromNode;
                        agent.waitRemaining = WAIT_MIN + Math.floor(Math.random() * (WAIT_MAX - WAIT_MIN));
                    }
                }
                _tickAgent(agent, clock);
            });
        }

        renderer.drawAgents(agents);
        requestAnimationFrame(tick);
    }
    tick();
}

// ============================================================
// Comportamiento nocturno y destinos
// ============================================================
function _agentStaysOutside(clock, agentId) {
    if (!clock.isHometime) return true;
    return ((agentId * 7919 + 42) % 1000) / 1000 < clock.outdoorStayChance;
}

function _sendAgentHome(agent) {
    const homeNode = NODE_MAP[agent.homeNode];
    if (!homeNode) { agent.state = 'sleeping'; return; }

    if (agent.fromNode === agent.homeNode) {
        const pos = randomPointInRadius(homeNode.lng, homeNode.lat, homeNode.radio / 1000);
        agent.lng = pos[0];
        agent.lat = pos[1];
        agent.route     = null;
        agent.state     = 'sleeping';
        agent.wakeDelay = Math.floor(Math.random() * 1200); // reset para el próximo amanecer
        return;
    }

    const homeRoute = getRoute(agent.fromNode, agent.homeNode);
    if (homeRoute && getRouteLength(homeRoute) > 0.001) {
        agent.toNode   = agent.homeNode;
        agent.destLng  = homeNode.lng;
        agent.destLat  = homeNode.lat;
        agent.route    = homeRoute;
        agent.routeLen = getRouteLength(homeRoute);
        agent.distance = 0;
        agent.state    = 'going_home';
    } else {
        const pos = randomPointInRadius(homeNode.lng, homeNode.lat, homeNode.radio / 1000);
        agent.lng = pos[0]; agent.lat = pos[1];
        agent.fromNode  = agent.homeNode;
        agent.route     = null;
        agent.state     = 'sleeping';
        agent.wakeDelay = Math.floor(Math.random() * 1200);
    }
}

function _pickDestination(agent, fromNodeId, clock) {
    const pool = getValidDestinations(fromNodeId, ALL_NODE_IDS)
        .filter(id => id !== fromNodeId)
        .map(id => NODE_MAP[id])
        .filter(Boolean);
    if (!pool.length) return null;

    // Evitar quedarse en casa durante el día; por la tarde, sesgo a comida
    let candidates = pool.filter(n => n.id !== agent.homeNode || pool.length === 1);
    if (!candidates.length) candidates = pool;

    if (clock.isEvening) {
        const food = candidates.filter(n =>
            n.tipo === 'Gastronómico' || n.tipo === 'Comercial' || n.id === agent.homeNode
        );
        if (food.length && Math.random() < 0.45) {
            return food[Math.floor(Math.random() * food.length)];
        }
    }

    return candidates[Math.floor(Math.random() * candidates.length)];
}

// ============================================================
// _tickAgent
// ============================================================
function _tickAgent(agent, clock) {
    if (agent.state === 'sleeping') return;

    // ── Yendo a casa ────────────────────────────────────
    if (agent.state === 'going_home') {
        if (!agent.route) {
            agent.state     = 'sleeping';
            agent.wakeDelay = Math.floor(Math.random() * 900);
            return;
        }
        const rush = clock?.isDeepNight ? 3.2 : clock?.isEvening ? 2.4 : 2.0;
        agent.distance += agent.speed * rush;
        if (agent.distance >= agent.routeLen) {
            agent.lng       = agent.destLng ?? agent.lng;
            agent.lat       = agent.destLat ?? agent.lat;
            agent.fromNode  = agent.homeNode;
            agent.state     = 'sleeping';
            agent.wakeDelay = Math.floor(Math.random() * 900);
            return;
        }
        const pos = getPositionAlongRoute(agent.route, agent.distance);
        if (pos && isFinite(pos[0])) { agent.lng = pos[0]; agent.lat = pos[1]; }
        else { agent.state = 'sleeping'; agent.wakeDelay = Math.floor(Math.random() * 900); }
        return;
    }

    // ── Recién llegado ────────────────────────────────────────
    if (agent.state === 'just_arrived') {
        agent.lng      = agent.destLng;
        agent.lat      = agent.destLat;
        agent.fromNode = agent.toNode;
        agent.state    = 'waiting';
        agent.waitRemaining = WAIT_MIN + Math.floor(Math.random() * (WAIT_MAX - WAIT_MIN));
        return;
    }

    // ── Esperando en nodo ─────────────────────────────────────
    if (agent.state === 'waiting') {
        if (clock?.isHometime && !_agentStaysOutside(clock, agent.id)) {
            _sendAgentHome(agent);
            return;
        }
        if (--agent.waitRemaining > 0) return;

        const dest = _pickDestination(agent, agent.fromNode, clock);
        if (!dest) { _resetToHome(agent); return; }
        const route    = getRoute(agent.fromNode, dest.id);
        const routeLen = route ? getRouteLength(route) : 0;
        if (!route || routeLen < 0.001) { _resetToHome(agent); return; }

        agent.toNode       = dest.id;
        agent.destLng      = dest.lng;
        agent.destLat      = dest.lat;
        agent.route        = route;
        agent.routeLen     = routeLen;
        agent.distance     = 0;
        agent.state        = 'moving';
        return;
    }

    // ── Caminando ─────────────────────────────────────────────
    if (agent.state === 'moving') {
        if (clock?.isHometime && !_agentStaysOutside(clock, agent.id)) {
            _sendAgentHome(agent);
            return;
        }
        if (!agent.route) { _resetToHome(agent); return; }
        const mult = getWalkingMultiplier(agent.route, agent.distance);
        agent.distance += agent.speed * mult;

        if (agent.distance >= agent.routeLen) {
            agent.lng           = agent.destLng ?? agent.lng;
            agent.lat           = agent.destLat ?? agent.lat;
            agent.fromNode      = agent.toNode;
            agent.state         = 'waiting';
            agent.waitRemaining = WAIT_MIN + Math.floor(Math.random() * (WAIT_MAX - WAIT_MIN));
            return;
        }

        const pos = getPositionAlongRoute(agent.route, agent.distance);
        if (pos && isFinite(pos[0]) && isFinite(pos[1])) {
            agent.lng = pos[0];
            agent.lat = pos[1];
        } else { _resetToHome(agent); }
    }
}

function _resetToHome(agent) {
    // Buscar un nodo residencial desde el que haya rutas válidas
    let home = NODE_MAP[agent.homeNode];
    const hasDests = (nodeId) => NODES.some(n =>
        n.id !== nodeId && hasRoute(nodeId, n.id)
    );

    // Si el homeNode actual no tiene rutas, buscar otro residencial con rutas
    if (!home || !hasDests(home.id)) {
        const candidates = RESIDENTIAL_NODES.filter(n => hasDests(n.id));
        home = candidates.length
            ? candidates[agent.id % candidates.length]
            : RESIDENTIAL_NODES[agent.id % RESIDENTIAL_NODES.length];
    }

    const spawnPos = randomPointInRadius(home.lng, home.lat, home.radio / 1000);
    agent.lng          = spawnPos[0];
    agent.lat          = spawnPos[1];
    agent.fromNode     = home.id;
    agent.homeNode     = home.id;
    agent.route        = null;
    agent.state        = 'waiting';
    agent.waitRemaining = WAIT_MIN;
}

start().catch(console.error);
