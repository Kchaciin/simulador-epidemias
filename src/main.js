import './style.css';
import { SetupScreen } from './ui/setup.js';
import { Dashboard } from './ui/dashboard.js';
import { SIRChart } from './ui/charts.js';
import { Controls } from './ui/controls.js';
import { Timeline } from './ui/timeline.js';
import { ResultsScreen } from './ui/results.js';
import { NodePanel } from './ui/nodePanel.js';
import { GameClock } from './ui/clockWidget.js';
import { NodeAdder } from './ui/nodeAdder.js';
import { Renderer, AGENT_COLORS } from './ui/renderer.js';
import {
    initMap, addNodeMarkers, addRouteLines, addResidentialZones,
    setNodeClickHandler, enableDraggableNodes, addAreaBoundary,
    addSingleNodeMarker, addDynamicRoute, setNodesOpacity, refreshNodeLabel
} from './ui/map.js';
import { Simulation } from './engine/simulation.js';
import {
    preCalculateRoutes, getRoute, getPositionAlongRoute,
    getRouteLength, getWalkingMultiplier, getValidDestinations,
    randomPointInRadius, hasRoute
} from './engine/pathfinding.js';
import { NODES, NODE_MAP, ROUTE_PAIRS, RESIDENTIAL_NODES } from './config/nodes.js';

// ── Constantes ────────────────────────────────────────────────
const WALK_SPEED_MIN = 0.00042, WALK_SPEED_MAX = 0.00060;
const WAIT_MIN = 80, WAIT_MAX = 320;
let ALL_NODE_IDS = NODES.map(n => n.id);

// ── localStorage ──────────────────────────────────────────────
const LS_KEY = 'simulador_node_data_v2';
const LS_KEY_EXTRA = 'simulador_extra_nodes_v1';
const NODE_FIELDS = ['lat','lng','nombre','descripcion','capacidad','tiene_agua','es_cerrado'];

function _saveNodeData() {
    const s = {}; NODES.forEach(n => { s[n.id]={}; NODE_FIELDS.forEach(f=>{ s[n.id][f]=n[f]; }); });
    localStorage.setItem(LS_KEY, JSON.stringify(s));
}
function _saveExtraNodes(en, ep) { localStorage.setItem(LS_KEY_EXTRA, JSON.stringify({nodes:en,pairs:ep})); }
function _loadNodeData() {
    try {
        const raw = localStorage.getItem(LS_KEY); if(!raw) return;
        const saved = JSON.parse(raw);
        NODES.forEach(n => { if(!saved[n.id]) return; NODE_FIELDS.forEach(f => { if(saved[n.id][f]!==undefined){ n[f]=saved[n.id][f]; NODE_MAP[n.id][f]=saved[n.id][f]; } }); });
    } catch(e) {}
}
function _loadExtraNodes() {
    try {
        const raw = localStorage.getItem(LS_KEY_EXTRA); if(!raw) return {restoredNodes:[],restoredPairs:[]};
        const {nodes:sn, pairs:sp} = JSON.parse(raw);
        const rn=[], rp=[];
        (sn||[]).forEach(n => { if(!NODE_MAP[n.id]){ NODES.push(n); NODE_MAP[n.id]=n; rn.push(n); } });
        (sp||[]).forEach(p => { if(!ROUTE_PAIRS.some(r=>r.from===p.from&&r.to===p.to)){ ROUTE_PAIRS.push(p); rp.push(p); } });
        return {restoredNodes:rn, restoredPairs:rp};
    } catch(e) { return {restoredNodes:[],restoredPairs:[]}; }
}

_loadNodeData();
const { restoredNodes: _rNodes, restoredPairs: _rPairs } = _loadExtraNodes();

// ── Toast ─────────────────────────────────────────────────────
let _toastTimer;
function _showToast(msg) {
    const el = document.getElementById('save-toast'); if(!el) return;
    el.textContent=msg; el.classList.add('visible');
    clearTimeout(_toastTimer); _toastTimer=setTimeout(()=>el.classList.remove('visible'),2500);
}

// ── Progress bar ──────────────────────────────────────────────
function updateProgress(done, total) {
    const bar=document.getElementById('loading-bar'), txt=document.getElementById('loading-text');
    if(bar) bar.style.width=Math.round(done/total*100)+'%';
    if(txt) txt.textContent=`${done} / ${total} rutas`;
}

// ── HTML base ─────────────────────────────────────────────────
const app = document.querySelector('#app');
app.innerHTML = `
<div id="setup-screen"></div>
<div id="sim-layout" class="app-layout" style="display:none">
  <header class="header sim-header">
    <div class="header-brand"><span class="header-logo">🦠</span><span class="header-title">Simulador Epidemiológico</span><span class="header-sub">San Felipe, Yaracuy</span></div>
    <div class="header-center"><div id="clock-widget"></div></div>
    <div class="header-actions">
        <span id="header-disease-badge" class="disease-badge"></span>
        <button id="btn-toggle-dashboard" class="btn-header-action" style="background: rgba(100,149,255,0.2); border-color: #6495ff; color: #6495ff;">
            <span>📊</span> Dashboard
        </button>
        <button id="btn-new-sim" class="btn-header-action">↩ Nueva Sim</button>
    </div>
  </header>
  <main class="map-container">
    <div id="map"></div>
    <div id="loading-overlay">
      <h2>Calculando rutas — San Felipe</h2>
      <div id="loading-bar-wrap"><div id="loading-bar"></div></div>
      <span id="loading-text">0 rutas</span>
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
      <div style="margin-top:10px;border-top:1px solid rgba(255,255,255,0.08);padding-top:10px">
        <button id="btn-drag-nodes" class="legend-tool-btn">🖱️ Mover Nodos</button>
        <button id="btn-3d-toggle" class="legend-tool-btn">🏙️ Vista 3D</button>
        <button id="btn-add-node" class="legend-tool-btn" style="background:rgba(100,180,255,0.1);border-color:rgba(100,180,255,0.25)">➕ Agregar Nodo</button>
        <button id="btn-node-fade" class="legend-tool-btn" style="background:rgba(255,200,60,0.08);border-color:rgba(255,200,60,0.25)">👁️ Ocultar Nodos</button>
      </div>
    </div>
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
          <div class="panel-section"><div class="panel-section-title">Descripción</div><div id="panel-desc" class="panel-desc-text">—</div></div>
          <div class="panel-section"><div class="panel-section-title">Capacidad y entorno</div>
            <div class="panel-stats">
              <div class="stat-card"><div class="stat-label">Capacidad</div><div class="stat-value" id="panel-cap-val">—</div></div>
              <div class="stat-card"><div class="stat-label">Espacio</div><div class="stat-value" id="panel-cerrado-val">—</div></div>
              <div class="stat-card stat-full"><div class="stat-label">Agua estancada</div><div class="stat-value" id="panel-agua-val">—</div></div>
            </div>
          </div>
          <div class="panel-section"><div class="panel-section-title">Riesgo por tipo de contagio</div><div id="panel-risks"></div></div>
          <div class="panel-section"><div class="panel-section-title">Coordenadas GPS</div><div id="panel-coord" class="panel-coord">—</div></div>
        </div>
        <div id="panel-edit-mode" style="display:none;flex-direction:column;gap:12px">
          <div class="panel-section"><div class="panel-section-title">Editar atributos del nodo</div>
            <div class="edit-form">
              <label class="edit-label"><span>Nombre</span><input id="edit-nombre" type="text" class="edit-input"></label>
              <label class="edit-label"><span>Descripción</span><textarea id="edit-desc" class="edit-textarea" rows="3"></textarea></label>
              <label class="edit-label"><span>Capacidad máxima</span><input id="edit-cap" type="number" min="1" max="500" class="edit-input"></label>
              <label class="edit-check"><input id="edit-agua" type="checkbox"><span>Agua estancada <em>(↑ vectorial)</em></span></label>
              <label class="edit-check"><input id="edit-cerrado" type="checkbox"><span>Espacio cerrado <em>(↑ aéreo)</em></span></label>
              <div class="edit-actions">
                <button id="btn-save-node" class="btn-save">💾 Guardar</button>
                <button id="btn-cancel-edit" class="btn-cancel">Cancelar</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <div id="save-toast"></div>
  </main>
  <aside class="sidebar" id="sidebar-container">
    <div id="dashboard-container"></div>
    <div class="card animate-in">
        <div class="card-header"><h2 class="card-title">Curva Epidémica</h2></div>
        <div class="chart-container"><canvas id="sir-chart"></canvas></div>
    </div>
    <div class="card animate-in">
        <div class="card-header"><h2 class="card-title">Intervenciones</h2></div>
        <div class="interventions-grid" id="interventions-container"></div>
    </div>
  </aside>
  <footer class="footer" id="footer">
    <div id="speed-controls-container"></div>
    <div id="timeline-container" style="flex:1;overflow:hidden;min-width:0"></div>
  </footer>
</div>
<div id="results-screen"></div>
`;

// ── Setup screen ──────────────────────────────────────────────
const setupScreen = new SetupScreen('setup-screen');
setupScreen.show();
setupScreen.onStart(cfg => {
    document.getElementById('setup-screen').style.display = 'none';
    document.getElementById('sim-layout').style.display = '';
    const badge = document.getElementById('header-disease-badge');
    if(badge) badge.textContent = cfg.disease?.name ?? 'Simulación';
    document.getElementById('btn-new-sim')?.addEventListener('click', () => location.reload());
    
    const dashboardBtn = document.getElementById('btn-toggle-dashboard');
    const sidebar = document.getElementById('sidebar-container');
    if(dashboardBtn && sidebar) {
        dashboardBtn.addEventListener('click', () => {
            sidebar.classList.toggle('open');
            // Cerrar panel de nodo si estaba abierto para que no choquen
            const nodePanel = document.getElementById('node-panel');
            if (nodePanel) nodePanel.classList.remove('visible');
        });
    }

    startSimulation(cfg).catch(err => console.error('[main] Error en startSimulation:', err));
});

// ── Simulación ────────────────────────────────────────────────
async function startSimulation(cfg) {
    const dashboard = new Dashboard('dashboard-container');
    const chart = new SIRChart('sir-chart');
    const controls = new Controls('interventions-container');
    const timeline = new Timeline('timeline-container');
    const results = new ResultsScreen('results-screen');
    const diseaseName = cfg.disease?.name ?? 'COVID-19';
    controls.setDiseaseMode(diseaseName);

    // Motor epidemiológico
    const sim = new Simulation(cfg.disease, {
        population: cfg.population,
        initialInfected: cfg.initial_infected,
        season: cfg.season,
        maxDays: cfg.max_days,
        vaccinationCoverage: cfg.vaccination,
        masksActive: cfg.masks_active,
        outbreakZone: cfg.outbreak_zone,
    });
    controls.setSimulation(sim);

    let chartCounter = 0;
    let lastEventCount = 0;
    sim.onTick(stats => {
        dashboard.update(stats);
        if(++chartCounter % 4 === 0) chart.update(stats);
        if(stats.events && stats.events.length > lastEventCount) {
            for(let i = lastEventCount; i < stats.events.length; i++) {
                const ev = stats.events[i];
                timeline.emitEvent(ev.label, ev.tick);
            }
            lastEventCount = stats.events.length;
        }
    });
    sim.onEnd(({ summary }) => results.show(summary));

    // Mapa (Daniel) - Se inicializa con manejo de error por si WebGL no está soportado
    let map;
    try {
        map = initMap('map');
        const panel = new NodePanel(node => {
            _saveNodeData();
            refreshNodeLabel(node.id, node.nombre);
            _showToast(`✅ ${node.nombre} actualizado`);
        });
        setNodeClickHandler(node => panel.show(node));
        // Esperar a que el mapa cargue (con timeout de 5 segundos)
        await Promise.race([
            new Promise(resolve => map.on('load', resolve)),
            new Promise(resolve => setTimeout(resolve, 5000))
        ]);

        addAreaBoundary(map);
        addRouteLines(map, ROUTE_PAIRS, NODE_MAP);
        addResidentialZones(map, RESIDENTIAL_NODES);
        addNodeMarkers(map, NODES);
        _rNodes.forEach(n => addSingleNodeMarker(map, n));
    } catch(err) {
        console.error("[main] Error fatal iniciando el Mapa (MapLibre/WebGL):", err);
    }

    try {
        await preCalculateRoutes(ROUTE_PAIRS, NODE_MAP, updateProgress);
        if(_rPairs.length) await preCalculateRoutes(_rPairs, NODE_MAP, null).catch(()=>{});
    } catch (e) {
        console.warn("[main] Fallo pre-calculando rutas, usando fallback:", e);
    } finally {
        document.getElementById('loading-overlay')?.classList.add('hidden');
    }

    // Renderer (Kendall)
    const renderer = new Renderer(map);
    const clock = new GameClock('clock-widget');

    // Controles del mapa
    _setupMapControls(map, clock);

    // NodeAdder
    const extraNodes = [..._rNodes], extraPairs = [..._rPairs];
    const nodeAdder = new NodeAdder({
        map, nodes: NODES, nodeMap: NODE_MAP, routePairs: ROUTE_PAIRS,
        onNodeAdded: async (node, newPairs) => {
            addSingleNodeMarker(map, node);
            newPairs.filter(p=>p.from===node.id).forEach(p => { const o=NODE_MAP[p.to]; if(o) addDynamicRoute(map,node,o); });
            try { await preCalculateRoutes(newPairs, NODE_MAP, null); } catch(e) {}
            ALL_NODE_IDS.push(node.id);
            extraNodes.push(node); newPairs.forEach(p=>extraPairs.push(p));
            _saveExtraNodes(extraNodes, extraPairs);
        }
    });
    document.getElementById('btn-add-node')?.addEventListener('click', () => {
        nodeAdder.toggle();
        const open = nodeAdder.isOpen;
        const btn = document.getElementById('btn-add-node');
        btn.textContent = open ? '✕ Cerrar' : '➕ Agregar Nodo';
        const naPanel = document.getElementById('na-panel');
        if(naPanel && btn) { const r=btn.getBoundingClientRect(); naPanel.style.left=r.left+'px'; naPanel.style.bottom=(window.innerHeight-r.top+8)+'px'; naPanel.style.top='auto'; }
    });

    // Agentes visuales
    const agents = _buildMapAgents();

    // Game loop
    function tick() {
        const speed = window.__SIM_SPEED !== undefined ? window.__SIM_SPEED : 1;
        if (speed > 0) clock.advance(speed);
        
        renderer.setNight(clock.isNight);
        
        if(!clock.isPaused && speed > 0) {
            agents.forEach(a => {
                const staysOut = ((a.id*7919+42)%1000)/1000 < (clock.outdoorStayChance||0);
                if(clock.isHometime && !staysOut) { if(a.state!=='sleeping'&&a.state!=='going_home') _sendAgentHome(a); }
                else if(a.state==='sleeping' && !clock.isHometime) {
                    if(a.wakeDelay>0) { a.wakeDelay -= speed; }
                    else {
                        const home=NODE_MAP[a.homeNode];
                        if(home){ const pos=randomPointInRadius(home.lng,home.lat,(home.radio??180)/1000); a.lng=pos[0]; a.lat=pos[1]; }
                        a.state='waiting'; a.fromNode=a.homeNode||a.fromNode;
                        a.waitRemaining=WAIT_MIN+Math.floor(Math.random()*(WAIT_MAX-WAIT_MIN));
                    }
                }
                _tickAgent(a, clock, speed);
            });
        }
        renderer.drawAgents(agents);
        requestAnimationFrame(tick);
    }
    tick();

    // Arrancar motor
    sim.start();
}

// ── Map controls ──────────────────────────────────────────────
function _setupMapControls(map, clock) {
    let dragActive=false;
    const btnDrag=document.getElementById('btn-drag-nodes');
    btnDrag?.addEventListener('click',()=>{
        dragActive=!dragActive;
        enableDraggableNodes(map,dragActive,NODES,node=>{ NODE_MAP[node.id].lat=node.lat; NODE_MAP[node.id].lng=node.lng; _saveNodeData(); _showToast(`💾 ${node.nombre} guardado`); });
        btnDrag.textContent=dragActive?'✅ Mover Nodos (ON)':'🖱️ Mover Nodos';
        btnDrag.style.background=dragActive?'rgba(100,200,100,0.25)':'';
        map.getCanvas().style.cursor=dragActive?'grab':'';
    });
    btnDrag?.addEventListener('dblclick',e=>{ e.stopPropagation(); if(confirm('¿Resetear nodos?')){ localStorage.removeItem(LS_KEY); localStorage.removeItem(LS_KEY_EXTRA); localStorage.removeItem('simulador_node_id_counter'); location.reload(); } });

    let is3D=false;
    document.getElementById('btn-3d-toggle')?.addEventListener('click',function(){ is3D=!is3D; map.easeTo({pitch:is3D?55:0,bearing:is3D?-20:0,zoom:is3D?15:13.3,center:[-68.7425,10.3380],duration:1200}); this.textContent=is3D?'🗺️ Vista 2D':'🏙️ Vista 3D'; this.style.background=is3D?'rgba(100,160,255,0.25)':''; });

    let faded=false;
    document.getElementById('btn-node-fade')?.addEventListener('click',function(){ faded=!faded; setNodesOpacity(map,faded); this.textContent=faded?'👁️ Mostrar Nodos':'👁️ Ocultar Nodos'; this.style.background=faded?'rgba(255,200,60,0.22)':''; this.style.borderColor=faded?'rgba(255,200,60,0.5)':''; });
}

// ── Build map agents ──────────────────────────────────────────
function _buildMapAgents() {
    const agents=[];
    for(let i=0; i<150; i++) {
        const res=RESIDENTIAL_NODES[i%RESIDENTIAL_NODES.length];
        const dests=getValidDestinations(res.id, ALL_NODE_IDS).filter(id=>id!==res.id).map(id=>NODE_MAP[id]).filter(Boolean);
        if(!dests.length) continue;
        const dest=dests[Math.floor(Math.random()*dests.length)];
        const spawn=randomPointInRadius(res.lng,res.lat,res.radio/1000);
        const route=getRoute(res.id,dest.id);
        const len=route?getRouteLength(route):0;
        if(!route||len<0.001) continue;
        agents.push({ id:i, lng:spawn[0], lat:spawn[1], estado:'susceptible', color:AGENT_COLORS.susceptible, radius:3, route, routeLen:len, distance:Math.random()*len*0.4, speed:WALK_SPEED_MIN+Math.random()*(WALK_SPEED_MAX-WALK_SPEED_MIN), fromNode:res.id, homeNode:res.id, toNode:dest.id, destLng:dest.lng, destLat:dest.lat, state:'sleeping', wakeDelay:Math.floor(Math.random()*1200), waitRemaining:0 });
    }
    return agents;
}

// ── Agent helpers ─────────────────────────────────────────────
function _sendAgentHome(a) {
    const home=NODE_MAP[a.homeNode]; if(!home){ a.state='sleeping'; return; }
    if(a.fromNode===a.homeNode){ const pos=randomPointInRadius(home.lng,home.lat,home.radio/1000); a.lng=pos[0]; a.lat=pos[1]; a.route=null; a.state='sleeping'; a.wakeDelay=Math.floor(Math.random()*1200); return; }
    const r=getRoute(a.fromNode,a.homeNode);
    if(r&&getRouteLength(r)>0.001){ a.toNode=a.homeNode; a.destLng=home.lng; a.destLat=home.lat; a.route=r; a.routeLen=getRouteLength(r); a.distance=0; a.state='going_home'; }
    else { const pos=randomPointInRadius(home.lng,home.lat,home.radio/1000); a.lng=pos[0]; a.lat=pos[1]; a.fromNode=a.homeNode; a.route=null; a.state='sleeping'; a.wakeDelay=Math.floor(Math.random()*1200); }
}

function _tickAgent(a, clock, speed = 1) {
    if(a.state==='sleeping') return;
    if(a.state==='going_home') {
        if(!a.route){ a.state='sleeping'; a.wakeDelay=Math.floor(Math.random()*900); return; }
        a.distance+=a.speed*speed*(clock?.isDeepNight?3.2:clock?.isEvening?2.4:2.0);
        if(a.distance>=a.routeLen){ a.lng=a.destLng??a.lng; a.lat=a.destLat??a.lat; a.fromNode=a.homeNode; a.state='sleeping'; a.wakeDelay=Math.floor(Math.random()*900); return; }
        const pos=getPositionAlongRoute(a.route,a.distance); if(pos&&isFinite(pos[0])){ a.lng=pos[0]; a.lat=pos[1]; } else { a.state='sleeping'; a.wakeDelay=Math.floor(Math.random()*900); }
        return;
    }
    if(a.state==='waiting') {
        a.waitRemaining -= speed;
        if(a.waitRemaining>0) return;
        const pool=getValidDestinations(a.fromNode,ALL_NODE_IDS).filter(id=>id!==a.fromNode).map(id=>NODE_MAP[id]).filter(Boolean);
        const dest=pool.length?pool[Math.floor(Math.random()*pool.length)]:null;
        if(!dest){ _resetHome(a); return; }
        const r=getRoute(a.fromNode,dest.id); const len=r?getRouteLength(r):0;
        if(!r||len<0.001){ _resetHome(a); return; }
        a.toNode=dest.id; a.destLng=dest.lng; a.destLat=dest.lat; a.route=r; a.routeLen=len; a.distance=0; a.state='moving';
        return;
    }
    if(a.state==='moving') {
        if(!a.route){ _resetHome(a); return; }
        a.distance+=a.speed*speed*getWalkingMultiplier(a.route,a.distance);
        if(a.distance>=a.routeLen){ a.lng=a.destLng??a.lng; a.lat=a.destLat??a.lat; a.fromNode=a.toNode; a.state='waiting'; a.waitRemaining=WAIT_MIN+Math.floor(Math.random()*(WAIT_MAX-WAIT_MIN)); return; }
        const pos=getPositionAlongRoute(a.route,a.distance); if(pos&&isFinite(pos[0])&&isFinite(pos[1])){ a.lng=pos[0]; a.lat=pos[1]; } else { _resetHome(a); }
    }
}

function _resetHome(a) {
    const hasDests=id=>NODES.some(n=>n.id!==id&&hasRoute(id,n.id));
    let home=NODE_MAP[a.homeNode];
    if(!home||!hasDests(home.id)){ const c=RESIDENTIAL_NODES.filter(n=>hasDests(n.id)); home=c.length?c[a.id%c.length]:RESIDENTIAL_NODES[a.id%RESIDENTIAL_NODES.length]; }
    const pos=randomPointInRadius(home.lng,home.lat,home.radio/1000);
    a.lng=pos[0]; a.lat=pos[1]; a.fromNode=home.id; a.homeNode=home.id; a.route=null; a.state='waiting'; a.waitRemaining=WAIT_MIN;
}
