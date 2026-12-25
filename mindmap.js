// 메인 화면 "지금 하는 일" 3D 파티클 마인드맵
// - 내용은 works.json의 "mindmap"에서 읽습니다 (큰 공 = 주제, children = 세부 꼭지).
// - 공을 누르면 그 공에 가지를 붙일 수 있습니다. 붙인 가지는 이 브라우저에만 저장됩니다(localStorage).
//   모든 방문자에게 보이게 하려면 works.json의 children에 적으세요.
(() => {
  const canvas = document.getElementById("mindmap");
  const panel = document.getElementById("mm-panel");
  const selEl = document.getElementById("mm-sel");
  const input = document.getElementById("mm-input");
  const err = document.getElementById("mm-err");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const STORE = "mindmap-added-v2";

  const N = [], by = {};
  let seq = 0;
  function addNode(label, parent, color, extra) {
    const p = parent ? by[parent] : null;
    const id = "n" + seq++;
    const n = {
      id, label, parent, lv: p ? p.lv + 1 : 0, color: color || (p ? p.color : "#B3B3B3"),
      x: (p ? p.x : 0) + (Math.random() - .5) * 60, y: (p ? p.y : 0) + (Math.random() - .5) * 60, z: (p ? p.z : 0) + (Math.random() - .5) * 60,
      vx: 0, vy: 0, vz: 0, spin: Math.random() * 6, born: performance.now(), ...extra,
    };
    N.push(n); by[id] = n; return n;
  }
  const keyOf = (n) => (n.parent ? keyOf(by[n.parent]) + "/" : "") + n.label;

  function build(m) {
    const root = addNode(m.center || "지금 하는 일", null, "#B3B3B3");
    const topics = m.topics || [];
    topics.forEach((t, i) => {
      // 큰 공은 구 표면에 고르게 놓고, 세부 꼭지는 그 바깥쪽에서 시작
      const y = 1 - 2 * (i + .5) / topics.length, r = Math.sqrt(1 - y * y), a = i * 2.39996;
      const dir = [Math.cos(a) * r, y * .7, Math.sin(a) * r];
      const big = addNode(t.label, root.id, t.color, { x: dir[0] * 135, y: dir[1] * 135, z: dir[2] * 135 });
      for (const c of t.children || []) addNode(c, big.id, null, {
        x: dir[0] * 200 + (Math.random() - .5) * 50, y: dir[1] * 200 + (Math.random() - .5) * 50, z: dir[2] * 200 + (Math.random() - .5) * 50 });
    });
    let saved = [];
    try { saved = JSON.parse(localStorage.getItem(STORE) || "[]"); } catch {}
    for (const s of saved) {
      const parent = N.find((n) => keyOf(n) === s.parent);
      if (parent) addNode(s.label, parent.id, null, { mine: true });
    }
  }

  let W, H, dpr, scale = 1, cxs, cys;
  function size() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const wide = matchMedia("(min-width: 901px)").matches;   // style.css의 글 폭 제한과 같은 기준
    // 넓은 화면: 소개 글 오른쪽 끝부터 화면 끝까지의 빈칸 가운데에 놓음 (글과 겹치지 않게)
    const intro = document.getElementById("intro");
    const left = wide && intro ? intro.getBoundingClientRect().right - canvas.getBoundingClientRect().left + 16 : 0;
    const room = W - left;
    cxs = left + room / 2;
    // 휴대폰: 프로필 글 위쪽 빈칸 안에 들어가도록 맞춤
    const top = document.querySelector(".hero-content")?.offsetTop || H * 0.5;
    cys = wide ? H * 0.46 : Math.min(H * 0.34, top * 0.54);
    scale = Math.max(0.55, Math.min(1.25, (wide ? H : Math.min(W, H * 0.6, top * 1.15)) / 540));
    if (wide && N.length) {
      // 한 바퀴 도는 동안 가장 멀리 나가는 공 + 이름표 절반(50px)이 빈칸 안에 들어오는 크기
      const far = Math.min(500, Math.max(...N.map((n) => Math.hypot(n.x, n.z))));
      scale = Math.max(0.55, Math.min(scale, (room / 2 - 50) / (far / Math.sqrt(1 - (far / 600) ** 2))));
    }
  }
  addEventListener("resize", size);

  const R = (n) => (n.lv === 0 ? 24 : n.lv === 1 ? 17 : 9);
  const rgba = (h, a) => { const v = parseInt(h.slice(1), 16); return `rgba(${v >> 16},${(v >> 8) & 255},${v & 255},${a})`; };
  const mkS = (k) => Array.from({ length: k }, (_, i) => { const y = 1 - 2 * (i + .5) / k, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
  const SPH = [mkS(90), mkS(60), mkS(30)];
  const stars = Array.from({ length: 140 }, () => [Math.random(), Math.random(), Math.random() * 1.1 + .2, Math.random() * 6]);

  function step() {
    for (let i = 0; i < N.length; i++) for (let j = i + 1; j < N.length; j++) {
      const a = N[i], b = N[j];
      let dx = a.x - b.x, dy = a.y - b.y, dz = a.z - b.z;
      const d2 = dx * dx + dy * dy + dz * dz + 1, d = Math.sqrt(d2), f = 2400 / d2;
      dx /= d; dy /= d; dz /= d;
      a.vx += dx * f; a.vy += dy * f; a.vz += dz * f; b.vx -= dx * f; b.vy -= dy * f; b.vz -= dz * f;
    }
    for (const n of N) {
      if (n.parent) {
        const p = by[n.parent], L = n.lv === 1 ? 135 : 62;
        const dx = p.x - n.x, dy = p.y - n.y, dz = p.z - n.z, d = Math.hypot(dx, dy, dz) + .01, k = (d - L) * .02;
        n.vx += dx / d * k; n.vy += dy / d * k; n.vz += dz / d * k;
        p.vx -= dx / d * k * .3; p.vy -= dy / d * k * .3; p.vz -= dz / d * k * .3;
      }
      n.vx -= n.x * .002; n.vy -= n.y * .002; n.vz -= n.z * .002;
    }
    for (const n of N) {
      if (!n.lv) { n.x = n.y = n.z = n.vx = n.vy = n.vz = 0; continue; }
      n.vx *= .82; n.vy *= .82; n.vz *= .82; n.x += n.vx; n.y += n.vy; n.z += n.vz;
    }
  }

  let ay = 0, ax = -.25, drag = null, moved = 0, hover = null, selected = null, proj = [], speed = 0;
  function project(n, t) {
    const b = reduceMotion ? 0 : Math.sin(t / 2400 + n.spin) * 3;
    const x = n.x, y = n.y + b, z = n.z;
    const cy = Math.cos(ay), sy = Math.sin(ay), x1 = x * cy - z * sy, z1 = x * sy + z * cy;
    const cx = Math.cos(ax), sx = Math.sin(ax), y1 = y * cx - z1 * sx, z2 = y * sx + z1 * cx;
    const s = 600 / (600 + z2) * scale;
    return { n, sx: cxs + x1 * s, sy: cys + y1 * s, s, z: z2 };
  }
  function ball(x, y, r, col, a, pts) {
    const ca = Math.cos(a), sa = Math.sin(a);
    for (const [px, py, pz] of pts) {
      const qx = px * ca - pz * sa, qz = px * sa + pz * ca, d = (qz + 1) / 2;
      ctx.fillStyle = rgba(col, .2 + .8 * (1 - d));
      ctx.beginPath(); ctx.arc(x + qx * r, y + py * r, Math.max(.7, r * .065 * (1.3 - d)), 0, 7); ctx.fill();
    }
  }

  function draw(t) {
    step();
    const still = drag || hover || selected || reduceMotion;
    speed += ((still ? 0 : .0004) - speed) * .05;
    if (!drag) ay += speed;
    ctx.clearRect(0, 0, W, H);
    for (const [sx, sy, sr, ph] of stars) {
      ctx.fillStyle = `rgba(255,255,255,${.12 + .28 * Math.sin(t / 2500 + ph) ** 2})`;
      ctx.beginPath(); ctx.arc(sx * W, sy * H, sr, 0, 7); ctx.fill();
    }
    proj = N.map((n) => project(n, t));
    const P = {}; for (const p of proj) P[p.n.id] = p;
    for (const p of proj) {
      if (!p.n.parent) continue;
      const q = P[p.n.parent];
      ctx.strokeStyle = rgba(p.n.color, .3); ctx.lineWidth = p.n.lv === 1 ? 1.3 : .8;
      ctx.beginPath(); ctx.moveTo(p.sx, p.sy); ctx.lineTo(q.sx, q.sy); ctx.stroke();
    }
    for (const p of [...proj].sort((a, b) => b.z - a.z)) {
      const n = p.n, grow = Math.min(1, (t - n.born) / 600), r = R(n) * p.s * grow, dep = Math.max(.35, Math.min(1, p.s / scale));
      ctx.globalAlpha = dep;
      ball(p.sx, p.sy, r, n.color, reduceMotion ? n.spin : t / 9000 + n.spin, SPH[Math.min(2, n.lv)]);
      if (n === selected || n === hover) {
        ctx.globalAlpha = 1; ctx.strokeStyle = n === selected ? "#ffffff" : "rgba(255,255,255,.5)"; ctx.lineWidth = n === selected ? 1.5 : 1;
        ctx.beginPath(); ctx.arc(p.sx, p.sy, r + 5, 0, 7); ctx.stroke();
      }
      // 좁은 화면에서는 세부 꼭지 이름을 숨기고, 그 큰 공(또는 꼭지 자신)을 눌렀을 때만 보여줌
      if (W < 640 && n.lv >= 2 && !(selected && (selected === n || selected.id === n.parent))) continue;
      ctx.globalAlpha = Math.max(.5, dep);
      ctx.font = (n.lv <= 1 ? "600 13px" : "12px") + ' "Pretendard Variable", Pretendard, sans-serif';
      ctx.textAlign = "center";
      const w = ctx.measureText(n.label).width;
      ctx.fillStyle = "rgba(14,15,17,.75)"; ctx.fillRect(p.sx - w / 2 - 4, p.sy + r + 3, w + 8, 17);
      ctx.fillStyle = n.lv <= 1 ? "#f2f3f5" : "#b8bec7"; ctx.fillText(n.label, p.sx, p.sy + r + 16);
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(draw);
  }

  function hit(e) {
    const b = canvas.getBoundingClientRect(), mx = e.clientX - b.left, my = e.clientY - b.top;
    let best = null, bz = 1e9;
    for (const p of proj) { const r = R(p.n) * p.s + 6; if ((p.sx - mx) ** 2 + (p.sy - my) ** 2 < r * r && p.z < bz) { bz = p.z; best = p.n; } }
    return best;
  }
  function select(n) {
    selected = n;
    panel.hidden = !n; err.textContent = "";
    if (n) { selEl.textContent = n.label; input.value = ""; if (matchMedia("(pointer: fine)").matches) input.focus(); }
  }
  canvas.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, y: e.clientY }; moved = 0; });
  addEventListener("pointerup", (e) => {
    if (drag && moved < 6 && e.target === canvas) select(hit(e));
    drag = null;
  });
  canvas.addEventListener("pointermove", (e) => {
    if (drag) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      moved += Math.abs(dx) + Math.abs(dy);
      ay += dx * .006; ax = Math.max(-1.4, Math.min(1.4, ax + dy * .006));
      drag = { x: e.clientX, y: e.clientY };
    } else if (e.pointerType === "mouse") {
      hover = hit(e); canvas.style.cursor = hover ? "pointer" : "grab";
    }
  });
  canvas.addEventListener("pointerleave", () => { hover = null; });

  function addBranch() {
    if (!selected) return;
    const v = input.value.trim();
    if (!v) { err.textContent = "가지 이름을 입력하세요"; return; }
    if (v.length > 20) { err.textContent = "20자 안으로 적어 주세요"; return; }
    const n = addNode(v, selected.id, null, { mine: true });
    let saved = [];
    try { saved = JSON.parse(localStorage.getItem(STORE) || "[]"); } catch {}
    saved.push({ parent: keyOf(selected), label: v });
    try { localStorage.setItem(STORE, JSON.stringify(saved)); } catch {}
    input.value = ""; err.textContent = "";
    return n;
  }
  document.getElementById("mm-add").addEventListener("click", addBranch);
  document.getElementById("mm-close").addEventListener("click", () => select(null));
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") addBranch(); if (e.key === "Escape") select(null); });
  input.addEventListener("input", () => { err.textContent = ""; });

  fetch("works.json", { cache: "no-cache" })
    .then((r) => r.json())
    .then((d) => { if (!d.mindmap) return; build(d.mindmap); for (let i = 0; i < 400; i++) step(); for (const n of N) n.born = 0; size(); requestAnimationFrame(draw); })
    .catch((e) => console.error("마인드맵을 불러오지 못했습니다.", e));
})();
