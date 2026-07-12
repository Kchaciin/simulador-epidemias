// ============================================================
// busSystem.js — Autobuses: movimiento, depot, pasajeros.
//
//   Fixes:
//   • Depot: teleport inmediato (no animación lenta que se pegaba)
//   • Buses retoman ruta correctamente al salir del depot
//   • Estado 'to_depot' eliminado para simplificar el flujo
// ============================================================
import { getRoute, getPositionAlongRoute, getRouteLength } from './pathfinding.js';
import { NODE_MAP } from '../config/nodes.js';
import { STOP_MAP } from '../config/stops.js';
import { BUS_LINES } from '../config/busRoutes.js';

// Depósito de buses
const DEPOT = { id: 'DEPOT', lng: -68.755166, lat: 10.331395 };
const BUS_SPEED = 0.0028; // ~12 km/h equivalente

// ── Lookup de nodo (nodos normales + paradas Ruta 1) ────────
function _getNode(id) {
    return NODE_MAP[id] || STOP_MAP[id] || null;
}

// ============================================================
// createBuses
// ============================================================
export function createBuses() {
    const buses = [];
    Object.values(BUS_LINES).forEach(line => {
        for (let i = 0; i < line.busCount; i++) {
            const startIdx  = Math.floor((i / line.busCount) * (line.stops.length - 1));
            const startNode = _getNode(line.stops[startIdx]);
            buses.push({
                id:           `${line.id}_${i}`,
                lineId:       line.id,
                color:        line.color,
                capacity:     line.capacity,
                stopDuration: line.stopDuration,
                lng:          startNode?.lng ?? DEPOT.lng,
                lat:          startNode?.lat ?? DEPOT.lat,
                stopIdx:      startIdx,
                nextStopIdx:  (startIdx + 1) % line.stops.length,
                route:        null,
                routeLen:     0,
                distance:     0,
                state:        'at_stop',
                stopTimer:    Math.floor(Math.random() * line.stopDuration),
                passengers:   [],
                atDepot:      false,
            });
        }
    });
    return buses;
}

// ============================================================
// tickBus — un tick de un bus
// ============================================================
export function tickBus(bus, agents, isBusDepot) {
    const line = BUS_LINES[bus.lineId];

    // ── DEPOT: teleport al estacionamiento ───────────────────
    if (isBusDepot && !bus.atDepot) {
        bus.passengers.forEach(a => _dismount(a, bus));
        bus.passengers = [];
        bus.lng = DEPOT.lng;
        bus.lat = DEPOT.lat;
        bus.atDepot = true;
        bus.state   = 'at_stop';
        return;
    }

    if (bus.atDepot) {
        if (!isBusDepot) {
            // Salir del depot → teleport al primer stop y arrancar
            bus.atDepot = false;
            bus.stopIdx     = 0;
            bus.nextStopIdx = 1 % line.stops.length;
            const firstNode = _getNode(line.stops[0]);
            if (firstNode) { bus.lng = firstNode.lng; bus.lat = firstNode.lat; }
            bus.state     = 'at_stop';
            bus.stopTimer = bus.stopDuration;
        }
        return;
    }

    // ── EN PARADA ────────────────────────────────────────────
    if (bus.state === 'at_stop') {
        bus.stopTimer--;
        const currentStopId = line.stops[bus.stopIdx];

        // Desembarcar pasajeros cuyo destino es esta parada
        bus.passengers
            .filter(a => a.busDestStop === currentStopId)
            .forEach(a => _dismount(a, bus));
        bus.passengers = bus.passengers.filter(a => a.busDestStop !== currentStopId);

        if (bus.stopTimer <= 0) {
            // Embarcar agentes esperando aquí
            agents
                .filter(a =>
                    a.state     === 'waiting_bus' &&
                    a.busStopId === currentStopId &&
                    a.busLineId === bus.lineId &&
                    bus.passengers.length < bus.capacity
                )
                .forEach(a => {
                    if (bus.passengers.length < bus.capacity) _board(a, bus);
                });

            // Avanzar al siguiente stop
            bus.stopIdx     = bus.nextStopIdx;
            bus.nextStopIdx = (bus.nextStopIdx + 1) % line.stops.length;

            const fromId = line.stops[bus.stopIdx];
            const toId   = line.stops[bus.nextStopIdx];
            const route  = getRoute(fromId, toId);
            const len    = route ? getRouteLength(route) : 0;

            if (route && len > 0.001) {
                bus.route    = route;
                bus.routeLen = len;
                bus.distance = 0;
                bus.state    = 'moving';
            } else {
                // Sin ruta OSRM → snap directo al siguiente stop
                const toNode = _getNode(toId);
                if (toNode) { bus.lng = toNode.lng; bus.lat = toNode.lat; }
                bus.stopTimer = bus.stopDuration;
            }
        }
        return;
    }

    // ── EN MOVIMIENTO ─────────────────────────────────────────
    bus.distance += BUS_SPEED;
    if (bus.distance >= bus.routeLen) {
        const stopNode = _getNode(line.stops[bus.stopIdx]);
        if (stopNode) { bus.lng = stopNode.lng; bus.lat = stopNode.lat; }
        bus.passengers.forEach(a => { a.lng = bus.lng; a.lat = bus.lat; });
        bus.state     = 'at_stop';
        bus.stopTimer = bus.stopDuration;
    } else {
        const pos = getPositionAlongRoute(bus.route, bus.distance);
        if (pos && isFinite(pos[0])) {
            bus.lng = pos[0]; bus.lat = pos[1];
            bus.passengers.forEach(a => { a.lng = bus.lng; a.lat = bus.lat; });
        }
    }
}

function _board(agent, bus) {
    agent.state      = 'on_bus';
    agent.boardedBus = bus.id;
    bus.passengers.push(agent);
}

function _dismount(agent, bus) {
    agent.state      = 'just_arrived';
    agent.boardedBus = null;
    agent.lng        = bus.lng;
    agent.lat        = bus.lat;
}

// ============================================================
// findBusStrategy — encuentra línea y paradas para ir A → B
// ============================================================
export function findBusStrategy(fromId, toId) {
    for (const line of Object.values(BUS_LINES)) {
        const stops   = line.stops;
        const fromIdx = stops.indexOf(fromId);
        const toIdx   = stops.indexOf(toId);
        if (fromIdx !== -1 && toIdx !== -1 && fromIdx < toIdx) {
            return { lineId: line.id, boardStop: fromId, alightStop: toId };
        }
        if (fromIdx !== -1) {
            const ai = stops.findIndex((s, i) => i > fromIdx && s === toId);
            if (ai !== -1) return { lineId: line.id, boardStop: fromId, alightStop: toId };
        }
    }
    return null;
}
