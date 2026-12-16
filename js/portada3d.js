// Portada 3D: batería de Sur Baterías que gira sola.
// Al bajar: 1) se abre y se ven las 6 celdas, 2) sale una celda con las placas sulfatadas,
// 3) los impulsos de la regeneración limpian el sulfato, 4) se cierra, lista.
import * as THREE from 'three';
import { RoomEnvironment } from './vendor/addons/environments/RoomEnvironment.js';
import { crearBateria, setCristales, setOpacidad, setOpacidadTapa, sombra, cargarImagen } from './bateria3d.js';

const raiz = document.documentElement;
const pista = document.getElementById('escena');
const fija = pista && pista.querySelector('.escena__fija');
const canvas = document.getElementById('bateria3d');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, f) => a + (b - a) * f;
const PASOS = 4;
const ESP = 3.2;        // cuánto se separan las placas de la celda que sale
const VISTA = -0.62;    // ángulo para enseñar el interior (tres cuartos, con la etiqueta delante)

if (pista && fija && canvas && raiz.classList.contains('con-3d')) {
  iniciar().catch(e => { console.warn(e); raiz.classList.remove('con-3d'); });
}

async function iniciar() {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const sol = new THREE.DirectionalLight('#ffffff', 1.3); sol.position.set(12, 30, 18); scene.add(sol);
  scene.add(new THREE.HemisphereLight('#ffffff', '#b8c2d6', 0.5));

  const emblema = await cargarImagen('img/emblema.png');
  const bat = crearBateria({ L: 278, W: 175, H: 190, pol: 'derecha', estilo: 'sur', info: { sur: true }, interior: true, emblema, renderer });
  const pivote = new THREE.Group(); // gira
  bat.grupo.position.y = 0;
  pivote.add(bat.grupo);
  scene.add(pivote);
  const sb = sombra(bat.L * 0.85, bat.W * 1.0); scene.add(sb);
  bat.interior.visible = false;

  const camera = new THREE.PerspectiveCamera(30, 1, 1, 400);

  // ---------- etiquetas HTML (voltios de cada celda) ----------
  const capa = document.createElement('div'); capa.className = 'e-capa'; capa.setAttribute('aria-hidden', 'true');
  const etqCeldas = bat.xCeldas.map(() => { const d = document.createElement('span'); d.className = 'e-celda'; d.textContent = '2,1 V'; capa.appendChild(d); return d; });
  const etqTotal = document.createElement('span'); etqTotal.className = 'e-total'; etqTotal.innerHTML = '6 celdas × 2,1 V = <b>12,6 V</b>'; capa.appendChild(etqTotal);
  fija.appendChild(capa);
  const medidor = fija.querySelector('.e-medidor');
  const medNum = medidor && medidor.querySelector('b');

  // ---------- giro: solo, se para al tocar y vuelve a los 3 s ----------
  const st = { giro: -0.55, arr: false, toque: -1e9, fijo: null };
  let px = 0;
  canvas.addEventListener('pointerdown', e => { st.arr = true; px = e.clientX; st.toque = performance.now(); canvas.classList.add('arrastra'); });
  addEventListener('pointermove', e => { if (!st.arr) return; const d = (e.clientX - px) * 0.009; st.giro += d; if (st.fijo != null) st.fijo += d; px = e.clientX; st.toque = performance.now(); });
  const suelta = () => { if (st.arr) st.toque = performance.now(); st.arr = false; canvas.classList.remove('arrastra'); };
  addEventListener('pointerup', suelta); addEventListener('pointercancel', suelta);

  let ancho = 1, alto = 1, desplaza = 0, movil = false;
  function medir() {
    const cab = document.querySelector('.cab');
    if (cab) raiz.style.setProperty('--cab-h', cab.offsetHeight + 'px');
    const r = canvas.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    ancho = Math.round(r.width); alto = Math.round(r.height);
    movil = ancho < 900;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, ancho < 700 ? 1.75 : 2));
    renderer.setSize(ancho, alto, false);
    camera.aspect = ancho / alto;
    desplaza = !movil ? -ancho * 0.2 : 0; // en escritorio el texto va a la izquierda y la batería a la derecha
    if (desplaza) camera.setViewOffset(ancho, alto, desplaza, 0, ancho, alto); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
  }
  addEventListener('resize', medir);

  function avance() {
    if (typeof window.sbT === 'number') return window.sbT; // para las pruebas
    const r = pista.getBoundingClientRect(), tope = parseFloat(getComputedStyle(fija).top) || 0;
    const recorrido = r.height - fija.offsetHeight;
    if (recorrido <= 0) return 0;
    return Math.min(1, Math.max(0, (tope - r.top) / recorrido)) * PASOS;
  }

  // ---------- textos de cada paso ----------
  const tarjetas = [...pista.querySelectorAll('.e-paso')];
  const puntos = [...pista.querySelectorAll('.e-prog [data-ir-paso]')];
  let pasoAct = -1;
  function ponerPaso(n) {
    if (n === pasoAct) return; pasoAct = n;
    pista.dataset.paso = n;
    tarjetas.forEach(t => { const on = +t.dataset.paso === n; t.classList.toggle('activo', on); t.setAttribute('aria-hidden', String(!on)); t.inert = !on; });
    puntos.forEach(p => { const on = +p.dataset.irPaso === n; p.classList.toggle('activo', on); if (on) p.setAttribute('aria-current', 'step'); else p.removeAttribute('aria-current'); });
  }
  function irAPaso(n) {
    const r = pista.getBoundingClientRect(), tope = parseFloat(getComputedStyle(fija).top) || 0;
    const recorrido = r.height - fija.offsetHeight;
    const y = scrollY + r.top - tope + recorrido * (n / PASOS) + (n ? 2 : 0);
    scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
  }
  pista.querySelectorAll('[data-ir-paso]').forEach(b => b.addEventListener('click', () => irAPaso(+b.dataset.irPaso)));

  // ---------- bucle ----------
  let visible = true;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { rootMargin: '100px' }).observe(pista);
  medir();
  let kS = avance(), t0 = performance.now(), tAnt = t0, ultF = -1, ultL = -1;
  const v = new THREE.Vector3();
  function etiqueta(el, x, y, z, op) {
    if (op <= 0.01) { el.style.opacity = 0; return; }
    v.set(x, y, z); bat.grupo.localToWorld(v); v.project(camera);
    const sx = (v.x * 0.5 + 0.5) * ancho, sy = (-v.y * 0.5 + 0.5) * alto;
    el.style.transform = `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px)`;
    el.style.opacity = op.toFixed(3);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - tAnt) / 1000); tAnt = now;
    if (!visible) return;
    const kT = avance();
    kS = reduce ? kT : kS + (kT - kS) * (1 - Math.exp(-dt * 7));
    const k = kS;
    ponerPaso(Math.min(PASOS, Math.floor(kT + 0.45)));
    fija.style.setProperty('--k', Math.min(1, k).toFixed(3));

    // giro continuo; mientras se enseña el interior se coloca de tres cuartos y se mece despacio
    const w = sm(0.2, 0.85, k) - sm(3.3, 3.9, k);
    const parado = st.arr || now - st.toque < 3000;
    if (!parado && !reduce) st.giro += dt * 0.36 * (1 - w);
    if (w > 0.001) {
      if (st.fijo == null) { const vuelta = Math.PI * 2; st.fijo = VISTA + Math.round((st.giro - VISTA) / vuelta) * vuelta; }
    } else st.fijo = null;
    const mece = reduce ? 0 : Math.sin((now - t0) / 1000 * 0.45) * 0.22;
    pivote.rotation.y = st.fijo == null ? st.giro : lerp(st.giro, st.fijo + mece, w);

    // 1) se abre
    const abre = sm(0.15, 0.9, k) - sm(3.25, 3.95, k);
    bat.tapaG.position.y = bat.Hc + abre * 5;
    setOpacidadTapa(bat, 1 - (sm(0.15, 0.7, k) - sm(3.4, 3.95, k)));
    setOpacidad(bat, 1 - 0.86 * abre);
    bat.interior.visible = abre > 0.02;
    bat.matEl.opacity = 0.22 * abre;
    // 2) sale una celda y se separan las placas
    const sube = sm(1.1, 1.85, k) - sm(3.05, 3.75, k);
    bat.pack.position.y = sube * bat.Hc * 1.05;
    for (const p of bat.placas) p.g.position.x = p.g.userData.x0 * (1 + ESP * sube);
    // sulfato y limpieza
    const f = sm(1.45, 2.2, k), limpia = sm(2.25, 3.0, k);
    if (Math.abs(f - ultF) > 0.002 || Math.abs(limpia - ultL) > 0.002) { setCristales(bat, f, limpia); ultF = f; ultL = limpia; }
    // 3) impulsos de regeneración
    const pul = sm(2.1, 2.35, k) * (1 - sm(2.9, 3.1, k));
    const ancho3 = bat.lc * 0.84 * (1 + ESP * sube) + 1.5;
    const fase = ((now - t0) / 1000 * 0.9) % 1;
    bat.pulso.position.x = -ancho3 / 2 + fase * ancho3;
    bat.matPulso.opacity = pul * 0.8 * Math.sin(fase * Math.PI);
    bat.luzPulso.position.x = bat.pulso.position.x;
    bat.luzPulso.intensity = pul * 120;
    const brillo = pul * (0.25 + 0.2 * Math.sin(now / 90));
    bat.matNegP.emissive.setRGB(0.15 * brillo, 0.5 * brillo, 0.9 * brillo);
    bat.matPosiP.emissive.setRGB(0.1 * brillo, 0.35 * brillo, 0.7 * brillo);

    // medidor de capacidad
    const cap = Math.round(100 - 58 * f * (1 - limpia));
    if (medidor) {
      const vis = sm(1.45, 1.7, k) * (1 - sm(3.35, 3.6, k));
      medidor.style.opacity = vis.toFixed(3);
      medidor.style.setProperty('--cap', cap + '%');
      medidor.classList.toggle('bajo', cap < 70);
      if (medNum && medNum.textContent !== cap + ' %') medNum.textContent = cap + ' %';
    }

    // cámara
    const R = Math.hypot(bat.L, bat.H * 2, bat.W) * 0.5;
    const elev = lerp(0.36, 0.55, abre);
    let dist = R / Math.sin((camera.fov * Math.PI / 180) / 2) * (movil ? 0.86 : 0.9);
    if (camera.aspect < 1) dist /= Math.max(0.62, camera.aspect * 1.05);
    dist *= 1 + 0.32 * sube;
    const ty = bat.H * 0.42 + sube * bat.Hc * 0.62;
    camera.position.set(0, ty + Math.sin(elev) * dist, Math.cos(elev) * dist);
    camera.lookAt(0, ty, 0);

    renderer.render(scene, camera);

    // etiquetas
    const opC = sm(0.55, 0.85, k) * (1 - sm(1.1, 1.35, k));
    bat.xCeldas.forEach((x, i) => etiqueta(etqCeldas[i], x, bat.Hc + 0.6, 0, opC));
    etiqueta(etqTotal, 0, bat.Hc + (movil ? 9 : 10), 0, opC);
    if (!raiz.classList.contains('listo-3d')) raiz.classList.add('listo-3d');
  }
  requestAnimationFrame(frame);
  window.sbPortada = { bat, camera, renderer };
}
