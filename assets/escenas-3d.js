/* Iuristech · capa 3D (Three.js 0.160.0, cargado con el importmap del <head>)
   Escenas: hero (columnata), Qué cambia (flujo), tarjetas, Cómo trabajamos (pasos),
   calculadora (jornadas) y preguntas (logo) en un lienzo compartido, y contacto (puerta). */
import * as THREE from 'three';
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/* ¿Hay WebGL? Sin él se quitan los lienzos y los huecos, y la web queda como antes */
const WEBGL = (() => {
  try { const c = document.createElement('canvas'); const gl = c.getContext('webgl2') || c.getContext('webgl'); gl?.getExtension('WEBGL_lose_context')?.loseContext(); return !!gl; }
  catch (e) { return false; }
})();
if (!WEBGL) {
  document.documentElement.classList.add('no-3d');
  document.querySelectorAll('#hero3d, #door3d, .slot, #flow').forEach(el => el.remove());
}

/* ---------- Arranque diferido ----------
   Ninguna escena se construye mientras se pinta la portada: el hero espera a que la página
   haya cargado y el resto a que su sección esté a punto de entrar en pantalla. */
const idle = fn => ('requestIdleCallback' in window ? requestIdleCallback(() => fn(), { timeout: 1200 }) : setTimeout(fn, 200));
const afterLoad = fn => (document.readyState === 'complete' ? idle(fn) : addEventListener('load', () => idle(fn), { once: true }));
const once = fn => { let done = false; return () => { if (!done) { done = true; fn(); } }; };
function whenNear(el, fn) {
  if (!el) return;
  const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); idle(fn); } }, { rootMargin: '600px 0px' });
  io.observe(el);
}

/* ---------- Colores ----------
   Los de marca salen de las variables CSS (--oro, --oro-c, --vp, --vi, --marfil, --blanco),
   así la paleta se cambia en un solo sitio. El resto son derivados para luces y materiales. */
const C = (() => {
  const st = getComputedStyle(document.documentElement);
  const tok = (name, fallback) => new THREE.Color(st.getPropertyValue(name).trim() || fallback).getHex();
  return {
    GOLD: tok('--oro', '#C9A35F'),
    GOLD_C: tok('--oro-c', '#E6C27F'),
    VP: tok('--vp', '#062A21'),
    VI: tok('--vi', '#0B3B2E'),
    IVORY: tok('--marfil', '#F5F2EA'),
    WHITE: tok('--blanco', '#FCFBF8'),
    GOLD_METAL: tok('--oro', '#C9A35F'),   // oro de los materiales metálicos
    // derivados (verdes de apoyo y luces)
    STONE: 0x1D604B,       // columnas
    FLOOR: 0x08301F,       // suelo de los pasillos
    WALL: 0x0E4334,        // muro de la puerta
    DAYS_FLOOR: 0x0E3F31,  // base de los bloques de la calculadora
    DONE: 0x0E5A43,        // disco "Respondidas"
    ROUTINE: 0x7FC4A6,     // fichas rutinarias al salir del aro
    BACKLIGHT: 0x4FAE88,   // luz verde al fondo del hero
    SKY: 0xFFF8EA,         // luz de cielo
    WARM: 0xFFF4DE,        // luz principal cálida
    LOGO_LIGHT: 0xFFF1D0,  // luz frontal del logo
    LOGO_GLOW: 0x3A2A0C,   // brillo propio del logo
    LIGHT: 0xFFFFFF
  };
})();
const css = hex => '#' + new THREE.Color(hex).getHexString();
const rgb = hex => { const c = new THREE.Color(hex); return [c.r, c.g, c.b].map(v => Math.round(v * 255)).join(','); };

/* ================= Hero, Qué cambia, tarjetas y pasos ================= */
{
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(pointer: fine)').matches;
const small = () => innerWidth < 700;
const { GOLD, GOLD_C, VP, IVORY } = C;

function makeRenderer(canvas) {
  try {
    const r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(devicePixelRatio, small() ? 1.5 : 1.75));
    r.outputColorSpace = THREE.SRGBColorSpace;
    return r;
  } catch (e) { canvas.remove(); return null; }
}
function visibility(el, cb) {
  const io = new IntersectionObserver(es => es.forEach(e => cb(e.isIntersecting)), { rootMargin: '80px' });
  io.observe(el);
}

/* ================= HERO · columnata ================= */
function hero() {
  const canvas = document.getElementById('hero3d');
  const section = document.getElementById('inicio');
  if (!canvas || !section) return;
  const renderer = makeRenderer(canvas);
  if (!renderer) return;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(VP, 0.036);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 120);

  const stone = new THREE.MeshStandardMaterial({ color: C.STONE, roughness: 0.5, metalness: 0.25, flatShading: true });
  const trim = new THREE.MeshStandardMaterial({ color: GOLD, roughness: 0.32, metalness: 0.85 });

  const shaftG = new THREE.CylinderGeometry(0.34, 0.39, 5.6, 22, 1);
  const baseG = new THREE.BoxGeometry(1.05, 0.24, 1.05);
  const torusG = new THREE.CylinderGeometry(0.5, 0.52, 0.18, 28);
  const capG = new THREE.CylinderGeometry(0.47, 0.36, 0.3, 28);
  const abacusG = new THREE.BoxGeometry(1.1, 0.2, 1.1);
  const ringG = new THREE.TorusGeometry(0.4, 0.025, 8, 40);

  function column(x, z) {
    const g = new THREE.Group();
    const add = (geo, mat, y, rx) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; if (rx) m.rotation.x = rx; g.add(m); };
    add(baseG, stone, 0.12); add(torusG, stone, 0.33);
    add(shaftG, stone, 0.42 + 2.8);
    add(ringG, trim, 5.95, Math.PI / 2);
    add(capG, stone, 6.12); add(abacusG, trim, 6.36);
    g.position.set(x, 0, z);
    scene.add(g);
  }
  const N = 9, GAP = 3.4;
  for (let i = 0; i < N; i++) { column(-3.4, 3 - i * GAP); column(3.4, 3 - i * GAP); }
  const beamG = new THREE.BoxGeometry(1.15, 0.42, N * GAP + 2);
  [-3.4, 3.4].forEach(x => { const b = new THREE.Mesh(beamG, stone); b.position.set(x, 6.67, 3 - (N - 1) * GAP / 2); scene.add(b); });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 80), new THREE.MeshStandardMaterial({ color: C.FLOOR, roughness: 0.82, metalness: 0.1 }));
  floor.rotation.x = -Math.PI / 2; floor.position.z = -20; scene.add(floor);
  const grid = new THREE.GridHelper(60, 40, GOLD, GOLD);
  grid.material.transparent = true; grid.material.opacity = 0.1; grid.position.set(0, 0.01, -20); scene.add(grid);

  scene.add(new THREE.AmbientLight(GOLD_C, 0.42));
  const sun = new THREE.DirectionalLight(GOLD_C, 1.15); sun.position.set(6, 11, 7); scene.add(sun);
  const glow = new THREE.PointLight(GOLD, 26, 22, 1.6); glow.position.set(0.6, 3, -5); scene.add(glow);
  const back = new THREE.PointLight(C.BACKLIGHT, 34, 34, 1.3); back.position.set(0, 4, -26); scene.add(back);

  // motas doradas
  const P = small() ? 260 : 620;
  const pos = new Float32Array(P * 3), spd = new Float32Array(P);
  for (let i = 0; i < P; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 14; pos[i * 3 + 1] = Math.random() * 7.5; pos[i * 3 + 2] = 5 - Math.random() * 32;
    spd[i] = 0.08 + Math.random() * 0.22;
  }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const dust = new THREE.Points(pg, new THREE.PointsMaterial({ color: GOLD_C, size: 0.055, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(dust);

  let w = 0, h = 0;
  function resize() {
    w = section.clientWidth; h = section.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(section); resize();

  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  if (fine && !reduced) addEventListener('pointermove', e => { ptr.tx = e.clientX / innerWidth - 0.5; ptr.ty = e.clientY / innerHeight - 0.5; }, { passive: true });

  const look = new THREE.Vector3();
  let running = false, last = performance.now(), t = 0;
  function frame(now) {
    const dt = Math.max(0, Math.min((now - last) / 1000, 0.05)); last = now; t += dt;
    const narrow = w < 900;
    const p = Math.min(Math.max(scrollY / Math.max(h, 1), 0), 1);
    ptr.x += (ptr.tx - ptr.x) * 0.05; ptr.y += (ptr.ty - ptr.y) * 0.05;
    const drift = reduced ? 0 : Math.sin(t * 0.12) * 0.35;
    camera.position.set((narrow ? 0 : -1.6) + ptr.x * 1.4, 1.9 - p * 0.6 - ptr.y * 0.6, 9.5 - p * 7 + drift);
    look.set((narrow ? 0 : 1.6) + ptr.x * 0.6, 2.7 - p * 0.4, -18);
    camera.lookAt(look);
    glow.intensity = 26 + Math.sin(t * 0.9) * 5;
    if (!reduced) {
      for (let i = 0; i < P; i++) { let y = pos[i * 3 + 1] + spd[i] * dt; if (y > 7.5) y = 0; pos[i * 3 + 1] = y; }
      pg.attributes.position.needsUpdate = true;
    }
    renderer.render(scene, camera);
    if (running && !reduced) requestAnimationFrame(frame);
  }
  if (reduced) { frame(performance.now()); canvas.classList.add('on'); return; }
  visibility(section, v => { if (v && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); } else if (!v) running = false; });
  requestAnimationFrame(() => canvas.classList.add('on'));
}
afterLoad(hero);

/* ================= QUÉ CAMBIA · versión simple ================= */
function flow() {
  const fig = document.getElementById('flow');
  const canvas = document.getElementById('flow3d');
  if (!fig || !canvas) return;
  const renderer = makeRenderer(canvas);
  if (!renderer) { fig.remove(); return; }

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 80);
  scene.add(new THREE.HemisphereLight(C.SKY, C.VI, 1.2));
  const key = new THREE.DirectionalLight(C.WARM, 1.3); key.position.set(-2, 5, 9); scene.add(key);

  const goldM = new THREE.MeshStandardMaterial({ color: C.GOLD_METAL, metalness: 0.7, roughness: 0.3 });
  const cIvory = new THREE.Color(IVORY), cGreen = new THREE.Color(C.ROUTINE), cGold = new THREE.Color(C.GOLD_METAL);

  // el sistema: un solo aro dorado
  const RING_X = -1;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.06, 20, 120), goldM);
  ring.position.x = RING_X; ring.rotation.y = 0.5; scene.add(ring);

  // dos caminos, dibujados muy suaves para que se entienda el recorrido
  const ROUTINE = new THREE.CatmullRomCurve3([new THREE.Vector3(-7, 0, 0), new THREE.Vector3(RING_X, 0, 0), new THREE.Vector3(2, 0, 0), new THREE.Vector3(5, 0, 0)]);
  const LEGAL = new THREE.CatmullRomCurve3([new THREE.Vector3(-7, 0, 0), new THREE.Vector3(RING_X, 0, 0), new THREE.Vector3(1.4, 0.35, 0), new THREE.Vector3(3, 1.9, 0), new THREE.Vector3(4, 2.4, 0)]);
  const guide = c => { const g = new THREE.BufferGeometry().setFromPoints(c.getPoints(120)); return new THREE.Line(g, new THREE.LineBasicMaterial({ color: GOLD_C, transparent: true, opacity: 0.18 })); };
  scene.add(guide(ROUTINE), guide(LEGAL));

  // destinos: dos discos con un icono claro
  function disc(color, draw) {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'); g.fillStyle = color; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill(); draw(g);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.CircleGeometry(0.62, 64), new THREE.MeshBasicMaterial({ map: tx, transparent: true }));
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.66, 0.025, 10, 80), goldM); m.add(rim);
    return m;
  }
  const done = disc(css(C.DONE), g => { g.strokeStyle = css(IVORY); g.lineWidth = 20; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(80, 132); g.lineTo(114, 166); g.lineTo(178, 96); g.stroke(); });
  done.position.set(5.6, 0, 0); scene.add(done);
  const lawyer = disc(css(GOLD), g => { g.fillStyle = css(VP); g.beginPath(); g.arc(128, 98, 30, 0, 7); g.fill(); g.beginPath(); g.ellipse(128, 178, 54, 38, 0, Math.PI, 0); g.fill(); });
  lawyer.position.set(4.6, 2.4, 0); scene.add(lawyer);

  // consultas: fichas lisas, sin texto
  const shp = new THREE.Shape(); { const w = 0.9, h = 0.56, r = 0.12, x = -w / 2, y = -h / 2;
    shp.moveTo(x + r, y); shp.lineTo(x + w - r, y); shp.quadraticCurveTo(x + w, y, x + w, y + r); shp.lineTo(x + w, y + h - r); shp.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    shp.lineTo(x + r, y + h); shp.quadraticCurveTo(x, y + h, x, y + h - r); shp.lineTo(x, y + r); shp.quadraticCurveTo(x, y, x + r, y); }
  const cardG = new THREE.ExtrudeGeometry(shp, { depth: 0.06, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 });
  cardG.center();
  const M = 9, cards = [];
  for (let i = 0; i < M; i++) {
    const mat = new THREE.MeshStandardMaterial({ color: IVORY, roughness: 0.5, transparent: true });
    const mesh = new THREE.Mesh(cardG, mat); scene.add(mesh);
    cards.push({ mesh, mat, legal: i % 4 === 3, ph: i / M, arrived: false });
  }

  const labs = [...fig.querySelectorAll('.flow__lab')].map(el => ({ el, v: new THREE.Vector3(...el.dataset.a.split(',').map(Number)) }));
  const tmp = new THREE.Vector3();
  let w = 0, h = 0;
  function resize() { w = fig.clientWidth; h = fig.clientHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(fig); resize();

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const PERIOD = 10;
  const ringU = { r: 6 / ROUTINE.getLength(), l: 6 / LEGAL.getLength() };   // punto en que se cruza el aro
  let running = false, last = performance.now(), t = reduced ? 3.3 : 0, pulseD = 0, pulseL = 0;
  function frame(now) {
    const dt = Math.max(0, Math.min((now - last) / 1000, 0.05)); last = now; if (!reduced) t += dt;
    const aspect = w / Math.max(h, 1), tan = Math.tan(THREE.MathUtils.degToRad(15));
    const dist = Math.max(7.2 / (tan * aspect), 3.6 / tan);
    camera.position.set(0.8, 1.6, dist); camera.lookAt(-0.6, 0.85, 0);

    ring.rotation.z = reduced ? 0 : t * 0.4;
    pulseD *= 0.92; pulseL *= 0.92;
    done.scale.setScalar(1 + pulseD * 0.18); lawyer.scale.setScalar(1 + pulseL * 0.18);

    for (const c of cards) {
      const u = ((t / PERIOD) + c.ph) % 1;
      const curve = c.legal ? LEGAL : ROUTINE;
      curve.getPointAt(u, c.mesh.position);
      const past = clamp((u - (c.legal ? ringU.l : ringU.r)) / 0.06, 0, 1);
      c.mat.color.copy(cIvory).lerp(c.legal ? cGold : cGreen, past);
      const s = u > 0.9 ? Math.max(0, 1 - (u - 0.9) / 0.1) : 1;
      c.mesh.scale.setScalar(s);
      c.mat.opacity = Math.min(u * 10, 1);
      c.mesh.rotation.set(0, 0, c.legal ? past * 0.35 : 0);
      if (u > 0.97 && !c.arrived) { c.arrived = true; if (c.legal) pulseL = 1; else pulseD = 1; }
      if (u < 0.5) c.arrived = false;
    }
    for (const lb of labs) {
      tmp.copy(lb.v).project(camera);
      const hw = lb.el.offsetWidth / 2 + 10, hh = lb.el.offsetHeight / 2 + 10;
      lb.el.style.left = clamp((tmp.x + 1) / 2 * w, hw, w - hw).toFixed(1) + 'px';
      lb.el.style.top = clamp((1 - tmp.y) / 2 * h, hh, h - hh).toFixed(1) + 'px';
    }
    renderer.render(scene, camera);
    if (running && !reduced) requestAnimationFrame(frame);
  }
  if (reduced) { frame(performance.now()); fig.classList.add('on'); return; }
  visibility(fig, v => {
    if (v) fig.classList.add('on');
    if (v && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); } else if (!v) running = false;
  });
}
whenNear(document.getElementById('flow'), flow);

/* ================= Tarjetas con inclinación 3D ================= */
if (fine && !reduced) {
  document.querySelectorAll('#que-cambia .card').forEach(card => {
    card.classList.add('t3d');
    card.addEventListener('pointermove', e => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      card.style.setProperty('--mx', (x * 100).toFixed(1) + '%'); card.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      card.style.transform = 'translateY(-8px) rotateX(' + ((0.5 - y) * 14).toFixed(2) + 'deg) rotateY(' + ((x - 0.5) * 16).toFixed(2) + 'deg)';
    });
    card.addEventListener('pointerleave', () => { card.style.transform = ''; });
  });
}

/* ================= Pasos que se despliegan en 3D ================= */
{
  const steps = document.querySelectorAll('#proc .proc__step');
  if (steps.length && !reduced) {
    steps.forEach((s, i) => { s.classList.add('f3d'); s.style.setProperty('--fd', (0.15 + i * 0.16) + 's'); });
    const pio = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { steps.forEach(s => s.classList.add('flip')); pio.disconnect(); } }), { threshold: 0.3 });
    pio.observe(document.getElementById('proc'));
  }
}
}

/* ================= Calculadora, preguntas y contacto ================= */
{
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const narrow = () => innerWidth < 700;
const { GOLD, GOLD_C, VP, VI, IVORY, WHITE } = C;
const clamp01 = v => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { const x = clamp01((v - a) / (b - a)); return x * x * (3 - 2 * x); };
const ease = x => 1 - Math.pow(1 - clamp01(x), 3);
// progreso de un elemento por la pantalla: 0 cuando asoma abajo, 1 cuando sale arriba
const prog = r => clamp01((innerHeight - r.top) / (innerHeight + r.height));
// generador pseudoaleatorio estable (la escena es la misma en cada visita)
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

function shared() {
/* ---------- lienzo compartido: una sola GPU para cuatro escenas ---------- */
const ov = document.createElement('canvas');
ov.className = 'ov3d'; ov.setAttribute('aria-hidden', 'true');
document.body.appendChild(ov);
let R;
try {
  R = new THREE.WebGLRenderer({ canvas: ov, antialias: true, alpha: true });
} catch (e) { ov.remove(); document.querySelectorAll('.slot').forEach(s => s.remove()); }
if (R) {
R.setPixelRatio(Math.min(devicePixelRatio, narrow() ? 1.5 : 1.75));
R.outputColorSpace = THREE.SRGBColorSpace;

R.setClearColor(0x000000, 0); R.autoClear = false;   // fondo transparente; cada escena se dibuja en su hueco
const env = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), 0.04).texture;

const gold = new THREE.MeshStandardMaterial({ color: C.GOLD_METAL, metalness: 0.8, roughness: 0.3, envMapIntensity: 1.5 });
const goldSoft = new THREE.MeshStandardMaterial({ color: GOLD_C, metalness: 0.6, roughness: 0.35 });
const green = new THREE.MeshStandardMaterial({ color: VI, metalness: 0.2, roughness: 0.45 });
const ivory = new THREE.MeshStandardMaterial({ color: WHITE, metalness: 0.05, roughness: 0.5 });

function blob(opacity) { // sombra de contacto suave, sin shadow maps
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  gr.addColorStop(0, `rgba(${rgb(VP)},${opacity})`); gr.addColorStop(1, `rgba(${rgb(VP)},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false });
}
function baseScene(fov) {
  const scene = new THREE.Scene(); scene.environment = env;
  const cam = new THREE.PerspectiveCamera(fov, 1, 0.1, 100);
  scene.add(new THREE.HemisphereLight(C.LIGHT, VI, 0.9));
  const key = new THREE.DirectionalLight(C.WARM, 1.6); key.position.set(4, 8, 6); scene.add(key);
  return { scene, cam };
}
const scenes = [];

/* ===== 2 · CALCULADORA — un bloque por cada jornada perdida ===== */
(function days() {
  const el = document.querySelector('.slot--days'); if (!el) return;
  const { scene, cam } = baseScene(30);
  scene.add(new THREE.AmbientLight(GOLD_C, 0.25));
  const MAX = 200, COLS = 10, S = 0.5;
  const geo = new THREE.BoxGeometry(S * 0.9, S * 0.9, S * 0.9);
  const mat = new THREE.MeshStandardMaterial({ color: C.LIGHT, metalness: 0.35, roughness: 0.35 });
  const mesh = new THREE.InstancedMesh(geo, mat, MAX); scene.add(mesh);
  const cIv = new THREE.Color(IVORY), cGo = new THREE.Color(GOLD);
  for (let i = 0; i < MAX; i++) mesh.setColorAt(i, (i + 1) % 10 === 0 ? cGo : cIv);
  const born = new Float32Array(MAX).fill(-1), gone = new Float32Array(MAX).fill(-1);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), sc = new THREE.Vector3();
  const slot = i => { const layer = Math.floor(i / (COLS * 5)), j = i % (COLS * 5); return [(j % COLS - (COLS - 1) / 2) * S, layer * S + S / 2, (Math.floor(j / COLS) - 2) * S]; };
  let target = 0, clock = 0;
  const src = document.getElementById('rJornadas');
  function read() {
    const v = parseFloat((src ? src.textContent : '0').replace(/\./g, '').replace(',', '.')) || 0;
    const n = Math.min(MAX, Math.round(v));
    for (let i = 0; i < MAX; i++) {
      if (i < n && (born[i] < 0 || gone[i] >= 0)) { born[i] = clock + (i - target > 0 ? (i - target) * 0.012 : 0); gone[i] = -1; }
      if (i >= n && born[i] >= 0 && gone[i] < 0) gone[i] = clock;
    }
    target = n;
  }
  if (src) new MutationObserver(read).observe(src, { childList: true, characterData: true, subtree: true });
  read();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(COLS * S + 1.2, 5 * S + 1.2), new THREE.MeshStandardMaterial({ color: C.DAYS_FLOOR, roughness: 0.8 }));
  floor.rotation.x = -Math.PI / 2; scene.add(floor);
  let last = performance.now() / 1000;
  scenes.push({ el, scene, cam, update(t, p) {
    const now = performance.now() / 1000; clock += Math.max(0, Math.min(now - last, 0.05)); last = now;
    for (let i = 0; i < MAX; i++) {
      let s = 0, y = 0;
      if (born[i] >= 0) {
        const a = reduced ? 1 : clamp01((clock - born[i]) / 0.45);
        const b = gone[i] >= 0 ? (reduced ? 1 : clamp01((clock - gone[i]) / 0.3)) : 0;
        s = (1 - b) * (a > 0 ? 1 : 0); y = (1 - ease(a)) * 2.2;
        if (b >= 1) { born[i] = -1; gone[i] = -1; s = 0; }
      }
      const [x, yy, z] = slot(i);
      pos.set(x, yy + y, z); sc.setScalar(s); q.identity();
      m4.compose(pos, q, sc); mesh.setMatrixAt(i, m4);
    }
    mesh.instanceMatrix.needsUpdate = true;
    const ang = -0.35 + (p - 0.5) * 0.7 + (reduced ? 0 : Math.sin(t * 0.25) * 0.05);
    const top = Math.ceil(target / (COLS * 5)) * S;
    cam.position.set(Math.sin(ang) * 7.2, 3.3 + top * 0.6, Math.cos(ang) * 7.2);
    cam.lookAt(0, 0.35 + top * 0.4, 0);
  } });
})();

/* ===== 4 · PREGUNTAS — el logo de Iuristech en oro, girando ===== */
(function logo() {
  const el = document.querySelector('.slot--logo'); if (!el) return;
  const d = document.querySelector('#logo-iuristech path'); if (!d) { el.remove(); return; }
  const { scene, cam } = baseScene(30);
  const data = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path d="${d.getAttribute('d')}"/></svg>`);
  const shapes = data.paths.flatMap(pp => SVGLoader.createShapes(pp));
  const geo = new THREE.ExtrudeGeometry(shapes, { depth: 26, bevelEnabled: true, bevelThickness: 3, bevelSize: 2, bevelSegments: 4, curveSegments: 6 });
  geo.center(); geo.scale(0.011, -0.011, 0.011);
  const front = new THREE.DirectionalLight(C.LOGO_LIGHT, 2.2); front.position.set(-2, 3, 8); scene.add(front);
  const logoGold = gold.clone(); logoGold.color.setHex(GOLD_C); logoGold.roughness = 0.3; logoGold.metalness = 0.5; logoGold.emissive = new THREE.Color(C.LOGO_GLOW); logoGold.emissiveIntensity = 0.35;
  const mark = new THREE.Mesh(geo, logoGold); const holder = new THREE.Group(); holder.add(mark); scene.add(holder);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.25, 0.012, 8, 160), goldSoft); ring.rotation.x = Math.PI / 2.3; scene.add(ring);
  const sh = new THREE.Mesh(new THREE.CircleGeometry(1.6, 32), blob(0.18)); sh.rotation.x = -Math.PI / 2; sh.position.y = -2; scene.add(sh);
  // motas que orbitan
  const P = 70, pg = new THREE.BufferGeometry(), pa = new Float32Array(P * 3), ph = [];
  for (let i = 0; i < P; i++) ph.push([rnd() * Math.PI * 2, 1.7 + rnd() * 0.9, (rnd() - 0.5) * 2.4, 0.15 + rnd() * 0.3]);
  pg.setAttribute('position', new THREE.BufferAttribute(pa, 3));
  scene.add(new THREE.Points(pg, new THREE.PointsMaterial({ color: GOLD, size: 0.06, transparent: true, opacity: 0.8 })));
  let spin = 0, vel = 0;
  document.querySelectorAll('.acc__btn').forEach(b => b.addEventListener('click', () => { vel += Math.PI * 2.2; }));   // cada pregunta abierta, una vuelta
  scenes.push({ el, scene, cam, update(t, p, dt) {
    vel *= 0.94; spin += vel * dt;
    holder.rotation.y = (reduced ? 0.5 : t * 0.6) + spin;   // gira siempre sobre su eje, sin depender del scroll
    holder.position.y = reduced ? 0 : Math.sin(t * 1.1) * 0.08;
    ring.rotation.z = t * 0.2;
    for (let i = 0; i < P; i++) { const [a, r, y, s] = ph[i]; const aa = a + (reduced ? 0 : t * s); pa[i * 3] = Math.cos(aa) * r; pa[i * 3 + 1] = y; pa[i * 3 + 2] = Math.sin(aa) * r; }
    pg.attributes.position.needsUpdate = true;
    cam.position.set(0, 0.6, 7.6); cam.lookAt(0, 0, 0);
  } });
})();

/* ---------- bucle compartido ---------- */
let W = 0, H = 0;
function size() { W = ov.clientWidth; H = ov.clientHeight; R.setSize(W, H, false); }
addEventListener('resize', size); size();
let lastT = performance.now(), T = 0, live = 0;
function draw(now) {
  const dt = Math.max(0, Math.min((now - lastT) / 1000, 0.05)); lastT = now; if (!reduced) T += dt;
  R.setScissorTest(false); R.clear(); R.setScissorTest(true);
  for (const s of scenes) {
    const r = s.el.getBoundingClientRect();
    if (r.bottom < 0 || r.top > H || r.width < 2 || r.height < 2) continue;
    if (!reduced && s.el.closest('.reveal:not(.is-in)')) continue;   // espera a que su tarjeta haya aparecido
    s.cam.aspect = r.width / r.height; s.cam.updateProjectionMatrix();
    s.update(T, prog(r), dt);
    R.setViewport(r.left, H - r.bottom, r.width, r.height);
    R.setScissor(r.left, H - r.bottom, r.width, r.height);
    R.render(s.scene, s.cam);
  }
  if (live > 0 && !reduced) requestAnimationFrame(draw);
}
const vis = new Set();
const io = new IntersectionObserver(es => {
  es.forEach(e => e.isIntersecting ? vis.add(e.target) : vis.delete(e.target));
  const was = live; live = vis.size;
  if (live && !was && !reduced) { lastT = performance.now(); requestAnimationFrame(draw); }
  if (reduced) draw(performance.now());
}, { rootMargin: '60px' });
scenes.forEach(s => io.observe(s.el));
if (reduced) { addEventListener('scroll', () => requestAnimationFrame(draw), { passive: true }); }
}
}
const sharedOnce = once(shared);
document.querySelectorAll('.slot').forEach(el => whenNear(el, sharedOnce));

/* ===== 5 · CONTACTO — al final del pasillo, la puerta se abre ===== */
function door() {
  const canvas = document.getElementById('door3d'), section = document.getElementById('contacto');
  if (!canvas || !section) return;
  let r;
  try { r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { canvas.remove(); return; }
  r.setPixelRatio(Math.min(devicePixelRatio, narrow() ? 1.5 : 1.75)); r.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(VP, 0.04);
  const cam = new THREE.PerspectiveCamera(40, 1, 0.1, 120);
  const stone = new THREE.MeshStandardMaterial({ color: C.STONE, roughness: 0.5, metalness: 0.25, flatShading: true });
  const trim = new THREE.MeshStandardMaterial({ color: GOLD, roughness: 0.32, metalness: 0.85 });
  const shaftG = new THREE.CylinderGeometry(0.34, 0.39, 5.6, 22), baseG = new THREE.BoxGeometry(1.05, 0.24, 1.05), abG = new THREE.BoxGeometry(1.1, 0.2, 1.1);
  for (let i = 0; i < 6; i++) for (const x of [-3.4, 3.4]) {
    const z = 6 - i * 3.4;
    const s = new THREE.Mesh(shaftG, stone); s.position.set(x, 3.05, z); scene.add(s);
    const b = new THREE.Mesh(baseG, stone); b.position.set(x, 0.12, z); scene.add(b);
    const a = new THREE.Mesh(abG, trim); a.position.set(x, 6.0, z); scene.add(a);
  }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 60), new THREE.MeshStandardMaterial({ color: C.FLOOR, roughness: 0.8 }));
  floor.rotation.x = -Math.PI / 2; floor.position.z = -10; scene.add(floor);
  const grid = new THREE.GridHelper(40, 30, GOLD, GOLD); grid.material.transparent = true; grid.material.opacity = 0.1; grid.position.z = -10; scene.add(grid);
  // muro y puerta al fondo
  const DZ = -13;
  const wallM = new THREE.MeshStandardMaterial({ color: C.WALL, roughness: 0.7 });
  const wl = new THREE.Mesh(new THREE.BoxGeometry(8, 8, 0.6), wallM); wl.position.set(-5.6, 4, DZ); scene.add(wl);
  const wr = wl.clone(); wr.position.x = 5.6; scene.add(wr);
  const wt = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.4, 0.6), wallM); wt.position.set(0, 6.8, DZ); scene.add(wt);
  const fr = new THREE.Group();
  [[-1.65, 2.8, 0.12, 5.6], [1.65, 2.8, 0.12, 5.6], [0, 5.6, 3.42, 0.12]].forEach(([x, y, w, h]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.7), trim); m.position.set(x, y, DZ); fr.add(m); });
  scene.add(fr);
  const light = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 5.6), new THREE.MeshBasicMaterial({ color: GOLD_C })); light.position.set(0, 2.8, DZ - 0.35); scene.add(light);
  const doorM = new THREE.MeshStandardMaterial({ color: VI, roughness: 0.4, metalness: 0.4 });
  const leaves = [-1, 1].map(side => {
    const hinge = new THREE.Group(); hinge.position.set(side * 1.6, 0, DZ + 0.05);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(1.6, 5.5, 0.14), doorM); leaf.position.set(-side * 0.8, 2.78, 0); hinge.add(leaf);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), trim); knob.position.set(-side * 1.42, 2.7, 0.1); hinge.add(knob);
    for (const y of [1.2, 4.3]) { const p = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.04, 0.02), trim); p.position.set(-side * 0.8, y, 0.08); hinge.add(p); }
    scene.add(hinge); return { hinge, side };
  });
  scene.add(new THREE.AmbientLight(GOLD_C, 0.35));
  const sun = new THREE.DirectionalLight(GOLD_C, 0.9); sun.position.set(5, 10, 6); scene.add(sun);
  const flood = new THREE.PointLight(GOLD_C, 0, 30, 1.2); flood.position.set(0, 3, DZ + 1.5); scene.add(flood);
  const P = narrow() ? 200 : 420, pa = new Float32Array(P * 3), sp = [];
  for (let i = 0; i < P; i++) { pa[i * 3] = (Math.random() - 0.5) * 12; pa[i * 3 + 1] = Math.random() * 7; pa[i * 3 + 2] = 8 - Math.random() * 22; sp.push(0.08 + Math.random() * 0.2); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pa, 3));
  scene.add(new THREE.Points(pg, new THREE.PointsMaterial({ color: GOLD_C, size: 0.05, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending })));
  let w = 0, h = 0;
  const rs = () => { w = section.clientWidth; h = section.clientHeight; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  new ResizeObserver(rs).observe(section); rs();
  let run = false, last = performance.now(), t = 0;
  function frame(now) {
    const dt = Math.max(0, Math.min((now - last) / 1000, 0.05)); last = now; if (!reduced) t += dt;
    const rect = section.getBoundingClientRect();
    const p = reduced ? 1 : clamp01((innerHeight - rect.top) / (innerHeight * 0.95));   // entra la sección → se abre
    const open = smooth(0.25, 0.95, p);
    leaves.forEach(({ hinge, side }) => { hinge.rotation.y = side * open * 1.35; });
    flood.intensity = open * 60; light.material.color.setHex(GOLD_C).multiplyScalar(0.55 + open * 0.6);
    const wide = w >= 900;
    cam.position.set((wide ? -1.8 : 0) + (reduced ? 0 : Math.sin(t * 0.15) * 0.3), 2.4, 9 - open * 5);
    cam.lookAt(wide ? 1.4 : 0, 2.7, DZ);
    if (!reduced) { for (let i = 0; i < P; i++) { let y = pa[i * 3 + 1] + sp[i] * dt; if (y > 7) y = 0; pa[i * 3 + 1] = y; } pg.attributes.position.needsUpdate = true; }
    r.render(scene, cam);
    if (run && !reduced) requestAnimationFrame(frame);
  }
  new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting && !run) { run = !reduced; last = performance.now(); requestAnimationFrame(frame); canvas.classList.add('on'); }
    else if (!e.isIntersecting) run = false;
  }), { rootMargin: '100px' }).observe(section);
  if (reduced) addEventListener('scroll', () => requestAnimationFrame(frame), { passive: true });
}
whenNear(document.getElementById('contacto'), door);
}
