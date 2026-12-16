// Visor 3D de la ficha: la batería elegida a su tamaño real, con cotas y el positivo marcado.
import * as THREE from 'three';
import { RoomEnvironment } from './vendor/addons/environments/RoomEnvironment.js';
import { crearBateria, sombra } from './bateria3d.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let R = null; // estado del visor (se crea al abrir la primera ficha)

function iniciar(caja) {
  const canvas = caja.querySelector('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const sol = new THREE.DirectionalLight('#ffffff', 1.2); sol.position.set(14, 30, 20); scene.add(sol);
  scene.add(new THREE.HemisphereLight('#ffffff', '#b8c2d6', 0.5));
  const camera = new THREE.PerspectiveCamera(28, 1, 1, 600);
  const pivote = new THREE.Group(); scene.add(pivote);
  const capa = caja.querySelector('.v-capa');
  const st = { giro: -0.6, arr: false, toque: -1e9, objetivo: null };
  let px = 0;
  canvas.addEventListener('pointerdown', e => { st.arr = true; st.objetivo = null; px = e.clientX; st.toque = performance.now(); canvas.classList.add('arrastra'); });
  addEventListener('pointermove', e => { if (!st.arr) return; st.giro += (e.clientX - px) * 0.01; px = e.clientX; st.toque = performance.now(); });
  const suelta = () => { if (st.arr) st.toque = performance.now(); st.arr = false; canvas.classList.remove('arrastra'); };
  addEventListener('pointerup', suelta); addEventListener('pointercancel', suelta);
  R = { caja, canvas, renderer, scene, camera, pivote, capa, st, activo: false, bat: null, cotas: [], etq: {}, ancho: 1, alto: 1, raf: 0 };
  new ResizeObserver(() => medir()).observe(canvas);
}

function medir() {
  if (!R) return;
  const r = R.canvas.getBoundingClientRect();
  if (r.width < 2 || r.height < 2) return;
  R.ancho = Math.round(r.width); R.alto = Math.round(r.height);
  R.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  R.renderer.setSize(R.ancho, R.alto, false);
  R.camera.aspect = R.ancho / R.alto; R.camera.updateProjectionMatrix();
}

function liberar(obj) {
  obj.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (m.map) m.map.dispose(); m.dispose(); });
  });
}

function cota(a, b, tick) {
  const pts = [a, b];
  const g = new THREE.BufferGeometry().setFromPoints([a, b, a.clone().add(tick), a.clone().sub(tick), b.clone().add(tick), b.clone().sub(tick)]);
  g.setIndex([0, 1, 2, 3, 4, 5]);
  const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#23478c' }));
  l.userData.medio = a.clone().add(b).multiplyScalar(0.5);
  return l;
}

// p = producto de datos.js
export function mostrarBateria(caja, p) {
  if (!R) iniciar(caja);
  const [l, w, h] = p.d;
  if (R.bat) { R.pivote.remove(R.bat.grupo); liberar(R.bat.grupo); }
  if (R.sombra) { R.scene.remove(R.sombra); liberar(R.sombra); }
  R.cotas.forEach(c => { R.pivote.remove(c); liberar(c); });
  const camion = p.cat === 'camion' || (p.cat === 'nautica' && l >= 500);
  const bat = crearBateria({
    L: l, W: w, H: h, pol: p.pol, estilo: p.e, camion, renderer: R.renderer,
    info: { marca: p.m, gama: p.l, ref: p.mod, ah: p.ah, en: p.en, v: p.v },
  });
  R.bat = bat; R.camion = camion;
  bat.grupo.position.set(0, 0, 0);
  R.pivote.add(bat.grupo);
  R.sombra = sombra(bat.L * 0.8, bat.W * 1.1); R.scene.add(R.sombra);
  // cotas (giran con la batería)
  const L = bat.L, W = bat.W, H = bat.H, s = 2.2;
  const cL = cota(new THREE.Vector3(-L / 2, 0.05, W / 2 + s), new THREE.Vector3(L / 2, 0.05, W / 2 + s), new THREE.Vector3(0, 0, 0.6));
  const cW = cota(new THREE.Vector3(L / 2 + s, 0.05, -W / 2), new THREE.Vector3(L / 2 + s, 0.05, W / 2), new THREE.Vector3(0.6, 0, 0));
  const cH = cota(new THREE.Vector3(-L / 2 - s, 0, W / 2), new THREE.Vector3(-L / 2 - s, H, W / 2), new THREE.Vector3(0.6, 0, 0));
  R.cotas = [cL, cW, cH]; R.cotas.forEach(c => R.pivote.add(c));
  // etiquetas HTML
  R.capa.innerHTML = '';
  const mk = (cls, html) => { const d = document.createElement('span'); d.className = cls; d.innerHTML = html; R.capa.appendChild(d); return d; };
  R.etq = {
    l: mk('v-cota', `${l} mm`), w: mk('v-cota', `${w} mm`), h: mk('v-cota', `${h} mm`),
    pos: p.pol ? mk('v-pos', '<b>+</b> Positivo') : null,
  };
  R.st.giro = -0.6; R.st.objetivo = null; R.st.toque = -1e9;
  R.activo = true;
  medir();
  if (!R.raf) R.raf = requestAnimationFrame(frame);
}

export function verDeFrente() {
  if (!R) return;
  const base = R.camion ? Math.PI / 2 : 0;
  // el giro más corto hasta la vista de frente
  let d = (base - R.st.giro) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2;
  R.st.objetivo = R.st.giro + d; R.st.toque = performance.now() + 2500;
}

export function pararVisor() { if (R) { R.activo = false; } }

const v = new THREE.Vector3();
let tAnt = performance.now();
function frame(now) {
  R.raf = 0;
  if (!R.activo) return;
  R.raf = requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - tAnt) / 1000); tAnt = now;
  const st = R.st;
  if (st.objetivo != null) {
    st.giro += (st.objetivo - st.giro) * (1 - Math.exp(-dt * 6));
    if (Math.abs(st.objetivo - st.giro) < 0.002) st.objetivo = null;
  } else if (!st.arr && now - st.toque > 3000 && !reduce) st.giro += dt * 0.36;
  R.pivote.rotation.y = st.giro;
  const b = R.bat; if (!b) return;
  const rad = Math.hypot(b.L + 5, b.H * 1.25, b.W + 5) * 0.5;
  let dist = rad / Math.sin((R.camera.fov * Math.PI / 180) / 2) * 1.05;
  if (R.camera.aspect < 1) dist /= Math.max(0.6, R.camera.aspect);
  const elev = 0.42, ty = b.H * 0.42;
  R.camera.position.set(0, ty + Math.sin(elev) * dist, Math.cos(elev) * dist);
  R.camera.lookAt(0, ty, 0);
  R.renderer.render(R.scene, R.camera);
  const pon = (el, p3) => {
    if (!el) return;
    v.copy(p3); R.pivote.localToWorld(v); v.project(R.camera);
    el.style.transform = `translate(${((v.x * 0.5 + 0.5) * R.ancho).toFixed(1)}px,${((-v.y * 0.5 + 0.5) * R.alto).toFixed(1)}px)`;
  };
  pon(R.etq.l, R.cotas[0].userData.medio);
  pon(R.etq.w, R.cotas[1].userData.medio);
  pon(R.etq.h, R.cotas[2].userData.medio);
  if (R.etq.pos) { const bp = b.bornePos; v.set(0, 0, 0); pon(R.etq.pos, bp.localToWorld(new THREE.Vector3(0, b.H - b.Hb + 1.2, 0)).applyMatrix4(R.pivote.matrixWorld.clone().invert())); }
}
