// ============================================
// Controles de Intervención
// Responsable: Jorge Ordoñez
// ============================================

export class Controls {
    constructor(containerId, simulation = null) {
        this.container = document.getElementById(containerId);
        if(!this.container) return;

        this.simulation = simulation; // Referencia al motor (puede ser null en modo mock)

        this.renderButtons();
        this.setupSpeedControls();
        
        // Enfermedad por defecto
        this.setDiseaseMode('COVID-19'); 
    }

    /** Permite inyectar el motor después de que start() sea llamado */
    setSimulation(sim) {
        this.simulation = sim;
    }

    renderButtons() {
        // Renderizamos tódos los botones posibles, y luego css/js los ocultan
        this.container.innerHTML = `
            <button class="btn-intervention type-vaccine" id="btn-vaccine" data-disease="ALL">
                <span>💉</span> Vacunar
            </button>
            <button class="btn-intervention type-mask" id="btn-mask" data-disease="COVID-19,TB">
                <span>😷</span> Mascarillas
            </button>
            <button class="btn-intervention type-quarantine" id="btn-quarantine" data-disease="COVID-19">
                <span>🏠</span> Cuarentena
            </button>
            <button class="btn-intervention type-fumigate" id="btn-fumigate" data-disease="DENGUE,YELLOW_FEVER">
                <span>🧪</span> Fumigar
            </button>
            <button class="btn-intervention type-vector" id="btn-clean-water" data-disease="DENGUE,YELLOW_FEVER">
                <span>🚫</span> Sin Criaderos
            </button>
            <button class="btn-intervention type-treatment" id="btn-dots" data-disease="TB">
                <span>💊</span> DOTS (TB)
            </button>
            <button class="btn-intervention type-research" id="btn-cure" data-disease="ALL">
                <span>📊</span> Cura Experimental
            </button>
            <div style="grid-column: 1 / -1; display: flex; gap: 8px; margin-top: 8px;">
                <button class="btn-intervention" id="btn-export-stats" style="flex:1; border-color: #60a5fa; color: #60a5fa;">
                    <span>📥</span> Descargar
                </button>
                <button class="btn-intervention" id="btn-end-sim" data-disease="ALL" style="flex:1; border-color: var(--color-i); color: var(--color-i);">
                    <span>🏁</span> Terminar
                </button>
            </div>
        `;

        // Conectar clicks al motor
        const actionMap = {
            'btn-vaccine':    (sim) => sim.applyVaccination(),
            'btn-mask':       (sim) => sim.applyMasks(),
            'btn-quarantine': (sim) => sim.applyQuarantine(),
            'btn-fumigate':   (sim) => sim.applyFumigation(),
            'btn-clean-water':(sim) => sim.applyBreedingRemoval(),
            'btn-dots':       (sim) => sim.applyTreatment('dots'),
            'btn-cure':       (sim) => sim.applyTreatment('experimental'),
            'btn-export-stats':(sim) => sim.forceEnd(), // Descargar y terminar van a la misma pantalla final
            'btn-end-sim':    (sim) => sim.forceEnd(),
        };

        const buttons = this.container.querySelectorAll('.btn-intervention');
        buttons.forEach(btn => {
            btn.addEventListener('click', () => {
                btn.classList.toggle('active');
                const action = actionMap[btn.id];
                if (action && this.simulation) {
                    action(this.simulation);
                }
            });
        });
    }

    setupSpeedControls() {
        const speedContainer = document.getElementById('speed-controls-container');
        if(!speedContainer) return;
        
        speedContainer.innerHTML = `
            <div class="speed-controls">
                <button class="btn-speed" data-speed="0">⏸</button>
                <button class="btn-speed" data-speed="0.5">×0.5</button>
                <button class="btn-speed active" data-speed="1">×1</button>
                <button class="btn-speed" data-speed="2">×2</button>
                <button class="btn-speed" data-speed="5">×5</button>
                <button class="btn-speed fast" data-speed="10">×10</button>
                <button class="btn-speed fast speed-extreme" data-speed="20" style="display:none">×20</button>
            </div>
        `;

        const speedBtns = speedContainer.querySelectorAll('.btn-speed');
        speedBtns.forEach(btn => {
            btn.addEventListener('click', () => {
                speedBtns.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                const speed = parseFloat(btn.dataset.speed);
                if (this.simulation) {
                    if (speed === 0) this.simulation.stop();
                    else {
                        if (!this.simulation.running) this.simulation.resume();
                        this.simulation.setSpeed(speed);
                    }
                }
                window.__SIM_SPEED = speed;
            });
        });
    }

    setDiseaseMode(disease) {
        // Filtrar botones de intervención
        const buttons = this.container.querySelectorAll('.btn-intervention');
        buttons.forEach(btn => {
            const rawDisease = btn.getAttribute('data-disease') || 'ALL';
            const allowedDiseases = rawDisease.split(',');
            if (allowedDiseases.includes('ALL') || allowedDiseases.includes(disease)) {
                btn.style.display = 'flex';
            } else {
                btn.style.display = 'none';
                btn.classList.remove('active'); // Apagar si estaba activo
            }
        });

        // Filtrar velocidades extremas (TB necesita x10 y x20 porque dura meses)
        const footer = document.getElementById('footer');
        if (footer) {
            const extremeSpeedBtn = footer.querySelector('.speed-extreme');
            if (extremeSpeedBtn) {
                extremeSpeedBtn.style.display = (disease === 'TB') ? 'block' : 'none';
            }
        }
    }
}
