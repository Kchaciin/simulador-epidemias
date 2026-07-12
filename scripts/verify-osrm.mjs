/**
 * Verifica que OSRM puede rutear entre pares clave tras corregir coordenadas.
 */
import { NODES, ROUTE_PAIRS } from '../src/config/nodes.js';

const nodeMap = Object.fromEntries(NODES.map((n) => [n.id, n]));

async function testRoute(fromId, toId) {
  const from = nodeMap[fromId];
  const to = nodeMap[toId];
  const url =
    `https://router.project-osrm.org/route/v1/foot/${from.lng},${from.lat};${to.lng},${to.lat}?overview=false`;
  const res = await fetch(url);
  const data = await res.json();
  const ok = data.code === 'Ok';
  const km = ok ? (data.routes[0].distance / 1000).toFixed(2) : '—';
  return { fromId, toId, ok, km, msg: ok ? '' : data.message || data.code };
}

const keyPairs = [
  ['res_norte', 'plaza'],
  ['res_norte', 'hospital'],
  ['plaza', 'gobernacion'],
  ['plaza', 'mercado'],
  ['terminal', 'plaza'],
  ['uney', 'hospital'],
  ['la_galeria', 'plaza'],
  ['res_oeste', 'mercado'],
  ['mundo_total', 'plaza'],
];

console.log('Verificando rutas OSRM (muestra clave)...\n');
let failed = 0;

for (const [from, to] of keyPairs) {
  await new Promise((r) => setTimeout(r, 300));
  const r = await testRoute(from, to);
  const status = r.ok ? `✓ ${r.km} km` : `✗ ${r.msg}`;
  console.log(`${from} → ${to}: ${status}`);
  if (!r.ok) failed++;
}

console.log(`\nPares totales en config: ${ROUTE_PAIRS.length}`);
console.log(failed ? `\n⚠️ ${failed} rutas fallaron` : '\n✓ Todas las rutas clave OK');
