// Tienda: banner, marcas y gamas, buscador, filtros, ficha, carrito y pedido.
import { PRODUCTOS, CAT_TXT } from './datos.js';
import { gama, esDe, porOrden, ORDEN_MARCAS, ORDEN_GAMAS, ESCAPARATE } from './gamas.js';

const WA = '34617491515';
const ENVIO = 9.95; // por pedido. Las de fregadoras y plataformas salen de otro almacén y llevan el suyo (p.env), también por pedido
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const eur = n => n.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
const porId = Object.fromEntries(PRODUCTOS.map(p => [p.id, p]));
const norm = s => (s || '').toString().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
const gl = document.documentElement.classList.contains('gl');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- datos de cada batería en texto ----------
const polTxt = p => p.pol ? `+ ${p.pol === 'derecha' ? 'dcha.' : 'izq.'}` : '';
function lineaDatos(p) {
  const a = [];
  if (p.v === 6 || p.cat === 'traccion' || (p.cons && p.v !== 12)) a.push(String(p.v).replace('.', ',') + ' V');
  if (p.ah) a.push(String(p.ah).replace('.', ',') + ' Ah');
  if (p.en) a.push(p.en + ' A');
  return a.join(' · ');
}
// misma URL que genera _tools/paginas.mjs
const slug = p => `${p.n} ${p.ah && !p.cons ? p.ah + "ah" : ""}`.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const deMaq = p => p.cat === 'solar' || p.cat === 'traccion'; // ni Start-Stop ni lado del positivo
const tecTxt = p => p.tec ? ((p.tec === 'AGM' || p.tec === 'EFB') && !p.aux && p.cat !== 'moto' && !deMaq(p) ? p.tec + ' (válida para Start-Stop)' : p.tec) : 'Convencional';
const medTxt = p => p.d ? `${p.d[0]} × ${p.d[1]} × ${p.d[2]} mm` : '';

// ---------- búsqueda ----------
function coincide(p, q) {
  if (!q) return true;
  const t = norm(`${p.n} ${p.mod} ${p.ah}ah ${String(p.ah).replace('.', ',')} ah ${p.en || ''} ${CAT_TXT[p.cat]} ${p.tec} ${p.eq || ''} ${p.cat === 'solar' ? 'placas solares caravana autocaravana camper' : ''}${p.cat === 'traccion' ? `${p.v}v semitraccion traccion ciclo profundo bateria para fregadoras barredoras plataformas elevadoras de tijera carros de golf buggy` : ''}`);
  const tSin = t.replace(/[\s.-]/g, '');
  return norm(q).split(' ').every(w => t.includes(w) || tSin.includes(w.replace(/[\s.-]/g, '')));
}

// ---------- catálogo y filtros ----------
const F = { cat: 'coche', q: '', marca: '', gama: '', ah: '', pol: '', ss: false, orden: 'dest' };
const DEST = [165, 166, 167, 203, 268, 288, 297, 500010, 500014, 500027, 500056, 500009, 500036, 500012, 500032,
  600021, 600041, 600037, 600024, 600010, 600022, 600032, 600013, 600007, 600025, 600031, 600023]; // las más vendidas, primero; en solar, una de cada tipo; en fregadoras, las que más se piden
const DEST_N = [108145, 500010, 500139, 500027, 367, 152227, 500009, 107054, 500031, 166265, 500140, 500081]; // náutica y caravanas: mezcla de las que hay en 48/72 h y las de consultar
const EN_TXT = { coche: 'baterías de coche', camion: 'baterías de camión y agrícola', moto: 'baterías de moto', nautica: 'baterías de náutica y caravanas', clasico: 'baterías clásicas de 6 V', solar: 'baterías para energía solar', traccion: 'baterías para fregadoras, plataformas elevadoras y carros de golf' };
const POR_PAG = 12;
let mostrados = POR_PAG;
const lista = $('#productos'), resultado = $('#resultado'), verMas = $('#ver-mas');

function filtrar() {
  let r = PRODUCTOS.filter(p => (F.q ? true : esDe(p, F.cat)));
  if (F.q) r = r.filter(p => coincide(p, F.q));
  if (F.marca) r = r.filter(p => p.m === F.marca);
  if (F.gama && !F.q) r = r.filter(p => gama(p) === F.gama);
  if (F.ah) { const [a, b] = F.ah.split('-').map(Number); r = r.filter(p => p.ah >= a && p.ah <= b); }
  if (F.pol) r = r.filter(p => p.pol === F.pol);
  if (F.ss) r = r.filter(p => (p.tec === 'AGM' || p.tec === 'EFB') && !p.aux && p.cat !== 'moto' && !deMaq(p));
  const o = F.orden;
  const D = F.cat === 'nautica' && !F.q ? DEST_N : DEST, dest = p => { const i = D.indexOf(p.id); return i < 0 ? 99 : i; };
  r.sort((a, b) => (!!a.ag - !!b.ag) || (o === 'pr' ? a.pr - b.pr : o === '-pr' ? b.pr - a.pr : o === 'dest' ? (dest(a) - dest(b)) || (a.ah - b.ah) || (a.pr - b.pr) : (a.ah - b.ah) || (a.pr - b.pr)));
  return r;
}

// las de «Consultar stock» no van al carrito: se preguntan por WhatsApp y Óscar confirma plazo antes de cobrar
const waStock = p => `https://wa.me/${WA}?text=${encodeURIComponent(`Hola, ¿tenéis stock de la ${p.n}? ¿Cuándo me llegaría?`)}`;
function tarjeta(p) {
  const pol = p.pol ? ` · <span class="prod__pol"><i aria-hidden="true">+</i>${p.pol === 'derecha' ? 'derecha' : 'izquierda'}</span>` : '';
  return `<li class="prod">
    <button type="button" class="prod__foto" data-ficha="${p.id}" aria-label="Ver ficha de ${esc(p.n)}"><img src="img/p/${p.id}.webp" alt="" width="360" height="360" loading="lazy"></button>
    <p class="prod__marca">${esc(p.m)}${p.tec ? `<span class="etq-tec">${p.tec}</span>` : ''}</p>
    <h3><a href="bateria/${slug(p)}.html" data-ficha="${p.id}">${esc(p.n)}</a></h3>
    <p class="prod__datos">${lineaDatos(p)}${pol}</p>
    <p class="prod__med">${medTxt(p) || '&nbsp;'}</p>
    <div class="prod__pie"><span class="prod__precio">${eur(p.pr)}</span>${p.cons ? `<a class="btn btn--azul" href="${waStock(p)}" target="_blank" rel="noopener">Consultar stock</a>` : p.ag ? `<a class="btn" href="https://wa.me/${WA}?text=${encodeURIComponent(`Hola, ¿cuándo os entra la ${p.n}?`)}" target="_blank" rel="noopener">Agotada</a>` : `<button type="button" class="btn btn--azul" data-anadir="${p.id}">Añadir</button>`}</div>
  </li>`;
}

// ---------- foto de cada apartado, encima de los filtros ----------
const ZONA = {
  coche: ['Baterías de coche', 'para coche', 'Convencionales, EFB y AGM para Start-Stop.'],
  moto: ['Baterías de moto', 'para moto', 'AGM, gel, litio y convencionales.'],
  camion: ['Baterías de camión y agrícola', 'para camión y agrícola', 'Para camiones, tractores y maquinaria.'],
  nautica: ['Baterías de náutica y caravanas', 'para náutica y caravanas', 'Para barcos, caravanas y autocaravanas.'],
  solar: ['Baterías para energía solar', 'para energía solar', 'Para placas solares en casa, en el campo o en la caravana.'],
  traccion: ['Baterías para fregadoras y plataformas', 'para fregadoras y plataformas', 'También para barredoras y carros de golf.'],
  clasico: ['Baterías para clásicos de 6 V', 'para clásicos de 6 V', 'Para coches antiguos de 6 voltios.'],
};
const LOGOS = { Varta: ['30', 420], Exide: ['32', 216], Tudor: ['29', 274] };
const zona = $('#zona'), zFoto = $('#zona-foto'), zPlaca = $('#zona-placa');
function pintarZona() {
  const [t, para, s] = ZONA[F.cat], m = F.q ? '' : F.marca, logo = LOGOS[m];
  const deMarca = !!logo && F.cat === 'coche'; // en coche, las tres grandes salen con sus baterías; en el resto, la foto del apartado y el logo
  zona.className = 'zona' + (F.q || deMarca ? ' zona--bat' : '') + (logo ? ' zona--' + m.toLowerCase() : '');
  const f = F.q ? 'banner-todo' : deMarca ? 'banner-' + m.toLowerCase() : 'zona-' + F.cat;
  if (!zFoto.src.endsWith('/' + f + '.webp?v=2')) {
    zFoto.srcset = F.q || deMarca ? '' : `img/${f}-m.webp?v=2 760w, img/${f}.webp?v=2 1200w`;
    zFoto.src = `img/${f}.webp?v=2`;
  }
  zPlaca.hidden = !m;
  zPlaca.innerHTML = logo ? `<img src="img/marca-${logo[0]}.webp" alt="${m}" width="${logo[1]}" height="72">` : esc(m);
  $('#zona-t').textContent = F.q ? 'Resultados de tu búsqueda' : m ? `Baterías ${m} ${para}` : t;
  const gs = m ? [...new Set(PRODUCTOS.filter(p => esDe(p, F.cat) && p.m === m).map(gama))].filter(Boolean).sort(porOrden(ORDEN_GAMAS)) : [];
  $('#zona-s').textContent = F.q ? 'Buscamos en todo el catálogo, no solo en un apartado.' : m ? gs.join(', ').replace(/, ([^,]+)$/, ' y $1') : s;
}

function pintar(reset = true) {
  if (reset) mostrados = POR_PAG;
  const r = filtrar();
  lista.innerHTML = r.slice(0, mostrados).map(tarjeta).join('');
  const donde = F.q ? `baterías para «${esc(F.q)}» en todo el catálogo` : EN_TXT[F.cat];
  resultado.innerHTML = r.length ? (F.q ? `${r.length} ${r.length === 1 ? 'batería' : 'baterías'} para «${esc(F.q)}» en todo el catálogo` : `${r.length} ${EN_TXT[F.cat]}`) : `No hay ${donde} con esos filtros. Prueba a quitar alguno o <a href="https://wa.me/${WA}?text=${encodeURIComponent('Hola, busco una batería: ' + (F.q || ''))}" target="_blank" rel="noopener">pregúntanos por WhatsApp</a>.`;
  verMas.hidden = r.length <= mostrados;
  const solar = !F.q && F.cat === 'solar';
  const trac = !F.q && F.cat === 'traccion';
  $('#f-ss').closest('label').hidden = !F.q && F.cat === 'moto' || solar || trac;
  $('#f-pol').closest('.campo').hidden = solar || trac;
  $('#nota-trac').hidden = !trac;
  $('#nota-cons').hidden = !(solar || !F.q && F.cat === 'nautica');
  $$('.filtros__tabs [data-tab]').forEach(b => b.setAttribute('aria-selected', String(!F.q && b.dataset.tab === F.cat)));
  pintarFichas();
  pintarZona();
}

// botones de marca y de gama: solo los que existen en la categoría elegida
function pintarFichas() {
  const deCat = PRODUCTOS.filter(p => esDe(p, F.cat));
  const marcas = [...new Set(deCat.map(p => p.m))].sort(porOrden(ORDEN_MARCAS));
  const boton = (tipo, v, t, n) => `<button type="button" data-${tipo}="${esc(v)}" aria-pressed="${F[tipo === 'fm' ? 'marca' : 'gama'] === v}">${esc(t)}${n ? ` <small>${n}</small>` : ''}</button>`;
  const fm = $('#f-marcas'), fg = $('#f-gamas');
  fm.hidden = !!F.q || marcas.length < 2;
  fm.innerHTML = '<span>Marca</span>' + boton('fm', '', 'Todas') + marcas.map(m => boton('fm', m, m, deCat.filter(p => p.m === m).length)).join('');
  const conMarca = deCat.filter(p => !F.marca || p.m === F.marca);
  const gamas = [...new Set(conMarca.map(gama))].sort(porOrden(ORDEN_GAMAS));
  // en coche y camión cada marca tiene sus gamas: salen al elegir la marca. En moto el tipo vale para todas.
  fg.hidden = !!F.q || gamas.length < 2 || (!F.marca && F.cat !== 'moto' && F.cat !== 'nautica' && F.cat !== 'solar' && F.cat !== 'traccion');
  fg.innerHTML = `<span>${F.cat === 'traccion' ? 'Voltaje' : F.cat === 'moto' || F.cat === 'solar' || F.cat === 'nautica' ? 'Tipo' : 'Gama'}</span>` + boton('fg', '', 'Todas') + gamas.map(g => boton('fg', g, g, conMarca.filter(p => gama(p) === g).length)).join('');
}
$('.filtros').addEventListener('click', e => {
  const b = e.target.closest('[data-fm],[data-fg]'); if (!b) return;
  if ('fm' in b.dataset) { F.marca = b.dataset.fm; F.gama = ''; } else F.gama = b.dataset.fg;
  const s = 'fm' in b.dataset ? `[data-fm="${b.dataset.fm}"]` : `[data-fg="${b.dataset.fg}"]`;
  pintar(); $(s) && $(s).focus({ preventScroll: true });
});

// cuántas hay de cada tipo
$$('[data-cuenta]').forEach(el => { const n = PRODUCTOS.filter(p => esDe(p, el.dataset.cuenta)).length; el.textContent = n + ' modelos'; });

$$('.filtros__tabs [data-tab]').forEach(b => b.addEventListener('click', () => { F.cat = b.dataset.tab; F.q = ''; F.marca = ''; F.gama = ''; if (F.cat === 'solar' || F.cat === 'traccion') { F.pol = $('#f-pol').value = ''; F.ss = $('#f-ss').checked = false; } $('#f-q').value = ''; pintar(); }));
$('#f-q').addEventListener('input', e => { F.q = e.target.value.trim(); if (F.q) F.marca = F.gama = ''; pintar(); });
$('#f-ah').addEventListener('change', e => { F.ah = e.target.value; pintar(); });
$('#f-pol').addEventListener('change', e => { F.pol = e.target.value; pintar(); });
$('#f-orden').addEventListener('change', e => { F.orden = e.target.value; pintar(); });
$('#f-ss').addEventListener('change', e => { F.ss = e.target.checked; pintar(); });
verMas.addEventListener('click', () => { mostrados += POR_PAG * 2; pintar(false); });

function irATienda(cat, extra = {}) {
  if (cat) F.cat = cat;
  F.q = extra.q || ''; $('#f-q').value = F.q;
  F.marca = extra.marca || ''; F.gama = extra.gama || '';
  F.ah = F.pol = ''; F.ss = false; $('#f-ah').value = $('#f-pol').value = ''; $('#f-ss').checked = false;
  pintar();
  cerrarMenu();
  $('#tienda').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
// marcas y gamas de la portada: foto real, desde qué precio y a su parte del catálogo
const desde = l => Math.min(...l.filter(p => !p.ag && !p.aux).map(p => p.pr)); // las auxiliares pequeñas no cuentan
for (const ul of $$('[data-gamas]')) {
  ul.innerHTML = ESCAPARATE[ul.dataset.gamas].map(([t, cat, g, foto, tx]) => {
    const m = cat === 'moto' ? tx : ul.dataset.gamas;
    const l = PRODUCTOS.filter(p => p.cat === cat && p.m === m && (!g || gama(p) === g));
    if (!l.length) return '';
    return `<li><button type="button" data-marca="${m}" data-cat="${cat}" data-gama="${g}"><img src="img/${typeof foto === 'number' ? 'p/' + foto : foto}.webp" alt="" width="360" height="360" loading="lazy"><b>${esc(t)}</b>${cat === 'moto' ? `<span>${l.length} modelos</span>` : `<span>${esc(tx)}</span>`}<em>Desde ${eur(desde(l))}</em></button></li>`;
  }).join('');
}
$$('[data-desde]').forEach(b => { b.textContent = eur(desde(PRODUCTOS.filter(p => p.cat === 'coche' && p.m === b.dataset.desde))); });
document.addEventListener('click', e => {
  const b = e.target.closest('a[data-cat],button[data-cat],[data-marca]');
  if (!b) return;
  e.preventDefault();
  irATienda(b.dataset.cat || 'coche', { marca: b.dataset.marca, gama: b.dataset.gama });
});

// ---------- banner ----------
const pista = $('#banner'), laminas = $$('.lam', pista), ptos = $$('[data-pto]');
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
let lam = 0, tLam = 0, girando = !quieto;
function irLam(i) { lam = (i + laminas.length) % laminas.length; pista.scrollTo({ left: laminas[lam].offsetLeft, behavior: quieto ? 'auto' : 'smooth' }); }
function marcarLam() { lam = Math.round(pista.scrollLeft / pista.clientWidth) || 0; ptos.forEach((b, i) => i === lam ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); }
function sigue() { clearInterval(tLam); if (girando) tLam = setInterval(() => { if (!document.hidden) irLam(lam + 1); }, 6000); }
const para = () => clearInterval(tLam), alto = () => { girando = false; para(); };
pista.addEventListener('scroll', marcarLam, { passive: true });
$$('[data-lam]').forEach(b => b.addEventListener('click', () => { alto(); irLam(lam + +b.dataset.lam); }));
ptos.forEach(b => b.addEventListener('click', () => { alto(); irLam(+b.dataset.pto); }));
pista.addEventListener('keydown', e => { if (e.target === pista && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); alto(); irLam(lam + (e.key === 'ArrowRight' ? 1 : -1)); } });
pista.addEventListener('touchstart', alto, { passive: true });
$('#portada').addEventListener('mouseenter', para); $('#portada').addEventListener('mouseleave', sigue);
$('#portada').addEventListener('focusin', para); $('#portada').addEventListener('focusout', sigue);
addEventListener('resize', () => pista.scrollTo({ left: laminas[lam].offsetLeft, behavior: 'instant' }));
sigue();

// ---------- buscador de la cabecera con sugerencias ----------
const qCab = $('#q-cab'), sug = $('#sugerencias');
let sugIdx = -1;
function sugerir() {
  const q = qCab.value.trim();
  if (q.length < 2) { sug.hidden = true; qCab.setAttribute('aria-expanded', 'false'); return; }
  const r = PRODUCTOS.filter(p => coincide(p, q)).slice(0, 6);
  sug.innerHTML = r.length
    ? r.map((p, i) => `<li role="option" id="sug-${i}" aria-selected="false"><button type="button" data-ficha="${p.id}" tabindex="-1"><img src="img/p/${p.id}.webp" alt=""><span>${esc(p.n)}<small>${lineaDatos(p)}${p.pol ? ' · ' + polTxt(p) : ''}</small></span><b>${eur(p.pr)}</b></button></li>`).join('')
    : `<li class="vacio">No encontramos «${esc(q)}». Pulsa Intro para buscar en todo el catálogo.</li>`;
  sug.hidden = false; qCab.setAttribute('aria-expanded', 'true'); sugIdx = -1;
}
qCab.addEventListener('input', sugerir);
qCab.addEventListener('keydown', e => {
  const items = $$('li[role=option]', sug);
  if (!items.length || sug.hidden) return;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    sugIdx = (sugIdx + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
    items.forEach((li, i) => li.setAttribute('aria-selected', String(i === sugIdx)));
    qCab.setAttribute('aria-activedescendant', items[sugIdx].id);
  } else if (e.key === 'Enter' && sugIdx >= 0) { e.preventDefault(); $('button', items[sugIdx]).click(); }
  else if (e.key === 'Escape') { sug.hidden = true; }
});
document.addEventListener('click', e => { if (!e.target.closest('.busca')) sug.hidden = true; });
$('#busca-cab').addEventListener('submit', e => { e.preventDefault(); sug.hidden = true; const q = qCab.value.trim(); irATienda(null, { q }); });

// ---------- menú del móvil ----------
const menu = $('#menu'), bMenu = $('#abrir-menu');
function cerrarMenu() { menu.classList.remove('abierto'); bMenu.setAttribute('aria-expanded', 'false'); bMenu.setAttribute('aria-label', 'Abrir menú'); }
bMenu.addEventListener('click', () => {
  const ab = !menu.classList.contains('abierto');
  menu.classList.toggle('abierto', ab); bMenu.setAttribute('aria-expanded', String(ab)); bMenu.setAttribute('aria-label', ab ? 'Cerrar menú' : 'Abrir menú');
});
$$('#menu a').forEach(a => a.addEventListener('click', cerrarMenu));
document.addEventListener('keydown', e => { if (e.key === 'Escape') cerrarMenu(); });

// ---------- ficha ----------
const ficha = $('#ficha');
let actual = null, visor = null, vista = 'foto';
function filaDato(k, v) { return v ? `<tr><th scope="row">${k}</th><td>${v}</td></tr>` : ''; }
function polLargo(p) {
  if (!p.pol) return 'Consúltanos';
  const camion = p.cat === 'camion' || (p.cat === 'nautica' && p.d && p.d[0] >= 500);
  return camion ? `A la ${p.pol} (mirando el lado de los bornes)` : `A la ${p.pol} (con los bornes hacia ti)`;
}
async function ponerVista(v) {
  vista = v;
  const con3d = gl && actual.d && !actual.cons && !deMaq(actual);
  if (!con3d) vista = 'foto';
  $$('.ficha__vistas [data-vista]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.vista === vista)));
  $('.ficha__vistas').hidden = !con3d;
  $('#visor').hidden = vista !== '3d';
  $('#ficha-foto').hidden = vista !== 'foto';
  const nota = $('#ficha-nota');
  if (vista === '3d') {
    nota.textContent = 'Dibujo a escala para comprobar que cabe. La batería que recibes es la de la foto.';
    try {
      visor = visor || await import('./visor3d.js');
      visor.mostrarBateria($('#visor'), actual);
    } catch (e) { console.warn(e); ponerVista('foto'); }
  } else {
    nota.textContent = actual.d ? '' : 'De este modelo no tenemos las medidas en la ficha: pregúntanos y te las damos.';
    visor && visor.pararVisor();
  }
}
function abrirFicha(id, v = 'foto') {
  const p = porId[id]; if (!p) return;
  actual = p;
  $('#ficha-marca').textContent = `${p.m} · ${CAT_TXT[p.cat]}`;
  $('#ficha-t').textContent = p.n;
  $('#ficha-precio').textContent = eur(p.pr) + (p.ag ? ' · agotada' : '');
  $('#ficha-anadir').disabled = !!p.ag;
  $('#ficha-anadir').hidden = $('#ficha-cant').hidden = !!p.cons;
  $('#ficha-stock').hidden = !p.cons;
  $('#ficha-stock').href = waStock(p);
  $('#ficha-plazo').textContent = p.cons ? 'Envío a casa por 9,95 €. Te decimos el plazo antes de pagar' : p.env ? `Envío a casa en 2 a 4 días laborables: ${eur(p.env)} por pedido, pidas una o varias` : 'Envío a casa en 48/72 horas por 9,95 €';
  const f = $('#ficha-foto'); f.src = `img/p/${p.id}.webp`; f.alt = p.n;
  $('#ficha-datos').innerHTML =
    filaDato('Referencia', esc(p.mod)) + filaDato('Voltaje', String(p.v || 12).replace('.', ',') + ' V') + filaDato('Capacidad', p.ah && String(p.ah).replace('.', ',') + ' Ah' + (p.cx ? ` (${p.cx})` : '')) +
    filaDato('Arranque en frío', p.en && p.en + ' A (EN)') + filaDato('Medidas', medTxt(p) ? medTxt(p) + '<br><small>largo × ancho × alto</small>' : 'Consúltanos') +
    filaDato('Positivo', !deMaq(p) && polLargo(p)) + filaDato('Versión', p.nt && esc(p.nt[0].toUpperCase() + p.nt.slice(1))) + filaDato('Tecnología', tecTxt(p)) +
    filaDato('Peso', p.kg && String(p.kg).replace('.', ',') + ' kg') + filaDato('Garantía', p.gar ? p.gar + (p.gar === 1 ? ' año' : ' años') : 'Oficial del fabricante');
  $('#ficha-cant').value = 1;
  $('#ficha-pag').href = `bateria/${slug(p)}.html`;
  $('#ficha-wa').textContent = p.cat === 'solar' ? '¿No sabes cuántos amperios necesitas? Pregúntanos por WhatsApp' : p.cat === 'traccion' ? '¿Es la de tu máquina? Pregúntanos por WhatsApp' : `¿Es la de tu ${p.cat === 'moto' ? 'moto' : 'coche'}? Pregúntanos por WhatsApp`;
  $('#ficha-wa').href = deMaq(p) ? `https://wa.me/${WA}?text=${encodeURIComponent(`Hola, estoy mirando la ${p.n}. La quiero para: `)}` : `https://wa.me/${WA}?text=${encodeURIComponent(`Hola, ¿la ${p.n} (${String(p.ah).replace('.', ',')} Ah) le vale a mi ${p.cat === 'moto' ? 'moto' : 'coche'}? Marca, modelo y año: `)}`;
  if (!ficha.open) ficha.showModal();
  sug.hidden = true;
  ponerVista(v);
}
$$('.ficha__vistas [data-vista]').forEach(b => b.addEventListener('click', () => ponerVista(b.dataset.vista)));
$('#ver-frente').addEventListener('click', () => visor && visor.verDeFrente());
ficha.addEventListener('close', () => { if (!ficha.open && visor) visor.pararVisor(); });
ficha.addEventListener('click', e => { if (e.target === ficha) ficha.close(); });
$('#ficha-anadir').addEventListener('click', () => { anadir(actual.id, Math.max(1, Math.min(20, +$('#ficha-cant').value || 1))); ficha.close(); });
document.addEventListener('click', e => {
  const b = e.target.closest('[data-ficha]');
  if (b) {
    if (b.tagName === 'A' && (e.ctrlKey || e.metaKey || e.shiftKey || e.button)) return;
    e.preventDefault(); abrirFicha(+b.dataset.ficha, b.dataset.vista || 'foto'); return;
  }
  const a = e.target.closest('[data-anadir]');
  if (a) anadir(+a.dataset.anadir, 1);
  const c = e.target.closest('[data-cerrar]');
  if (c) c.closest('dialog').close();
});

// ---------- carrito ----------
let cesta = [];
try { cesta = JSON.parse(localStorage.getItem('sb-cesta') || '[]').filter(l => porId[l.id] && !porId[l.id].cons); } catch (e) {}
const dCesta = $('#cesta');
function guardar() { try { localStorage.setItem('sb-cesta', JSON.stringify(cesta)); } catch (e) {} }
// un envío por pedido y por almacén: 9,95 € las de siempre y 30,25 € las de fregadoras y plataformas (igual que en pedidos-worker)
const envios = () => [...new Set(cesta.map(l => porId[l.id].env || ENVIO))].sort((a, b) => a - b);
const plazo = () => { const e = envios(); return e.length > 1 ? 'en dos paquetes, uno en 48/72 horas y otro en 2 a 4 días laborables' : e[0] > ENVIO ? 'en 2 a 4 días laborables' : 'en 48/72 horas'; };
function sumas() { const sub = cesta.reduce((s, l) => s + porId[l.id].pr * l.c, 0); return { sub, tot: sub + envios().reduce((s, x) => s + x, 0), n: cesta.reduce((s, l) => s + l.c, 0) }; }
function pintarCesta() {
  const { sub, tot, n } = sumas();
  $('#cuenta-cesta').textContent = n;
  $('#total-cab').textContent = n ? eur(sub) : 'Vacío';
  $('#cesta-lista').innerHTML = cesta.length ? cesta.map(l => {
    const p = porId[l.id];
    return `<li><img src="img/p/${p.id}.webp" alt=""><div><div class="n">${esc(p.n)}</div><div class="cant"><button type="button" data-cant="${p.id}" data-d="-1" aria-label="Quitar una">−</button><span aria-label="Cantidad">${l.c}</span><button type="button" data-cant="${p.id}" data-d="1" aria-label="Añadir una">+</button></div><button type="button" class="quitar" data-quitar="${p.id}">Quitar</button></div><div class="p">${eur(p.pr * l.c)}</div></li>`;
  }).join('') : '<li class="cesta__vacia">Tu carrito está vacío.</li>';
  $('#cesta-pie').hidden = !cesta.length;
  $('#cesta-sub').textContent = eur(sub);
  const env = envios(), otro = env.find(x => x !== ENVIO);
  $('#cesta-env').hidden = !env.includes(ENVIO);
  $('#cesta-env2').hidden = !otro;
  $('#cesta-env2 span').textContent = env.length > 1 ? 'Envío de las de fregadora y plataforma' : 'Envío a casa (península)';
  $('#cesta-env2 b').textContent = otro ? eur(otro) : '';
  $('#cesta-total').textContent = eur(tot);
}
let tAviso = 0;
function anadir(id, c) {
  if (porId[id] && (porId[id].ag || porId[id].cons)) return;
  const l = cesta.find(x => x.id === id);
  if (l) l.c = Math.min(20, l.c + c); else cesta.push({ id, c });
  guardar(); pintarCesta();
  const av = $('#aviso-cesta');
  av.textContent = `Añadida al carrito: ${porId[id].n}`;
  av.classList.add('ver'); clearTimeout(tAviso); tAviso = setTimeout(() => av.classList.remove('ver'), 2600);
}
$('#abrir-cesta').addEventListener('click', () => { pintarCesta(); paso('cesta'); dCesta.showModal(); });
dCesta.addEventListener('click', e => {
  if (e.target === dCesta) { dCesta.close(); return; }
  const b = e.target.closest('[data-cant]');
  if (b) { const l = cesta.find(x => x.id === +b.dataset.cant); l.c = Math.max(1, Math.min(20, l.c + +b.dataset.d)); guardar(); pintarCesta(); }
  const q = e.target.closest('[data-quitar]');
  if (q) { cesta = cesta.filter(x => x.id !== +q.dataset.quitar); guardar(); pintarCesta(); }
  if (e.target.closest('#cesta-wa2')) abrirWA(textoWA(true));
});
// ---------- pedido: carrito → tus datos → recibido ----------
const API = location.hostname === 'localhost' ? 'http://localhost:8787/pedido' : 'https://baterias360-pedidos.josugarciandia.workers.dev/pedido';
const fDatos = $('#cesta-datos'), pOk = $('#cesta-ok');
const OKTX = t => `Total: ${t}. Te hemos mandado una copia por correo. Te escribimos para confirmar que la tenemos y darte la cuenta para la transferencia. En cuanto llega el pago te lo enviamos, y lo recibes ${plazo()}.`;
const FALTA = { nombre: 'nombre', tel: 'teléfono', correo: 'correo', dir: 'dirección', cp: 'código postal, población y provincia', pob: 'población', acepto: 'aceptar las condiciones', lineas: 'el carrito', entrega: 'forma de entrega' };
function paso(n) {
  $('#cesta-lista').hidden = n !== 'cesta';
  $('#cesta-pie').hidden = n !== 'cesta' || !cesta.length;
  fDatos.hidden = n !== 'datos';
  pOk.hidden = n !== 'ok';
  $('#cesta-t').textContent = n === 'datos' ? 'Tus datos' : n === 'ok' ? 'Pedido enviado' : 'Tu carrito';
}
function resumen() {
  const { tot, n } = sumas();
  $('#cesta-resumen').innerHTML = `${n} ${n === 1 ? 'batería' : 'baterías'} · Envío a casa ${plazo().replace('48/72 horas', '48/72 h')} · <b>Total ${eur(tot)}</b>`;
}
function textoWA(conDatos) {
  const { tot } = sumas();
  const lineas = cesta.map(l => `- ${l.c} × ${porId[l.id].n} (${eur(porId[l.id].pr * l.c)})`).join('\n');
  let t = `Hola, quiero hacer este pedido:\n${lineas}\nTotal: ${eur(tot)} con el envío a casa`;
  if (conDatos) {
    const v = k => $('#p-' + k).value.trim();
    t += `\n\nMis datos:\n${v('nombre')}\n${v('tel')} · ${v('correo')}`;
    t += `\n${v('dir')}${v('cp') ? ', ' + v('cp') : ''} ${v('pob')}${v('prov') ? ' (' + v('prov') + ')' : ''}`;
    if (v('factura')) t += `\nFactura: ${v('factura')}`;
    if (v('nota')) t += `\nNota: ${v('nota')}`;
  }
  return t;
}
const abrirWA = t => window.open(`https://wa.me/${WA}?text=${encodeURIComponent(t)}`, '_blank', 'noopener');
$('#cesta-pedir').addEventListener('click', () => { resumen(); $('#cesta-error').hidden = true; paso('datos'); $('#p-nombre').focus(); });
$('#cesta-volver').addEventListener('click', () => paso('cesta'));
$('#cesta-wa').addEventListener('click', () => abrirWA(textoWA(false)));
fDatos.addEventListener('submit', async e => {
  e.preventDefault();
  const b = $('#cesta-enviar'), err = $('#cesta-error');
  err.hidden = true;
  const d = { lineas: cesta.map(l => ({ id: l.id, c: l.c })), entrega: 'envio', acepto: $('#p-acepto').checked, web: $('#p-web').value };
  for (const k of ['nombre', 'tel', 'correo', 'dir', 'cp', 'pob', 'prov', 'factura', 'nota']) d[k] = $('#p-' + k).value.trim();
  b.disabled = true; b.textContent = 'Enviando…';
  let r = null;
  try { r = await (await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) })).json(); } catch (x) {}
  b.disabled = false; b.textContent = 'Enviar el pedido';
  if (r && r.ok) {
    $('#ok-num').textContent = r.num;
    $('#ok-tx').textContent = OKTX(eur(r.total));
    cesta = []; guardar(); pintarCesta(); fDatos.reset();
    paso('ok');
    return;
  }
  if (r && r.error === 'faltan') {
    err.textContent = 'Revisa: ' + r.faltan.map(k => FALTA[k] || k).join(', ') + '.';
  } else if (r && r.error === 'agotada') {
    err.textContent = `Se acaba de agotar: ${r.agotadas.join(', ')}. Quítala del carrito para seguir con el resto del pedido.`;
  } else {
    err.innerHTML = 'No hemos podido enviar el pedido desde la web. Mándanoslo por WhatsApp con tus datos y te atendemos igual.<button class="btn btn--azul" type="button" id="cesta-wa2">Enviar el pedido por WhatsApp</button>';
  }
  err.hidden = false;
});
pintarCesta();
// desde las páginas de cada batería se llega con /#cesta
if (location.hash === '#cesta' && cesta.length) { paso('cesta'); dCesta.showModal(); history.replaceState(null, '', location.pathname); }

// altura real de la cabecera (para que los saltos no queden tapados)
const cab = $('.cab');
const altoCab = () => document.documentElement.style.setProperty('--cab-h', cab.offsetHeight + 'px');
altoCab(); addEventListener('resize', altoCab);

pintar();
window.sbTienda = { abrirFicha, F, pintar };
