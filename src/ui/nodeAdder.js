// ============================================================
// nodeAdder.js — Panel premium para agregar nodos al mapa
//   Flujo: Botón → Panel de tipos → Clic en mapa → Nombre → ✓
// ============================================================

// (sin imports de map.js — colores definidos en ADD_NODE_TYPES)

// Tipos de nodo disponibles para agregar
export const ADD_NODE_TYPES = [
    {
        tipo: 'Residencial', emoji: '🏘️',
        label: 'Urbanización', sublabel: 'Zona residencial',
        color: 'rgba(100,149,255,0.9)', bg: 'rgba(100,149,255,0.08)',
        border: 'rgba(100,149,255,0.3)',
        defaultDesc: 'Zona residencial urbana. Concentración de hogares y familias.',
        capacidad: 25, es_cerrado: true, tiene_agua: false, radio: 180
    },
    {
        tipo: 'Educativo/Laboral', emoji: '🏫',
        label: 'Colegio / Escuela', sublabel: 'Centro educativo',
        color: 'rgba(255,220,60,0.9)', bg: 'rgba(255,220,60,0.08)',
        border: 'rgba(255,220,60,0.3)',
        defaultDesc: 'Institución educativa. Alta concentración de estudiantes y docentes.',
        capacidad: 30, es_cerrado: true, tiene_agua: false, radio: 120
    },
    {
        tipo: 'Público', emoji: '🌳',
        label: 'Plaza / Parque', sublabel: 'Espacio público',
        color: 'rgba(190,120,255,0.9)', bg: 'rgba(190,120,255,0.08)',
        border: 'rgba(190,120,255,0.3)',
        defaultDesc: 'Espacio público de encuentro y recreación. Alta afluencia peatonal.',
        capacidad: 40, es_cerrado: false, tiene_agua: false, radio: 80
    },
    {
        tipo: 'Gubernamental', emoji: '🏛️',
        label: 'Edif. Gubernamental', sublabel: 'Oficina del Estado',
        color: 'rgba(255,208,96,0.9)', bg: 'rgba(255,208,96,0.08)',
        border: 'rgba(255,208,96,0.3)',
        defaultDesc: 'Sede administrativa del gobierno. Trámites y servicios públicos.',
        capacidad: 20, es_cerrado: true, tiene_agua: false, radio: 80
    },
    {
        tipo: 'Comercial', emoji: '🏪',
        label: 'Tienda / Comercio', sublabel: 'Centro comercial',
        color: 'rgba(255,154,60,0.9)', bg: 'rgba(255,154,60,0.08)',
        border: 'rgba(255,154,60,0.3)',
        defaultDesc: 'Establecimiento comercial. Alta afluencia de clientes.',
        capacidad: 35, es_cerrado: true, tiene_agua: false, radio: 100
    },
    {
        tipo: 'Salud', emoji: '🏥',
        label: 'Hospital / Clínica', sublabel: 'Centro de salud',
        color: 'rgba(80,220,130,0.9)', bg: 'rgba(80,220,130,0.08)',
        border: 'rgba(80,220,130,0.3)',
        defaultDesc: 'Centro de atención médica. Atiende emergencias y consultas.',
        capacidad: 15, es_cerrado: true, tiene_agua: false, radio: 120
    },
    {
        tipo: 'Tránsito', emoji: '🚉',
        label: 'Terminal / Transporte', sublabel: 'Punto de tránsito',
        color: 'rgba(210,210,210,0.75)', bg: 'rgba(210,210,210,0.06)',
        border: 'rgba(210,210,210,0.25)',
        defaultDesc: 'Punto de transporte masivo. Flujo constante de personas.',
        capacidad: 20, es_cerrado: false, tiene_agua: false, radio: 100
    },
    {
        tipo: 'Gastronómico', emoji: '🍽️',
        label: 'Rest. / Cafetería', sublabel: 'Centro gastronómico',
        color: 'rgba(255,107,157,0.9)', bg: 'rgba(255,107,157,0.08)',
        border: 'rgba(255,107,157,0.3)',
        defaultDesc: 'Establecimiento gastronómico. Popular en horario de almuerzo.',
        capacidad: 20, es_cerrado: true, tiene_agua: false, radio: 50
    },
];

// ── Genera un ID único — persiste el contador en localStorage ──
let _idCounter = (() => {
    try { return parseInt(localStorage.getItem('simulador_node_id_counter') || '100', 10); }
    catch { return 100; }
})();
function _genId(tipo) {
    const id = `user_${tipo.split('/')[0].toLowerCase().replace(/\s/g,'_')}_${++_idCounter}`;
    try { localStorage.setItem('simulador_node_id_counter', String(_idCounter)); } catch {}
    return id;
}

// ============================================================
// NodeAdder — Clase principal
// ============================================================
export class NodeAdder {
    /**
     * @param {object} opts
     * @param {import('maplibre-gl').Map} opts.map
     * @param {Array}   opts.nodes      - Referencia mutable al array de NODES
     * @param {object}  opts.nodeMap    - Referencia mutable al NODE_MAP
     * @param {Array}   opts.routePairs - Referencia mutable a ROUTE_PAIRS
     * @param {Function} opts.onNodeAdded  - Callback(node, nearbyNodes) tras crear el nodo
     */
    constructor({ map, nodes, nodeMap, routePairs, onNodeAdded }) {
        this.map        = map;
        this.nodes      = nodes;
        this.nodeMap    = nodeMap;
        this.routePairs = routePairs;
        this.onAdded    = onNodeAdded;

        this._state     = 'idle';   // idle | selecting | placing | naming
        this._selType   = null;     // tipo seleccionado
        this._pendingLngLat = null; // {lng, lat} donde el usuario hizo clic

        this._injectStyles();
        this._buildPanel();
        this._mapClickHandler = (e) => this._onMapClick(e);
    }

    // ── Inyecta estilos CSS una sola vez ────────────────────
    _injectStyles() {
        if (document.getElementById('na-styles')) return;
        const s = document.createElement('style');
        s.id = 'na-styles';
        s.textContent = `
        /* ══ NodeAdder Panel ═════════════════════════════════ */
        #na-panel {
            position:absolute; left:14px; bottom:calc(100% + 10px);
            width:310px; z-index:40;
            background:rgba(8,10,22,0.97);
            border:1px solid rgba(255,255,255,0.12);
            border-radius:14px;
            backdrop-filter:blur(20px);
            box-shadow:0 12px 48px rgba(0,0,0,0.7), 0 0 0 1px rgba(255,255,255,0.04);
            overflow:hidden;
            transform-origin:bottom left;
            animation:naSlideIn .28s cubic-bezier(.22,1,.36,1);
            font-family:'Inter',system-ui,sans-serif;
        }
        @keyframes naSlideIn {
            from { opacity:0; transform:scale(0.88) translateY(12px); }
            to   { opacity:1; transform:scale(1)    translateY(0); }
        }
        .na-header {
            display:flex; justify-content:space-between; align-items:center;
            padding:12px 14px 10px;
            border-bottom:1px solid rgba(255,255,255,0.07);
        }
        .na-title { font:700 12.5px 'Inter',sans-serif; color:#dde4ff; letter-spacing:.02em; }
        .na-close {
            background:none; border:none; color:rgba(255,255,255,0.35);
            cursor:pointer; font-size:15px; line-height:1; padding:2px 5px;
            border-radius:5px; transition:color .15s, background .15s;
        }
        .na-close:hover { color:#fff; background:rgba(255,80,80,0.2); }

        /* Grid de tipos */
        .na-types {
            display:grid; grid-template-columns:1fr 1fr;
            gap:7px; padding:12px;
        }
        .na-type-btn {
            display:flex; flex-direction:column; align-items:center;
            gap:5px; padding:10px 8px;
            background:rgba(255,255,255,0.04);
            border:1px solid rgba(255,255,255,0.09);
            border-radius:10px; cursor:pointer;
            transition:background .18s, border-color .18s, transform .15s;
            text-align:center;
        }
        .na-type-btn:hover {
            transform:translateY(-2px);
        }
        .na-type-btn.selected {
            transform:translateY(-1px);
        }
        .na-type-emoji { font-size:20px; line-height:1; }
        .na-type-label { font:600 10.5px 'Inter',sans-serif; color:#dde4ff; line-height:1.2; }
        .na-type-sub   { font:400 9px 'Inter',sans-serif; color:rgba(200,210,240,0.45); }

        /* Estado "placing" */
        .na-placing {
            padding:14px 16px;
            display:flex; flex-direction:column; align-items:center; gap:10px;
        }
        .na-sel-badge {
            display:flex; align-items:center; gap:7px;
            background:rgba(255,255,255,0.05);
            border-radius:8px; padding:7px 10px;
            width:100%;
        }
        .na-sel-emoji { font-size:18px; }
        .na-sel-info  { display:flex; flex-direction:column; }
        .na-sel-name  { font:600 11.5px 'Inter',sans-serif; color:#dde4ff; }
        .na-sel-hint  { font:400 10px 'Inter',sans-serif; color:rgba(200,210,240,0.5); margin-top:1px; }
        .na-crosshair-hint {
            font:500 11px 'Inter',sans-serif; color:rgba(200,220,255,0.65);
            text-align:center; line-height:1.5;
        }
        .na-crosshair-hint strong { color:rgba(200,220,255,0.9); }
        .na-back-btn {
            width:100%; padding:7px; border-radius:8px;
            background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.1);
            color:rgba(200,210,240,0.6); font:500 11px 'Inter',sans-serif;
            cursor:pointer; transition:background .15s;
        }
        .na-back-btn:hover { background:rgba(255,255,255,0.1); color:#dde4ff; }

        /* Formulario de nombre */
        .na-naming {
            padding:14px 16px;
            display:flex; flex-direction:column; gap:10px;
        }
        .na-coord-hint {
            font:400 9.5px 'Inter',sans-serif; color:rgba(200,210,240,0.4);
            font-family:'Courier New',monospace;
        }
        .na-name-input {
            width:100%; padding:9px 11px;
            background:rgba(255,255,255,0.06);
            border:1px solid rgba(255,255,255,0.15);
            border-radius:8px; color:#dde4ff;
            font:500 13px 'Inter',sans-serif;
            outline:none;
            transition:border-color .2s, background .2s;
        }
        .na-name-input:focus {
            border-color:rgba(106,126,206,0.7);
            background:rgba(106,126,206,0.08);
        }
        .na-name-input::placeholder { color:rgba(200,210,240,0.3); }
        .na-form-actions { display:flex; gap:7px; }
        .na-confirm-btn {
            flex:1; padding:9px; border-radius:8px; border:none; cursor:pointer;
            font:700 12px 'Inter',sans-serif; color:#fff;
            transition:opacity .15s, transform .1s;
        }
        .na-confirm-btn:hover   { opacity:.88; }
        .na-confirm-btn:active  { transform:scale(0.97); }
        .na-cancel-btn {
            padding:9px 14px; border-radius:8px; cursor:pointer;
            background:rgba(255,255,255,0.05); border:1px solid rgba(255,255,255,0.1);
            color:rgba(200,210,240,0.6); font:500 12px 'Inter',sans-serif;
            transition:background .15s;
        }
        .na-cancel-btn:hover { background:rgba(255,255,255,0.1); }

        /* Toast de éxito */
        #na-success-toast {
            position:absolute; left:50%; bottom:80px;
            transform:translateX(-50%) translateY(12px);
            background:rgba(20,30,50,0.98);
            border:1px solid rgba(80,200,130,0.45);
            color:#50dc82; font:600 12.5px 'Inter',sans-serif;
            padding:9px 18px; border-radius:999px;
            opacity:0; pointer-events:none;
            transition:opacity .3s, transform .3s;
            box-shadow:0 4px 24px rgba(0,0,0,0.6);
            z-index:50; white-space:nowrap;
        }
        #na-success-toast.visible {
            opacity:1; transform:translateX(-50%) translateY(0);
        }
        `;
        document.head.appendChild(s);
    }

    // ── Construye el panel DOM ───────────────────────────────
    _buildPanel() {
        this._panel = document.createElement('div');
        this._panel.id = 'na-panel';
        this._panel.style.display = 'none';

        // Header
        this._panel.innerHTML = `
        <div class="na-header">
            <span class="na-title">➕ Agregar Nodo</span>
            <button class="na-close" id="na-close-btn">✕</button>
        </div>
        <div id="na-body"></div>`;

        // Attch al contenedor del mapa
        this.map.getContainer().parentElement.appendChild(this._panel);
        document.getElementById('na-close-btn').addEventListener('click', () => this.close());

        // Toast
        this._toast = document.createElement('div');
        this._toast.id = 'na-success-toast';
        document.querySelector('#app').appendChild(this._toast);
    }

    // ── Muestra la selección de tipo ────────────────────────
    _showTypeSelection() {
        this._state = 'selecting';
        this._panel.style.display = '';

        const body = document.getElementById('na-body');
        body.innerHTML = `<div class="na-types">${
            ADD_NODE_TYPES.map(t => `
            <button class="na-type-btn" data-tipo="${t.tipo}"
                style="--na-c:${t.color};--na-bg:${t.bg};--na-b:${t.border};"
                onmouseover="this.style.background='var(--na-bg)';this.style.borderColor='var(--na-b)';"
                onmouseout="this.style.background='rgba(255,255,255,0.04)';this.style.borderColor='rgba(255,255,255,0.09)';">
                <span class="na-type-emoji">${t.emoji}</span>
                <span class="na-type-label">${t.label}</span>
                <span class="na-type-sub">${t.sublabel}</span>
            </button>`).join('')
        }</div>`;

        body.querySelectorAll('.na-type-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const tipoDef = ADD_NODE_TYPES.find(t => t.tipo === btn.dataset.tipo);
                this._startPlacing(tipoDef);
            });
        });
    }

    // ── Activa modo "clic en mapa" ───────────────────────────
    _startPlacing(tipoDef) {
        this._state   = 'placing';
        this._selType = tipoDef;

        const body = document.getElementById('na-body');
        body.innerHTML = `
        <div class="na-placing">
            <div class="na-sel-badge">
                <span class="na-sel-emoji">${tipoDef.emoji}</span>
                <span class="na-sel-info">
                    <span class="na-sel-name">${tipoDef.label}</span>
                    <span class="na-sel-hint">${tipoDef.sublabel}</span>
                </span>
            </div>
            <p class="na-crosshair-hint">
                Haz clic en el mapa<br>
                <strong>para colocar el nodo</strong>
            </p>
            <button class="na-back-btn" id="na-back-btn">← Cambiar tipo</button>
        </div>`;

        document.getElementById('na-back-btn').addEventListener('click', () => {
            this._stopPlacing();
            this._showTypeSelection();
        });

        // Activar crosshair en el mapa
        this.map.getCanvas().style.cursor = 'crosshair';
        this.map.on('click', this._mapClickHandler);
    }

    // ── Recibe clic del mapa ─────────────────────────────────
    _onMapClick(e) {
        if (this._state !== 'placing') return;
        this._stopPlacing();
        this._pendingLngLat = { lng: e.lngLat.lng, lat: e.lngLat.lat };
        this._showNamingForm();
    }

    // ── Muestra formulario de nombre ─────────────────────────
    _showNamingForm() {
        this._state = 'naming';
        const t   = this._selType;
        const pos = this._pendingLngLat;

        const body = document.getElementById('na-body');
        body.innerHTML = `
        <div class="na-naming">
            <div class="na-sel-badge">
                <span class="na-sel-emoji">${t.emoji}</span>
                <span class="na-sel-info">
                    <span class="na-sel-name">${t.label}</span>
                    <span class="na-coord-hint">${pos.lng.toFixed(4)}, ${pos.lat.toFixed(4)}</span>
                </span>
            </div>
            <input class="na-name-input" id="na-name-input"
                   placeholder="Nombre del nodo…" maxlength="48" autofocus>
            <div class="na-form-actions">
                <button class="na-confirm-btn" id="na-confirm"
                    style="background:linear-gradient(135deg,${t.color.replace('0.9','0.7')},${t.color.replace('0.9','0.5')});">
                    ✓ Agregar al mapa
                </button>
                <button class="na-cancel-btn" id="na-cancel-name">✕</button>
            </div>
        </div>`;

        const input = document.getElementById('na-name-input');
        input.focus();

        // Enter para confirmar
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') document.getElementById('na-confirm')?.click();
            if (e.key === 'Escape') document.getElementById('na-cancel-name')?.click();
        });

        document.getElementById('na-confirm').addEventListener('click', () => {
            const nombre = input.value.trim();
            if (!nombre) { input.focus(); input.style.borderColor='rgba(255,80,80,0.7)'; return; }
            this._createNode(nombre);
        });

        document.getElementById('na-cancel-name').addEventListener('click', () => {
            this._showTypeSelection();
        });
    }

    // ── Crea el nodo y lo integra al simulador ───────────────
    _createNode(nombre) {
        const t   = this._selType;
        const pos = this._pendingLngLat;

        const node = {
            id:          _genId(t.tipo),
            nombre,
            tipo:        t.tipo,
            descripcion: t.defaultDesc,
            lat:         pos.lat,
            lng:         pos.lng,
            capacidad:   t.capacidad,
            es_cerrado:  t.es_cerrado,
            tiene_agua:  t.tiene_agua,
            radio:       t.radio,
        };

        // Registrar en arrays y mapa global
        this.nodes.push(node);
        this.nodeMap[node.id] = node;

        // Auto-conectar a los 5 nodos más cercanos
        const nearbyPairs = this._findNearby(node, 5);
        nearbyPairs.forEach(pair => this.routePairs.push(pair));

        // Callback al engine (pre-calcula rutas + agrega visual)
        if (this.onAdded) this.onAdded(node, nearbyPairs);

        // Toast de éxito
        this._toast.textContent = `${t.emoji} "${nombre}" agregado al mapa`;
        this._toast.classList.add('visible');
        setTimeout(() => this._toast.classList.remove('visible'), 2800);

        // Resetear a selección de tipo
        this._showTypeSelection();
    }

    // ── Encuentra los N nodos más cercanos ──────────────────
    _findNearby(newNode, n) {
        const withDist = this.nodes
            .filter(nd => nd.id !== newNode.id)
            .map(nd => ({
                nd,
                dist: Math.hypot(nd.lng - newNode.lng, nd.lat - newNode.lat)
            }))
            .sort((a, b) => a.dist - b.dist)
            .slice(0, n);

        const pairs = [];
        withDist.forEach(({ nd }) => {
            pairs.push({ from: newNode.id, to: nd.id });
            pairs.push({ from: nd.id, to: newNode.id });
        });
        return pairs;
    }

    // ── Limpia el listener del mapa ──────────────────────────
    _stopPlacing() {
        this.map.off('click', this._mapClickHandler);
        this.map.getCanvas().style.cursor = '';
    }

    // ── API pública ──────────────────────────────────────────
    toggle() {
        if (this._state === 'idle') {
            this._showTypeSelection();
        } else {
            this.close();
        }
    }

    close() {
        this._stopPlacing();
        this._panel.style.display = 'none';
        this._state = 'idle';
    }

    get isOpen() { return this._state !== 'idle'; }
}
