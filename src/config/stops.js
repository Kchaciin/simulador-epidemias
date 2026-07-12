// ============================================================
// stops.js — Paradas reales de la Ruta 1 de San Felipe
//   Coordenadas GPS aproximadas basadas en la ciudad real.
// ============================================================

export const ROUTE1_STOPS = [
    { id: 'stop_junin',          nombre: 'Parada Junín',                   lat: 10.3408, lng: -68.7433, tipo: 'Parada' },
    { id: 'stop_mercantil',      nombre: 'Banco Mercantil',                lat: 10.3397, lng: -68.7420, tipo: 'Parada' },
    { id: 'stop_tesoro',         nombre: 'Banco del Tesoro',               lat: 10.3389, lng: -68.7413, tipo: 'Parada' },
    { id: 'stop_bicentenario',   nombre: 'Monumento Bicentenario Carabobo',lat: 10.3375, lng: -68.7400, tipo: 'Parada' },
    { id: 'stop_jobito',         nombre: 'Comedor El Jobito',              lat: 10.3358, lng: -68.7385, tipo: 'Parada' },
    { id: 'stop_villa_angeles',  nombre: 'Urb. Villa Los Ángeles',         lat: 10.3338, lng: -68.7360, tipo: 'Parada' },
    { id: 'stop_unefa',          nombre: 'UNEFA Sede San Felipe',          lat: 10.3200, lng: -68.7462, tipo: 'Parada' },
    { id: 'stop_pizzas',         nombre: "Pizza's Factory",                lat: 10.3308, lng: -68.7392, tipo: 'Parada' },
    { id: 'stop_indio',          nombre: 'Monumento Al Indio Yaracuy',     lat: 10.3318, lng: -68.7418, tipo: 'Parada' },
    { id: 'stop_farmapatria',    nombre: 'Farmapatria Hospital',           lat: 10.3422, lng: -68.7460, tipo: 'Parada' },
    { id: 'stop_panaderia',      nombre: 'Panadería Cedeño',               lat: 10.3448, lng: -68.7452, tipo: 'Parada' },
    { id: 'stop_pdv',            nombre: 'E/S PDV La Patria',              lat: 10.3470, lng: -68.7442, tipo: 'Parada' },
    { id: 'stop_cpnb',           nombre: 'CPNB Yaracuy',                   lat: 10.3482, lng: -68.7428, tipo: 'Parada' },
    { id: 'stop_teofilo',        nombre: 'Parada Teofilo',                 lat: 10.3462, lng: -68.7420, tipo: 'Parada' },
];

// Lookup por id
export const STOP_MAP = Object.fromEntries(ROUTE1_STOPS.map(s => [s.id, s]));

// IDs en orden circular (regresa al primero)
export const ROUTE1_STOP_IDS = [
    ...ROUTE1_STOPS.map(s => s.id),
    ROUTE1_STOPS[0].id  // cierre del ciclo
];

// Pares de ruta OSRM para paradas consecutivas
export const ROUTE1_PAIRS = [];
for (let i = 0; i < ROUTE1_STOPS.length - 1; i++) {
    ROUTE1_PAIRS.push({ from: ROUTE1_STOPS[i].id, to: ROUTE1_STOPS[i + 1].id });
}
// Cierre circular: última → primera
ROUTE1_PAIRS.push({
    from: ROUTE1_STOPS[ROUTE1_STOPS.length - 1].id,
    to:   ROUTE1_STOPS[0].id
});
