import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/** Screen-space pose: x/y = centre as a fraction of the viewport, h = height as a fraction of viewport height, roll/pitch in degrees. */
export type Pose = { x: number; y: number; h: number; roll: number; pitch: number };

export const POSES_DESKTOP: Pose[] = [
  { x: 0.5, y: 0.47, h: 0.5, roll: 7, pitch: 16 },
  { x: 0.73, y: 0.6, h: 0.74, roll: 12, pitch: 10 },
  { x: 0.27, y: 0.5, h: 0.56, roll: -5, pitch: -4 },
  { x: 0.7, y: 0.55, h: 0.66, roll: 20, pitch: -14 },
];
export const POSES_SMALL: Pose[] = [
  { x: 0.6, y: 0.33, h: 0.27, roll: 7, pitch: 16 },
  { x: 0.55, y: 0.74, h: 0.34, roll: 12, pitch: 10 },
  { x: 0.45, y: 0.72, h: 0.31, roll: -5, pitch: -4 },
  { x: 0.55, y: 0.75, h: 0.34, roll: 20, pitch: -14 },
];

export const THEMES = {
  dusk: { glass: "#c9bcff", cubes: ["#7c5cff", "#ff5fa2", "#ffb547", "#3fd4e8"], rim: "#b49bff" },
  tide: { glass: "#b8f0ff", cubes: ["#3fd4e8", "#5cf2a8", "#2a5bff", "#7c5cff"], rim: "#8fd8ff" },
} as const;
export type ThemeName = keyof typeof THEMES;

const FOV = 28;
const CAM_Z = 10;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpPose = (a: Pose, b: Pose, t: number): Pose => ({
  x: lerp(a.x, b.x, t),
  y: lerp(a.y, b.y, t),
  h: lerp(a.h, b.h, t),
  roll: lerp(a.roll, b.roll, t),
  pitch: lerp(a.pitch, b.pitch, t),
});

function tagTexture() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 300;
  const g = c.getContext("2d")!;
  const r = 44;
  g.fillStyle = "#f1eeff";
  g.beginPath();
  g.roundRect(0, 0, 512, 300, r);
  g.fill();
  g.fillStyle = "#0d0a1e";
  g.beginPath();
  g.arc(64, 150, 18, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#5a3dff";
  g.font = '700 132px "Space Grotesk Variable", "Space Grotesk", sans-serif';
  g.textBaseline = "middle";
  g.fillText("2026", 112, 128);
  g.fillStyle = "#0d0a1e";
  g.font = '600 40px "JetBrains Mono Variable", monospace';
  g.fillText("wrapgitup", 118, 228);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** A glass gift box with a floating lid, a frost ribbon and a contribution graph of glowing commit cubes inside. */
function buildGift(theme: ThemeName) {
  const root = new THREE.Group();
  const t = THEMES[theme];

  const glass = new THREE.MeshPhysicalMaterial({
    color: t.glass,
    metalness: 0,
    roughness: 0.08,
    transparent: true,
    opacity: 0.16,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    iridescence: 0.7,
    iridescenceIOR: 1.35,
    envMapIntensity: 1.25,
    specularIntensity: 1,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ribbon = new THREE.MeshPhysicalMaterial({
    color: "#f1eeff",
    roughness: 0.32,
    metalness: 0,
    sheen: 1,
    sheenColor: new THREE.Color(t.rim),
    sheenRoughness: 0.4,
    clearcoat: 0.6,
    envMapIntensity: 1.1,
  });

  const W = 1.3, H = 1.0, D = 1.3;
  const body = new THREE.Mesh(new RoundedBoxGeometry(W, H, D, 6, 0.09), glass);
  body.renderOrder = 2;
  root.add(body);

  // Contribution graph: 4×4 cubes of varying height, a few rising out of the box.
  const cubeMats = t.cubes.map(
    (c) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.38, roughness: 0.22, metalness: 0.05 }),
  );
  const cubeGeo = new RoundedBoxGeometry(1, 1, 1, 3, 0.12);
  const heights = [0.18, 0.42, 0.3, 0.62, 0.5, 0.26, 0.74, 0.36, 0.33, 0.68, 0.22, 0.48, 0.56, 0.3, 0.4, 0.2];
  const cubes: THREE.Mesh[] = [];
  const floaters: { mesh: THREE.Mesh; base: number; phase: number }[] = [];
  const step = 0.27;
  heights.forEach((h, i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const m = new THREE.Mesh(cubeGeo, cubeMats[(col + row * 3) % cubeMats.length]);
    m.scale.set(0.2, h, 0.2);
    m.position.set((col - 1.5) * step, -H / 2 + 0.06 + h / 2, (row - 1.5) * step);
    m.renderOrder = 1;
    root.add(m);
    cubes.push(m);
  });
  [
    [-0.18, 0.72, 0.1, 0],
    [0.24, 0.86, -0.16, 1],
    [0.02, 1.0, 0.22, 2],
  ].forEach(([x, y, z, k]) => {
    const m = new THREE.Mesh(cubeGeo, cubeMats[k % cubeMats.length]);
    m.scale.setScalar(0.17);
    m.position.set(x, y, z);
    m.rotation.set(0.5 * k, 0.8 * k, 0.3);
    root.add(m);
    cubes.push(m);
    floaters.push({ mesh: m, base: y, phase: k * 2.1 });
  });

  // Ribbon: thin strips on the outside faces only, so you can still see into the glass.
  const band = 0.14, th = 0.026;
  const strip = (w: number, h: number, d: number, x: number, y: number, z: number, parent: THREE.Object3D) => {
    const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) / 2.2), ribbon);
    m.position.set(x, y, z);
    parent.add(m);
  };
  for (const sy of [1, -1]) {
    strip(W + th * 2, th, band, 0, sy * (H / 2 + th / 2), 0, root);
    strip(band, th, D + th * 2, 0, sy * (H / 2 + th / 2), 0, root);
  }
  for (const sx of [1, -1]) strip(th, H + th * 2, band, sx * (W / 2 + th / 2), 0, 0, root);
  for (const sz of [1, -1]) strip(band, H + th * 2, th, 0, 0, sz * (D / 2 + th / 2), root);

  // Floating lid, tipped open.
  const lid = new THREE.Group();
  const lidMesh = new THREE.Mesh(new RoundedBoxGeometry(W + 0.08, 0.2, D + 0.08, 6, 0.08), glass);
  lidMesh.renderOrder = 3;
  lid.add(lidMesh);
  const LW = W + 0.08, LD = D + 0.08, LH = 0.2;
  strip(LW + th * 2, th, band, 0, LH / 2 + th / 2, 0, lid);
  strip(band, th, LD + th * 2, 0, LH / 2 + th / 2, 0, lid);
  for (const sx of [1, -1]) strip(th, LH + th, band, sx * (LW / 2 + th / 2), th / 2, 0, lid);
  for (const sz of [1, -1]) strip(band, LH + th, th, 0, th / 2, sz * (LD / 2 + th / 2), lid);
  // Bow: two flattened loops and a knot.
  const loopGeo = new THREE.TorusGeometry(0.2, 0.055, 16, 48);
  for (const s of [-1, 1]) {
    const loop = new THREE.Mesh(loopGeo, ribbon);
    loop.scale.set(1, 0.62, 1);
    loop.position.set(s * 0.19, 0.25, 0);
    loop.rotation.set(0, s * 0.35, s * 0.45);
    lid.add(loop);
  }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.08, 24, 16), ribbon);
  knot.scale.set(1, 0.8, 1);
  knot.position.y = 0.16;
  lid.add(knot);
  lid.position.set(-0.08, H / 2 + 0.82, -0.12);
  lid.rotation.set(-0.38, 0.12, 0.16);
  root.add(lid);

  // Gift tag hanging off the front ribbon.
  const tag = new THREE.Mesh(
    new THREE.PlaneGeometry(0.62, 0.36),
    new THREE.MeshStandardMaterial({ map: tagTexture(), roughness: 0.55, transparent: true, side: THREE.DoubleSide }),
  );
  tag.position.set(0.32, -0.14, D / 2 + th + 0.02);
  tag.rotation.set(0, 0, -0.18);
  root.add(tag);

  return { root, glass, ribbon, cubeMats, cubes, floaters, tag, lid };
}

export type GiftController = {
  setScroll: (y: number, sectionTops: number[], viewportH: number) => void;
  nudge: (dir: 1 | -1) => void;
  drag: (dx: number) => void;
  setTheme: (t: ThemeName) => void;
  startIntro: () => void;
  dispose: () => void;
  ready: Promise<void>;
};

export function createGiftScene(canvas: HTMLCanvasElement, opts: { reducedMotion: boolean; isSmall: () => boolean }): GiftController {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;

  const key = new THREE.DirectionalLight("#ffffff", 1.2);
  key.position.set(2, 3, 4);
  const rim = new THREE.DirectionalLight(THEMES.dusk.rim, 0.9);
  rim.position.set(-3, 1.5, -2);
  scene.add(key, rim);

  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
  camera.position.set(0, 0, CAM_Z);

  const place = new THREE.Group();
  const spin = new THREE.Group();
  place.add(spin);
  scene.add(place);

  let gift = buildGift("dusk");
  spin.add(gift.root);
  const box = new THREE.Box3().setFromObject(gift.root);
  const center = box.getCenter(new THREE.Vector3());
  gift.root.position.sub(center);
  const modelH = box.getSize(new THREE.Vector3()).y;
  spin.rotation.y = -0.6;

  // Redraw the tag once the display font has loaded.
  const ready = document.fonts
    .load('700 132px "Space Grotesk Variable"')
    .catch(() => undefined)
    .then(() => {
      const m = gift.tag.material as THREE.MeshStandardMaterial;
      m.map?.dispose();
      m.map = tagTexture();
      m.needsUpdate = true;
    });

  // --- state
  let target: Pose = { ...POSES_DESKTOP[0] };
  let shown: Pose = { ...target };
  let scrollShift = 0;
  let speed = 0;
  const targetSpeed = opts.reducedMotion ? 0 : (Math.PI * 2) / 4;
  let nudgeLeft = 0;
  let introStart = -1;
  let introDone = opts.reducedMotion;
  let raf = 0;
  let last = performance.now();
  let disposed = false;

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener("resize", resize);

  function setScroll(y: number, tops: number[], vh: number) {
    const poses = opts.isSmall() ? POSES_SMALL : POSES_DESKTOP;
    let i = 0;
    while (i < tops.length - 2 && y >= tops[i + 1]) i++;
    const span = Math.max(1, tops[i + 1] - tops[i]);
    const u = clamp01((y - tops[i]) / span);
    const k = easeInOutCubic(clamp01((u - 0.04) / 0.68));
    target = lerpPose(poses[i], poses[Math.min(i + 1, poses.length - 1)], k);
    // Past the last section's top, let the gift scroll away with the page.
    scrollShift = y > tops[tops.length - 1] ? (y - tops[tops.length - 1]) / vh : 0;
  }

  function frame(now: number) {
    if (disposed) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;

    const damp = 1 - Math.exp(-dt * 7.5);
    const goal = { ...target, y: target.y - scrollShift };
    shown = lerpPose(shown, goal, damp);

    // Intro: rise from 0.95 viewport heights below, easeOutCubic over 0.75s.
    let rise = 0;
    if (!introDone) {
      if (introStart < 0) rise = 0.95;
      else {
        const t = clamp01((now - introStart) / 750);
        rise = 0.95 * (1 - easeOutCubic(t));
        if (t >= 1) introDone = true;
      }
    }

    speed += (targetSpeed - speed) * (1 - Math.exp(-dt * 2.2));
    const nudgeStep = nudgeLeft * (1 - Math.exp(-dt * 6));
    nudgeLeft -= nudgeStep;
    spin.rotation.y += speed * dt + nudgeStep;

    if (!opts.reducedMotion) {
      for (const f of gift.floaters) {
        f.mesh.position.y = f.base + Math.sin(now / 900 + f.phase) * 0.05;
        f.mesh.rotation.y += dt * 0.6;
      }
    }

    const visH = 2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * CAM_Z;
    const visW = visH * camera.aspect;
    place.position.set((shown.x - 0.5) * visW, -(shown.y + rise - 0.5) * visH, 0);
    place.scale.setScalar((shown.h * visH) / modelH);
    place.rotation.set(THREE.MathUtils.degToRad(shown.pitch), 0, THREE.MathUtils.degToRad(shown.roll));

    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  return {
    setScroll,
    nudge: (dir) => (nudgeLeft += (dir * Math.PI) / 2),
    drag: (dx) => {
      spin.rotation.y += dx * 0.012;
      speed = dx * 0.012 * 60;
    },
    setTheme: (name) => {
      const t = THEMES[name];
      gift.glass.color.set(t.glass);
      gift.ribbon.sheenColor.set(t.rim);
      rim.color.set(t.rim);
      gift.cubeMats.forEach((m, i) => {
        m.color.set(t.cubes[i]);
        m.emissive.set(t.cubes[i]);
      });
    },
    startIntro: () => {
      if (introStart < 0) introStart = performance.now();
    },
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach((m) => {
            (m as THREE.MeshStandardMaterial).map?.dispose();
            m.dispose();
          });
        }
      });
      envTex.dispose();
      pmrem.dispose();
      renderer.dispose();
      gift = null as unknown as typeof gift;
    },
    ready,
  };
}
