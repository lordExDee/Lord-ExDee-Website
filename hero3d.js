// 3D crown for the home hero. Real WebGL (three.js, bundled in /vendor so there is no CDN).
// Loads only on the home page, pauses when off-screen or the tab is hidden, caps the pixel
// ratio for phones, and renders a single still frame when the visitor prefers reduced motion.
import * as THREE from './vendor/three.module.min.js';

export function startHero3D(host, reduced) {
  const canvas = document.createElement('canvas');
  canvas.className = 'hero3dCanvas';
  canvas.setAttribute('aria-hidden', 'true');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  } catch (e) { return false; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  host.appendChild(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  camera.position.set(0, 0.6, 10.5);

  scene.add(new THREE.AmbientLight(0xa98ae0, 1.6));
  const key = new THREE.PointLight(0xd8a8ff, 140, 40); key.position.set(4, 5, 6); scene.add(key);
  const rim = new THREE.PointLight(0xff4fd8, 90, 40); rim.position.set(-5, -2, -3); scene.add(rim);

  const crown = new THREE.Group();
  const gold = new THREE.MeshStandardMaterial({ color: 0xa855f7, metalness: 0.75, roughness: 0.22, emissive: 0x2a0a4a, emissiveIntensity: 0.9 });
  const band = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.5, 0.75, 5, 1, false), gold);
  band.position.y = -0.55; crown.add(band);
  const rimRing = new THREE.Mesh(new THREE.TorusGeometry(1.43, 0.08, 12, 40), gold);
  rimRing.rotation.x = Math.PI / 2; rimRing.position.y = -0.18; crown.add(rimRing);
  const tipMat = new THREE.MeshStandardMaterial({ color: 0xf0d9ff, metalness: 0.4, roughness: 0.1, emissive: 0xb36bff, emissiveIntensity: 0.9 });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const r = 1.32;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.34, 1.25 + (i % 2 ? 0 : 0.25), 4), gold);
    spike.position.set(Math.cos(a) * r, 0.42 + (i % 2 ? 0 : 0.12), Math.sin(a) * r);
    crown.add(spike);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 12), tipMat);
    ball.position.set(spike.position.x, spike.position.y + 0.75 + (i % 2 ? 0 : 0.12), spike.position.z);
    crown.add(ball);
  }
  const wire = new THREE.LineSegments(new THREE.EdgesGeometry(band.geometry), new THREE.LineBasicMaterial({ color: 0xe9d5ff, transparent: true, opacity: 0.55 }));
  wire.position.copy(band.position); crown.add(wire);
  crown.position.y = 0.9;
  crown.scale.setScalar(0.78);
  scene.add(crown);

  // Floating particles
  const lowEnd = (navigator.deviceMemory && navigator.deviceMemory <= 4) || window.matchMedia('(pointer: coarse)').matches;
  const count = lowEnd ? 260 : 600;
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = 2.4 + Math.random() * 3.4, t = Math.random() * Math.PI * 2, u = Math.acos(2 * Math.random() - 1);
    pos[i * 3] = r * Math.sin(u) * Math.cos(t); pos[i * 3 + 1] = r * Math.cos(u) * 0.8; pos[i * 3 + 2] = r * Math.sin(u) * Math.sin(t);
  }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const points = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0xd8b4fe, size: 0.045, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }));
  scene.add(points);

  // Pulse ring (fires on tap or click)
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.015, 8, 80), new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0 }));
  ring.rotation.x = Math.PI / 2.4; ring.position.y = 0.2; scene.add(ring);
  let pulse = 0;

  const target = { x: 0, y: 0 };
  let scrollP = 0;
  const onMove = e => {
    const r = host.getBoundingClientRect();
    target.x = ((e.clientX - (r.left + r.width / 2)) / window.innerWidth) * 1.6;
    target.y = ((e.clientY - (r.top + r.height / 2)) / window.innerHeight) * 1.1;
  };
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('scroll', () => { scrollP = Math.min(window.scrollY / 700, 1.5); }, { passive: true });
  host.addEventListener('pointerdown', () => { pulse = 1; });
  window.addEventListener('pointerdown', e => { if (host.contains(e.target) || e.target === canvas) pulse = 1; }, { passive: true });
  host.style.pointerEvents = 'auto';

  function resize() {
    const w = host.clientWidth || 300, h = host.clientHeight || 300;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  resize();
  new ResizeObserver(resize).observe(host);

  let visible = true, running = false, last = performance.now();
  function frame(now) {
    running = false;
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    crown.rotation.y += dt * 0.55;
    crown.rotation.x += ((target.y * 0.6 + scrollP * 0.25) - crown.rotation.x) * 0.06;
    crown.rotation.z += ((-target.x * 0.25) - crown.rotation.z) * 0.06;
    crown.position.y = 0.9 + Math.sin(now / 900) * 0.08 - scrollP * 0.3;
    points.rotation.y -= dt * 0.05; points.rotation.x = target.y * 0.15;
    camera.position.x += (target.x * 1.2 - camera.position.x) * 0.05;
    camera.position.z = 10.5 - scrollP * 1.6;
    camera.lookAt(0, 0.2, 0);
    if (pulse > 0) {
      pulse = Math.max(0, pulse - dt * 1.1);
      const s = 1 + (1 - pulse) * 3.2;
      ring.scale.set(s, s, s); ring.material.opacity = pulse * 0.8;
      crown.scale.setScalar(0.78 * (1 + Math.sin(pulse * Math.PI) * 0.08));
    }
    renderer.render(scene, camera);
    if (!reduced && visible && !document.hidden) { running = true; requestAnimationFrame(frame); }
  }
  const kick = () => { if (!running) { last = performance.now(); running = true; requestAnimationFrame(frame); } };
  new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) kick(); }, { threshold: 0.05 }).observe(host);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });
  renderer.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); canvas.remove(); document.documentElement.classList.remove('fx3d'); });
  document.documentElement.classList.add('fx3d');
  kick();
  return true;
}
