// ============================================================
// renderer.js — Canvas overlay sobre MapLibre
//   Dibuja: agentes (círculos) y mosquitos.
//   Bus system eliminado completamente.
// ============================================================

export const AGENT_COLORS = {
    susceptible: '#4CAF50',
    expuesto: '#FFC107',
    infectado: '#F44336',
    infectado_grave: '#B71C1C',
    recuperado: '#2196F3',
    vacunado: '#9C27B0',
};

export const AGENT_STROKES = {
    susceptible: '#1B5E20',      // Verde muy oscuro
    expuesto: '#E65100',         // Naranja muy oscuro
    infectado: '#B71C1C',        // Rojo muy oscuro
    infectado_grave: '#FF1744',  // Borde brillante de peligro
    recuperado: '#0D47A1',       // Azul muy oscuro
    vacunado: '#4A148C',         // Morado muy oscuro
};

export const MOSQUITO_COLORS = {
    sano: '#BDBDBD',
    infectado: '#FF5722',
};

export class Renderer {
    constructor(map) {
        this.map = map;
        this._agents = [];
        this._mosquitoes = [];
        this._isNight = false;

        const container = map.getContainer();
        this.canvas = document.createElement('canvas');
        this.canvas.style.cssText =
            'position:absolute;top:0;left:0;pointer-events:none;z-index:10;';
        container.appendChild(this.canvas);
        this.ctx = this.canvas.getContext('2d');

        // Overlay de noche
        this._nightEl = document.createElement('div');
        this._nightEl.id = 'night-overlay';
        this._nightEl.style.cssText =
            'position:absolute;inset:0;pointer-events:none;z-index:5;' +
            'background:rgba(0,5,30,0);transition:background 4s ease;';
        container.appendChild(this._nightEl);

        this._resize();
        window.addEventListener('resize', () => this._resize());
        this.map.on('move', () => this._draw());
        this.map.on('resize', () => { this._resize(); this._draw(); });
    }

    _resize() {
        const c = this.map.getContainer();
        const dpr = window.devicePixelRatio || 1;
        this.canvas.width = c.clientWidth * dpr;
        this.canvas.height = c.clientHeight * dpr;
        this.canvas.style.width = c.clientWidth + 'px';
        this.canvas.style.height = c.clientHeight + 'px';
        this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    // ── API pública ─────────────────────────────────────────
    drawAgents(agents) { this._agents = agents; this._draw(); }
    drawMosquitoes(mqs) { this._mosquitoes = mqs; this._draw(); }
    setNight(isNight) {
        this._isNight = isNight;
        this._nightEl.style.background = isNight
            ? 'rgba(0,5,30,0.62)' : 'rgba(0,5,30,0)';
    }
    clear() {
        this._agents = [];
        this._mosquitoes = [];
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }

    _draw() {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
        this._drawAgentsInternal();
        this._drawMosquitoesInternal();
    }

    _drawAgentsInternal() {
        // Radio escalado según zoom: aún más pequeño
        const zoom = this.map.getZoom();
        const baseR = Math.max(1.5, (zoom - 10) * 0.7);

        this._agents.forEach(a => {
            if (a.lng == null || a.lat == null) return;
            if (a.state === 'sleeping') return;

            const px = this.map.project([a.lng, a.lat]);
            const r = baseR * (a.radius ? a.radius / 4 : 1);

            let alpha = a.state === 'waiting' ? 0.6 : 1;
            if (this._isNight && a.state !== 'going_home') alpha *= 0.35;
            this.ctx.globalAlpha = alpha;
            
            this.ctx.beginPath();
            this.ctx.arc(px.x, px.y, r, 0, Math.PI * 2);
            this.ctx.fillStyle = a.color || AGENT_COLORS.susceptible;
            this.ctx.fill();

            // Contorno
            this.ctx.lineWidth = a.estado === 'infectado_grave' ? 1.5 : 0.8;
            this.ctx.strokeStyle = AGENT_STROKES[a.estado] || AGENT_STROKES.susceptible;
            this.ctx.stroke();

            this.ctx.globalAlpha = 1;
        });
    }

    _drawMosquitoesInternal() {
        this._mosquitoes.forEach(mq => {
            if (mq.lng == null || mq.lat == null) return;
            const px = this.map.project([mq.lng, mq.lat]);
            this.ctx.beginPath();
            this.ctx.arc(px.x, px.y, 2, 0, Math.PI * 2);
            this.ctx.fillStyle = mq.infectado
                ? MOSQUITO_COLORS.infectado
                : MOSQUITO_COLORS.sano;
            this.ctx.fill();
        });
    }
}
