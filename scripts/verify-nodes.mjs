/**
 * Verifica coordenadas de nodos contra referencias OSM conocidas.
 * Uso: node scripts/verify-nodes.mjs
 */
import { NODES } from '../src/config/nodes.js';

// Referencias verificadas en OpenStreetMap / fuentes públicas
const OSM_REF = {
  plaza:           { lat: 10.3404706, lng: -68.7359966, name: 'Plaza Bolívar (OSM)' },
  gobernacion:     { lat: 10.3400536, lng: -68.7356184, name: 'Gobernación del Estado (OSM)' },
  hospital:        { lat: 10.3552588, lng: -68.7516724, name: 'Hospital Rodríguez Rivero (OSM)' },
  mercado:         { lat: 10.3299406, lng: -68.7467770, name: 'Mercado Municipal (OSM)' },
  terminal:        { lat: 10.3335041, lng: -68.7373196, name: 'Terminal Viejo (OSM)' },
  la_galeria:      { lat: 10.3462427, lng: -68.7370827, name: 'Centro Comercial La Galería (OSM)' },
  uney:            { lat: 10.3181546, lng: -68.7473266, name: 'UNEY (Wikipedia)' },
  res_norte:       { lat: 10.3572220, lng: -68.7429563, name: 'Urb. Iracoy / La Fuente (OSM)' },
  res_oeste:       { lat: 10.3288046, lng: -68.7461056, name: 'Alcaldía Independencia (OSM)' },
  seniat:          { lat: 10.3559821, lng: -68.7449728, name: 'SENIAT San Felipe (registro público)' },
  plaza_heroes:    { lat: 10.3440019, lng: -68.7309571, name: 'Plaza Br. Trinidad Figueira (OSM)' },
};

function distM(a, b) {
  const R = 6371000;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

console.log('Verificación post-corrección (distancia a referencia OSM)\n');
let ok = 0;
let warn = 0;

for (const node of NODES) {
  const ref = OSM_REF[node.id];
  if (!ref) continue;

  const d = distM({ lat: node.lat, lng: node.lng }, ref);
  const status = d <= 150 ? '✓' : d <= 400 ? '⚠️' : '✗';
  if (d <= 150) ok++;
  else warn++;

  console.log(`${status} ${node.id}: ${d.toFixed(0)} m de ${ref.name}`);
  console.log(`   actual  lat=${node.lat} lng=${node.lng}`);
  console.log(`   ref OSM lat=${ref.lat} lng=${ref.lng}\n`);
}

console.log(`Resumen: ${ok} dentro de 150 m, ${warn} con desviación mayor`);
