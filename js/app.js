// Tienda: buscador, filtros, ficha con 3D, carrito y formularios a WhatsApp.
import { PRODUCTOS, CAT_TXT } from './datos.js';

const WA = '34617491515';
const ENVIO = 9.95;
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
  if (p.v === 6) a.push('6 V');
  if (p.ah) a.push(String(p.ah).replace('.', ',') + ' Ah');
  if (p.en) a.push(p.en + ' A');
  return a.join(' · ');
}
// misma URL que genera _tools/paginas.mjs
const slug = p => `${p.n} ${p.ah ? p.ah + "ah" : ""}`.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const tecTxt = p => p.tec ? ((p.tec === 'AGM' || p.tec === 'EFB') && !p.aux && p.cat !== 'moto' ? p.tec + ' (válida para Start-Stop)' : p.tec) : 'Convencional';
const medTxt = p => p.d ? `${p.d[0]} × ${p.d[1]} × ${p.d[2]} mm` : '';

// ---------- búsqueda ----------
function coincide(p, q) {
  if (!q) return true;
  const t = norm(`${p.n} ${p.mod} ${p.ah}ah ${String(p.ah).replace('.', ',')} ah ${p.en || ''} ${CAT_TXT[p.cat]} ${p.tec} ${p.eq || ''}`);
  const tSin = t.replace(/[\s.-]/g, '');
  return norm(q).split(' ').every(w => t.includes(w) || tSin.includes(w.replace(/[\s.-]/g, '')));
}

// ---------- catálogo y filtros ----------
const F = { cat: 'coche', q: '', marca: '', ah: '', pol: '', ss: false, orden: 'dest' };
const DEST = [165, 166, 167, 203, 268, 288, 297]; // las que tienen destacadas en su portada actual
const EN_TXT = { coche: 'baterías de coche', camion: 'baterías de camión y agrícola', moto: 'baterías de moto', nautica: 'baterías de náutica y caravanas', clasico: 'baterías clásicas de 6 V' };
const POR_PAG = 12;
let mostrados = POR_PAG;
const lista = $('#productos'), resultado = $('#resultado'), verMas = $('#ver-mas');

function filtrar() {
  let r = PRODUCTOS.filter(p => (F.q ? true : p.cat === F.cat));
  if (F.q) r = r.filter(p => coincide(p, F.q));
  if (F.marca) r = r.filter(p => p.m === F.marca);
  if (F.ah) { const [a, b] = F.ah.split('-').map(Number); r = r.filter(p => p.ah >= a && p.ah <= b); }
  if (F.pol) r = r.filter(p => p.pol === F.pol);
  if (F.ss) r = r.filter(p => (p.tec === 'AGM' || p.tec === 'EFB') && !p.aux && p.cat !== 'moto');
  const o = F.orden;
  const dest = p => { const i = DEST.indexOf(p.id); return i < 0 ? 99 : i; };
  r.sort((a, b) => (!!a.ag - !!b.ag) || (o === 'pr' ? a.pr - b.pr : o === '-pr' ? b.pr - a.pr : o === 'dest' ? (dest(a) - dest(b)) || (a.ah - b.ah) || (a.pr - b.pr) : (a.ah - b.ah) || (a.pr - b.pr)));
  return r;
}

function tarjeta(p) {
  const d3 = gl && p.d ? `<button type="button" class="prod__3d" data-ficha="${p.id}" data-vista="3d" aria-label="Ver ${esc(p.n)} en 3D"><svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="m12 3 8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12v9M12 12 4 7.5"/></svg>3D</button>` : '';
  const pol = p.pol ? ` · <span class="prod__pol"><i aria-hidden="true">+</i>${p.pol === 'derecha' ? 'derecha' : 'izquierda'}</span>` : '';
  return `<li class="prod">
    ${d3}
    <button type="button" class="prod__foto" data-ficha="${p.id}" aria-label="Ver ficha de ${esc(p.n)}"><img src="img/p/${p.id}.webp" alt="" width="360" height="360" loading="lazy"></button>
    <p class="prod__marca">${esc(p.m)}${p.tec ? `<span class="etq-tec">${p.tec}</span>` : ''}</p>
    <h3><a href="bateria/${slug(p)}.html" data-ficha="${p.id}">${esc(p.n)}</a></h3>
    <p class="prod__datos">${lineaDatos(p)}${pol}</p>
    <p class="prod__med">${medTxt(p) || '&nbsp;'}</p>
    <div class="prod__pie"><span class="prod__precio">${eur(p.pr)}</span>${p.ag ? `<a class="btn" href="https://wa.me/${WA}?text=${encodeURIComponent(`Hola, ¿cuándo os entra la ${p.n}?`)}" target="_blank" rel="noopener">Agotada</a>` : `<button type="button" class="btn btn--azul" data-anadir="${p.id}">Añadir</button>`}</div>
  </li>`;
}

function pintar(reset = true) {
  if (reset) mostrados = POR_PAG;
  const r = filtrar();
  lista.innerHTML = r.slice(0, mostrados).map(tarjeta).join('');
  const donde = F.q ? `baterías para «${esc(F.q)}» en todo el catálogo` : EN_TXT[F.cat];
  resultado.innerHTML = r.length ? (F.q ? `${r.length} ${r.length === 1 ? 'batería' : 'baterías'} para «${esc(F.q)}» en todo el catálogo` : `${r.length} ${EN_TXT[F.cat]}`) : `No hay ${donde} con esos filtros. Prueba a quitar alguno o <a href="https://wa.me/${WA}?text=${encodeURIComponent('Hola, busco una batería: ' + (F.q || ''))}" target="_blank" rel="noopener">pregúntanos por WhatsApp</a>.`;
  verMas.hidden = r.length <= mostrados;
  $('#f-ss').closest('label').hidden = !F.q && F.cat === 'moto';
  $$('.filtros__tabs [data-tab]').forEach(b => b.setAttribute('aria-selected', String(!F.q && b.dataset.tab === F.cat)));
}

// marcas del desplegable
$('#f-marca').insertAdjacentHTML('beforeend', [...new Set(PRODUCTOS.map(p => p.m))].sort().map(m => `<option>${esc(m)}</option>`).join(''));
// cuántas hay de cada tipo
$$('[data-cuenta]').forEach(el => { const n = PRODUCTOS.filter(p => p.cat === el.dataset.cuenta).length; el.textContent = n + ' modelos'; });

$$('.filtros__tabs [data-tab]').forEach(b => b.addEventListener('click', () => { F.cat = b.dataset.tab; F.q = ''; $('#f-q').value = ''; pintar(); }));
$('#f-q').addEventListener('input', e => { F.q = e.target.value.trim(); pintar(); });
$('#f-marca').addEventListener('change', e => { F.marca = e.target.value; pintar(); });
$('#f-ah').addEventListener('change', e => { F.ah = e.target.value; pintar(); });
$('#f-pol').addEventListener('change', e => { F.pol = e.target.value; pintar(); });
$('#f-orden').addEventListener('change', e => { F.orden = e.target.value; pintar(); });
$('#f-ss').addEventListener('change', e => { F.ss = e.target.checked; pintar(); });
verMas.addEventListener('click', () => { mostrados += POR_PAG * 2; pintar(false); });

function irATienda(cat, extra = {}) {
  if (cat) F.cat = cat;
  F.q = extra.q || ''; $('#f-q').value = F.q;
  if ('marca' in extra) { F.marca = extra.marca; $('#f-marca').value = extra.marca; }
  pintar();
  cerrarMenu();
  $('#tienda').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
$$('a[data-cat]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); irATienda(a.dataset.cat); }));
$$('[data-marca]').forEach(b => b.addEventListener('click', () => {
  const m = b.dataset.marca;
  const cat = PRODUCTOS.find(p => p.m === m && p.cat === 'coche') ? 'coche' : PRODUCTOS.find(p => p.m === m).cat;
  irATienda(cat, { marca: m });
}));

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
let actual = null, visor = null, vista = '3d';
function filaDato(k, v) { return v ? `<tr><th scope="row">${k}</th><td>${v}</td></tr>` : ''; }
function polLargo(p) {
  if (!p.pol) return 'Consúltanos';
  const camion = p.cat === 'camion' || (p.cat === 'nautica' && p.d && p.d[0] >= 500);
  return camion ? `A la ${p.pol} (mirando el lado de los bornes)` : `A la ${p.pol} (con los bornes hacia ti)`;
}
async function ponerVista(v) {
  vista = v;
  const con3d = gl && actual.d;
  if (!con3d) vista = 'foto';
  $$('.ficha__vistas [data-vista]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.vista === vista)));
  $('.ficha__vistas').hidden = !con3d;
  $('#visor').hidden = vista !== '3d';
  $('#ficha-foto').hidden = vista !== 'foto';
  const nota = $('#ficha-nota');
  if (vista === '3d') {
    nota.textContent = 'Medidas reales de la ficha. El color es orientativo; la batería que recibes es la de la foto.';
    try {
      visor = visor || await import('./visor3d.js');
      visor.mostrarBateria($('#visor'), actual);
    } catch (e) { console.warn(e); ponerVista('foto'); }
  } else {
    nota.textContent = actual.d ? '' : 'De este modelo no tenemos las medidas en la ficha: pregúntanos y te las damos.';
    visor && visor.pararVisor();
  }
}
function abrirFicha(id, v = '3d') {
  const p = porId[id]; if (!p) return;
  actual = p;
  $('#ficha-marca').textContent = `${p.m} · ${CAT_TXT[p.cat]}`;
  $('#ficha-t').textContent = p.n;
  $('#ficha-precio').textContent = eur(p.pr) + (p.ag ? ' · agotada' : '');
  $('#ficha-anadir').disabled = !!p.ag;
  const f = $('#ficha-foto'); f.src = `img/p/${p.id}.webp`; f.alt = p.n;
  $('#ficha-datos').innerHTML =
    filaDato('Referencia', esc(p.mod)) + filaDato('Voltaje', (p.v || 12) + ' V') + filaDato('Capacidad', p.ah && String(p.ah).replace('.', ',') + ' Ah') +
    filaDato('Arranque en frío', p.en && p.en + ' A (EN)') + filaDato('Medidas', medTxt(p) ? medTxt(p) + '<br><small>largo × ancho × alto</small>' : 'Consúltanos') +
    filaDato('Positivo', polLargo(p)) + filaDato('Tecnología', tecTxt(p)) +
    filaDato('Peso', p.kg && String(p.kg).replace('.', ',') + ' kg') + filaDato('Garantía', p.gar ? p.gar + (p.gar === 1 ? ' año' : ' años') : 'Oficial del fabricante');
  $('#ficha-cant').value = 1;
  $('#ficha-pag').href = `bateria/${slug(p)}.html`;
  $('#ficha-wa').textContent = `¿Es la de tu ${p.cat === 'moto' ? 'moto' : 'coche'}? Pregúntanos por WhatsApp`;
  $('#ficha-wa').href = `https://wa.me/${WA}?text=${encodeURIComponent(`Hola, ¿la ${p.n} (${String(p.ah).replace('.', ',')} Ah) le vale a mi ${p.cat === 'moto' ? 'moto' : 'coche'}? Marca, modelo y año: `)}`;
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
    e.preventDefault(); abrirFicha(+b.dataset.ficha, b.dataset.vista || '3d'); return;
  }
  const a = e.target.closest('[data-anadir]');
  if (a) anadir(+a.dataset.anadir, 1);
  const c = e.target.closest('[data-cerrar]');
  if (c) c.closest('dialog').close();
});

// ---------- carrito ----------
let cesta = [];
try { cesta = JSON.parse(localStorage.getItem('sb-cesta') || '[]').filter(l => porId[l.id]); } catch (e) {}
const dCesta = $('#cesta');
function guardar() { try { localStorage.setItem('sb-cesta', JSON.stringify(cesta)); } catch (e) {} }
function sumas() { const sub = cesta.reduce((s, l) => s + porId[l.id].pr * l.c, 0); return { sub, tot: sub + (cesta.length ? ENVIO : 0), n: cesta.reduce((s, l) => s + l.c, 0) }; }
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
  $('#cesta-total').textContent = eur(tot);
  const ent = $('#c-entrega').value;
  $('#cesta-pie p:nth-child(2) b').textContent = ent === 'envio' ? eur(ENVIO) : 'A consultar';
  $('#cesta-pie p:nth-child(2) span').textContent = ent === 'envio' ? 'Envío (península)' : ent === 'tienda' ? 'Recogida en tienda' : 'Cambio a domicilio';
  $('#cesta-total').textContent = eur(ent === 'envio' ? tot : sub);
}
let tAviso = 0;
function anadir(id, c) {
  if (porId[id] && porId[id].ag) return;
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
$('#c-entrega').addEventListener('change', pintarCesta);
// ---------- pedido: carrito → tus datos → recibido ----------
const API = location.hostname === 'localhost' ? 'http://localhost:8787/pedido' : 'https://baterias360-pedidos.josugarciandia.workers.dev/pedido';
const fDatos = $('#cesta-datos'), pOk = $('#cesta-ok');
const PAGO = {
  envio: 'Pago por transferencia bancaria: al confirmarte el pedido te damos la cuenta, y lo enviamos en cuanto llega el pago.',
  tienda: 'Pagas en la tienda de Pozoblanco cuando la recoges.',
  domicilio: 'Te decimos el precio del cambio a domicilio y pagas cuando te la instalamos.',
};
const OKTX = {
  envio: t => `Total: ${t}. Te hemos mandado una copia por correo. Te escribimos para confirmar que la tenemos y darte la cuenta para la transferencia. En cuanto llega el pago te la enviamos, y la recibes en 48/72 horas.`,
  tienda: t => `Total: ${t}. Te hemos mandado una copia por correo. Te avisamos en cuanto esté preparada para que pases a recogerla.`,
  domicilio: t => `Baterías: ${t}. Te hemos mandado una copia por correo. Te llamamos para acordar el día y decirte el precio del cambio a domicilio.`,
};
const FALTA = { nombre: 'nombre', tel: 'teléfono', correo: 'correo', dir: 'dirección', cp: 'código postal, población y provincia', pob: 'población', acepto: 'aceptar las condiciones', lineas: 'el carrito', entrega: 'forma de entrega' };
function paso(n) {
  $('#cesta-lista').hidden = n !== 'cesta';
  $('#cesta-pie').hidden = n !== 'cesta' || !cesta.length;
  fDatos.hidden = n !== 'datos';
  pOk.hidden = n !== 'ok';
  $('#cesta-t').textContent = n === 'datos' ? 'Tus datos' : n === 'ok' ? 'Pedido enviado' : 'Tu carrito';
}
function camposEntrega() {
  const ent = $('#c-entrega'), v = ent.value;
  const ver = { 'p-dir': v !== 'tienda', 'p-cp': v === 'envio', 'p-pob': v !== 'tienda', 'p-prov': v === 'envio' };
  for (const [k, si] of Object.entries(ver)) { const c = $('.' + k); c.hidden = !si; $('input', c).required = si; }
  const fila = $('.p-cp').parentElement;
  fila.hidden = v === 'tienda'; fila.classList.toggle('uno', v !== 'envio');
  $('#cesta-pago').textContent = PAGO[v];
  const { sub, tot, n } = sumas();
  $('#cesta-resumen').innerHTML = `${n} ${n === 1 ? 'batería' : 'baterías'} · ${esc(ent.options[ent.selectedIndex].text)} · <b>Total ${eur(v === 'envio' ? tot : sub)}</b>`;
}
function textoWA(conDatos) {
  const ent = $('#c-entrega');
  const { sub, tot } = sumas();
  const lineas = cesta.map(l => `- ${l.c} × ${porId[l.id].n} (${eur(porId[l.id].pr * l.c)})`).join('\n');
  let t = `Hola, quiero hacer este pedido:\n${lineas}\nEntrega: ${ent.options[ent.selectedIndex].text}\nTotal: ${eur(ent.value === 'envio' ? tot : sub)}${ent.value === 'envio' ? ' con envío' : ''}`;
  if (conDatos) {
    const v = k => $('#p-' + k).value.trim();
    t += `\n\nMis datos:\n${v('nombre')}\n${v('tel')} · ${v('correo')}`;
    if (ent.value !== 'tienda') t += `\n${v('dir')}${v('cp') ? ', ' + v('cp') : ''} ${v('pob')}${v('prov') ? ' (' + v('prov') + ')' : ''}`;
    if (v('factura')) t += `\nFactura: ${v('factura')}`;
    if (v('nota')) t += `\nNota: ${v('nota')}`;
  }
  return t;
}
const abrirWA = t => window.open(`https://wa.me/${WA}?text=${encodeURIComponent(t)}`, '_blank', 'noopener');
$('#cesta-pedir').addEventListener('click', () => { camposEntrega(); $('#cesta-error').hidden = true; paso('datos'); $('#p-nombre').focus(); });
$('#cesta-volver').addEventListener('click', () => paso('cesta'));
$('#cesta-wa').addEventListener('click', () => abrirWA(textoWA(false)));
fDatos.addEventListener('submit', async e => {
  e.preventDefault();
  const b = $('#cesta-enviar'), err = $('#cesta-error');
  err.hidden = true;
  const ent = $('#c-entrega').value;
  const d = { lineas: cesta.map(l => ({ id: l.id, c: l.c })), entrega: ent, acepto: $('#p-acepto').checked, web: $('#p-web').value };
  for (const k of ['nombre', 'tel', 'correo', 'dir', 'cp', 'pob', 'prov', 'factura', 'nota']) d[k] = $('#p-' + k).value.trim();
  b.disabled = true; b.textContent = 'Enviando…';
  let r = null;
  try { r = await (await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) })).json(); } catch (x) {}
  b.disabled = false; b.textContent = 'Enviar el pedido';
  if (r && r.ok) {
    $('#ok-num').textContent = r.num;
    $('#ok-tx').textContent = OKTX[ent](eur(r.total));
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

// ---------- formularios a WhatsApp ----------
$('#form-dom').addEventListener('submit', e => {
  e.preventDefault();
  const txt = `Hola, necesito un cambio de batería a domicilio.\nCoche: ${$('#d-coche').value}\nPueblo: ${$('#d-pueblo').value}${$('#d-nota').value ? '\nQué le pasa: ' + $('#d-nota').value : ''}`;
  window.open(`https://wa.me/${WA}?text=${encodeURIComponent(txt)}`, '_blank', 'noopener');
});
$('#form-emp').addEventListener('submit', e => {
  e.preventDefault();
  const txt = `Hola, quiero presupuesto de mantenimiento y regeneración de baterías.\nEmpresa: ${$('#e-emp').value}\nTeléfono: ${$('#e-tel').value}${$('#e-maq').value ? '\nMáquinas: ' + $('#e-maq').value : ''}${$('#e-num').value ? '\nNº de baterías: ' + $('#e-num').value : ''}`;
  window.open(`https://wa.me/${WA}?text=${encodeURIComponent(txt)}`, '_blank', 'noopener');
});

// altura real de la cabecera (para la portada pegajosa)
const cab = $('.cab');
const altoCab = () => document.documentElement.style.setProperty('--cab-h', cab.offsetHeight + 'px');
altoCab(); addEventListener('resize', altoCab);

pintar();
window.sbTienda = { abrirFicha, F, pintar };
