// 제주 바다 풍경 소품: 한라산·성산일출봉 실루엣, 별, 한치잡이 배 불빛
// ocean.js가 불러서 씁니다. 모양을 바꾸고 싶으면 아래 숫자만 고치면 됩니다.

// 실루엣 하나 만들기: points = [[x, y], ...] (왼쪽에서 오른쪽으로, 아래는 자동으로 막힘)
function silhouette(THREE, points, { color, haze, hazeHeight }) {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], -2);
  for (const [x, y] of points) shape.lineTo(x, y);
  shape.lineTo(points[points.length - 1][0], -2);
  shape.closePath();
  const geo = new THREE.ShapeGeometry(shape, 1);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uHaze: { value: new THREE.Color(haze) },
      uHazeH: { value: hazeHeight },
    },
    vertexShader: /* glsl */ `
      varying float vY;
      void main() { vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    // 아래쪽은 바다 안개에 묻히고, 위로 갈수록 진한 산 색
    fragmentShader: /* glsl */ `
      uniform vec3 uColor, uHaze; uniform float uHazeH;
      varying float vY;
      void main() { gl_FragColor = vec4(mix(uHaze, uColor, smoothstep(-0.5, uHazeH, vY)), 1.0); }
    `,
  });
  return new THREE.Mesh(geo, mat);
}

// 한라산: 완만하게 넓은 방패 모양 + 꼭대기 백록담 홈 + 옆구리의 작은 오름들
function hallasanPoints() {
  const W = 66, H = 19, pts = [];
  const oreums = [[-40, 0.9, 2.6], [-26, 0.6, 2.0], [24, 0.8, 2.4], [40, 0.6, 2.0]];
  for (let i = 0; i <= 200; i++) {
    const x = -W + (2 * W * i) / 200;
    const u = Math.abs(x) / W;
    let y = H * Math.pow(1 - u * u, 2.2);          // 넓게 퍼진 완만한 경사
    y += 1.6 * Math.exp(-((x / 5.5) ** 2));       // 정상부가 살짝 솟음
    if (Math.abs(x) < 2.6) y -= 0.7 * Math.cos((Math.PI / 2) * (x / 2.6)); // 백록담 분화구 홈
    for (const [ox, oh, ow] of oreums) y += oh * Math.exp(-(((x - ox) / ow) ** 2));
    pts.push([x, y]);
  }
  return pts;
}

// 성산일출봉: 사다리꼴 분화구 봉우리 + 톱니 같은 꼭대기 + 왼쪽으로 낮게 이어진 땅(터진목)
function seongsanPoints() {
  const k = 1.15;
  const pts = [[-22, 0.2], [-17, 0.6], [-14, 0.9], [-11.5, 1.5], [-10, 2.9], [-8.6, 4.8], [-7.4, 6.4], [-6.8, 7.0]];
  // 꼭대기 가장자리는 낮게 울퉁불퉁 (가장자리가 조금 높고 가운데가 살짝 낮은 그릇 모양)
  const crown = [7.35, 7.1, 7.3, 7.05, 7.15, 6.95, 7.05, 6.9, 7.0, 6.95, 7.1, 7.0, 7.2, 7.05, 7.3, 7.15, 7.4];
  crown.forEach((h, i) => pts.push([-6.4 + (12.8 * i) / (crown.length - 1), h]));
  pts.push([7.3, 6.7], [8.3, 5.4], [9.4, 3.6], [10.8, 1.8], [12.6, 0.7], [15, 0.2], [18, 0]);
  return pts.map(([x, y]) => [x * k, y * k]);
}

export function addJeju(THREE, scene, { isSmall }) {
  const group = new THREE.Group();
  scene.add(group);

  // 멀리 있는 한라산은 더 옅게(공기 원근), 가까운 성산은 더 진하게
  const halla = silhouette(THREE, hallasanPoints(), { color: "#122435", haze: "#22394b", hazeHeight: 9 });
  halla.position.set(-60, -0.6, -178);
  const seong = silhouette(THREE, seongsanPoints(), { color: "#0b1826", haze: "#1f3446", hazeHeight: 5 });
  seong.position.set(55, -0.6, -150);
  group.add(halla, seong);

  // 별: 하늘 위쪽에 흩뿌리고 천천히 반짝임
  const N = isSmall ? 220 : 420;
  const pos = new Float32Array(N * 3), seed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const az = (Math.random() - 0.5) * 2.4;          // 좌우 범위
    const el = 0.06 + Math.pow(Math.random(), 0.8) * 1.0; // 높이 (수평선 바로 위는 적게)
    const r = 320;
    pos.set([Math.sin(az) * Math.cos(el) * r, Math.sin(el) * r, -Math.cos(az) * Math.cos(el) * r], i * 3);
    seed[i] = Math.random();
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  starGeo.setAttribute("seed", new THREE.BufferAttribute(seed, 1));
  const starMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { uTime: { value: 0 }, uPx: { value: Math.min(devicePixelRatio, 2) } },
    vertexShader: /* glsl */ `
      attribute float seed; uniform float uTime, uPx; varying float vA;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float tw = 0.65 + 0.35 * sin(uTime * (0.6 + seed * 1.6) + seed * 40.0);
        float h = smoothstep(10.0, 70.0, position.y);  // 수평선 근처 별은 흐리게
        vA = tw * h * (0.35 + 0.65 * seed);
        gl_PointSize = (1.0 + seed * 1.6) * uPx;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vA;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        gl_FragColor = vec4(vec3(0.85, 0.92, 1.0), vA * smoothstep(0.5, 0.1, d));
      }
    `,
  });
  const stars = new THREE.Points(starGeo, starMat);
  stars.renderOrder = -1;
  scene.add(stars);

  // 한치잡이 배 불빛(집어등): 수평선 근처에 따뜻한 불빛 몇 개
  const glow = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d");
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, "rgba(255,248,225,1)");
    r.addColorStop(0.15, "rgba(255,236,190,0.85)");
    r.addColorStop(0.45, "rgba(255,214,150,0.18)");
    r.addColorStop(1, "rgba(255,214,150,0)");
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const boats = [[-14, -128], [-5, -140], [12, -122], [22, -135], [33, -126], [-30, -132]].map(([x, z], i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    s.position.set(x, 0.6, z);
    s.scale.setScalar(3.2 + (i % 3) * 0.6);
    s.userData = { x, phase: i * 1.7 };
    group.add(s);
    return s;
  });

  return {
    // 화면 폭에 맞춰 산 위치 조정 (휴대폰처럼 좁으면 안쪽으로)
    layout(halfWidthAt170) {
      const hw = halfWidthAt170;
      halla.position.x = -Math.min(62, hw * 0.6); // 달이 지는 자리(오른쪽 살짝)는 비워둠
      seong.position.x = Math.min(55, hw * 0.62);
      for (const b of boats) b.position.x = b.userData.x * Math.min(1, hw / 70);
    },
    update(t) {
      starMat.uniforms.uTime.value = t;
      for (const b of boats) {
        b.position.y = 0.6 + Math.sin(t * 0.8 + b.userData.phase) * 0.12;
        b.material.opacity = 0.85 + Math.sin(t * 2.3 + b.userData.phase * 3) * 0.12;
      }
    },
  };
}
