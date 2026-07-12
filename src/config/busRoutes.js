// ============================================================
// busRoutes.js — Líneas de autobús de San Felipe
// ============================================================
import { ROUTE1_STOP_IDS } from './stops.js';

export const BUS_LINES = {
    // Ruta 1: circular real de San Felipe con 14 paradas
    r1: {
        id: 'r1', name: 'Ruta 1 — Circular San Felipe',
        color: '#00e5ff',
        stops: ROUTE1_STOP_IDS,   // importado de stops.js
        capacity: 15, stopDuration: 200, busCount: 2,
    },
    // Ruta 2: norte-sur (paradas de nodos existentes)
    r2: {
        id: 'r2', name: 'Ruta 2 — Norte-Sur',
        color: '#29b6f6',
        stops: ['res_norte', 'terminal', 'plaza', 'uney', 'plaza', 'terminal', 'res_norte'],
        capacity: 12, stopDuration: 160, busCount: 2,
    },
    // Ruta 3: Independencia ↔ San Felipe
    r3: {
        id: 'r3', name: 'Ruta 3 — Independencia',
        color: '#80deea',
        stops: ['terminal_independencia', 'res_oeste', 'terminal', 'plaza', 'terminal', 'res_oeste', 'terminal_independencia'],
        capacity: 12, stopDuration: 160, busCount: 1,
    },
};

// Todos los IDs de paradas (union de todas las líneas, sin duplicados)
export const BUS_STOP_IDS = new Set(
    Object.values(BUS_LINES).flatMap(l => l.stops)
);
