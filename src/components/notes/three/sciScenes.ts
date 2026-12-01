import * as THREE from "three";

/* Science notes: a B-form DNA helix in the hero (codon 6 of HBB ringed, the sickle cell letter)
   and an Earth with satellites on real orbit tilts. Both turn with a finger or mouse.
   Light intensities are the old (pre-r155) values times π, so the scenes look as first designed. */
const PI = Math.PI;
type Tick = (dt: number, drag: boolean) => void;

function scene3d(host: HTMLElement, reduce: () => boolean, build: (scene: THREE.Scene, cam: THREE.PerspectiveCamera, root: THREE.Group) => Tick) {
  const w = host.clientWidth || 300, h = host.clientHeight || 300;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(w, h);
  host.prepend(renderer.domElement);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, w / h, 0.1, 200);
  const root = new THREE.Group();
  scene.add(root);
  const tick = build(scene, cam, root);
  let drag = false, px = 0, py = 0, visible = false, raf = 0, stopped = false;
  const el = renderer.domElement;
  const down = (e: PointerEvent) => { drag = true; px = e.clientX; py = e.clientY; el.setPointerCapture(e.pointerId); el.style.cursor = "grabbing"; };
  const move = (e: PointerEvent) => {
    if (!drag) return;
    root.rotation.y += (e.clientX - px) * 0.01;
    root.rotation.x = Math.max(-1, Math.min(1, root.rotation.x + (e.clientY - py) * 0.01));
    px = e.clientX; py = e.clientY;
    if (reduce()) renderer.render(scene, cam);
  };
  const up = () => { drag = false; el.style.cursor = "grab"; };
  el.addEventListener("pointerdown", down);
  el.addEventListener("pointermove", move);
  el.addEventListener("pointerup", up);
  const ro = new ResizeObserver(() => { const W = host.clientWidth, H = host.clientHeight; if (!W || !H) return; renderer.setSize(W, H); cam.aspect = W / H; cam.updateProjectionMatrix(); renderer.render(scene, cam); });
  ro.observe(host);
  const io = new IntersectionObserver((es) => { visible = es[0].isIntersecting; });
  io.observe(host);
  const clock = new THREE.Clock();
  const loop = () => {
    if (stopped) return;
    raf = requestAnimationFrame(loop);
    const dt = clock.getDelta();
    if (!visible) return;
    if (!reduce()) tick(dt, drag);
    renderer.render(scene, cam);
  };
  loop();
  renderer.render(scene, cam);
  return {
    canvas: el,
    dispose() {
      stopped = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => { (x as THREE.MeshStandardMaterial).map?.dispose(); x.dispose(); });
      });
      renderer.dispose();
      el.remove();
    },
  };
}

/* seamless 3D value noise for the procedural planet */
const P = new Uint8Array(512);
{
  const p = [...Array(256).keys()];
  let s = 1337;
  for (let i = 255; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [p[i], p[j]] = [p[j], p[i]]; }
  for (let i = 0; i < 512; i++) P[i] = p[i & 255];
}
const fade = (t: number) => t * t * (3 - 2 * t), lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const hsh = (x: number, y: number, z: number) => P[P[P[x & 255] + (y & 255)] + (z & 255)] / 255;
function vn(x: number, y: number, z: number) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = fade(x - X), v = fade(y - Y), w = fade(z - Z);
  return lerp(lerp(lerp(hsh(X, Y, Z), hsh(X + 1, Y, Z), u), lerp(hsh(X, Y + 1, Z), hsh(X + 1, Y + 1, Z), u), v), lerp(lerp(hsh(X, Y, Z + 1), hsh(X + 1, Y, Z + 1), u), lerp(hsh(X, Y + 1, Z + 1), hsh(X + 1, Y + 1, Z + 1), u), v), w);
}
const fbm = (x: number, y: number, z: number, o: number) => { let a = 0, f = 1, m = 0.5, t = 0; for (let i = 0; i < o; i++) { a += vn(x * f, y * f, z * f) * m; t += m; f *= 2.03; m *= 0.5; } return a / t; };
function planetMaps(W: number, H: number) {
  const mk = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return c; };
  const day = mk(), spec = mk(), night = mk(), cloud = mk();
  const d = day.getContext("2d")!.createImageData(W, H), s = spec.getContext("2d")!.createImageData(W, H), n = night.getContext("2d")!.createImageData(W, H), c = cloud.getContext("2d")!.createImageData(W, H);
  for (let y = 0; y < H; y++) {
    const lat = (0.5 - y / H) * PI, cl = Math.cos(lat), sl = Math.sin(lat), alat = Math.abs((lat * 180) / PI);
    for (let x = 0; x < W; x++) {
      const lon = (x / W) * PI * 2, px = cl * Math.cos(lon), pz = cl * Math.sin(lon), i = (y * W + x) * 4;
      const e = fbm(px * 1.6 + 5, sl * 1.6 + 5, pz * 1.6 + 5, 6) + 0.06 * fbm(px * 9, sl * 9, pz * 9, 3);
      const land = e > 0.53, ice = alat > 72 - 8 * fbm(px * 4, sl * 4, pz * 4, 3);
      let r: number, g: number, b: number;
      if (ice) { r = g = b = 236; }
      else if (land) {
        const h = (e - 0.53) / 0.25, dry = Math.max(0, 1 - Math.abs(alat - 24) / 14) * 0.9 + 0.25 * fbm(px * 5 + 9, sl * 5, pz * 5, 3), tun = Math.max(0, (alat - 55) / 15);
        r = lerp(52, 176, dry); g = lerp(96, 150, dry); b = lerp(42, 98, dry);
        r = lerp(r, 120, tun); g = lerp(g, 118, tun); b = lerp(b, 96, tun);
        if (h > 0.45) { const k = Math.min(1, (h - 0.45) * 2.2); r = lerp(r, 128, k); g = lerp(g, 112, k); b = lerp(b, 92, k); }
        if (h > 0.8) { r = g = b = 220; }
        const city = fbm(px * 40, sl * 40, pz * 40, 2);
        const lit = city > 0.62 && alat < 60 ? Math.min(1, (city - 0.62) * 6) : 0;
        n.data[i] = 255 * lit; n.data[i + 1] = 200 * lit; n.data[i + 2] = 110 * lit;
      } else {
        const dep = Math.min(1, (0.53 - e) / 0.12);
        r = lerp(32, 8, dep); g = lerp(102, 34, dep); b = lerp(160, 86, dep);
        s.data[i] = s.data[i + 1] = s.data[i + 2] = 210;
      }
      d.data[i] = r; d.data[i + 1] = g; d.data[i + 2] = b; d.data[i + 3] = 255; s.data[i + 3] = 255; n.data[i + 3] = 255;
      const cf = fbm(px * 3 + 17, sl * 6 + 3, pz * 3 + 11, 6), band = 0.75 + 0.25 * Math.cos(lat * 6);
      const ca = Math.max(0, Math.min(1, (cf * band - 0.45) * 3.2));
      c.data[i] = c.data[i + 1] = c.data[i + 2] = 255; c.data[i + 3] = 255 * ca;
    }
  }
  day.getContext("2d")!.putImageData(d, 0, 0); spec.getContext("2d")!.putImageData(s, 0, 0); night.getContext("2d")!.putImageData(n, 0, 0); cloud.getContext("2d")!.putImageData(c, 0, 0);
  return { day, spec, night, cloud };
}
const tex = (c: HTMLCanvasElement, linear?: boolean) => { const t = new THREE.CanvasTexture(c); t.anisotropy = 4; if (!linear) t.colorSpace = THREE.SRGBColorSpace; return t; };
const atmosphere = (r: number, color: number) => new THREE.Mesh(new THREE.SphereGeometry(r, 48, 48), new THREE.ShaderMaterial({
  transparent: true, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false,
  uniforms: { c: { value: new THREE.Color(color) } },
  vertexShader: "varying vec3 vN;void main(){vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
  fragmentShader: "uniform vec3 c;varying vec3 vN;void main(){float i=pow(0.72-dot(vN,vec3(0,0,1.0)),3.0);gl_FragColor=vec4(c,1.0)*i;}",
}));
function stars(scene: THREE.Scene, n: number, r: number) {
  const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const u = Math.random() * 2 - 1, t = Math.random() * PI * 2, s = Math.sqrt(1 - u * u); p.set([r * s * Math.cos(t), r * u, r * s * Math.sin(t)], i * 3); }
  g.setAttribute("position", new THREE.BufferAttribute(p, 3));
  scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.06, sizeAttenuation: true, transparent: true, opacity: 0.85 })));
}
function satellite() {
  const g = new THREE.Group();
  const foil = new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 0.9, roughness: 0.35 });
  const panel = new THREE.MeshStandardMaterial({ color: 0x1a2a6c, metalness: 0.3, roughness: 0.4, emissive: 0x0a1440, emissiveIntensity: 0.4 });
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.16), foil));
  [-1, 1].forEach((sd) => {
    const pn = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.005, 0.1), panel); pn.position.x = sd * 0.24; g.add(pn);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.08), foil); arm.rotation.z = PI / 2; arm.position.x = sd * 0.07; g.add(arm);
  });
  const dish = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.03, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0xdddddd, side: THREE.DoubleSide }));
  dish.position.z = 0.1; dish.rotation.x = PI / 2; g.add(dish);
  return g;
}

export function mountHelix(host: HTMLElement, reduce: () => boolean) {
  const s = scene3d(host, reduce, (scene, cam, root) => {
    cam.position.set(0, 0, 18);
    scene.add(new THREE.HemisphereLight(0xcfd8ff, 0x20103a, 0.65 * PI));
    const k = new THREE.DirectionalLight(0xffffff, 1.1 * PI); k.position.set(5, 8, 10); scene.add(k);
    const rim = new THREE.DirectionalLight(0xff9b3d, 0.5 * PI); rim.position.set(-8, -2, -6); scene.add(rim);
    const N = 24, rise = 0.34 * 1.25, R = 2.1, tw = (PI * 2) / 10.5, groove = PI * 0.78;
    const bb = new THREE.MeshStandardMaterial({ color: 0xdcd3f7, metalness: 0.15, roughness: 0.35 });
    const ph = new THREE.MeshStandardMaterial({ color: 0xff9b3d, metalness: 0.2, roughness: 0.4 });
    const base: Record<string, number> = { A: 0xe5484d, T: 0xf5d547, G: 0x3bb273, C: 0x4f7bff };
    const seq = "GTGCACCTGACTCCTGAGGAGAAG".split(""); // start of the HBB coding strand; codon 6 = GAG
    const comp: Record<string, string> = { A: "T", T: "A", G: "C", C: "G" };
    const pA: THREE.Vector3[] = [], pB: THREE.Vector3[] = [];
    for (let i = 0; i < N; i++) { const a = i * tw, y = (i - N / 2) * rise; pA.push(new THREE.Vector3(Math.cos(a) * R, y, Math.sin(a) * R)); pB.push(new THREE.Vector3(Math.cos(a + groove) * R, y, Math.sin(a + groove) * R)); }
    [pA, pB].forEach((pts) => {
      root.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), N * 8, 0.16, 12, false), bb));
      pts.forEach((p) => { const sp = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 16), ph); sp.position.copy(p); root.add(sp); });
    });
    const mutIdx = 16; // the A of GAG at codon 6 -> T in sickle cell (GTG)
    for (let i = 0; i < N; i++) {
      const b1 = seq[i] || "A", b2 = comp[b1];
      const mid = pA[i].clone().add(pB[i]).multiplyScalar(0.5);
      ([[pA[i], b1], [pB[i], b2]] as [THREE.Vector3, string][]).forEach(([p, b]) => {
        const len = p.distanceTo(mid) - 0.12;
        const m = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, len, 12), new THREE.MeshStandardMaterial({ color: base[b], roughness: 0.5, emissive: i === mutIdx ? base[b] : 0x000000, emissiveIntensity: i === mutIdx ? 0.6 : 0 }));
        const dir = mid.clone().sub(p).normalize();
        m.position.copy(p.clone().add(dir.clone().multiplyScalar(len / 2 + 0.06)));
        m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        root.add(m);
      });
      if (i === mutIdx) { const ring = new THREE.Mesh(new THREE.TorusGeometry(R * 0.7, 0.03, 8, 48), new THREE.MeshBasicMaterial({ color: 0xff9b3d })); ring.position.y = mid.y; ring.rotation.x = PI / 2; root.add(ring); }
    }
    stars(scene, 500, 30);
    root.rotation.z = 0.32;
    return (dt, drag) => { if (!drag) root.rotation.y += dt * 0.35; };
  });
  s.canvas.setAttribute("role", "img");
  s.canvas.setAttribute("aria-label", "3D DNA double helix");
  return s.dispose;
}

export function mountOrbits(host: HTMLElement, reduce: () => boolean) {
  const s = scene3d(host, reduce, (scene, cam, root) => {
    host.style.background = "#04020C";
    cam.position.set(0, 2.4, 10.5);
    cam.lookAt(0, 0, 0);
    scene.add(new THREE.AmbientLight(0x334466, 0.25 * PI));
    const sun = new THREE.DirectionalLight(0xfff4e0, 1.15 * PI); sun.position.set(8, 2, 5); scene.add(sun);
    const m = planetMaps(720, 360);
    const earth = new THREE.Mesh(new THREE.SphereGeometry(1.6, 64, 64), new THREE.MeshPhongMaterial({ map: tex(m.day), specularMap: tex(m.spec, true), specular: new THREE.Color(0x223344), shininess: 28, emissiveMap: tex(m.night), emissive: new THREE.Color(0xffcc88), emissiveIntensity: 0.55 }));
    earth.rotation.z = (23.4 * PI) / 180;
    const clouds = new THREE.Mesh(new THREE.SphereGeometry(1.625, 64, 64), new THREE.MeshPhongMaterial({ map: tex(m.cloud), transparent: true, depthWrite: false, opacity: 0.75 }));
    earth.add(clouds);
    root.add(earth);
    root.add(atmosphere(1.78, 0x5fa8ff));
    stars(scene, 1800, 40);
    const deg = PI / 180;
    const orbs = ([[2.3, 51.6, "#FFB067", 1.5], [3.5, 55, "#B9A2FF", 0.5], [4.8, 0, "#E8E0FF", 0.17]] as [number, number, string, number][]).map(([r, inc, c, sp], k) => {
      const g = new THREE.Group(); g.rotation.x = inc * deg; g.rotation.y = k * 1.1; root.add(g);
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 128; i++) { const a = (i / 128) * PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r)); }
      g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: 0.45 })));
      const sats = [0, 1, 2].map((j) => { const sa = satellite(); sa.scale.setScalar(k === 2 ? 1.3 : 1); g.add(sa); return { s: sa, a: j * 2.1 }; });
      return { sats, r, sp };
    });
    return (dt, drag) => {
      earth.rotation.y += dt * 0.17;
      clouds.rotation.y += dt * 0.03;
      orbs.forEach((o) => o.sats.forEach((q) => { q.a += dt * o.sp; q.s.position.set(Math.cos(q.a) * o.r, 0, Math.sin(q.a) * o.r); q.s.lookAt(0, 0, 0); }));
      if (!drag) root.rotation.y += dt * 0.02;
    };
  });
  s.canvas.setAttribute("role", "img");
  s.canvas.setAttribute("aria-label", "3D model of satellite orbits around Earth. Drag to turn.");
  return s.dispose;
}
