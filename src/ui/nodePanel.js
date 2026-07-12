// ============================================================
// nodePanel.js — Panel lateral de información y edición de nodo
//   Funcionalidades:
//   • Ver atributos del nodo
//   • Editar capacidad, nombre, descripción, agua, cerrado
//   • Visualizar 5 tipos de riesgo epidemiológico con barras
//   • Toast de confirmación al guardar
// ============================================================
import { calcNodeRisks } from '../config/nodes.js';

const TYPE_ICONS = {
    'Residencial':       '🏠',
    'Educativo/Laboral': '🎓',
    'Salud':             '🏥',
    'Público':           '🌳',
    'Tránsito':          '🚌',
    'Comercial':         '🛍️',
    'Gubernamental':     '🏛️',
    'Gastronómico':      '🍽️',
};

const TYPE_ACCENT = {
    'Residencial':       '#6495ff',
    'Educativo/Laboral': '#ffdc3c',
    'Salud':             '#50dc82',
    'Público':           '#be78ff',
    'Tránsito':          '#dcdcdc',
    'Comercial':         '#ff9a3c',
    'Gubernamental':     '#ffd060',
    'Gastronómico':      '#ff6b9d',
};

export class NodePanel {
    /** @param {function} onUpdate  — callback(node) cuando el usuario guarda */
    constructor(onUpdate) {
        this._el       = document.getElementById('node-panel');
        this._node     = null;
        this._editMode = false;
        this._onUpdate = onUpdate || null;

        document.getElementById('node-panel-close')
            .addEventListener('click', () => this.hide());
        document.getElementById('btn-toggle-edit')
            .addEventListener('click', () => this._toggleEdit());
        document.getElementById('btn-save-node')
            .addEventListener('click', () => this._saveNode());
        document.getElementById('btn-cancel-edit')
            .addEventListener('click', () => this._cancelEdit());
        document.addEventListener('keydown', e => {
            if (e.key === 'Escape') this.hide();
        });
    }

    // ── API pública ─────────────────────────────────────────
    show(node) {
        this._node     = node;
        this._editMode = false;
        this._render();
        this._el.classList.add('visible');
    }

    hide() {
        this._el.classList.remove('visible');
        this._editMode = false;
        this._node     = null;
    }

    get isVisible() { return this._el.classList.contains('visible'); }

    // ── Renderiza el panel completo ─────────────────────────
    _render() {
        const node   = this._node;
        const accent = TYPE_ACCENT[node.tipo] || '#aaa';
        const icon   = TYPE_ICONS[node.tipo]  || '📍';
        const rgb    = _hexToRgb(accent);

        // Cabecera
        const header = document.getElementById('panel-header');
        header.style.borderBottomColor = accent;
        header.style.background =
            `linear-gradient(135deg,rgba(${rgb},0.18),rgba(${rgb},0.05))`;

        document.getElementById('panel-icon').textContent    = icon;
        document.getElementById('panel-nombre').textContent  = node.nombre;

        const badge = document.getElementById('panel-badge');
        badge.textContent    = node.tipo;
        badge.style.cssText += `background:rgba(${rgb},0.2);color:${accent};border-color:${accent};`;

        // Cuerpo — modo visualización
        document.getElementById('panel-desc').textContent      = node.descripcion || '—';
        document.getElementById('panel-cap-val').textContent   = node.capacidad + ' personas';
        document.getElementById('panel-coord').textContent     =
            `${node.lat.toFixed(4)}°N,  ${node.lng.toFixed(4)}°W`;

        const cerradoEl = document.getElementById('panel-cerrado-val');
        cerradoEl.textContent  = node.es_cerrado ? '🏢 Cerrado' : '🌿 Abierto';
        cerradoEl.style.color  = node.es_cerrado ? '#ffd060'   : '#a0c8a0';

        const aguaEl = document.getElementById('panel-agua-val');
        aguaEl.textContent = node.tiene_agua ? '⚠️ Sí — criaderos posibles' : '✔ No';
        aguaEl.style.color = node.tiene_agua ? '#ff9a3c' : '#50dc82';

        // Barras de riesgo (siempre recalculadas)
        this._renderRisks();

        // Modo edición → oculto por defecto
        document.getElementById('panel-view-mode').style.display = 'flex';
        document.getElementById('panel-edit-mode').style.display = 'none';
        document.getElementById('btn-toggle-edit').textContent   = '✏️ Editar';
    }

    // ── Barras de riesgo epidemiológico ─────────────────────
    _renderRisks() {
        const risks   = calcNodeRisks(this._node);
        const wrapper = document.getElementById('panel-risks');
        wrapper.innerHTML = Object.values(risks).map(r => {
            const level = r.value < 30 ? 'bajo' : r.value < 65 ? 'medio' : 'alto';
            return `
            <div class="risk-row">
                <div class="risk-header">
                    <span class="risk-icon">${r.icon}</span>
                    <span class="risk-label">${r.label}</span>
                    <span class="risk-pct" style="color:${r.color}">${r.value}%</span>
                </div>
                <div class="risk-bar-wrap">
                    <div class="risk-bar risk-${level}"
                         style="width:${r.value}%;background:${r.color}"></div>
                </div>
                <div class="risk-desc">${r.desc}</div>
            </div>`;
        }).join('');
    }

    // ── Toggle modo edición ─────────────────────────────────
    _toggleEdit() {
        this._editMode = !this._editMode;
        if (this._editMode) {
            // Rellenar campos con valores actuales
            document.getElementById('edit-nombre').value    = this._node.nombre;
            document.getElementById('edit-desc').value      = this._node.descripcion || '';
            document.getElementById('edit-cap').value       = this._node.capacidad;
            document.getElementById('edit-agua').checked    = this._node.tiene_agua;
            document.getElementById('edit-cerrado').checked = this._node.es_cerrado;

            document.getElementById('panel-view-mode').style.display = 'none';
            document.getElementById('panel-edit-mode').style.display = 'flex';
            document.getElementById('btn-toggle-edit').textContent   = '👁 Ver';
        } else {
            this._cancelEdit();
        }
    }

    _cancelEdit() {
        this._editMode = false;
        document.getElementById('panel-view-mode').style.display = 'flex';
        document.getElementById('panel-edit-mode').style.display = 'none';
        document.getElementById('btn-toggle-edit').textContent   = '✏️ Editar';
    }

    // ── Guardar cambios → mutate el objeto del nodo ─────────
    _saveNode() {
        const n = this._node;

        const newNombre = document.getElementById('edit-nombre').value.trim();
        const newDesc   = document.getElementById('edit-desc').value.trim();
        const newCap    = parseInt(document.getElementById('edit-cap').value);
        const newAgua   = document.getElementById('edit-agua').checked;
        const newCerr   = document.getElementById('edit-cerrado').checked;

        if (newNombre) n.nombre      = newNombre;
        if (newDesc)   n.descripcion = newDesc;
        if (!isNaN(newCap) && newCap > 0) n.capacidad = newCap;
        n.tiene_agua = newAgua;
        n.es_cerrado = newCerr;

        this._cancelEdit();
        this._render();           // Re-render con nuevos valores + riesgos
        if (this._onUpdate) this._onUpdate(n);
        this._toast('✅ Atributos del nodo actualizados');
    }

    // ── Toast de confirmación ────────────────────────────────
    _toast(msg) {
        const el = document.getElementById('save-toast');
        el.textContent = msg;
        el.classList.add('visible');
        clearTimeout(this._toastTimer);
        this._toastTimer = setTimeout(() => el.classList.remove('visible'), 2800);
    }
}

function _hexToRgb(hex) {
    const r = parseInt(hex.slice(1,3), 16);
    const g = parseInt(hex.slice(3,5), 16);
    const b = parseInt(hex.slice(5,7), 16);
    return `${r}, ${g}, ${b}`;
}
