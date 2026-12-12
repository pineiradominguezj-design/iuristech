/* Iuristech · capa 3D (Three.js 0.160.0, cargado con el importmap del <head>)
   Escenas: hero (columnata), tarjetas de Qué cambia, Cómo trabajamos (pasos),
   calculadora (jornadas, en un lienzo compartido) y contacto (el despacho se enciende). */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/* ¿Hay WebGL? Sin él se quitan los lienzos y los huecos, y la web queda como antes */
const WEBGL = (() => {
  try { const c = document.createElement('canvas'); const gl = c.getContext('webgl2') || c.getContext('webgl'); gl?.getExtension('WEBGL_lose_context')?.loseContext(); return !!gl; }
  catch (e) { return false; }
})();
if (!WEBGL) {
  document.documentElement.classList.add('no-3d');
  document.querySelectorAll('#hero3d, #contact3d, .slot').forEach(el => el.remove());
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
    WALL: 0x0E4334,        // fachada del despacho
    DAYS_FLOOR: 0x0E3F31,  // base de los bloques de la calculadora
    BACKLIGHT: 0x4FAE88,   // luz verde al fondo del hero
    WARM: 0xFFF4DE,        // luz principal cálida
    LIGHT: 0xFFFFFF
  };
})();

/* ================= Hero, tarjetas y pasos ================= */
{
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(pointer: fine)').matches;
const small = () => innerWidth < 700;
const { GOLD, GOLD_C, VP } = C;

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

/* ================= Calculadora y contacto ================= */
{
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const narrow = () => innerWidth < 700;
const { GOLD, GOLD_C, VP, VI, IVORY } = C;
const clamp01 = v => Math.max(0, Math.min(1, v));
const smooth = (a, b, v) => { const x = clamp01((v - a) / (b - a)); return x * x * (3 - 2 * x); };
const ease = x => 1 - Math.pow(1 - clamp01(x), 3);
// progreso de un elemento por la pantalla: 0 cuando asoma abajo, 1 cuando sale arriba
const prog = r => clamp01((innerHeight - r.top) / (innerHeight + r.height));
// generador pseudoaleatorio estable (la escena es la misma en cada visita)
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

function shared() {
/* ---------- lienzo compartido: un solo contexto WebGL para las escenas en hueco ---------- */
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

function baseScene(fov) {
  const scene = new THREE.Scene(); scene.environment = env;
  const cam = new THREE.PerspectiveCamera(fov, 1, 0.1, 100);
  scene.add(new THREE.HemisphereLight(C.LIGHT, VI, 0.9));
  const key = new THREE.DirectionalLight(C.WARM, 1.6); key.position.set(4, 8, 6); scene.add(key);
  return { scene, cam };
}
const scenes = [];

/* ===== CALCULADORA — un bloque por cada jornada perdida ===== */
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

/* ===== CONTACTO — el despacho se enciende =====
   La fachada de un despacho (escalinata y pórtico, con las columnas del logo y del hero).
   Al llegar a la sección, los bordes dorados de los escalones se iluminan de abajo arriba,
   se enciende el interior y unas pocas consultas suben la escalera y entran por la puerta. */
function despacho() {
  const canvas = document.getElementById('contact3d'), section = document.getElementById('contacto');
  if (!canvas || !section) return;
  let r;
  try { r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { canvas.remove(); return; }
  r.setPixelRatio(Math.min(devicePixelRatio, narrow() ? 1.5 : 1.75)); r.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(VP, 0.032);
  const cam = new THREE.PerspectiveCamera(40, 1, 0.1, 140);

  const stone = new THREE.MeshStandardMaterial({ color: C.STONE, roughness: 0.55, metalness: 0.2, flatShading: true });
  const wallM = new THREE.MeshStandardMaterial({ color: C.WALL, roughness: 0.75, metalness: 0.1, flatShading: true });
  const trim = new THREE.MeshStandardMaterial({ color: GOLD, roughness: 0.32, metalness: 0.85 });
  const add = (geo, mat, x, y, z, parent = scene) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };

  // suelo con la retícula dorada de las otras escenas
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshStandardMaterial({ color: C.FLOOR, roughness: 0.85, metalness: 0.1 }));
  floor.rotation.x = -Math.PI / 2; floor.position.z = 10; scene.add(floor);
  const grid = new THREE.GridHelper(80, 56, GOLD, GOLD); grid.material.transparent = true; grid.material.opacity = 0.08; grid.position.set(0, 0.01, 10); scene.add(grid);

  // escalinata: cada escalón con su arista dorada, que se enciende al llegar
  const STEPS = 6, RISE = 0.3, RUN = 0.85, FRONT = 4.6;
  const edges = [];
  for (let i = 0; i < STEPS; i++) {
    const wdt = 21 - i * 0.5, z = FRONT - i * RUN, y = i * RISE + RISE / 2;
    add(new THREE.BoxGeometry(wdt, RISE, 1.2 + (STEPS - 1 - i) * RUN), stone, 0, y, z - (STEPS - 1 - i) * RUN / 2 - 0.6 + 0.6);
    const em = new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 1 });
    add(new THREE.BoxGeometry(wdt, 0.035, 0.035), em, 0, (i + 1) * RISE + 0.01, z + 0.6);
    edges.push(em);
  }
  const TOP = STEPS * RISE, PZ = FRONT - (STEPS - 1) * RUN - 0.2;   // nivel y frente del pórtico
  add(new THREE.BoxGeometry(19, 0.2, 7.5), stone, 0, TOP + 0.1, PZ - 3.6);

  // columnas (mismo perfil que en el hero)
  const shaftG = new THREE.CylinderGeometry(0.34, 0.39, 5.6, 22, 1), baseG = new THREE.BoxGeometry(1.05, 0.24, 1.05);
  const torusG = new THREE.CylinderGeometry(0.5, 0.52, 0.18, 28), capG = new THREE.CylinderGeometry(0.47, 0.36, 0.3, 28);
  const abacusG = new THREE.BoxGeometry(1.1, 0.2, 1.1), ringG = new THREE.TorusGeometry(0.4, 0.025, 8, 40);
  const COLS = [-7.5, -4.5, -1.5, 1.5, 4.5, 7.5], CZ = PZ - 0.9, B = TOP + 0.2;
  for (const x of COLS) {
    add(baseG, stone, x, B + 0.12, CZ); add(torusG, stone, x, B + 0.33, CZ); add(shaftG, stone, x, B + 3.22, CZ);
    const ring = add(ringG, trim, x, B + 5.95, CZ); ring.rotation.x = Math.PI / 2;
    add(capG, stone, x, B + 6.12, CZ); add(abacusG, trim, x, B + 6.36, CZ);
  }
  // entablamento y frontón con perfil dorado
  const EY = B + 6.46;
  add(new THREE.BoxGeometry(17.6, 0.62, 1.5), stone, 0, EY + 0.31, CZ);
  add(new THREE.BoxGeometry(17.8, 0.05, 1.56), trim, 0, EY + 0.02, CZ);
  add(new THREE.BoxGeometry(18.2, 0.32, 1.7), stone, 0, EY + 0.78, CZ);
  const PW = 9.1, PH = 2.5, tri = new THREE.Shape(); tri.moveTo(-PW, 0); tri.lineTo(PW, 0); tri.lineTo(0, PH); tri.closePath();
  const ped = new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: 1.3, bevelEnabled: false }), stone);
  ped.position.set(0, EY + 0.94, CZ - 0.65); scene.add(ped);
  const rake = Math.hypot(PW, PH), ang = Math.atan2(PH, PW);
  [-1, 1].forEach(sd => { const m = add(new THREE.BoxGeometry(rake, 0.06, 0.06), trim, sd * PW / 2, EY + 0.94 + PH / 2, CZ + 0.68); m.rotation.z = -sd * ang; });
  add(new THREE.BoxGeometry(PW * 2, 0.06, 0.06), trim, 0, EY + 0.95, CZ + 0.68);

  // fachada interior: puerta y ventanas que se encienden
  const WZ = CZ - 3.2;
  add(new THREE.BoxGeometry(17, 6.6, 0.5), wallM, 0, B + 3.3, WZ);
  const lit = (w, h, x, y) => {
    const mat = new THREE.MeshBasicMaterial({ color: GOLD_C, transparent: true, opacity: 0 });
    add(new THREE.PlaneGeometry(w, h), mat, x, y, WZ + 0.26);
    const fr = new THREE.Group(); scene.add(fr);
    [[-w / 2, 0, 0.07, h], [w / 2, 0, 0.07, h], [0, h / 2, w + 0.07, 0.07]].forEach(([dx, dy, fw, fh]) => add(new THREE.BoxGeometry(fw, fh, 0.08), trim, x + dx, y + dy, WZ + 0.3, fr));
    return mat;
  };
  const door = lit(2.4, 4.2, 0, B + 2.1);
  const wins = [-6, -3, 3, 6].map(x => lit(1.3, 2.4, x, B + 2.9));
  const winOrder = [1, 2, 0, 3];   // se encienden de dentro afuera

  // luces: noche suave y el interior que se enciende
  scene.add(new THREE.AmbientLight(GOLD_C, 0.4));
  const moon = new THREE.DirectionalLight(GOLD_C, 1.0); moon.position.set(-6, 9, 10); scene.add(moon);
  const inner = new THREE.PointLight(GOLD_C, 0, 26, 1.3); inner.position.set(0, B + 2.4, WZ + 1.6); scene.add(inner);
  const stepGlow = new THREE.PointLight(GOLD, 0, 14, 1.6); stepGlow.position.set(0, 1.2, FRONT + 1.5); scene.add(stepGlow);

  // consultas que suben la escalera y entran (pocas y lentas: acompañan, no distraen)
  const DOOR = new THREE.Vector3(0, B + 1.6, WZ + 0.4);
  const K = narrow() ? 4 : 6, TRAIL = 30;
  const comets = [];
  const headG = new THREE.BufferGeometry(), headP = new Float32Array(K * 3);
  headG.setAttribute('position', new THREE.BufferAttribute(headP, 3));
  scene.add(new THREE.Points(headG, new THREE.PointsMaterial({ color: GOLD_C, size: 0.16, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
  const trailG = new THREE.BufferGeometry(), trailP = new Float32Array(K * TRAIL * 3), trailC = new Float32Array(K * TRAIL * 3);
  trailG.setAttribute('position', new THREE.BufferAttribute(trailP, 3)); trailG.setAttribute('color', new THREE.BufferAttribute(trailC, 3));
  scene.add(new THREE.Points(trailG, new THREE.PointsMaterial({ size: 0.07, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
  const cGold = new THREE.Color(GOLD_C);
  for (let k = 0; k < K; k++) {
    const sx = (k % 2 ? 1 : -1) * (4 + rnd() * 9), sz = 13 + rnd() * 6;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx, 0.5 + rnd() * 0.6, sz),
      new THREE.Vector3(sx * 0.45, 0.8 + rnd() * 0.5, FRONT + 3.2),
      new THREE.Vector3(sx * 0.12, TOP + 0.9, PZ + 0.4),
      DOOR.clone()
    ]);
    comets.push({ curve, ph: k / K + rnd() * 0.08, dur: 6.5 + rnd() * 2.5 });
  }
  let pulse = 0;

  // motas doradas
  const P = narrow() ? 180 : 380, pa = new Float32Array(P * 3), sp = new Float32Array(P);
  for (let i = 0; i < P; i++) { pa[i * 3] = (Math.random() - 0.5) * 26; pa[i * 3 + 1] = Math.random() * 9; pa[i * 3 + 2] = 14 - Math.random() * 20; sp[i] = 0.06 + Math.random() * 0.18; }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pa, 3));
  scene.add(new THREE.Points(pg, new THREE.PointsMaterial({ color: GOLD_C, size: 0.05, transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending })));

  let w = 0, h = 0;
  const rs = () => { w = section.clientWidth; h = section.clientHeight; r.setSize(w, h, false); cam.aspect = w / Math.max(h, 1); cam.updateProjectionMatrix(); };
  new ResizeObserver(rs).observe(section); rs();

  const tmp = new THREE.Vector3();
  let run = false, last = performance.now(), t = 0;
  function frame(now) {
    const dt = Math.max(0, Math.min((now - last) / 1000, 0.05)); last = now; if (!reduced) t += dt;
    const rect = section.getBoundingClientRect();
    const p = reduced ? 1 : clamp01((innerHeight - rect.top) / (innerHeight * 0.9));   // entra la sección → se enciende
    const on = smooth(0.1, 0.9, p);

    // escalones de abajo arriba, luego la puerta y las ventanas
    edges.forEach((m, i) => { const k = smooth(i / (STEPS + 3), (i + 1.6) / (STEPS + 3), on); m.color.setHex(GOLD).multiplyScalar(0.3 + k * 1.1); });
    const doorOn = smooth(0.55, 0.85, on);
    pulse *= Math.pow(0.04, dt);
    door.opacity = doorOn * (0.75 + pulse * 0.2) * (w > 960 ? 1 : 0.45);   // en una columna queda tras el texto: más tenue
    winOrder.forEach((wi, j) => { wins[wi].opacity = smooth(0.65 + j * 0.07, 0.8 + j * 0.07, on) * (w > 960 ? 0.6 : 0.3); });
    inner.intensity = doorOn * (34 + pulse * 18) + (reduced ? 0 : Math.sin(t * 0.8) * 2 * doorOn);
    stepGlow.intensity = on * 10;

    // consultas: aparecen cuando la puerta ya está abierta
    for (let k = 0; k < K; k++) {
      const c = comets[k];
      const u = reduced ? (0.25 + k * 0.11) % 1 : ((t / c.dur) + c.ph) % 1;
      const vis = doorOn * Math.min(1, u * 6) * (u > 0.94 ? (1 - u) / 0.06 : 1);
      c.curve.getPointAt(u, tmp);
      headP[k * 3] = tmp.x; headP[k * 3 + 1] = tmp.y - (vis < 0.02 ? 100 : 0); headP[k * 3 + 2] = tmp.z;
      for (let j = 0; j < TRAIL; j++) {
        const uu = Math.max(0, u - j * 0.0035); c.curve.getPointAt(uu, tmp);
        const o = (k * TRAIL + j) * 3, f = vis * (1 - j / TRAIL) * 0.8;
        trailP[o] = tmp.x; trailP[o + 1] = tmp.y; trailP[o + 2] = tmp.z;
        trailC[o] = cGold.r * f; trailC[o + 1] = cGold.g * f; trailC[o + 2] = cGold.b * f;
      }
      if (!reduced && u > 0.985 && !c.hit) { c.hit = true; pulse = 1; }
      if (u < 0.5) c.hit = false;
    }
    headG.attributes.position.needsUpdate = true; trailG.attributes.position.needsUpdate = true; trailG.attributes.color.needsUpdate = true;

    // cámara: se acerca un poco al encenderse. En ancho, la puerta queda entre el texto y el formulario;
    // en una columna, la fachada entera se ve pequeña arriba, junto al titular, y la escalera asoma sobre el formulario
    const wide = w > 960, sway = reduced ? 0 : Math.sin(t * 0.15) * 0.25;
    if (wide) {
      scene.fog.density = 0.032;
      cam.position.set(1.4 + sway, 2.2 + on * 0.8, 25 - on * 3);
      cam.lookAt(1.4, B + 3.1, CZ);
    } else {
      scene.fog.density = 0.011;
      const d = (h * 0.5 / 26) / Math.tan(THREE.MathUtils.degToRad(20));   // unos 26 px por unidad
      cam.position.set(sway, 2.6, CZ + d + 2 - on * 2);
      cam.lookAt(0, 7 + 180 / 26 - h * 0.5 / 26, CZ);
    }

    if (!reduced) { for (let i = 0; i < P; i++) { let y = pa[i * 3 + 1] + sp[i] * dt; if (y > 9) y = 0; pa[i * 3 + 1] = y; } pg.attributes.position.needsUpdate = true; }
    r.render(scene, cam);
    if (run && !reduced) requestAnimationFrame(frame);
  }
  new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting && !run) { run = !reduced; last = performance.now(); requestAnimationFrame(frame); canvas.classList.add('on'); }
    else if (!e.isIntersecting) run = false;
  }), { rootMargin: '100px' }).observe(section);
  if (reduced) addEventListener('scroll', () => requestAnimationFrame(frame), { passive: true });
}
whenNear(document.getElementById('contacto'), despacho);
}
