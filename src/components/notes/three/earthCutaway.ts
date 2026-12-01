import * as THREE from "three";
import anime from "animejs";

/* Geography: the Earth with a wedge cut away to show crust, mantle, outer core and inner core.
   Drag (or arrow keys) to turn it; the layer buttons fade the outer layers and explain the one picked. */

type Stop = [number, number, number, number];
function noise2(seed: number) {
  const p = new Uint8Array(512);
  const a: number[] = [];
  for (let i = 0; i < 256; i++) a[i] = i;
  let s = seed;
  for (let i = 255; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  for (let i = 0; i < 512; i++) p[i] = a[i & 255];
  const g = (h: number, x: number, y: number) => ((h & 1) ? x : -x) + ((h & 2) ? y : -y);
  const f = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
  return (x: number, y: number) => {
    const X = Math.floor(x) & 255, Y = Math.floor(y) & 255;
    x -= Math.floor(x); y -= Math.floor(y);
    const u = f(x), v = f(y);
    const aa = p[p[X] + Y], ab = p[p[X] + Y + 1], ba = p[p[X + 1] + Y], bb = p[p[X + 1] + Y + 1];
    const l1 = g(aa, x, y) + (g(ba, x - 1, y) - g(aa, x, y)) * u, l2 = g(ab, x, y - 1) + (g(bb, x - 1, y - 1) - g(ab, x, y - 1)) * u;
    return l1 + (l2 - l1) * v;
  };
}
function faceTex(stops: Stop[], seed: number, scale: number, amp: number, swirl: number) {
  const N = 384, c = document.createElement("canvas");
  c.width = c.height = N;
  const x = c.getContext("2d")!;
  const img = x.createImageData(N, N);
  const n = noise2(seed);
  const col = (t: number) => {
    t = Math.max(0, Math.min(1, t));
    for (let i = 1; i < stops.length; i++) if (t <= stops[i][0]) {
      const a = stops[i - 1], b = stops[i], k = (t - a[0]) / (b[0] - a[0]);
      return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k];
    }
    const l = stops[stops.length - 1];
    return [l[1], l[2], l[3]];
  };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const u = (i / N) * 2 - 1, v = (j / N) * 2 - 1, r = Math.sqrt(u * u + v * v), ang = Math.atan2(v, u);
    let fx = u * scale, fy = v * scale;
    if (swirl) { fx += Math.sin(ang * 3 + r * 6) * swirl; fy += Math.cos(ang * 2 - r * 5) * swirl; }
    let h = 0, a = 1, fr = 1;
    for (let o = 0; o < 5; o++) { h += n(fx * fr, fy * fr) * a; a *= 0.5; fr *= 2; }
    const c3 = col(r + h * amp), k = (j * N + i) * 4;
    img.data[k] = c3[0]; img.data[k + 1] = c3[1]; img.data[k + 2] = c3[2]; img.data[k + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export function mountEarthCutaway(box: HTMLElement, texBase: string, reduce: boolean): () => void {
  const cv = box.querySelector("canvas")!;
  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: false });
  box.closest(".n-vis")?.classList.add("n-e3on");
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x05030f);
  const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
  cam.position.set(0, 0.55, 7.6);
  cam.lookAt(0, 0, 0);

  scene.add(new THREE.HemisphereLight(0x8fb4ff, 0x1a0d05, 0.35));
  const sun = new THREE.DirectionalLight(0xfff4e0, 2.6);
  sun.position.set(5, 2.5, 4);
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0x6f8cff, 0.6);
  rim.position.set(-6, -1, -4);
  scene.add(rim);

  const sp: number[] = [];
  for (let i = 0; i < 1400; i++) { const u = Math.random() * 2 - 1, t = Math.random() * Math.PI * 2, r = 60 + Math.random() * 30, s = Math.sqrt(1 - u * u); sp.push(r * s * Math.cos(t), r * u, r * s * Math.sin(t)); }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute("position", new THREE.Float32BufferAttribute(sp, 3));
  scene.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.18, sizeAttenuation: true, transparent: true, opacity: 0.8 })));

  const R = 2;
  const LAYERS = [
    { key: "crust", r: R, info: "Crust: 5 to 70 km thick. Thin under the oceans (basalt), thick under continents (granite). The Moho boundary separates it from the mantle.", tex: () => faceTex([[0, 70, 62, 55], [0.9, 96, 82, 66], [0.97, 128, 110, 86], [1, 74, 66, 58]], 7, 9, 0.08, 0), glow: 0.05 },
    { key: "mantle", r: R * 0.955, info: "Mantle: down to about 2,900 km. Holds most of the Earth’s volume. Hot rock creeps in slow convection currents; the asthenosphere in its upper part is partly molten and lets plates move.", tex: () => faceTex([[0, 255, 190, 90], [0.55, 232, 96, 28], [0.75, 176, 52, 18], [0.92, 110, 30, 14], [1, 80, 24, 12]], 11, 3.2, 0.22, 0.35), glow: 0.55 },
    { key: "outer", r: ((6371 - 2900) / 6371) * R, info: "Outer core: 2,900 to 5,150 km. Liquid iron and nickel. Its flow makes the Earth’s magnetic field. The Gutenberg boundary sits at its top; S-waves cannot cross it.", tex: () => faceTex([[0, 255, 250, 210], [0.45, 255, 214, 90], [0.7, 255, 160, 40], [1, 230, 110, 20]], 23, 4, 0.25, 0.6), glow: 1.1 },
    { key: "inner", r: ((6371 - 5150) / 6371) * R, info: "Inner core: 5,150 to 6,371 km. Solid iron and nickel despite about 5,000°C heat, because the pressure is so high. The Lehmann boundary separates it from the outer core.", tex: () => faceTex([[0, 255, 255, 245], [0.5, 255, 246, 200], [0.85, 255, 220, 130], [1, 250, 190, 90]], 31, 5, 0.12, 0), glow: 1.6 },
  ] as const;
  const earth = new THREE.Group();
  earth.rotation.z = (23.5 * Math.PI) / 180;
  scene.add(earth);
  const spin = new THREE.Group();
  earth.add(spin);
  const PH = Math.PI / 2, PL = Math.PI * 2 - PH;
  const wedge = (r: number, seg?: number) => {
    const g = new THREE.SphereGeometry(r, seg || 96, seg ? Math.round(seg * 0.75) : 72, PH, PL);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, (PH + uv.getX(i) * PL) / (Math.PI * 2));
    uv.needsUpdate = true;
    return g;
  };

  let draw = () => {};
  const tl = new THREE.TextureLoader();
  const day = tl.load(`${texBase}/earth-day.webp`, () => draw());
  day.colorSpace = THREE.SRGBColorSpace;
  day.anisotropy = 8;
  const bump = tl.load(`${texBase}/earth-bump.webp`, () => draw());
  const rough = tl.load(`${texBase}/earth-rough.webp`, () => draw());
  const surfMat = new THREE.MeshStandardMaterial({ map: day, bumpMap: bump, bumpScale: 6, roughnessMap: rough, roughness: 1, metalness: 0 });
  spin.add(new THREE.Mesh(wedge(R), surfMat));

  const atmo = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide,
    uniforms: { c: { value: new THREE.Color(0x5aa9ff) } },
    vertexShader: "varying vec3 vN;varying vec3 vP;void main(){vN=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);vP=p.xyz;gl_Position=projectionMatrix*p;}",
    fragmentShader: "uniform vec3 c;varying vec3 vN;varying vec3 vP;void main(){float f=pow(1.-abs(dot(normalize(-vP),vN)),2.2);gl_FragColor=vec4(c,1.)*f*1.25;}",
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(R * 1.07, 64, 48), atmo));

  const mats: Record<string, THREE.MeshStandardMaterial> = {};
  const faceMats: Record<string, THREE.MeshStandardMaterial> = {};
  LAYERS.forEach((L, i) => {
    const t = L.tex();
    const fm = new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: L.glow, roughness: i > 1 ? 0.35 : 0.9, metalness: i > 1 ? 0.4 : 0, side: THREE.DoubleSide });
    faceMats[L.key] = fm;
    if (i > 0) {
      const sm = new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: L.glow * 0.6, roughness: 0.6 });
      mats[L.key] = sm;
      spin.add(new THREE.Mesh(wedge(L.r, 64), sm));
    } else mats[L.key] = surfMat;
    const ir = i < LAYERS.length - 1 ? LAYERS[i + 1].r : 0;
    const face = ir ? new THREE.RingGeometry(ir, L.r, 96, 1, -Math.PI / 2, Math.PI) : new THREE.CircleGeometry(L.r, 96, -Math.PI / 2, Math.PI);
    const pos = face.attributes.position, uv = face.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, pos.getX(k) / (2 * L.r) + 0.5, pos.getY(k) / (2 * L.r) + 0.5);
    uv.needsUpdate = true;
    const f1 = new THREE.Mesh(face, fm);
    f1.rotation.y = -Math.PI / 2;
    spin.add(f1);
    const f2 = new THREE.Mesh(face, fm);
    f2.rotation.y = Math.PI;
    spin.add(f2);
  });

  let rotY = Math.PI / 4, rotX = 0.16, touched = false, visible = true, hl: string | null = null, raf = 0;
  let drag: { x: number; y: number; ry: number; rx: number } | null = null;
  const t0 = performance.now();
  draw = () => { spin.rotation.y = rotY; earth.rotation.x = rotX; renderer.render(scene, cam); };
  const resize = () => {
    const w = box.clientWidth, h = Math.max(280, Math.min(440, w * 0.82));
    cv.style.height = `${h}px`;
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    draw();
  };
  const down = (e: PointerEvent) => { drag = { x: e.clientX, y: e.clientY, ry: rotY, rx: rotX }; cv.setPointerCapture(e.pointerId); touched = true; };
  const move = (e: PointerEvent) => { if (!drag) return; rotY = drag.ry + (e.clientX - drag.x) * 0.01; rotX = Math.max(-0.8, Math.min(0.8, drag.rx + (e.clientY - drag.y) * 0.006)); if (reduce) draw(); };
  const up = () => { drag = null; };
  const key = (e: KeyboardEvent) => { if (e.key === "ArrowLeft") { rotY -= 0.2; touched = true; draw(); } if (e.key === "ArrowRight") { rotY += 0.2; touched = true; draw(); } };
  cv.addEventListener("pointerdown", down);
  cv.addEventListener("pointermove", move);
  cv.addEventListener("pointerup", up);
  cv.addEventListener("pointercancel", up);
  cv.addEventListener("keydown", key);

  const info = box.querySelector(".n-e3info");
  const idx = (k: string) => LAYERS.findIndex((x) => x.key === k);
  const buttons = [...box.querySelectorAll<HTMLButtonElement>("[data-layer]")];
  const pick = (b: HTMLButtonElement) => {
    const k = b.dataset.layer!;
    hl = hl === k ? null : k;
    buttons.forEach((x) => x.setAttribute("aria-pressed", x.dataset.layer === hl ? "true" : "false"));
    LAYERS.forEach((L) => {
      const fade = !!hl && idx(L.key) < idx(hl);
      [mats[L.key], faceMats[L.key]].forEach((m) => { m.transparent = fade; m.opacity = fade ? 0.12 : 1; m.depthWrite = !fade; m.needsUpdate = true; });
      faceMats[L.key].emissiveIntensity = L.glow * (L.key === hl ? 1.8 : 1);
    });
    const L = LAYERS.find((x) => x.key === hl);
    if (info) info.textContent = L ? L.info : "Tap a layer to read about it. Drag the globe to turn it.";
    if (!reduce && L) anime({ targets: spin.scale, x: [0.95, 1], y: [0.95, 1], z: [0.95, 1], duration: 700, easing: "easeOutElastic(1,.6)", update: draw });
    draw();
  };
  const handlers = buttons.map((b) => { const h = () => pick(b); b.addEventListener("click", h); return [b, h] as const; });

  const loop = () => {
    cancelAnimationFrame(raf);
    if (!visible) return;
    const t = (performance.now() - t0) / 1000;
    if (!drag && !touched) rotY = Math.PI / 4 + 0.55 * Math.sin(t / 1.6);
    if (!reduce) {
      const o = faceMats.outer.map!, m = faceMats.mantle.map!;
      o.center.set(0.5, 0.5); o.rotation = t * 0.05;
      m.center.set(0.5, 0.5); m.rotation = -t * 0.012;
    }
    draw();
    if (!reduce) raf = requestAnimationFrame(loop);
  };
  const io = new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) loop(); }, { threshold: 0 });
  io.observe(box);
  resize();
  addEventListener("resize", resize);
  if (!reduce) { spin.scale.set(0.2, 0.2, 0.2); anime({ targets: spin.scale, x: 1, y: 1, z: 1, duration: 1600, easing: "easeOutElastic(1,.7)" }); }
  loop();

  return () => {
    cancelAnimationFrame(raf);
    io.disconnect();
    removeEventListener("resize", resize);
    cv.removeEventListener("pointerdown", down);
    cv.removeEventListener("pointermove", move);
    cv.removeEventListener("pointerup", up);
    cv.removeEventListener("pointercancel", up);
    cv.removeEventListener("keydown", key);
    handlers.forEach(([b, h]) => b.removeEventListener("click", h));
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => x.dispose());
    });
    renderer.dispose();
    box.closest(".n-vis")?.classList.remove("n-e3on");
  };
}
