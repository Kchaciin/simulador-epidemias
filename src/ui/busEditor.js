// ============================================================
// busEditor.js — Panel de gestión de rutas de autobús
//   Permite: editar paradas, orden, cantidad de buses,
//   elegir depot nocturno, y añadir/eliminar paradas.
// ============================================================
import { BUS_LINES, BUS_STOP_IDS } from '../config/busRoutes.js';

// FULL_NODE_MAP is exposed as window._FULL_NODE_MAP by main.js
// depotConfig is exported for busSystem.js to read

export const depotConfig = {
    lng: -68.755166, lat: 10.331395,
    label: 'Aparcamiento principal'
};

export class BusEditor {
    constructor(containerId) {
        this._el = document.getElementById(containerId);
        this._visible = false;
        this._selectedLine = Object.keys(BUS_LINES)[0];
        this._mapClickMode = null; // 'add_stop' | 'set_depot' | null
        this._mapClickCb   = null;
        this._render();
    }

    show()  { this._visible = true;  this._el.classList.add('visible');   this._render(); }
    hide()  { this._visible = false; this._el.classList.remove('visible'); }
    toggle(){ this._visible ? this.hide() : this.show(); }

    // Registra callback para obtener clicks del mapa
    onMapClick(fn) { this._mapClickCb = fn; }

    // Llamado desde main.js cuando el usuario clica el mapa en modo edición
    receiveMapClick(lng, lat) {
        if (!this._mapClickMode) return;
        if (this._mapClickMode === 'set_depot') {
            depotConfig.lng = lng; depotConfig.lat = lat;
            depotConfig.label = `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
            this._mapClickMode = null;
            this._showToast('✅ Depot actualizado');
            this._render();
            return;
        }
        if (this._mapClickMode === 'add_stop') {
            // Crear parada temporal con id único
            const id = `stop_custom_${Date.now()}`;
            const name = prompt('Nombre de la parada:', `Parada ${id.slice(-4)}`);
            if (!name) return;
            // Registrar en FULL_NODE_MAP dinámicamente
            if (window._FULL_NODE_MAP) window._FULL_NODE_MAP[id] = { id, nombre: name, lng, lat, tipo: 'Parada' };
            BUS_LINES[this._selectedLine].stops.push(id);
            BUS_STOP_IDS.add(id);
            this._mapClickMode = null;
            this._showToast(`✅ Parada "${name}" añadida`);
            this._render();
        }
    }

    _render() {
        const line = BUS_LINES[this._selectedLine];
        const stops = line.stops;

        this._el.innerHTML = `
        <div class="be-header">
            <span class="be-title">🚌 Gestión de Rutas</span>
            <button class="be-close" id="be-close">✕</button>
        </div>

        <div class="be-tabs">
            ${Object.values(BUS_LINES).map(l => `
                <button class="be-tab ${l.id === this._selectedLine ? 'active' : ''}"
                        data-line="${l.id}">${l.name}</button>
            `).join('')}
        </div>

        <div class="be-section">
            <div class="be-row">
                <label>Buses en circulación</label>
                <div class="be-stepper">
                    <button data-action="bus-minus">−</button>
                    <span>${line.busCount}</span>
                    <button data-action="bus-plus">+</button>
                </div>
            </div>
            <div class="be-row">
                <label>Tiempo en parada (ticks)</label>
                <input type="number" id="be-stop-dur" value="${line.stopDuration}" min="20" max="1000" step="10">
            </div>
        </div>

        <div class="be-section">
            <div class="be-section-title">Paradas (en orden)</div>
            <div class="be-stops-list" id="be-stops">
                ${stops.map((sid, i) => {
                    const n = window._FULL_NODE_MAP?.[sid] || { nombre: sid };
                    return `<div class="be-stop-row" data-idx="${i}">
                        <span class="be-stop-num">${i+1}</span>
                        <span class="be-stop-name">${n.nombre}</span>
                        <div class="be-stop-actions">
                            ${i > 0 ? `<button data-mv="up" data-idx="${i}" title="Subir">↑</button>` : ''}
                            ${i < stops.length-1 ? `<button data-mv="dn" data-idx="${i}" title="Bajar">↓</button>` : ''}
                            <button data-rm="${i}" title="Eliminar" class="be-rm">✕</button>
                        </div>
                    </div>`;
                }).join('')}
            </div>
            <div style="margin-top:8px; display:flex; flex-direction:column; gap:6px">
                <div style="display:flex; gap:6px;">
                    <select id="be-node-select" class="be-select">
                        <option value="">-- Seleccionar nodo existente --</option>
                        ${Object.values(window._FULL_NODE_MAP || {}).map(n => 
                            `<option value="${n.id}">${n.nombre}</option>`
                        ).join('')}
                    </select>
                    <button class="be-btn" id="be-add-existing" style="padding:4px 8px;">Añadir</button>
                </div>
                <button class="be-btn" id="be-add-stop" title="Click en el mapa para crear nueva parada">
                    ${this._mapClickMode === 'add_stop' ? '⏳ Haz click en el mapa…' : '+ Crear nueva parada en mapa'}
                </button>
            </div>
        </div>

        <div class="be-section">
            <div class="be-section-title">Depot nocturno (buses se guardan aquí a las 19:00)</div>
            <div class="be-row">
                <span class="be-depot-label">${depotConfig.label}</span>
                <button class="be-btn" id="be-set-depot">
                    ${this._mapClickMode === 'set_depot' ? '⏳ Click en mapa…' : '📍 Cambiar ubicación'}
                </button>
            </div>
        </div>`;

        // ── Eventos ──────────────────────────────────────────
        document.getElementById('be-close')?.addEventListener('click', () => this.hide());

        document.querySelectorAll('.be-tab').forEach(t =>
            t.addEventListener('click', e => {
                this._selectedLine = e.target.dataset.line;
                this._render();
            })
        );

        document.querySelectorAll('[data-mv]').forEach(btn =>
            btn.addEventListener('click', e => {
                const i   = parseInt(e.target.dataset.idx);
                const dir = e.target.dataset.mv;
                const arr = line.stops;
                if (dir === 'up' && i > 0)               [arr[i], arr[i-1]] = [arr[i-1], arr[i]];
                if (dir === 'dn' && i < arr.length - 1)  [arr[i], arr[i+1]] = [arr[i+1], arr[i]];
                this._render();
            })
        );

        document.querySelectorAll('[data-rm]').forEach(btn =>
            btn.addEventListener('click', e => {
                const i = parseInt(e.target.dataset.rm);
                line.stops.splice(i, 1);
                this._render();
            })
        );

        document.querySelector('[data-action="bus-minus"]')?.addEventListener('click', () => {
            if (line.busCount > 1) { line.busCount--; this._render(); }
        });
        document.querySelector('[data-action="bus-plus"]')?.addEventListener('click', () => {
            line.busCount++; this._render();
        });

        document.getElementById('be-stop-dur')?.addEventListener('change', e => {
            line.stopDuration = parseInt(e.target.value) || 200;
        });

        document.getElementById('be-add-stop')?.addEventListener('click', () => {
            this._mapClickMode = this._mapClickMode === 'add_stop' ? null : 'add_stop';
            this._render();
            if (this._mapClickCb) this._mapClickCb(this._mapClickMode === 'add_stop');
        });

        document.getElementById('be-add-existing')?.addEventListener('click', () => {
            const select = document.getElementById('be-node-select');
            if (select && select.value) {
                line.stops.push(select.value);
                BUS_STOP_IDS.add(select.value);
                this._showToast(`✅ Nodo añadido como parada`);
                this._render();
            }
        });

        document.getElementById('be-set-depot')?.addEventListener('click', () => {

            this._mapClickMode = this._mapClickMode === 'set_depot' ? null : 'set_depot';
            this._render();
            if (this._mapClickCb) this._mapClickCb(this._mapClickMode !== null);
        });
    }

    _showToast(msg) {
        const t = document.getElementById('save-toast');
        if (!t) return;
        t.textContent = msg; t.classList.add('visible');
        setTimeout(() => t.classList.remove('visible'), 2500);
    }
}
