import * as THREE from "three";
import anime from "animejs";

/* Realistic study-desk scene for the home hero: open book with a turning page,
   a stack of hardcovers, pencil and a cup of chai, lit by a warm desk lamp. */

const PI = Math.PI;
function texCanvas(w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!, w, h);
  return c;
}
function pageCanvas(left: boolean, seed: number) {
  return texCanvas(512, 704, (g, w, h) => {
    g.fillStyle = "#F4EAD5"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(120,90,50,${Math.random() * 0.035})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    const gut = g.createLinearGradient(left ? w : 0, 0, left ? w - 90 : 90, 0);
    gut.addColorStop(0, "rgba(80,55,25,.35)"); gut.addColorStop(1, "rgba(80,55,25,0)"); g.fillStyle = gut; g.fillRect(0, 0, w, h);
    let r = seed; const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
    const x0 = left ? 48 : 72, x1 = left ? w - 72 : w - 48;
    g.fillStyle = "#3A2A55"; g.font = "bold 30px Georgia,serif"; g.fillText(left ? "Indian Polity" : "Fundamental Rights", x0, 70);
    g.fillStyle = "#C27400"; g.fillRect(x0, 84, 90, 4);
    let y = 120;
    for (let i = 0; i < 22; i++) {
      if (!left && i === 8) {
        g.strokeStyle = "#6236E8"; g.lineWidth = 3; g.beginPath(); g.arc(x0 + 70, y + 60, 52, 0, PI * 2); g.stroke();
        g.fillStyle = "rgba(98,54,232,.25)"; g.beginPath(); g.moveTo(x0 + 70, y + 60); g.arc(x0 + 70, y + 60, 52, -PI / 2, PI * 0.4); g.fill();
        for (let k = 0; k < 4; k++) { g.fillStyle = "rgba(40,30,60,.55)"; g.fillRect(x0 + 150, y + 20 + k * 24, (x1 - x0 - 150) * (0.5 + rnd() * 0.5), 8); }
        y += 140; continue;
      }
      const len = (x1 - x0) * (i % 6 === 5 ? 0.55 : 0.82 + rnd() * 0.18);
      g.fillStyle = "rgba(40,30,60,.55)"; g.fillRect(x0, y, len, 8); y += 24; if (i % 6 === 5) y += 14;
    }
    g.fillStyle = "rgba(60,40,80,.6)"; g.font = "16px Georgia,serif"; g.fillText(String(left ? 42 : 43), left ? x0 : x1 - 20, h - 30);
  });
}
function spineCanvas(title: string, bg: string, fg: string) {
  return texCanvas(512, 128, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.08})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 1); }
    g.fillStyle = fg; g.fillRect(24, 18, w - 48, 3); g.fillRect(24, h - 21, w - 48, 3);
    g.font = "bold 46px Georgia,serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(title, w / 2, h / 2 + 2);
  });
}
function edgeCanvas() {
  return texCanvas(256, 64, (g, w, h) => {
    g.fillStyle = "#EFE3C8"; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) { g.fillStyle = `rgba(120,95,60,${0.08 + Math.random() * 0.12})`; g.fillRect(0, y, w, 1); }
  });
}

export function createDeskScene(cv: HTMLCanvasElement, { reducedMotion }: { reducedMotion: boolean }) {
  const rd = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: "low-power" });
  rd.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  rd.outputColorSpace = THREE.SRGBColorSpace;
  rd.toneMapping = THREE.ACESFilmicToneMapping;
  rd.toneMappingExposure = 0.9;
  rd.shadowMap.enabled = true;
  rd.shadowMap.type = THREE.PCFSoftShadowMap;

  const sc = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  const disposables: { dispose(): void }[] = [];
  const tex = (c: HTMLCanvasElement) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; disposables.push(t); return t; };
  const std = (o: THREE.MeshStandardMaterialParameters) => { const m = new THREE.MeshStandardMaterial(o); disposables.push(m); return m; };
  const grp = new THREE.Group();
  sc.add(grp);

  // Lights: warm desk-lamp key, cool sky fill, violet rim (physical intensities).
  sc.add(new THREE.HemisphereLight(0xfff1dc, 0x2a1659, 0.35 * PI));
  const key = new THREE.DirectionalLight(0xffd9a0, 1.7 * PI);
  key.position.set(3.5, 7, 3); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 });
  key.shadow.radius = 4; key.shadow.bias = -0.0008; sc.add(key);
  const rim = new THREE.PointLight(0x9c7bff, 1.2 * PI, 20, 0); rim.position.set(-4, 2.5, -2); sc.add(rim);

  // Wood desk that fades out at the edges.
  const woodC = texCanvas(1024, 1024, (g, w, h) => {
    g.fillStyle = "#6B4426"; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) { const v = Math.sin(y * 0.045 + Math.sin(y * 0.01) * 3) * 0.5 + 0.5; g.fillStyle = `rgba(${40 + v * 40},${22 + v * 20},${10 + v * 8},${0.25 + v * 0.25})`; g.fillRect(0, y, w, 2); }
    for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(255,220,180,${Math.random() * 0.04})`; g.fillRect(Math.random() * w, Math.random() * h, Math.random() * 30, 1); }
    g.globalCompositeOperation = "destination-in";
    const rg = g.createRadialGradient(w / 2, h / 2, w * 0.12, w / 2, h / 2, w * 0.5);
    rg.addColorStop(0, "rgba(0,0,0,1)"); rg.addColorStop(0.7, "rgba(0,0,0,.6)"); rg.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = rg; g.fillRect(0, 0, w, h);
  });
  const desk = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 6.2), std({ map: tex(woodC), roughness: 0.55, metalness: 0, transparent: true, depthWrite: false }));
  desk.rotation.x = -PI / 2; desk.receiveShadow = true; grp.add(desk);

  // Open book.
  const W = 1.35, D = 1.85, TH = 0.07;
  const book = new THREE.Group(); grp.add(book);
  const coverM = std({ color: 0x3b1f7a, roughness: 0.55, metalness: 0.05 });
  const edgeM = std({ map: tex(edgeCanvas()), roughness: 0.95 });
  for (const s of [-1, 1]) {
    const cover = new THREE.Mesh(new THREE.BoxGeometry(W + 0.08, 0.035, D + 0.1), coverM);
    cover.position.set((s * (W + 0.08)) / 2, 0.0175, 0); cover.castShadow = cover.receiveShadow = true; book.add(cover);
    const blk = new THREE.Mesh(new THREE.BoxGeometry(W, TH, D), [edgeM, edgeM, std({ color: 0xf1e6ce, roughness: 0.95 }), edgeM, edgeM, edgeM]);
    blk.position.set((s * W) / 2, 0.035 + TH / 2, 0); blk.castShadow = blk.receiveShadow = true; book.add(blk);
  }
  const curveY = (f: number) => 0.035 + TH + 0.16 * Math.sin(Math.min(1, f) * PI * 0.9) * (1 - 0.25 * f) + (f < 0.06 ? -0.04 * (1 - f / 0.06) : 0);
  const mkPage = (left: boolean, seed: number) => {
    const g = new THREE.PlaneGeometry(W, D, 40, 1); g.rotateX(-PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) + W / 2; const f = x / W; p.setXYZ(i, left ? -x : x, curveY(f), p.getZ(i)); }
    g.computeVertexNormals(); disposables.push(g);
    const m = new THREE.Mesh(g, std({ map: tex(pageCanvas(left, seed)), roughness: 0.92, side: THREE.DoubleSide }));
    m.castShadow = m.receiveShadow = true; return m;
  };
  book.add(mkPage(true, 7)); book.add(mkPage(false, 11));

  // Turning page.
  const fg = new THREE.PlaneGeometry(W, D, 40, 1); fg.rotateX(-PI / 2);
  const fp = fg.attributes.position; const base: number[] = [];
  for (let i = 0; i < fp.count; i++) base.push(fp.getX(i) + W / 2, fp.getZ(i));
  disposables.push(fg);
  const flip = new THREE.Mesh(fg, std({ map: tex(pageCanvas(false, 23)), roughness: 0.92, side: THREE.DoubleSide }));
  flip.castShadow = true; book.add(flip);
  const setFlip = (t: number) => {
    const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2, th = PI * e, curl = Math.sin(PI * t);
    for (let i = 0; i < fp.count; i++) {
      const r = base[i * 2], f = r / W, a = th + 0.55 * curl * f * (1 - e * 0.4) - 0.04;
      const y0 = curveY(f) + 0.006; const y = y0 * (1 - curl) + 0.035 + TH + 0.02;
      fp.setXYZ(i, r * Math.cos(a), y + r * Math.sin(a), base[i * 2 + 1]);
    }
    fp.needsUpdate = true; fg.computeVertexNormals();
  };
  setFlip(0); book.rotation.y = -0.18; book.position.set(0.35, 0, 0.35);

  // Stack of hardcovers.
  const stack = new THREE.Group(); grp.add(stack);
  let stackH = 0;
  ([["UPSC", "#7A1F2B", "#E8C77A", 1.9, 1.35, 0.26], ["SSC CGL", "#1F3A6B", "#E8C77A", 1.8, 1.3, 0.22], ["GK 2026", "#1F5A3A", "#F3E2B0", 1.7, 1.2, 0.2]] as const).forEach(([t, bg, fgc, l, w, h], i) => {
    const side = std({ color: bg, roughness: 0.6 }); const spine = std({ map: tex(spineCanvas(t, bg, fgc)), roughness: 0.55 });
    const b = new THREE.Mesh(new THREE.BoxGeometry(l, h, w), [edgeM, edgeM, side, side, spine, side]);
    b.castShadow = b.receiveShadow = true; b.position.set(0, stackH + h / 2, 0); b.rotation.y = (i - 1) * 0.12; stackH += h; stack.add(b);
  });
  stack.position.set(-1.95, 0, -0.9); stack.rotation.y = 0.5;

  // Pencil.
  const pencil = new THREE.Group();
  pencil.add(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.5, 6), std({ color: 0xffb547, roughness: 0.45 })));
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.18, 6), std({ color: 0xe9c9a0, roughness: 0.8 })); tip.position.y = -0.84; tip.rotation.x = PI; pencil.add(tip);
  const lead = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.06, 6), std({ color: 0x222222, roughness: 0.4 })); lead.position.y = -0.92; lead.rotation.x = PI; pencil.add(lead);
  const ferr = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.047, 0.1, 12), std({ color: 0xc8c8d0, metalness: 0.9, roughness: 0.3 })); ferr.position.y = 0.8; pencil.add(ferr);
  const eras = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.08, 12), std({ color: 0xe77a8a, roughness: 0.7 })); eras.position.y = 0.89; pencil.add(eras);
  pencil.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
  pencil.rotation.set(PI / 2, 0, 1.15); pencil.position.set(1.55, 0.05, 1.15); grp.add(pencil);

  // Cup of chai.
  const mug = new THREE.Group(); const mugM = std({ color: 0xf6f1ea, roughness: 0.35, side: THREE.DoubleSide });
  mug.add(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.62, 32, 1, true), mugM));
  const bot = new THREE.Mesh(new THREE.CircleGeometry(0.28, 32), mugM); bot.rotation.x = -PI / 2; bot.position.y = -0.31; mug.add(bot);
  const tea = new THREE.Mesh(new THREE.CircleGeometry(0.3, 32), std({ color: 0x6b3a1e, roughness: 0.15 })); tea.rotation.x = -PI / 2; tea.position.y = 0.2; mug.add(tea);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.04, 12, 24, PI * 1.3), mugM); handle.position.x = 0.34; handle.rotation.z = -PI * 0.65; mug.add(handle);
  mug.traverse((o) => { if ((o as THREE.Mesh).isMesh) o.castShadow = true; });
  mug.position.set(-1.2, 0.31, 1.25); grp.add(mug);

  let zoom = 1;
  const size = () => { const w = cv.clientWidth || 1, h = cv.clientHeight || 1; rd.setSize(w, h, false); cam.aspect = w / h; zoom = Math.max(1, 1.55 / cam.aspect); cam.updateProjectionMatrix(); };
  size();
  let tx = 0, ty = 0, id = 0, alive = true;
  const host = cv.parentElement!;
  const mv = (e: PointerEvent) => { const b = host.getBoundingClientRect(); tx = ((e.clientX - b.left) / b.width - 0.5) * 0.35; ty = ((e.clientY - b.top) / b.height - 0.5) * 0.2; };
  host.addEventListener("pointermove", mv);
  window.addEventListener("resize", size);
  const t0 = performance.now(); let cx = 0, cy = 0;
  const loop = (t: number) => {
    if (!alive) return;
    const k = (t - t0) / 1000;
    cx += (tx - cx) * 0.05; cy += (ty - cy) * 0.05;
    grp.rotation.y = -0.35 + Math.sin(k * 0.25) * 0.08 + cx;
    cam.position.set(0, (4.4 + cy * 2) * zoom, 5.4 * zoom); cam.lookAt(0, 0, 0);
    const cyc = (k % 5) / 5; setFlip(cyc < 0.55 ? 0 : Math.min(1, (cyc - 0.55) / 0.4));
    rd.render(sc, cam); id = requestAnimationFrame(loop);
  };
  grp.rotation.y = -0.35; cam.position.set(0, 4.4 * zoom, 5.4 * zoom); cam.lookAt(0, 0, 0);
  if (reducedMotion) { setFlip(0.5); rd.render(sc, cam); }
  else {
    grp.scale.setScalar(0.01);
    anime({ targets: grp.scale, x: 1, y: 1, z: 1, duration: 1300, easing: "easeOutElastic(1,.7)" });
    id = requestAnimationFrame(loop);
  }
  const vis = () => { cancelAnimationFrame(id); if (!document.hidden && alive && !reducedMotion) id = requestAnimationFrame(loop); };
  document.addEventListener("visibilitychange", vis);
  return {
    stop() {
      alive = false; cancelAnimationFrame(id);
      host.removeEventListener("pointermove", mv); window.removeEventListener("resize", size); document.removeEventListener("visibilitychange", vis);
      sc.traverse((o) => { const m = o as THREE.Mesh; if (m.geometry) m.geometry.dispose(); });
      disposables.forEach((d) => d.dispose()); rd.dispose();
    },
  };
}
