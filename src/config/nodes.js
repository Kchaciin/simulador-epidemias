// ============================================================
// NODOS DE SAN FELIPE E INDEPENDENCIA, YARACUY
// Fuente: coordenadas reales de OpenStreetMap / GPS.
// ============================================================

export const NODES = [

    // ══════════════════════════════════════════════════════════
    // RESIDENCIALES — donde viven y nacen los agentes (Azul)
    // ══════════════════════════════════════════════════════════
    {
        id: 'res_norte',
        nombre: 'Urb. La Fuente / Sta. Rosa',
        tipo: 'Residencial',
        descripcion: 'Urbanización residencial al norte de San Felipe. Zona de clase media con alta densidad de población.',
        lat: 10.3572, lng: -68.7430,
        capacidad: 30, es_cerrado: true, tiene_agua: true, radio: 200
    },
    {
        id: 'res_sur',
        nombre: 'Barrio El Carmen',
        tipo: 'Residencial',
        descripcion: 'Barrio popular al sur de la ciudad. Alta concentración de familias jóvenes.',
        lat: 10.3310, lng: -68.7472,
        capacidad: 30, es_cerrado: true, tiene_agua: true, radio: 200
    },
    {
        id: 'res_este',
        nombre: 'Urb. El Pedregal',
        tipo: 'Residencial',
        descripcion: 'Urbanización este de San Felipe. Sector de nivel medio-alto con calles tranquilas.',
        lat: 10.3461, lng: -68.7335,
        capacidad: 25, es_cerrado: true, tiene_agua: false, radio: 180
    },
    {
        id: 'res_oeste',
        nombre: 'Sector La Independencia',
        tipo: 'Residencial',
        descripcion: 'Sector popular en el límite oeste. Conexión directa con el municipio Independencia.',
        lat: 10.3288, lng: -68.7461,
        capacidad: 25, es_cerrado: true, tiene_agua: true, radio: 200
    },
    {
        id: 'res_higueron',
        nombre: 'Barrio Higuerón',
        tipo: 'Residencial',
        descripcion: 'Barrio céntrico de San Felipe. Calles estrechas con alta densidad y comercio de barrio.',
        lat: 10.3392, lng: -68.7378,
        capacidad: 28, es_cerrado: true, tiene_agua: true, radio: 180
    },
    {
        id: 'res_villa_angeles',
        nombre: 'Urb. Villa Los Ángeles',
        tipo: 'Residencial',
        descripcion: 'Urbanización al sur-centro. Familias jóvenes con acceso directo a Av. La Patria.',
        lat: 10.3338, lng: -68.7368,
        capacidad: 22, es_cerrado: true, tiene_agua: false, radio: 170
    },
    {
        id: 'res_cerritos',
        nombre: 'Urb. Los Cerritos',
        tipo: 'Residencial',
        descripcion: 'Sector residencial al norte, cercano al hospital y La Mosca.',
        lat: 10.3520, lng: -68.7495,
        capacidad: 20, es_cerrado: true, tiene_agua: true, radio: 160
    },
    {
        id: 'res_chimboral',
        nombre: 'Sector Chimboral',
        tipo: 'Residencial',
        descripcion: 'Zona residencial al este. Conecta con Av. Carabobo y centros comerciales.',
        lat: 10.3455, lng: -68.7345,
        capacidad: 22, es_cerrado: true, tiene_agua: false, radio: 170
    },
    {
        id: 'res_occidente',
        nombre: 'Urb. El Occidente',
        tipo: 'Residencial',
        descripcion: 'Urbanización en el sector oeste de San Felipe. Zona tranquila de clase media con calles amplias.',
        lat: 10.3425, lng: -68.7568,
        capacidad: 26, es_cerrado: true, tiene_agua: true, radio: 200
    },
    {
        id: 'res_bello_monte',
        nombre: 'Sector Bello Monte',
        tipo: 'Residencial',
        descripcion: 'Barrio popular en el límite oeste de San Felipe. Alta densidad familiar.',
        lat: 10.3385, lng: -68.7548,
        capacidad: 28, es_cerrado: true, tiene_agua: true, radio: 190
    },
    {
        id: 'res_america',
        nombre: 'Barrio América',
        tipo: 'Residencial',
        descripcion: 'Sector residencial al suroeste. Conecta con Av. Comercio y el mercado.',
        lat: 10.3345, lng: -68.7540,
        capacidad: 24, es_cerrado: true, tiene_agua: true, radio: 185
    },

    // ══════════════════════════════════════════════════════════
    // EDUCATIVO / LABORAL — destinos de rutina diaria (Amarillo)
    // ══════════════════════════════════════════════════════════
    {
        id: 'uney',
        nombre: 'UNEY — Universidad',
        tipo: 'Educativo/Laboral',
        descripcion: 'Universidad Nacional Experimental de Yaracuy. Principal centro de educación superior del estado.',
        lat: 10.3182, lng: -68.7473,
        capacidad: 40, es_cerrado: true, tiene_agua: false, radio: 150
    },
    {
        id: 'gobernacion',
        nombre: 'Gobernación de Yaracuy',
        tipo: 'Gubernamental',
        descripcion: 'Sede del gobierno del estado Yaracuy. Centro administrativo de San Felipe.',
        lat: 10.3401, lng: -68.7356,
        capacidad: 20, es_cerrado: true, tiene_agua: false, radio: 80
    },
    {
        id: 'mercado',
        nombre: 'Mercado Municipal',
        tipo: 'Educativo/Laboral',
        descripcion: 'Mercado central de San Felipe. Punto de abastecimiento de productos frescos. Alta afluencia diaria.',
        lat: 10.3299, lng: -68.7468,
        capacidad: 35, es_cerrado: false, tiene_agua: true, radio: 100
    },

    // ══════════════════════════════════════════════════════════
    // SALUD (Verde)
    // ══════════════════════════════════════════════════════════
    {
        id: 'hospital',
        nombre: 'Hospital Central Dr. P. Rodríguez Rivero',
        tipo: 'Salud',
        descripcion: 'Principal centro hospitalario de Yaracuy. Atiende emergencias de toda la región.',
        lat: 10.3553, lng: -68.7517,
        capacidad: 15, es_cerrado: true, tiene_agua: false, radio: 120
    },

    // ══════════════════════════════════════════════════════════
    // PÚBLICO — plazas y espacios abiertos (Morado)
    // ══════════════════════════════════════════════════════════
    {
        id: 'plaza',
        nombre: 'Plaza Bolívar de San Felipe',
        tipo: 'Público',
        descripcion: 'Plaza central de San Felipe. Punto de encuentro histórico y social. Alta afluencia todo el día.',
        lat: 10.3405, lng: -68.7360,
        capacidad: 50, es_cerrado: false, tiene_agua: true, radio: 80
    },
    {
        id: 'plaza_miranda',
        nombre: 'Plaza Miranda',
        tipo: 'Público',
        descripcion: 'Plaza pública cercana al hospital. Popular entre vecinos del sector norte.',
        lat: 10.3548, lng: -68.7512,
        capacidad: 30, es_cerrado: false, tiene_agua: true, radio: 60
    },
    {
        id: 'plaza_heroes',
        nombre: 'Plaza Los Héroes',
        tipo: 'Público',
        descripcion: 'Plaza recreativa al este del centro. Frecuentada por familias en la tarde.',
        lat: 10.3440, lng: -68.7310,
        capacidad: 25, es_cerrado: false, tiene_agua: false, radio: 50
    },

    // ══════════════════════════════════════════════════════════
    // TRÁNSITO — terminales (Blanco)
    // ══════════════════════════════════════════════════════════
    {
        id: 'terminal',
        nombre: 'Terminal de Pasajeros San Felipe',
        tipo: 'Tránsito',
        descripcion: 'Terminal de transporte interprovincial de San Felipe. Punto de mayor flujo de personas externas.',
        lat: 10.3335, lng: -68.7373,
        capacidad: 20, es_cerrado: true, tiene_agua: false, radio: 100
    },

    // ══════════════════════════════════════════════════════════
    // COMERCIAL — centros comerciales y tiendas (Naranja)
    // ══════════════════════════════════════════════════════════
    {
        id: 'mundo_total',
        nombre: 'Mundo Total',
        tipo: 'Comercial',
        descripcion: 'Hipermercado de consumo masivo. Alta afluencia fines de semana. Zona con estacionamiento amplio.',
        lat: 10.3363, lng: -68.7414,
        capacidad: 60, es_cerrado: true, tiene_agua: false, radio: 120
    },
    {
        id: 'la_galeria',
        nombre: 'La Galería',
        tipo: 'Comercial',
        descripcion: 'Centro comercial local con tiendas de ropa, calzado y tecnología. Popular entre jóvenes.',
        lat: 10.3462, lng: -68.7371,
        capacidad: 45, es_cerrado: true, tiene_agua: false, radio: 100
    },
    {
        id: 'daka',
        nombre: 'Daka San Felipe',
        tipo: 'Comercial',
        descripcion: 'Tienda de electrónica y electrodomésticos. Frecuentada por trabajadores y estudiantes.',
        lat: 10.3370, lng: -68.7382,
        capacidad: 30, es_cerrado: true, tiene_agua: false, radio: 80
    },

    // ══════════════════════════════════════════════════════════
    // GUBERNAMENTAL — oficinas del Estado (Dorado)
    // ══════════════════════════════════════════════════════════
    {
        id: 'seniat',
        nombre: 'SENIAT San Felipe',
        tipo: 'Gubernamental',
        descripcion: 'Oficina del Servicio Nacional de Administración Aduanera y Tributaria. Trámites fiscales.',
        lat: 10.3560, lng: -68.7450,
        capacidad: 15, es_cerrado: true, tiene_agua: false, radio: 60
    },

    // ══════════════════════════════════════════════════════════
    // GASTRONÓMICO — restaurantes y cafés (Rosa/Coral)
    // ══════════════════════════════════════════════════════════
    {
        id: 'refresqueria',
        nombre: 'Refresquería Pa La Esquina',
        tipo: 'Gastronómico',
        descripcion: 'Negocio popular de comida rápida y bebidas. Punto de encuentro del centro de San Felipe.',
        lat: 10.3400, lng: -68.7362,
        capacidad: 20, es_cerrado: false, tiene_agua: true, radio: 40
    },
    {
        id: 'restaurante_sf',
        nombre: 'Rest. El Rincón Yaracuyano',
        tipo: 'Gastronómico',
        descripcion: 'Restaurante de comida regional. Muy concurrido a la hora del almuerzo por trabajadores del centro.',
        lat: 10.3302, lng: -68.7462,
        capacidad: 25, es_cerrado: true, tiene_agua: false, radio: 40
    },

    // ══════════════════════════════════════════════════════════
    // POIs DE CALLE — cubren la malla urbana del centro (OSM)
    // ══════════════════════════════════════════════════════════
    {
        id: 'plaza_junin',
        nombre: 'Plaza Junín',
        tipo: 'Público',
        descripcion: 'Plaza de barrio en el centro sur. Cruce de calles con alto tránsito peatonal.',
        lat: 10.3365, lng: -68.7381,
        capacidad: 20, es_cerrado: false, tiene_agua: false, radio: 45
    },
    {
        id: 'plaza_teofilo',
        nombre: 'Plaza Don Teófilo',
        tipo: 'Público',
        descripcion: 'Plaza céntrica con áreas verdes. Punto de referencia en Av. La Patria.',
        lat: 10.3372, lng: -68.7375,
        capacidad: 22, es_cerrado: false, tiene_agua: true, radio: 50
    },
    {
        id: 'banco_centro',
        nombre: 'Banco de Venezuela',
        tipo: 'Comercial',
        descripcion: 'Sucursal bancaria en el centro. Tránsito diario de trabajadores y comerciantes.',
        lat: 10.3372, lng: -68.7382,
        capacidad: 18, es_cerrado: true, tiene_agua: false, radio: 40
    },
    {
        id: 'subway_sf',
        nombre: 'Subway San Felipe',
        tipo: 'Gastronómico',
        descripcion: 'Comida rápida junto a la Plaza Bolívar. Alta afluencia al mediodía.',
        lat: 10.3411, lng: -68.7359,
        capacidad: 22, es_cerrado: true, tiene_agua: false, radio: 35
    },
    {
        id: 'la_redoma',
        nombre: 'Rest. La Redoma',
        tipo: 'Gastronómico',
        descripcion: 'Restaurante en el centro sur. Cruce de calles hacia la terminal.',
        lat: 10.3343, lng: -68.7372,
        capacidad: 20, es_cerrado: true, tiene_agua: false, radio: 40
    },
    {
        id: 'el_nacional',
        nombre: 'Supermercado El Nacional',
        tipo: 'Comercial',
        descripcion: 'Supermercado del centro. Compras diarias de familias del barrio.',
        lat: 10.3398, lng: -68.7370,
        capacidad: 35, es_cerrado: true, tiene_agua: false, radio: 70
    },
    {
        id: 'mikro',
        nombre: 'Supermercado Mikro',
        tipo: 'Comercial',
        descripcion: 'Abasto de barrio al noreste del centro. Flujo constante de vecinos.',
        lat: 10.3442, lng: -68.7379,
        capacidad: 28, es_cerrado: true, tiene_agua: false, radio: 55
    },
    {
        id: 'monumento_bicentenario',
        nombre: 'Monumento Bicentenario',
        tipo: 'Público',
        descripcion: 'Monumento en Av. La Patria. Punto de referencia y encuentro cívico.',
        lat: 10.3375, lng: -68.7378,
        capacidad: 15, es_cerrado: false, tiene_agua: false, radio: 40
    },
    {
        id: 'pizzas_factory',
        nombre: "Pizza's Factory",
        tipo: 'Gastronómico',
        descripcion: 'Pizzería popular entre jóvenes. Noche de fin de semana concurrida.',
        lat: 10.3308, lng: -68.7385,
        capacidad: 18, es_cerrado: true, tiene_agua: false, radio: 35
    },
    {
        id: 'farmapatria',
        nombre: 'Farmapatria',
        tipo: 'Salud',
        descripcion: 'Farmacia comunitaria del centro. Punto de salud de paso diario.',
        lat: 10.3395, lng: -68.7385,
        capacidad: 12, es_cerrado: true, tiene_agua: false, radio: 35
    },
    {
        id: 'unefa',
        nombre: 'UNEFA Sede San Felipe',
        tipo: 'Educativo/Laboral',
        descripcion: 'Universidad Nacional Experimental de las Fuerzas Armadas. Estudiantes y personal diario.',
        lat: 10.3200, lng: -68.7462,
        capacidad: 30, es_cerrado: true, tiene_agua: false, radio: 120
    },

    // ══════════════════════════════════════════════════════════
    // ZONA OESTE — sector marcado en el mapa
    // ══════════════════════════════════════════════════════════
    {
        id: 'av_comercio_oeste',
        nombre: 'Av. Comercio Oeste',
        tipo: 'Tránsito',
        descripcion: 'Nodo de tránsito sobre la Avenida Comercio en el sector oeste. Cruce peatonal de alta circulación.',
        lat: 10.3408, lng: -68.7530,
        capacidad: 15, es_cerrado: false, tiene_agua: false, radio: 80
    },
    {
        id: 'mercadito_palmar',
        nombre: 'Mercadito El Palmar',
        tipo: 'Comercial',
        descripcion: 'Pequeño mercado de barrio en el sector oeste. Abasto diario de productos básicos para el vecindario.',
        lat: 10.3368, lng: -68.7518,
        capacidad: 22, es_cerrado: false, tiene_agua: true, radio: 60
    },
    {
        id: 'escuela_bolivar',
        nombre: 'U.E. Simón Bolívar',
        tipo: 'Educativo/Laboral',
        descripcion: 'Escuela primaria en el sector oeste. Alta concurrencia en horas de mañana y tarde.',
        lat: 10.3445, lng: -68.7548,
        capacidad: 28, es_cerrado: true, tiene_agua: false, radio: 90
    },
];


// ─── Helpers exportados ────────────────────────────────────────
export const NODE_MAP            = Object.fromEntries(NODES.map(n => [n.id, n]));
export const RESIDENTIAL_NODES   = NODES.filter(n => n.tipo === 'Residencial');
export const DESTINATION_NODES   = NODES.filter(n => n.tipo !== 'Residencial');
export const MOSQUITO_SPAWN_NODES= NODES.filter(n => n.tiene_agua);

// ============================================================
// calcNodeRisks — Calcula riesgos epidemiológicos de un nodo
//   según sus atributos actuales. Reactivo: se recalcula cuando
//   el usuario modifica los atributos desde el panel.
//
//   Tipos de riesgo:
//   aereo     → COVID-19, Influenza (espacios cerrados + capacidad)
//   vectorial → Dengue, Fiebre Amarilla (agua + criaderos)
//   hidrico   → Cólera, Tifoidea (agua estancada)
//   contacto  → Hepatitis A, Gastroenteritis (alta concurrencia)
//   fomites   → Estafilococo, Norovirus (superficies + cerrado)
// ============================================================
export function calcNodeRisks(node) {
    const cap = node.capacidad ?? 10;
    const agua = node.tiene_agua;
    const cerrado = node.es_cerrado;

    // Riesgo aéreo: alto en cerrados con muchas personas
    const aereo = cerrado
        ? Math.min(100, Math.round(20 + cap * 2.2))
        : Math.min(45,  Math.round(5  + cap * 0.6));

    // Riesgo vectorial: criaderos de mosquitos (agua)
    const vectorial = agua
        ? Math.min(100, Math.round(50 + cap * 0.8))
        : Math.min(15,  Math.round(cap * 0.2));

    // Riesgo hídrico: agua potencialmente contaminada
    const hidrico = agua
        ? Math.min(100, Math.round(40 + cap * 0.6))
        : 5;

    // Riesgo por contacto: depende de afluencia
    const contacto = Math.min(100, Math.round(cap * 1.6 + (cerrado ? 5 : 0)));

    // Riesgo por fómites: superficies (más alto en cerrados y concurridos)
    const fomites = cerrado
        ? Math.min(100, Math.round(15 + cap * 1.4))
        : Math.min(60,  Math.round(5  + cap * 0.9));

    return {
        aereo:    { label: 'Vía Aérea',      icon: '💨', color: '#60a5fa', value: aereo,
                    desc: 'COVID-19, Influenza — partículas en el aire de espacios cerrados' },
        vectorial:{ label: 'Vectorial',       icon: '🦟', color: '#fbbf24', value: vectorial,
                    desc: 'Dengue, Fiebre Amarilla — mosquitos en criaderos cercanos' },
        hidrico:  { label: 'Hídrico',         icon: '💧', color: '#34d399', value: hidrico,
                    desc: 'Cólera, Tifoidea — agua estancada o contaminada' },
        contacto: { label: 'Contacto Directo',icon: '🤝', color: '#f87171', value: contacto,
                    desc: 'Hepatitis A, Gastroenteritis — superficies y contacto mano a mano' },
        fomites:  { label: 'Fómites',         icon: '🦠', color: '#c084fc', value: fomites,
                    desc: 'Norovirus, Estafilococo — objetos y superficies contaminadas' },
    };
}

// ============================================================
// RUTAS — 34 pares únicos lógicos (68 con inversión)
// Conectan residencias → destinos, destinos ↔ destinos,
// emergencias → hospital, e Independencia ↔ San Felipe.
// ============================================================
export const ROUTE_PAIRS = [

    // ── Residencias → destinos principales ────────────────────
    { from: 'res_norte',  to: 'uney' }, { from: 'res_norte',  to: 'gobernacion' },
    { from: 'res_norte',  to: 'mercado' }, { from: 'res_norte',  to: 'plaza' },
    { from: 'res_norte',  to: 'terminal' }, { from: 'res_norte',  to: 'mikro' },
    { from: 'res_norte',  to: 'hospital' }, { from: 'res_norte',  to: 'la_galeria' },

    { from: 'res_sur',    to: 'uney' }, { from: 'res_sur',    to: 'gobernacion' },
    { from: 'res_sur',    to: 'mercado' }, { from: 'res_sur',    to: 'plaza' },
    { from: 'res_sur',    to: 'terminal' }, { from: 'res_sur',    to: 'la_galeria' },
    { from: 'res_sur',    to: 'hospital' }, { from: 'res_sur',    to: 'pizzas_factory' },

    { from: 'res_este',   to: 'uney' }, { from: 'res_este',   to: 'gobernacion' },
    { from: 'res_este',   to: 'mercado' }, { from: 'res_este',   to: 'plaza' },
    { from: 'res_este',   to: 'mundo_total' }, { from: 'res_este',   to: 'daka' },
    { from: 'res_este',   to: 'hospital' }, { from: 'res_este',   to: 'plaza_heroes' },

    { from: 'res_oeste',  to: 'terminal' }, { from: 'res_oeste',  to: 'mercado' },
    { from: 'res_oeste',  to: 'plaza' }, { from: 'res_oeste',  to: 'hospital' },
    { from: 'res_oeste',  to: 'restaurante_sf' },

    { from: 'res_higueron', to: 'plaza' }, { from: 'res_higueron', to: 'gobernacion' },
    { from: 'res_higueron', to: 'mercado' }, { from: 'res_higueron', to: 'banco_centro' },
    { from: 'res_higueron', to: 'farmapatria' }, { from: 'res_higueron', to: 'el_nacional' },

    { from: 'res_villa_angeles', to: 'terminal' }, { from: 'res_villa_angeles', to: 'plaza' },
    { from: 'res_villa_angeles', to: 'la_redoma' }, { from: 'res_villa_angeles', to: 'pizzas_factory' },
    { from: 'res_villa_angeles', to: 'mercado' },

    { from: 'res_cerritos', to: 'hospital' }, { from: 'res_cerritos', to: 'plaza_miranda' },
    { from: 'res_cerritos', to: 'seniat' }, { from: 'res_cerritos', to: 'mikro' },
    { from: 'res_cerritos', to: 'plaza' },

    { from: 'res_chimboral', to: 'la_galeria' }, { from: 'res_chimboral', to: 'mikro' },
    { from: 'res_chimboral', to: 'plaza_heroes' }, { from: 'res_chimboral', to: 'plaza' },
    { from: 'res_chimboral', to: 'daka' },

    // ── Malla del centro — recorre calles dentro del círculo ──
    { from: 'plaza', to: 'gobernacion' }, { from: 'plaza', to: 'refresqueria' },
    { from: 'plaza', to: 'subway_sf' }, { from: 'plaza', to: 'banco_centro' },
    { from: 'plaza', to: 'plaza_junin' }, { from: 'plaza', to: 'el_nacional' },
    { from: 'plaza', to: 'farmapatria' }, { from: 'plaza', to: 'seniat' },
    { from: 'plaza', to: 'restaurante_sf' }, { from: 'plaza', to: 'uney' },

    { from: 'gobernacion', to: 'banco_centro' }, { from: 'gobernacion', to: 'subway_sf' },
    { from: 'gobernacion', to: 'restaurante_sf' }, { from: 'gobernacion', to: 'el_nacional' },

    { from: 'banco_centro', to: 'plaza_junin' }, { from: 'banco_centro', to: 'farmapatria' },
    { from: 'banco_centro', to: 'plaza_teofilo' }, { from: 'banco_centro', to: 'daka' },

    { from: 'plaza_junin', to: 'la_redoma' }, { from: 'plaza_junin', to: 'plaza_teofilo' },
    { from: 'plaza_junin', to: 'daka' }, { from: 'plaza_junin', to: 'terminal' },

    { from: 'plaza_teofilo', to: 'monumento_bicentenario' }, { from: 'plaza_teofilo', to: 'terminal' },
    { from: 'plaza_teofilo', to: 'la_redoma' },

    { from: 'monumento_bicentenario', to: 'terminal' }, { from: 'monumento_bicentenario', to: 'pizzas_factory' },
    { from: 'la_redoma', to: 'terminal' }, { from: 'la_redoma', to: 'pizzas_factory' },
    { from: 'la_redoma', to: 'mercado' },

    { from: 'el_nacional', to: 'daka' }, { from: 'el_nacional', to: 'mikro' },
    { from: 'el_nacional', to: 'mundo_total' }, { from: 'daka', to: 'terminal' },
    { from: 'mikro', to: 'la_galeria' }, { from: 'mikro', to: 'plaza_heroes' },

    // ── Almuerzo y comercio diario ────────────────────────────
    { from: 'uney', to: 'mercado' }, { from: 'uney', to: 'refresqueria' },
    { from: 'unefa', to: 'terminal' }, { from: 'unefa', to: 'mercado' },
    { from: 'unefa', to: 'plaza' },
    { from: 'mercado', to: 'refresqueria' }, { from: 'mercado', to: 'plaza' },
    { from: 'mundo_total', to: 'la_galeria' }, { from: 'la_galeria', to: 'daka' },
    { from: 'subway_sf', to: 'refresqueria' }, { from: 'pizzas_factory', to: 'terminal' },

    // ── Plazas y sectores ─────────────────────────────────────
    { from: 'plaza_miranda', to: 'hospital' }, { from: 'plaza_miranda', to: 'plaza' },
    { from: 'plaza_heroes',  to: 'plaza' }, { from: 'plaza_heroes',  to: 'mundo_total' },
    { from: 'seniat', to: 'gobernacion' }, { from: 'seniat', to: 'hospital' },

    // ── Emergencias → Hospital ────────────────────────────────
    { from: 'res_norte',  to: 'hospital' }, { from: 'res_sur',    to: 'hospital' },
    { from: 'res_este',   to: 'hospital' }, { from: 'res_oeste',  to: 'hospital' },
    { from: 'res_higueron', to: 'hospital' }, { from: 'res_cerritos', to: 'hospital' },
    { from: 'uney', to: 'hospital' }, { from: 'mercado', to: 'hospital' },
    { from: 'plaza', to: 'hospital' }, { from: 'terminal', to: 'hospital' },
    { from: 'farmapatria', to: 'hospital' },

    // ── Conexiones transversales ──────────────────────────────
    { from: 'terminal', to: 'mercado' }, { from: 'terminal', to: 'plaza' },
    { from: 'hospital', to: 'terminal' }, { from: 'mundo_total', to: 'hospital' },
    { from: 'la_galeria', to: 'hospital' },

    // ── Zona oeste — conexiones internas ─────────────────────
    { from: 'res_occidente',   to: 'av_comercio_oeste' },
    { from: 'res_occidente',   to: 'escuela_bolivar' },
    { from: 'res_occidente',   to: 'hospital' },
    { from: 'res_occidente',   to: 'mercado' },
    { from: 'res_occidente',   to: 'mercadito_palmar' },

    { from: 'res_bello_monte', to: 'av_comercio_oeste' },
    { from: 'res_bello_monte', to: 'mercadito_palmar' },
    { from: 'res_bello_monte', to: 'mercado' },
    { from: 'res_bello_monte', to: 'terminal' },
    { from: 'res_bello_monte', to: 'hospital' },
    { from: 'res_bello_monte', to: 'plaza' },

    { from: 'res_america',     to: 'mercadito_palmar' },
    { from: 'res_america',     to: 'mercado' },
    { from: 'res_america',     to: 'terminal' },
    { from: 'res_america',     to: 'restaurante_sf' },
    { from: 'res_america',     to: 'uney' },

    { from: 'av_comercio_oeste', to: 'mercado' },
    { from: 'av_comercio_oeste', to: 'terminal' },
    { from: 'av_comercio_oeste', to: 'mercadito_palmar' },
    { from: 'av_comercio_oeste', to: 'hospital' },

    { from: 'mercadito_palmar', to: 'mercado' },
    { from: 'mercadito_palmar', to: 'terminal' },
    { from: 'mercadito_palmar', to: 'restaurante_sf' },

    { from: 'escuela_bolivar', to: 'av_comercio_oeste' },
    { from: 'escuela_bolivar', to: 'res_occidente' },
    { from: 'escuela_bolivar', to: 'hospital' },
    { from: 'escuela_bolivar', to: 'plaza' },

    // ── Emergencias → Hospital desde zona oeste ───────────────
    { from: 'res_occidente',   to: 'hospital' },
    { from: 'res_bello_monte', to: 'hospital' },
    { from: 'res_america',     to: 'hospital' },
];
