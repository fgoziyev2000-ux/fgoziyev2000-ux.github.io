// 3D motion-graphics hero scene (Three.js)
import * as THREE from "three";

const host = document.getElementById("hero3d");
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

if (host) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.set(0, 0, 9);

  const NEON = 0x39ff88, LIME = 0xb6ff3b;
  const group = new THREE.Group();
  scene.add(group);

  // core: wireframe icosahedron + inner solid glow
  const core = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.9, 1),
    new THREE.MeshBasicMaterial({ color: NEON, wireframe: true, transparent: true, opacity: 0.55 })
  );
  group.add(core);
  const inner = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.15, 0),
    new THREE.MeshBasicMaterial({ color: LIME, wireframe: true, transparent: true, opacity: 0.8 })
  );
  group.add(inner);

  // vertices as glowing points
  const vPts = new THREE.Points(
    new THREE.IcosahedronGeometry(1.9, 1),
    new THREE.PointsMaterial({ color: 0xffffff, size: 0.07 })
  );
  core.add(vPts);

  // orbit rings
  const rings = [];
  [[2.8, 0.6, 0], [3.3, -0.4, 0.8], [3.8, 1.2, -0.5]].forEach(([r, rx, rz], i) => {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(r, 0.008, 8, 160),
      new THREE.MeshBasicMaterial({ color: i === 1 ? LIME : NEON, transparent: true, opacity: 0.35 })
    );
    ring.rotation.set(Math.PI / 2 + rx, 0, rz);
    // satellite on ring
    const sat = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), new THREE.MeshBasicMaterial({ color: NEON }));
    sat.userData = { r, speed: 0.4 + i * 0.25, phase: i * 2 };
    ring.add(sat);
    rings.push(ring);
    group.add(ring);
  });

  // particle cloud
  const N = 700, pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const r = 4 + Math.random() * 5, t = Math.random() * Math.PI * 2, p = Math.acos(2 * Math.random() - 1);
    pos[i * 3] = r * Math.sin(p) * Math.cos(t);
    pos[i * 3 + 1] = r * Math.sin(p) * Math.sin(t);
    pos[i * 3 + 2] = r * Math.cos(p);
  }
  const cloudGeo = new THREE.BufferGeometry();
  cloudGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const cloud = new THREE.Points(cloudGeo, new THREE.PointsMaterial({ color: NEON, size: 0.03, transparent: true, opacity: 0.7 }));
  scene.add(cloud);

  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  new ResizeObserver(resize).observe(host);

  const m = { x: 0, y: 0 }, cur = { x: 0, y: 0 };
  addEventListener("pointermove", (e) => {
    m.x = (e.clientX / innerWidth - 0.5) * 2;
    m.y = (e.clientY / innerHeight - 0.5) * 2;
  });

  // click → pulse
  let pulse = 0;
  host.addEventListener("pointerdown", () => (pulse = 1));

  let visible = true;
  new IntersectionObserver(([e]) => (visible = e.isIntersecting)).observe(host);

  const clock = new THREE.Clock();
  (function loop() {
    requestAnimationFrame(loop);
    if (!visible) return;
    const t = clock.getElapsedTime();
    const speed = reduce ? 0 : 1;
    cur.x += (m.x - cur.x) * 0.05;
    cur.y += (m.y - cur.y) * 0.05;
    const scroll = Math.min(scrollY / innerHeight, 1);

    group.rotation.y = t * 0.25 * speed + cur.x * 0.6 + scroll * 2;
    group.rotation.x = cur.y * 0.4 + scroll * 0.8;
    inner.rotation.x = -t * 0.6 * speed;
    inner.rotation.z = t * 0.4 * speed;

    pulse *= 0.93;
    const s = 1 + Math.sin(t * 2) * 0.03 * speed + pulse * 0.35;
    core.scale.setScalar(s);
    core.material.opacity = 0.45 + pulse * 0.5;

    rings.forEach((ring) => {
      const sat = ring.children[0], d = sat.userData, a = t * d.speed * speed + d.phase;
      sat.position.set(Math.cos(a) * d.r, Math.sin(a) * d.r, 0);
    });

    cloud.rotation.y = t * 0.03 * speed;
    cloud.rotation.x = cur.y * 0.1;
    camera.position.z = 9 + scroll * 3;
    renderer.render(scene, camera);
  })();
}
