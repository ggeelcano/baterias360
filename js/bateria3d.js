// Batería de arranque en 3D, a medida (1 unidad = 1 cm).
// La usan la portada (con interior: celdas, placas, sulfato) y la ficha de cada producto (con cotas y polaridad).
import * as THREE from 'three';

const FUENTE = 'Archivo, "Segoe UI", Roboto, Arial, sans-serif';

// Colores aproximados de cada gama (sin logotipos: solo el nombre en letra normal)
export const ESTILOS = {
  sur:     { caja: '#eef0f3', tapa: '#23478c', base: '#d9dde3', eti: ['#1b3a75', '#2b5bb0'], tx: '#ffffff', banda: '#ffffff' },
  vblue:   { caja: '#dfe2e7', tapa: '#e9ecf0', base: '#cfd3d9', eti: ['#0c2f78', '#1f56b8'], tx: '#ffffff', banda: '#8fb3ea' },
  vsilver: { caja: '#cfd2d7', tapa: '#dcdfe3', base: '#c2c5ca', eti: ['#8d939c', '#d5d9de'], tx: '#14171c', banda: '#3a3f47' },
  vblack:  { caja: '#26282c', tapa: '#303237', base: '#1f2124', eti: ['#111214', '#3b3e44'], tx: '#e9eaec', banda: '#9aa0a8' },
  tudor:   { caja: '#3a3d42', tapa: '#25272b', base: '#2e3034', eti: ['#2a2c30', '#45484e'], tx: '#ffffff', banda: '#d2232a' },
  exide:   { caja: '#2d3035', tapa: '#3a3d43', base: '#26282c', eti: ['#0f3f8f', '#2a6fd0'], tx: '#ffffff', banda: '#ffffff' },
  ored:    { caja: '#4a4d52', tapa: '#c8202a', base: '#3e4146', eti: ['#2f3236', '#4c5056'], tx: '#ffffff', banda: '#c8202a', optima: true },
  oyellow: { caja: '#4a4d52', tapa: '#efbd17', base: '#3e4146', eti: ['#2f3236', '#4c5056'], tx: '#ffffff', banda: '#efbd17', optima: true },
  oblue:   { caja: '#4a4d52', tapa: '#1f5fbf', base: '#3e4146', eti: ['#2f3236', '#4c5056'], tx: '#ffffff', banda: '#1f5fbf', optima: true },
  gen:     { caja: '#3a3d42', tapa: '#2b2d31', base: '#2e3034', eti: ['#2a2c30', '#45484e'], tx: '#ffffff', banda: '#9aa0a8' },
};

// ---------- formas ----------
function rrPath(P, w, h, r) {
  const x = w / 2, y = h / 2; r = Math.min(r, x, y);
  P.moveTo(-x + r, -y); P.lineTo(x - r, -y); P.absarc(x - r, -y + r, r, -Math.PI / 2, 0, false);
  P.lineTo(x, y - r); P.absarc(x - r, y - r, r, 0, Math.PI / 2, false);
  P.lineTo(-x + r, y); P.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false);
  P.lineTo(-x, -y + r); P.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false);
  return P;
}
// caja de cantos redondeados: largo en x, alto en y, ancho en z; apoyada en y=0 y centrada en x/z
export function cajaRedonda(L, H, W, b = 0.35) {
  const s = rrPath(new THREE.Shape(), L - 2 * b, H - 2 * b, 0.25);
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.01, W - 2 * b), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 4 });
  g.translate(0, H / 2, -(W - 2 * b) / 2);
  g.computeVertexNormals();
  return g;
}
function lienzo(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function textura(c, r) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = r ? Math.min(8, r.capabilities.getMaxAnisotropy()) : 4; return t; }

// ---------- etiqueta frontal ----------
function pintarEtiqueta(c, est, info, emblema) {
  const g = c.getContext('2d'), w = c.width, h = c.height;
  const f = g.createLinearGradient(0, 0, w, h);
  f.addColorStop(0, est.eti[0]); f.addColorStop(1, est.eti[1]);
  g.fillStyle = f; g.fillRect(0, 0, w, h);
  // banda de color
  g.fillStyle = est.banda; g.globalAlpha = 0.9;
  g.beginPath(); g.moveTo(w * 0.62, 0); g.lineTo(w * 0.70, 0); g.lineTo(w * 0.56, h); g.lineTo(w * 0.48, h); g.closePath(); g.fill();
  g.globalAlpha = 1;
  g.textBaseline = 'alphabetic'; g.fillStyle = est.tx;
  const m = h * 0.08;
  if (info.sur) {
    if (emblema) {
      const eh = h * 0.42, ew = eh * emblema.width / emblema.height;
      g.fillStyle = '#ffffff'; g.beginPath(); g.roundRect(m * 0.8, m * 0.8, ew + m * 0.8, eh + m * 0.8, h * 0.05); g.fill();
      g.drawImage(emblema, m * 1.2, m * 1.2, ew, eh);
    }
    g.fillStyle = est.tx;
    const cabe = (t, peso, alto, maxW) => { let px = Math.round(h * alto); g.font = `${peso} ${px}px ${FUENTE}`; while (g.measureText(t).width > maxW && px > 10) { px -= 2; g.font = `${peso} ${px}px ${FUENTE}`; } };
    cabe('BATERÍAS 360', 700, 0.17, w * 0.46); g.fillText('BATERÍAS 360', m, h * 0.78);
    cabe('Pozoblanco · baterias360.es', 600, 0.08, w * 0.42); g.globalAlpha = 0.85; g.fillText('Pozoblanco · baterias360.es', m, h * 0.92); g.globalAlpha = 1;
    g.textAlign = 'right';
    cabe('12V', 800, 0.32, w * 0.26); g.fillText('12V', w - m, h * 0.5);
    cabe('Especialistas', 600, 0.085, w * 0.27); g.fillText('Especialistas', w - m, h * 0.68); g.fillText('en baterías', w - m, h * 0.68 + h * 0.1);
    g.textAlign = 'left';
    return;
  }
  g.font = `800 ${Math.round(h * 0.22)}px ${FUENTE}`; g.fillText((info.marca || '').toUpperCase(), m, h * 0.3);
  g.font = `600 ${Math.round(h * 0.1)}px ${FUENTE}`; g.globalAlpha = 0.9; g.fillText(info.gama || '', m, h * 0.46); g.globalAlpha = 1;
  g.font = `700 ${Math.round(h * 0.11)}px ${FUENTE}`; g.fillText(info.ref || '', m, h * 0.88);
  g.textAlign = 'right';
  g.font = `800 ${Math.round(h * 0.2)}px ${FUENTE}`; g.fillText(info.ah ? info.ah + 'Ah' : '', w - m, h * 0.36);
  g.font = `700 ${Math.round(h * 0.11)}px ${FUENTE}`; g.fillText(info.en ? info.en + ' A (EN)' : '', w - m, h * 0.56);
  g.font = `700 ${Math.round(h * 0.12)}px ${FUENTE}`; g.fillText((info.v || 12) + 'V', w - m, h * 0.88);
  g.textAlign = 'left';
}

// ---------- material de plástico ----------
const plastico = (c, r = 0.5) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0 });
const plomo = () => new THREE.MeshStandardMaterial({ color: '#a9acb1', roughness: 0.32, metalness: 0.85 });

/**
 * crearBateria({ L, W, H en mm, pol: 'derecha'|'izquierda'|null, estilo, info, interior, camion, emblema, renderer })
 * Devuelve { grupo, alturaCaja, bornePos, borneNeg, partes... }
 */
export function crearBateria(o) {
  const L = o.L / 10, W = o.W / 10, H = o.H / 10;
  const est = ESTILOS[o.estilo] || ESTILOS.gen;
  const grupo = new THREE.Group();
  const hBorne = Math.min(1.9, H * 0.09);
  const Hb = H - hBorne;            // altura del cuerpo (sin bornes)
  const hTapa = Math.min(2.6, Hb * 0.14);
  const Hc = Hb - hTapa;            // altura de la caja (sin tapa)
  const res = { grupo, L, W, H, Hb, Hc, mats: [] };

  // caja
  const matCaja = plastico(est.caja, 0.42);
  const geoCaja = cajaRedonda(L, Hc, W, 0.4);
  const caja = new THREE.Mesh(geoCaja, matCaja);
  grupo.add(caja);
  res.caja = caja; res.matCaja = matCaja;
  // aristas (se ven cuando la caja se vuelve transparente)
  const aristas = new THREE.LineSegments(new THREE.EdgesGeometry(geoCaja, 35), new THREE.LineBasicMaterial({ color: '#23478c', transparent: true, opacity: 0, depthWrite: false }));
  grupo.add(aristas); res.aristas = aristas;

  // pestaña de anclaje de la base (en los dos lados largos)
  if (!est.optima) {
    const pest = new THREE.Mesh(cajaRedonda(L - 0.2, Math.min(1.1, Hc * 0.06), W + 1.4, 0.2), plastico(est.base, 0.55));
    grupo.add(pest); res.pestana = pest;
  }

  // tapa
  const tapaG = new THREE.Group(); tapaG.position.y = Hc;
  const matTapa = plastico(est.tapa, 0.38);
  const tapa = new THREE.Mesh(cajaRedonda(L + 0.25, hTapa, W + 0.25, 0.45), matTapa);
  tapaG.add(tapa);
  res.matTapa = matTapa;
  // asa plegada
  const asa = new THREE.Mesh(cajaRedonda(L * 0.42, 0.18, 1.3, 0.08), plastico(new THREE.Color(est.tapa).multiplyScalar(0.72), 0.55));
  asa.position.set(0, hTapa, -W * 0.18); tapaG.add(asa);
  // Optima: las seis celdas en espiral asoman arriba
  if (est.optima) {
    const geoC = new THREE.CylinderGeometry(W * 0.2, W * 0.2, 0.6, 36);
    const matC = plastico(est.tapa, 0.35);
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
      const c = new THREE.Mesh(geoC, matC);
      c.position.set((i - 1) * L * 0.3, hTapa + 0.3, (j - 0.5) * W * 0.46); tapaG.add(c);
    }
  }
  grupo.add(tapaG); res.tapaG = tapaG;

  // bornes
  const camion = !!o.camion;
  const zB = camion ? 0 : W / 2 - Math.min(3.2, W * 0.2);
  const xB = L / 2 - Math.min(4, L * 0.17);
  // en camión los dos bornes van juntos en un extremo
  const posA = camion ? new THREE.Vector3(-L / 2 + 4, 0, W * 0.22) : new THREE.Vector3(xB, 0, zB);   // derecha / delante
  const posB = camion ? new THREE.Vector3(-L / 2 + 4, 0, -W * 0.22) : new THREE.Vector3(-xB, 0, zB); // izquierda / detrás
  // positivo: para coche "derecha" = mirando de frente (bornes hacia ti), a la derecha.
  // para camión: mirando el extremo de los bornes, "derecha" = el de delante.
  let pPos = null, pNeg = null;
  if (o.pol === 'derecha') { pPos = posA; pNeg = posB; }
  else if (o.pol === 'izquierda') { pPos = posB; pNeg = posA; }
  const geoBorne = new THREE.CylinderGeometry(0.82, 0.95, hBorne, 28);
  const geoZocalo = new THREE.CylinderGeometry(1.55, 1.7, 0.35, 32);
  const matZoc = plastico(est.tapa, 0.4);
  const mkBorne = (p, signo) => {
    const b = new THREE.Group(); b.position.set(p.x, hTapa, p.z);
    const z = new THREE.Mesh(geoZocalo, signo === '+' ? plastico('#d0202a', 0.4) : signo === '-' ? plastico('#1d2330', 0.45) : matZoc);
    z.position.y = 0.17; b.add(z);
    const m = new THREE.Mesh(geoBorne, plomo()); m.position.y = 0.35 + hBorne / 2 - 0.2; b.add(m);
    // símbolo + / − en la tapa, detrás del borne
    if (signo) {
      const col = signo === '+' ? '#d0202a' : '#1d2330';
      const mat = plastico(col, 0.5);
      const s = new THREE.Group();
      const h1 = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 0.3), mat); s.add(h1);
      if (signo === '+') { const v = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 1.3), mat); s.add(v); }
      if (camion) s.position.set(2.4, 0.06, 0); else s.position.set(0, 0.06, -2.5);
      b.add(s);
    }
    tapaG.add(b); return b;
  };
  res.bornePos = mkBorne(pPos || posA, pPos ? '+' : null);
  res.borneNeg = mkBorne(pNeg || posB, pNeg ? '-' : null);
  res.hTapa = hTapa;

  // etiqueta frontal
  const ew = L * 0.86, eh = Hc * 0.6;
  const c = lienzo(1024, Math.max(256, Math.round(1024 * eh / ew)));
  pintarEtiqueta(c, est, o.info || {}, o.emblema);
  const matEti = new THREE.MeshStandardMaterial({ map: textura(c, o.renderer), roughness: 0.35, metalness: 0.05, transparent: true });
  const eti = new THREE.Mesh(new THREE.PlaneGeometry(ew, eh), matEti);
  eti.position.set(0, Hc * 0.52, W / 2 + 0.012); grupo.add(eti);
  res.etiqueta = eti; res.matEti = matEti;
  res.mats.push(matCaja, matEti);
  res.matsTapa = [];
  tapaG.traverse(x => { if (x.material && !res.matsTapa.includes(x.material)) res.matsTapa.push(x.material); });

  if (o.interior) crearInterior(res, o);
  return res;
}

// ---------- interior: 6 celdas con placas, electrolito y sulfato ----------
function crearInterior(res, o) {
  const { L, W, Hc } = res;
  const pared = 0.35, n = 6;
  const int = new THREE.Group(); res.interior = int; res.grupo.add(int);
  const largoUtil = L - 2 * pared - (n - 1) * pared;
  const lc = largoUtil / n;                          // largo de cada celda
  const xs = []; for (let i = 0; i < n; i++) xs.push(-L / 2 + pared + lc / 2 + i * (lc + pared));
  res.xCeldas = xs; res.lc = lc;
  // tabiques
  const matTab = new THREE.MeshStandardMaterial({ color: '#c9d3e3', roughness: 0.5, transparent: true, opacity: 0.35, depthWrite: false });
  for (let i = 1; i < n; i++) {
    const t = new THREE.Mesh(new THREE.BoxGeometry(pared * 0.6, Hc * 0.9, W - 2 * pared), matTab);
    t.position.set(xs[i] - lc / 2 - pared / 2, Hc * 0.47, 0); int.add(t);
  }
  // electrolito
  const matEl = new THREE.MeshStandardMaterial({ color: '#8fc0ea', roughness: 0.15, transparent: true, opacity: 0.22, depthWrite: false });
  const hEl = Hc * 0.8;
  for (let i = 0; i < n; i++) {
    const e = new THREE.Mesh(new THREE.BoxGeometry(lc * 0.98, hEl, W - 2 * pared - 0.1), matEl);
    e.position.set(xs[i], 0.3 + hEl / 2, 0); int.add(e);
  }
  res.matEl = matEl; res.matTab = matTab;
  // placas: alternan negativas (gris plomo) y positivas (marrón), con separadores blancos
  const nP = 11, grosor = Math.min(0.2, lc / (nP * 2.2));
  const hp = Hc * 0.66, wp = W - 2 * pared - 0.9;
  const paso = (lc * 0.84) / (nP - 1);
  const geoP = new THREE.BoxGeometry(grosor, hp, wp);
  const matNeg = new THREE.MeshStandardMaterial({ color: '#80858c', roughness: 0.45, metalness: 0.55 });
  const matPosi = new THREE.MeshStandardMaterial({ color: '#4d3127', roughness: 0.85, metalness: 0.05 });
  res.matNeg = matNeg; res.matPosi = matPosi;
  const SACADA = 2;
  const nNeg = Math.ceil(nP / 2), nPos = Math.floor(nP / 2);
  const negI = new THREE.InstancedMesh(geoP, matNeg, nNeg * (n - 1));
  const posI = new THREE.InstancedMesh(geoP, matPosi, nPos * (n - 1));
  const M = new THREE.Matrix4();
  let a = 0, b = 0;
  const yP = 0.6 + hp / 2;
  for (let i = 0; i < n; i++) {
    if (i === SACADA) continue;
    for (let k = 0; k < nP; k++) {
      M.makeTranslation(xs[i] - lc * 0.42 + k * paso, yP, 0);
      if (k % 2 === 0) negI.setMatrixAt(a++, M); else posI.setMatrixAt(b++, M);
    }
  }
  int.add(negI, posI);
  // puentes de plomo entre celdas
  const matPl = plomo();
  for (let i = 0; i < n - 1; i++) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(lc * 0.5 + pared, 0.5, 1.4), matPl);
    p.position.set((xs[i] + xs[i + 1]) / 2, 0.6 + hp + 0.55, (i % 2 ? -1 : 1) * W * 0.22); int.add(p);
  }
  // celda que se saca (grupo propio, con cristales de sulfato en cada placa)
  const pack = new THREE.Group(); pack.position.set(xs[SACADA], 0, 0);
  const placas = [];
  const matNegP = matNeg.clone(), matPosiP = matPosi.clone();
  res.matNegP = matNegP; res.matPosiP = matPosiP;
  const geoCr = new THREE.IcosahedronGeometry(0.3, 0);
  const matCr = new THREE.MeshStandardMaterial({ color: '#f5f4ee', roughness: 0.55, metalness: 0, emissive: '#ffffff', emissiveIntensity: 0.08 });
  res.matCr = matCr;
  const rnd = mulberry(7);
  const nCr = 90;
  for (let k = 0; k < nP; k++) {
    const pg = new THREE.Group();
    const x0 = -lc * 0.42 + k * paso;
    pg.position.set(x0, yP, 0);
    pg.userData.x0 = x0;
    const neg = k % 2 === 0;
    pg.add(new THREE.Mesh(geoP, neg ? matNegP : matPosiP));
    const cr = new THREE.InstancedMesh(geoCr, matCr, nCr);
    const base = [];
    for (let j = 0; j < nCr; j++) {
      const lado = j % 2 ? 1 : -1;
      // más sulfato abajo y en los bordes, como pasa de verdad
      const yy = (Math.pow(rnd(), 0.7) - 0.5) * hp * 0.95;
      const zz = (rnd() - 0.5) * wp * 0.95;
      const s = 0.55 + rnd() * 0.9;
      base.push({ x: lado * (grosor / 2 + 0.06), y: -yy, z: zz, s, rx: rnd() * 6, ry: rnd() * 6 });
    }
    cr.userData.base = base;
    pg.add(cr);
    placas.push({ g: pg, cr, base });
    pack.add(pg);
  }
  // pulso de regeneración: lámina de luz que recorre las placas
  const matPulso = new THREE.MeshBasicMaterial({ color: '#39b6ff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const pulso = new THREE.Mesh(new THREE.PlaneGeometry(hp * 1.08, wp * 1.08), matPulso);
  pulso.rotation.y = Math.PI / 2; pulso.position.y = yP; pack.add(pulso);
  const luzPulso = new THREE.PointLight('#5cc8ff', 0, 30, 1.6); luzPulso.position.y = yP; pack.add(luzPulso);
  int.add(pack);
  res.pack = pack; res.placas = placas; res.pulso = pulso; res.matPulso = matPulso; res.luzPulso = luzPulso;
  res.pasoPlaca = paso; res.hp = hp; res.yP = yP; res.SACADA = SACADA;
  setCristales(res, 0);
}

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
// f de 0 (limpia) a 1 (sulfatada); limpia=frente de limpieza que avanza por las placas (0..1)
export function setCristales(res, f, limpia = 0) {
  if (!res.placas) return;
  const n = res.placas.length;
  res.placas.forEach((p, k) => {
    // la limpieza avanza placa a placa
    const local = Math.min(1, Math.max(0, limpia * (n + 2) - k));
    const ff = f * (1 - local);
    p.base.forEach((c, j) => {
      const umbral = (j / p.base.length) * 0.85;        // aparecen poco a poco
      const s = Math.min(1, Math.max(0, (ff - umbral) / 0.25)) * c.s;
      _e.set(c.rx, c.ry, 0); _q.setFromEuler(_e);
      _s.set(s * 0.45, s, s); _v.set(c.x, c.y, c.z);
      _m.compose(_v, _q, _s); p.cr.setMatrixAt(j, _m);
    });
    p.cr.instanceMatrix.needsUpdate = true;
  });
}

function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// opacidad de la carcasa (caja + tapa + etiqueta) sin parpadeos
export function setOpacidad(res, op) {
  for (const m of res.mats) {
    const tr = op < 0.999;
    if (m.transparent !== tr && m !== res.matEti) { m.transparent = tr; m.needsUpdate = true; }
    m.opacity = op; m.depthWrite = op > 0.6;
  }
  if (res.pestana) { const m = res.pestana.material; if (m.transparent !== op < 0.999) { m.transparent = op < 0.999; m.needsUpdate = true; } m.opacity = op; m.depthWrite = op > 0.6; }
  res.aristas.material.opacity = (1 - op) * 0.75;
  res.aristas.visible = op < 0.98;
}

// opacidad de la tapa con sus bornes
export function setOpacidadTapa(res, op) {
  for (const m of res.matsTapa) {
    const tr = op < 0.999;
    if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; }
    m.opacity = op; m.depthWrite = op > 0.6;
  }
  res.tapaG.visible = op > 0.01;
}

// sombra suave en el suelo
export function sombra(radioX, radioZ) {
  const c = lienzo(256, 256), g = c.getContext('2d');
  const q = g.createRadialGradient(128, 128, 10, 128, 128, 128);
  q.addColorStop(0, 'rgba(20,30,50,.42)'); q.addColorStop(0.55, 'rgba(20,30,50,.16)'); q.addColorStop(1, 'rgba(20,30,50,0)');
  g.fillStyle = q; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(radioX * 2, radioZ * 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.02;
  return m;
}

export function cargarImagen(src) {
  return new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });
}

export function soportaWebGL() {
  try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (e) { return false; }
}
