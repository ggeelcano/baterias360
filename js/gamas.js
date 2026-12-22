// Gama de cada batería tal como la pide la tienda: Varta por colores, Exide y Tudor por línea, moto por tipo.
// Lo usan el catálogo (js/app.js) y los bloques de marcas de la portada.
export const ORDEN_MARCAS = ['Varta', 'Exide', 'Tudor', 'Intact', 'Yuasa', 'Hankook', 'Trojan', 'Pacer', 'Tensite', 'Victron', 'Rolls', 'U-Power', 'Fullriver', 'Ritar', 'Numax'];
export const ORDEN_GAMAS = ['Black', 'Blue', 'Silver', 'Classic', 'Standard', 'Excell', 'Technica', 'Premium', 'High Tech', 'SMF', 'Prime', 'EFB', 'AGM', 'Convencional', 'Gel', 'Litio', 'Plomo abierto', '6 V', '8 V', '12 V'];

// algunas solares salen también en náutica y caravanas (tb)
export const esDe = (p, c) => p.cat === c || p.tb === c;

export function gama(p) {
  if (p.cat === 'solar') return p.tec;
  if (p.cat === 'traccion') return Math.floor(p.v) + ' V';
  if (p.cat === 'moto') return p.tec || (/^(SLA|MF)$/.test(p.l) ? 'AGM' : 'Convencional');
  if (p.cat === 'nautica') return p.tec || 'Convencional';
  if (p.cat === 'clasico') return p.l;
  if (p.tec === 'AGM' || p.tec === 'EFB') return p.tec;
  if (p.m === 'Varta' && p.cat === 'coche') return /Black/.test(p.l) ? 'Black' : /Silver/.test(p.l) ? 'Silver' : 'Blue';
  if (p.m === 'Exide' && !p.l) return 'Excell';
  return p.l;
}
const puesto = (l, x) => { const i = l.indexOf(x); return i < 0 ? 99 : i; };
export const porOrden = l => (a, b) => puesto(l, a) - puesto(l, b) || a.localeCompare(b);

// Bloques de la portada: [título, marca, categoría, gama, foto (id), para qué sirve]
export const ESCAPARATE = {
  Varta: [
    ['Black Dynamic', 'coche', 'Black', 'varta-black', 'Coches con poco equipamiento'],
    ['Blue Dynamic', 'coche', 'Blue', 'varta-blue', 'La mayoría de los coches'],
    ['Silver Dynamic', 'coche', 'Silver', 'varta-silver', 'Coches con mucho consumo eléctrico'],
    ['EFB', 'coche', 'EFB', 139516, 'Coches con Start-Stop'],
    ['AGM', 'coche', 'AGM', 145439, 'Start-Stop con más consumo'],
  ],
  Exide: [
    ['Classic', 'coche', 'Classic', 362, 'Coches con poco equipamiento'],
    ['Excell', 'coche', 'Excell', 143667, 'La mayoría de los coches'],
    ['Premium', 'coche', 'Premium', 143635, 'Coches con mucho consumo eléctrico'],
    ['EFB', 'coche', 'EFB', 143620, 'Coches con Start-Stop'],
    ['AGM', 'coche', 'AGM', 143411, 'Start-Stop con más consumo'],
  ],
  Tudor: [
    ['Standard', 'coche', 'Standard', 361, 'Coches con poco equipamiento'],
    ['Technica', 'coche', 'Technica', 288, 'La mayoría de los coches'],
    ['High Tech', 'coche', 'High Tech', 264, 'Coches con mucho consumo eléctrico'],
    ['EFB', 'coche', 'EFB', 108161, 'Coches con Start-Stop'],
    ['AGM', 'coche', 'AGM', 142125, 'Start-Stop con más consumo'],
  ],
  Moto: [
    ['Exide AGM', 'moto', 'AGM', 108142, 'Exide'],
    ['Exide convencional', 'moto', 'Convencional', 107204, 'Exide'],
    ['Exide gel', 'moto', 'Gel', 112263, 'Exide'],
    ['Exide litio', 'moto', 'Litio', 135842, 'Exide'],
    ['Intact', 'moto', '', 165896, 'Intact'],
    ['Yuasa', 'moto', '', 141712, 'Yuasa'],
  ],
};
