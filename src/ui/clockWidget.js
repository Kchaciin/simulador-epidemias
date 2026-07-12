// ============================================================
// clockWidget.js — DOM estático, eventos enlazados UNA VEZ.
//   El innerHTML nunca se reconstruye → no congela al arrastrar.
// ============================================================
export const TICKS_PER_HOUR = 480;

export class GameClock {
    constructor(containerId) {
        this._tick     = 0;
        this._paused   = false;
        this._dragging = false;
        this._el = document.getElementById(containerId);

        // ── Construir DOM una sola vez ────────────────────────
        this._el.innerHTML = `
        <div class="clock-inner">
            <span id="ci-icon">🌙</span>
            <span id="ci-time">07:00</span>
            <div id="ci-track" class="clock-bar-track" title="Arrastra para cambiar la hora">
                <div id="ci-bg"   class="clock-bar-bg"></div>
                <div id="ci-fill" class="clock-bar-fill"></div>
                <div id="ci-thumb" class="clock-thumb"></div>
            </div>
            <span id="ci-phase" class="clock-phase">Mañana</span>
            <button id="ci-pause" class="clock-pause-btn" title="Pausar">⏸</button>
        </div>`;

        // ── Cachear referencias ────────────────────────────────
        this._icon  = document.getElementById('ci-icon');
        this._time  = document.getElementById('ci-time');
        this._fill  = document.getElementById('ci-fill');
        this._thumb = document.getElementById('ci-thumb');
        this._bg    = document.getElementById('ci-bg');
        this._phase = document.getElementById('ci-phase');
        this._pauseBtn = document.getElementById('ci-pause');
        this._track = document.getElementById('ci-track');

        // ── Eventos (solo una vez) ────────────────────────────
        this._pauseBtn.addEventListener('click', e => {
            e.stopPropagation();
            this._paused = !this._paused;
            this._pauseBtn.textContent = this._paused ? '▶' : '⏸';
            this._pauseBtn.title = this._paused ? 'Reanudar' : 'Pausar';
        });

        const getP = e => {
            const r = this._track.getBoundingClientRect();
            return Math.max(0, Math.min(1, (e.clientX - r.left) / r.width));
        };

        this._track.addEventListener('mousedown', e => {
            this._dragging = true;
            this._applyProgress(getP(e));
            e.preventDefault();
        });
        document.addEventListener('mousemove', e => {
            if (this._dragging) { this._applyProgress(getP(e)); e.preventDefault(); }
        });
        document.addEventListener('mouseup', () => { this._dragging = false; });

        // Iniciar a las 7am
        this._tick = 7 * TICKS_PER_HOUR;
        this._updateDisplay();
    }

    // ── API ─────────────────────────────────────────────────
    advance() {
        if (this._paused) return;
        this._tick++;
        if (this._tick % 8 === 0) this._updateDisplay();
    }

    get hour()        { return Math.floor(this._tick / TICKS_PER_HOUR) % 24; }
    get minute()      { return Math.floor((this._tick % TICKS_PER_HOUR) / (TICKS_PER_HOUR / 60)); }
    get dayProgress() { return (this.hour * 60 + this.minute) / 1440; }
    get isPaused()    { return this._paused; }
    get isNight()     { return this.hour >= 22 || this.hour < 5; }
    get isDeepNight() { return this.hour >= 22 || this.hour < 5; }
    get isEvening()   { return this.hour >= 19 && this.hour < 22; }
    get isBusDepot()  { return this.hour >= 19 || this.hour < 5; }
    get isHometime()  { return this.hour >= 19 || this.hour < 6; }
    /** Fracción de agentes que pueden permanecer fuera durante la noche */
    get outdoorStayChance() {
        const h = this.hour;
        if (h >= 5 && h < 6)  return 0;
        if (h >= 22 || h < 5) return 0.02;
        if (h === 19) return 0.10;
        if (h === 20) return 0.05;
        if (h === 21) return 0.03;
        return 0.02;
    }
    get activityLevel() {
        if (this.isDeepNight)                 return 0.02;
        if (this.isEvening)                   return 0.15;
        if (this.hour >= 5 && this.hour < 6)  return 0.05;
        if (this.hour >= 6 && this.hour < 9)  return 1.0;
        if (this.hour >= 12 && this.hour < 14)return 0.85;
        if (this.hour >= 17 && this.hour < 19)return 0.9;
        return 0.55;
    }

    // ── Privado ─────────────────────────────────────────────
    _applyProgress(p) {
        const mins  = Math.round(p * 1440);
        this._tick  = Math.floor(mins / 60) * TICKS_PER_HOUR +
                      Math.round((mins % 60) * TICKS_PER_HOUR / 60);
        this._updateDisplay();
    }

    _updateDisplay() {
        const h  = this.hour, m = this.minute;
        const p  = this.dayProgress * 100;
        const icon  = h >= 5 && h < 12 ? '🌅' : h < 18 ? '☀️' : h < 22 ? '🌇' : '🌙';
        const phase = h < 5  ? 'Madrugada' : h < 12 ? 'Mañana'
                    : h < 14 ? 'Mediodía'  : h < 19 ? 'Tarde'
                    : h < 22 ? 'Noche temp.' : 'Noche';
        const grad = 'linear-gradient(to right,' +
            '#050a28 0%,#050a28 20%,#ff8c32 25%,' +
            '#78b4ff 33%,#64c8ff 50%,#78b4ff 65%,' +
            '#ff641e 79%,#1e0a3c 87%,#050a28 100%)';

        this._icon.textContent  = icon;
        this._time.textContent  = `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`;
        this._phase.textContent = phase;
        this._fill.style.width  = `${p}%`;
        this._thumb.style.left  = `calc(${p}% - 6px)`;
        this._bg.style.background = grad;
    }
}
