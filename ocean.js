// 메인 화면 위쪽의 "제주 밤바다 수면" 효과 (three.js)
// - 물결이 천천히 출렁이고, 마우스/손가락이 지나간 자리에 물결이 번집니다.
// - 아래로 스크롤하면 카메라가 수면으로 내려가며 화면이 어두워집니다.
// - three.js를 못 불러오거나 WebGL이 안 되는 기기에서는 CSS로 그린 정지 화면이 그대로 보입니다.
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js";
import { addJeju } from "./jeju.js?v=6";

const hero = document.querySelector(".hero");
const stage = document.querySelector(".stage");
const canvas = document.getElementById("ocean");
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const isSmall = matchMedia("(max-width: 640px)").matches;

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: !isSmall, alpha: true, powerPreference: "low-power" });
} catch (e) {
  console.warn("WebGL을 쓸 수 없어 정지 화면으로 보여줍니다.", e);
}

if (renderer) start();

function start() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, isSmall ? 1.5 : 2));
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 400);

  // 수면: 넓은 판을 잘게 나눠서 꼭짓점마다 높이를 바꿈
  const seg = isSmall ? 160 : 260;
  const geo = new THREE.PlaneGeometry(240, 240, seg, seg);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0, -80);

  const MAX_RIPPLES = 10;
  const ripples = Array.from({ length: MAX_RIPPLES }, () => new THREE.Vector3(0, 0, -999));
  let rippleIndex = 0;

  const uniforms = {
    uTime: { value: 0 },
    uRipples: { value: ripples },
    uCam: { value: new THREE.Vector3() },
    uDeep: { value: new THREE.Color("#06121d") },
    uShallow: { value: new THREE.Color("#123049") },
    uSky: { value: new THREE.Color("#2c4c66") },
    uFog: { value: new THREE.Color("#213a52") },
    uMoon: { value: new THREE.Vector3(0, 0.16, -1).normalize() },
  };

  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uRipples[${MAX_RIPPLES}];
      varying vec3 vWorld;
      varying vec3 vNormal;

      varying float vRipple;

      float ripple(vec2 p) {
        float h = 0.0;
        for (int i = 0; i < ${MAX_RIPPLES}; i++) {
          vec3 r = uRipples[i];
          float age = uTime - r.z;
          if (age < 0.0 || age > 6.0) continue;
          float d = distance(p, r.xy);
          float front = age * 3.2;
          float ring = exp(-pow(d - front, 2.0) * 0.9);
          h += 0.32 * exp(-age * 0.75) * ring * sin((d - front) * 3.2);
        }
        return h;
      }

      float height(vec2 p) {
        float t = uTime;
        float h = ripple(p);
        h += 0.30 * sin(dot(p, vec2(0.16, 0.05)) + t * 0.70);
        h += 0.18 * sin(dot(p, vec2(-0.10, 0.27)) + t * 1.05);
        h += 0.09 * sin(dot(p, vec2(0.45, -0.32)) + t * 1.70);
        h += 0.045 * sin(dot(p, vec2(-0.85, 0.62)) + t * 2.60);
        h += 0.025 * sin(dot(p, vec2(1.30, 1.10)) + t * 3.40);
        return h;
      }

      void main() {
        vec3 pos = (modelMatrix * vec4(position, 1.0)).xyz;
        float e = 0.12;
        float hx = height(pos.xz + vec2(e, 0.0)) - height(pos.xz - vec2(e, 0.0));
        float hz = height(pos.xz + vec2(0.0, e)) - height(pos.xz - vec2(0.0, e));
        pos.y += height(pos.xz);
        vRipple = ripple(pos.xz);
        vNormal = normalize(vec3(-hx, 2.0 * e, -hz));
        vWorld = pos;
        gl_Position = projectionMatrix * viewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uCam, uDeep, uShallow, uSky, uFog, uMoon;
      varying vec3 vWorld;
      varying vec3 vNormal;
      varying float vRipple;

      void main() {
        vec3 n = normalize(vNormal);
        vec3 v = normalize(uCam - vWorld);
        float fres = pow(1.0 - max(dot(n, v), 0.0), 4.0);
        vec3 col = mix(uDeep, uShallow, smoothstep(0.6, 1.0, n.y) * 0.6 + fres * 0.4);
        col = mix(col, uSky, fres * 0.55);

        // 달빛이 수면에 비쳐 반짝이는 길
        vec3 r = reflect(-v, n);
        float m = max(dot(r, uMoon), 0.0);
        float near = mix(0.35, 1.0, smoothstep(10.0, 40.0, length(uCam - vWorld))); // 글자 뒤(가까운 물)는 덜 눈부시게
        col += vec3(0.80, 0.92, 1.00) * (pow(m, 260.0) * 2.2 + pow(m, 28.0) * 0.10) * near;

        // 손이 지나간 물결 마루를 은은한 청록빛으로
        col += vec3(0.31, 0.82, 0.77) * smoothstep(0.02, 0.22, vRipple) * 0.6;

        float dist = length(uCam - vWorld);
        col = mix(col, uFog, smoothstep(18.0, 110.0, dist));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const sea = new THREE.Mesh(geo, mat);
  scene.add(sea);

  // 하늘: 카메라를 감싸는 큰 공 안쪽에 그린 그라데이션 (수평선은 밝은 푸른빛, 위로 갈수록 깊은 남색, 달 주변은 은은하게)
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(350, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false,
      uniforms: { uMoon: uniforms.uMoon },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uMoon; varying vec3 vDir;
        void main() {
          vec3 d = normalize(vDir);
          vec3 horizon = vec3(0.165, 0.275, 0.376), mid = vec3(0.055, 0.133, 0.212), zenith = vec3(0.02, 0.043, 0.086);
          vec3 col = mix(horizon, mid, smoothstep(0.0, 0.16, d.y));
          col = mix(col, zenith, smoothstep(0.16, 0.75, d.y));
          float m = max(dot(d, uMoon), 0.0);
          col += vec3(0.22, 0.28, 0.34) * (pow(m, 90.0) * 0.5 + pow(m, 10.0) * 0.08);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    })
  );
  sky.renderOrder = -2;
  scene.add(sky);

  // 달: 아주 멀리 둔 빛나는 원판. 수면보다 뒤에 있어서 수평선 아래로 내려가면 바다에 가려짐
  const moonTex = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d");
    const glow = g.createRadialGradient(128, 128, 20, 128, 128, 128);
    glow.addColorStop(0, "rgba(200,220,240,0.35)");
    glow.addColorStop(0.35, "rgba(190,215,235,0.10)");
    glow.addColorStop(1, "rgba(190,215,235,0)");
    g.fillStyle = glow;
    g.fillRect(0, 0, 256, 256);
    const disc = g.createRadialGradient(118, 118, 4, 128, 128, 34);
    disc.addColorStop(0, "#fbfdff");
    disc.addColorStop(0.75, "#dbe5ec");
    disc.addColorStop(1, "#c3d0da");
    g.fillStyle = disc;
    g.beginPath();
    g.arc(128, 128, 34, 0, Math.PI * 2);
    g.fill();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex, transparent: true, depthWrite: false, fog: false }));
  moon.scale.setScalar(52);
  scene.add(moon);
  const MOON_DIST = 190;

  // 한라산·성산일출봉 실루엣, 별, 한치잡이 배 불빛 (jeju.js)
  const jeju = addJeju(THREE, scene, { isSmall });
  const moonDir = new THREE.Vector3();
  const moonHigh = new THREE.Color("#ffffff"), moonLow = new THREE.Color("#ffd9a8"); // 질수록 살짝 노을빛

  // 크기 맞추기
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // 세로로 긴 휴대폰 화면에서는 시야를 넓혀 수평선이 잘리지 않게
    camera.fov = camera.aspect < 0.8 ? 72 : 55;
    camera.updateProjectionMatrix();
    jeju.layout(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect * 170);
  }
  new ResizeObserver(() => { resize(); placeCamera(); }).observe(stage);
  resize();

  // 스크롤: 첫 화면이 붙어 있는 동안(p 0→1) 달이 수평선으로 지고 카메라가 수면 쪽으로 내려감
  const smooth = (a, b, x) => { const t = Math.min(Math.max((x - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
  function placeCamera() {
    const room = Math.max(hero.offsetHeight - stage.clientHeight, 1);
    const p = Math.min(Math.max(scrollY / room, 0), 1);
    camera.position.set(0, 3.4 - p * 1.6, 9);
    // 세로로 긴 휴대폰은 글자가 화면 아래 절반을 차지하므로 카메라를 숙여 수평선을 위로 올림
    const tilt = camera.aspect < 0.8 ? -4 : 1.4;
    camera.lookAt(0, tilt - p * 0.9, -30);
    uniforms.uCam.value.copy(camera.position);
    sky.position.copy(camera.position);

    // 달 높이: 14도 → -3도 (수평선 아래로 반쯤 잠겼다가 사라짐)
    const elev = THREE.MathUtils.degToRad(14 - 17 * smooth(0, 0.95, p));
    const az = THREE.MathUtils.degToRad(8); // 한라산과 성산 사이 바다로 지도록 오른쪽으로 살짝
    moonDir.set(Math.sin(az) * Math.cos(elev), Math.sin(elev), -Math.cos(az) * Math.cos(elev));
    uniforms.uMoon.value.copy(moonDir);
    moon.position.copy(camera.position).addScaledVector(moonDir, MOON_DIST);
    moon.material.color.copy(moonHigh).lerp(moonLow, smooth(0.3, 0.95, p));
  }
  addEventListener("scroll", placeCamera, { passive: true });
  placeCamera();

  // 마우스·손가락이 지나간 자리에 물결 만들기
  const ray = new THREE.Raycaster();
  const water = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const hit = new THREE.Vector3();
  const ndc = new THREE.Vector2();
  let lastRipple = 0;
  let lastPoint = new THREE.Vector2(9999, 9999);
  const clock = new THREE.Clock();

  function addRipple(clientX, clientY, force) {
    const rect = canvas.getBoundingClientRect();
    ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    if (!ray.ray.intersectPlane(water, hit)) return;
    const now = performance.now() / 1000;
    const moved = lastPoint.distanceTo(new THREE.Vector2(hit.x, hit.z));
    if (!force && (now - lastRipple < 0.12 || moved < 0.8)) return;
    lastRipple = now;
    lastPoint.set(hit.x, hit.z);
    ripples[rippleIndex].set(hit.x, hit.z, uniforms.uTime.value);
    rippleIndex = (rippleIndex + 1) % MAX_RIPPLES;
  }
  hero.addEventListener("pointermove", (e) => addRipple(e.clientX, e.clientY, false));
  hero.addEventListener("pointerdown", (e) => addRipple(e.clientX, e.clientY, true));

  // 화면에 안 보이거나 다른 탭에 있으면 멈춰서 배터리 아끼기
  let visible = true;
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; loop(); }).observe(hero);
  document.addEventListener("visibilitychange", loop);

  let running = false;
  function frame() {
    if (!visible || document.hidden) { running = false; clock.stop(); return; }
    uniforms.uTime.value += Math.min(clock.getDelta(), 0.05);
    jeju.update(uniforms.uTime.value);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  function loop() {
    if (running || reduceMotion) return;
    running = true;
    clock.start();
    requestAnimationFrame(frame);
  }

  hero.classList.add("live");
  if (reduceMotion) {
    // 움직임 줄이기 설정을 켠 사용자에겐 한 장면만 그려서 보여줌
    uniforms.uTime.value = 4;
    jeju.update(4);
    renderer.render(scene, camera);
    addEventListener("scroll", () => renderer.render(scene, camera), { passive: true });
  } else {
    loop();
  }
}
