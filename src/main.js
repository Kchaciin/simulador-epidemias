// ============================================
// Main Entry Point — Simulador de Epidemias
// ============================================

import { COVID_19, DENGUE, YELLOW_FEVER, TUBERCULOSIS, PRESET_DISEASES } from './config/diseases.js';
import { NODES } from './config/nodes.js';
import { Simulation } from './engine/simulation.js';
import { runTests } from './engine/tests.js';

import { SIRChart } from './ui/charts.js';
import { Dashboard } from './ui/dashboard.js';
import { Controls } from './ui/controls.js';
import { Timeline } from './ui/timeline.js';
import { ResultsScreen } from './ui/results.js';
import { SetupScreen } from './ui/setup.js';

// Styles
import './styles/index.css';
import './styles/layout.css';
import './styles/dashboard.css';
import './styles/controls.css';
import './styles/animations.css';
import './styles/results.css';
import './styles/setup.css';

console.log('🦠 Simulador de Epidemias — Yaracuy / San Felipe');
console.log('⚡ Motor y UI inicializados');

// ─────────────────────────────────────────────────────
// Módulos de UI (Jorge)
// ─────────────────────────────────────────────────────
const dashboard = new Dashboard('sidebar');
const controls = new Controls('interventions-container');
const chart = new SIRChart('sir-chart');
const timeline = new Timeline('map-container');
const resultsScreen = new ResultsScreen('results-screen');

// ─────────────────────────────────────────────────────
// Módulo de Configuración (Ángel) y Conexión
// ─────────────────────────────────────────────────────
const setup = new SetupScreen('setup-screen');
setup.show();

setup.onStart(async (config) => {
    console.log('✅ Iniciando simulación con config:', config);

    // Ocultar setup, mostrar simulación
    const simScreen = document.getElementById('simulation-screen');
    const setupScreen = document.getElementById('setup-screen');
    if (simScreen) simScreen.style.display = 'grid';
    if (setupScreen) setupScreen.style.display = 'none';

    // Instanciar Motor de Kendall
    const sim = new Simulation(config, {
        population: 500, // Ajusta según necesites
        initialInfected: 5,
        season: 'wet'
    });

    // Conectar Motor con UI de Jorge
    controls.setSimulation(sim);
    controls.setDiseaseMode(config.name);
    dashboard.setDiseaseMode(config.name);

    sim.onTick((stats) => {
        dashboard.update(stats);
        chart.update(stats);
    });

    sim.onEnd((result) => {
        resultsScreen.show(result.summary);
    });

    // Arrancar Motor
    await sim.start();
});

// ─────────────────────────────────────────────────────
// Modo Desarrollo / Pruebas en consola (Kendall)
// ─────────────────────────────────────────────────────
if (import.meta.env.DEV) {
    window.DISEASES = PRESET_DISEASES;
    window.NODES    = NODES;

    window.crearSim = (diseaseKey = 'covid_19', options = {}) => {
        const config = PRESET_DISEASES[diseaseKey];
        if (!config) return null;
        
        const sim = new Simulation(config, {
            population: 50,
            initialInfected: 3,
            season: 'wet',
            maxDays: 90,
            ...options
        });
        window.sim = sim;
        return sim;
    };

    // Ejecutar tests automáticamente
    runTests();
}
