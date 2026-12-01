import * as THREE from "three";

/* EPW hero: a lit, textured Earth facing India, with night lights, clouds, an atmosphere,
   a gold orbit and stars. Shader materials, so it looks the same on every three.js version. */
export interface Globe { nudge: (v: number) => void; dispose: () => void }

export function mountEpwGlobe(hero: HTMLElement, texBase: string, reduce: boolean, fine: boolean): Globe {
  const canvas = document.createElement("canvas");
  canvas.id = "epw-globe";
  canvas.setAttribute("aria-hidden", "true");
  hero.prepend(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 200);
  camera.position.z = 12;
  const group = new THREE.Group();
  scene.add(group);
  const tilt = new THREE.Group();
  tilt.rotation.x = 0.38;
  group.add(tilt);
  const earthSpin = new THREE.Group();
  tilt.add(earthSpin);
  const sun = new THREE.Vector3(-1.0, 0.3, 0.12).normalize();

  const manager = new THREE.LoadingManager();
  const loader = new THREE.TextureLoader(manager);
  const tex = (n: string) => { const t = loader.load(`${texBase}/${n}`); t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t; };
  const uni = { dayMap: { value: tex("earth-day.webp") }, nightMap: { value: tex("earth-night.webp") }, specMap: { value: tex("earth-spec.webp") }, bumpMap: { value: tex("earth-bump.webp") }, sunDir: { value: sun } };
  const R = 1.6;
  const earth = new THREE.Mesh(new THREE.SphereGeometry(R, 128, 96), new THREE.ShaderMaterial({
    uniforms: uni,
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vP;
      void main(){ vUv = uv; vN = normalize(mat3(modelMatrix) * normal); vec4 wp = modelMatrix * vec4(position,1.0); vP = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }`,
    fragmentShader: `uniform sampler2D dayMap, nightMap, specMap, bumpMap; uniform vec3 sunDir; varying vec2 vUv; varying vec3 vN; varying vec3 vP;
      void main(){
        vec3 n = normalize(vN);
        float hC = texture2D(bumpMap, vUv).r, hU = texture2D(bumpMap, vUv + vec2(1.0/1024.0,0.0)).r, hV = texture2D(bumpMap, vUv + vec2(0.0,1.0/512.0)).r;
        vec3 t = normalize(cross(vec3(0.0,1.0,0.0), n)); vec3 b = cross(n, t);
        vec3 nb = normalize(n - (t*(hU-hC) + b*(hV-hC)) * 2.5);
        float d = dot(nb, sunDir);
        float dayMix = smoothstep(-0.12, 0.22, dot(n, sunDir));
        vec3 day = texture2D(dayMap, vUv).rgb;
        vec3 night = texture2D(nightMap, vUv).rgb; night = pow(night, vec3(1.4)) * vec3(1.6, 1.25, 0.8);
        vec3 V = normalize(cameraPosition - vP); vec3 H = normalize(sunDir + V);
        float water = texture2D(specMap, vUv).r;
        float spec = pow(max(dot(n, H), 0.0), 90.0) * water * 0.45;
        vec3 lit = day * (0.06 + max(d, 0.0) * 1.15) + spec * vec3(1.0, 0.95, 0.85);
        vec3 col = mix(night, lit, dayMix);
        float rim = pow(1.0 - max(dot(n, V), 0.0), 2.5);
        col += vec3(0.30, 0.55, 1.0) * rim * (0.15 + 0.85 * dayMix) * 0.8;
        gl_FragColor = vec4(col, 1.0);
      }`,
  }));
  earthSpin.add(earth);
  const clouds = new THREE.Mesh(new THREE.SphereGeometry(R * 1.012, 96, 72), new THREE.ShaderMaterial({
    uniforms: { cloudMap: { value: tex("earth-clouds.webp") }, sunDir: { value: sun } }, transparent: true, depthWrite: false,
    vertexShader: `varying vec2 vUv; varying vec3 vN; void main(){ vUv = uv; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform sampler2D cloudMap; uniform vec3 sunDir; varying vec2 vUv; varying vec3 vN;
      void main(){ float a = texture2D(cloudMap, vUv).r; float l = smoothstep(-0.15, 0.4, dot(normalize(vN), sunDir));
        gl_FragColor = vec4(vec3(0.04 + 0.96 * l), a * (0.25 + 0.6 * l)); }`,
  }));
  earthSpin.add(clouds);
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(R * 1.07, 64, 48), new THREE.ShaderMaterial({
    uniforms: { sunDir: { value: sun } }, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `varying vec3 vN; varying vec3 vW; void main(){ vN = normalize(mat3(modelMatrix) * normal); vW = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform vec3 sunDir; varying vec3 vN; varying vec3 vW;
      void main(){ float i = pow(smoothstep(0.0, 0.34, -vW.z), 1.6); float l = 0.12 + 0.88 * smoothstep(-0.3, 0.55, dot(vN, sunDir));
        gl_FragColor = vec4(vec3(0.35, 0.62, 1.0), clamp(i * l * 0.9, 0.0, 1.0)); }`,
  }));
  tilt.add(atmo);
  const orbitPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 160; i++) { const a = (i / 160) * Math.PI * 2; orbitPts.push(new THREE.Vector3(Math.cos(a) * R * 1.5, 0, Math.sin(a) * R * 1.5)); }
  const orbit = new THREE.Line(new THREE.BufferGeometry().setFromPoints(orbitPts), new THREE.LineBasicMaterial({ color: 0xf5c842, transparent: true, opacity: 0.35 }));
  orbit.rotation.set(1.25, 0, 0.35);
  group.add(orbit);
  const sat = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 12), new THREE.MeshBasicMaterial({ color: 0xf5c842 }));
  orbit.add(sat);
  const SN = 1400, sp = new Float32Array(SN * 3);
  for (let i = 0; i < SN; i++) { const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, r = 40 + Math.random() * 40, q = Math.sqrt(1 - u * u); sp[i * 3] = Math.cos(a) * q * r; sp[i * 3 + 1] = u * r; sp[i * 3 + 2] = -Math.abs(Math.sin(a) * q * r) - 10; }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute("position", new THREE.BufferAttribute(sp, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 1.3, sizeAttenuation: false, transparent: true, opacity: 0.75 }));
  scene.add(stars);

  const BASE_Y = 2.42, RING = R * 1.55, HALF = 12 * Math.tan((13 * Math.PI) / 180);
  let ready = false, visible = true, spin = 0, raf = 0;
  const size = () => {
    const narrow = hero.clientWidth < 900;
    hero.classList.toggle("n-band3d", narrow);
    const W = hero.clientWidth, H = hero.clientHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    const u = (2 * HALF) / H;
    if (!narrow) {
      const lede = hero.querySelector(".n-lede"), last = [...hero.querySelectorAll(".n-stat")].pop();
      const textRight = Math.max(lede?.getBoundingClientRect().right ?? 0, last?.getBoundingClientRect().right ?? 0) - hero.getBoundingClientRect().left;
      const ringPx = Math.min(260, (W - textRight - 24) / 2 + 60);
      group.scale.setScalar((ringPx * u) / RING);
      group.position.set((textRight + 24 + ringPx - W / 2) * u, 0.1, 0);
    } else {
      const ringPx = Math.min(96, W * 0.25);
      group.scale.setScalar((ringPx * u) / RING);
      group.position.set((W - 24 - ringPx - W / 2) * u, HALF - 94 * u, 0);
    }
  };
  size();
  const ro = new ResizeObserver(size);
  ro.observe(hero);

  const target = { x: 0, y: 0 };
  const onMove = (e: PointerEvent) => { const r = hero.getBoundingClientRect(); target.y = ((e.clientX - r.left) / r.width - 0.5) * 0.5; target.x = ((e.clientY - r.top) / r.height - 0.5) * 0.3; };
  if (fine) hero.addEventListener("pointermove", onMove);
  const t0 = performance.now();
  const draw = (t: number) => {
    const s = (t - t0) / 1000;
    earthSpin.rotation.y = BASE_Y + Math.sin(s * 0.08) * 0.45 + spin;
    clouds.rotation.y = s * 0.012;
    sat.position.set(Math.cos(s * 0.45) * R * 1.5, 0, Math.sin(s * 0.45) * R * 1.5);
    stars.rotation.y = s * 0.004;
    group.rotation.x += (target.x - group.rotation.x) * 0.05;
    group.rotation.y += (target.y - group.rotation.y) * 0.05;
    renderer.render(scene, camera);
  };
  const tick = (t: number) => { if (!visible) return; draw(t); raf = requestAnimationFrame(tick); };
  const io = new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible && ready && !reduce) { cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); } });
  io.observe(hero);
  let failed = false;
  manager.onError = () => { failed = true; };
  manager.onLoad = () => { if (failed) return; ready = true; hero.classList.add("n-has3d"); if (reduce) draw(performance.now()); else raf = requestAnimationFrame(tick); };

  return {
    nudge(v: number) { spin = v; if (reduce && ready) draw(performance.now()); },
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      hero.removeEventListener("pointermove", onMove);
      hero.classList.remove("n-has3d", "n-band3d");
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        (Array.isArray(mat) ? mat : mat ? [mat] : []).forEach((x) => x.dispose());
      });
      Object.values(uni).forEach((u) => (u.value as THREE.Texture).dispose?.());
      renderer.dispose();
      canvas.remove();
    },
  };
}
