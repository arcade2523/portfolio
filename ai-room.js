// AI 창의 「AI 회의실」 탭 + 창 열기/닫기·탭 전환: Claude × Meta Muse × 네이버 CLOVA X가 방문자가 고른 주제로 대화 (중계 서버: claud/ai-room-worker)
(() => {
  // 중계 서버 주소. 배포 후 여기에 넣는다. 비어 있으면 "준비 중" 표시.
  const WORKER_URL = "https://ai-room.jeju-ai.workers.dev";

  const LOCAL = ["localhost", "127.0.0.1"].includes(location.hostname);
  const DEMO = LOCAL && (!WORKER_URL || new URLSearchParams(location.search).has("demo"));

  const TOPICS = [
    "제주 옥돔 홍보 쇼츠 아이디어",
    "1인 크리에이터의 AI 활용법",
    "겨울 제주 하루 여행 코스",
    "AI가 만든 영상, 티 안 나게 하려면",
  ];

  const NAMES = { claude: "Claude", muse: "Muse", clova: "CLOVA X" };
  const AV = { claude: "C", muse: "M", clova: "X" };
  const ERRORS = {
    daily_limit: "오늘 회의는 모두 끝났습니다. 내일 다시 열립니다.",
    ip_limit: "오늘 열 수 있는 회의 횟수를 모두 쓰셨습니다. 내일 다시 이용해 주세요.",
    bad_topic: "주제는 2~40자로 적어 주세요.",
    ai_error: "AI 응답이 잠시 끊겼습니다. 조금 뒤 다시 시도해 주세요.",
    network: "서버에 연결하지 못했습니다. 조금 뒤 다시 시도해 주세요.",
  };

  const root = document.getElementById("ai-room");
  if (!root) return;
  const pane = document.getElementById("pane-room");
  const chips = pane.querySelector(".room-chips");
  const form = pane.querySelector(".room-form");
  const input = form.querySelector("input");
  const btn = form.querySelector("button");
  const log = pane.querySelector(".room-log");
  const status = pane.querySelector(".room-status");
  const body = pane.querySelector(".room-body");
  const fab = document.getElementById("room-fab");
  const closeBtn = root.querySelector(".room-close");
  const tabs = [...root.querySelectorAll('[role="tab"]')];

  // 탭 전환: 물어보기 ↔ AI 회의실 (진행 중인 대화는 그대로 둠)
  function showTab(tab) {
    for (const t of tabs) {
      const on = t === tab;
      t.setAttribute("aria-selected", String(on));
      document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
    }
    focusInput();
  }
  function focusInput() {
    const open = tabs.find((t) => t.getAttribute("aria-selected") === "true");
    const field = document.getElementById(open.getAttribute("aria-controls")).querySelector("input");
    (field.disabled ? closeBtn : field).focus({ preventScroll: true });
  }
  tabs.forEach((t) => t.addEventListener("click", () => showTab(t)));

  // 떠 있는 버튼 → 창 열기/닫기 (다른 스크립트도 쓰도록 밖에 내놓음)
  function openRoom() {
    root.hidden = false;
    fab.setAttribute("aria-expanded", "true");
    focusInput();
  }
  function closeRoom(keepFocus) {
    root.hidden = true;
    fab.setAttribute("aria-expanded", "false");
    if (!keepFocus) fab.focus({ preventScroll: true });
  }
  window.aiPanel = { open: openRoom, close: closeRoom };
  fab.addEventListener("click", openRoom);
  closeBtn.addEventListener("click", () => closeRoom());
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !root.hidden && !document.querySelector(".lightbox")) closeRoom(); });

  TOPICS.forEach((t) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = t;
    b.addEventListener("click", () => start(t, true));
    chips.appendChild(b);
  });

  if (!WORKER_URL && !DEMO) {
    setBusy(true);
    status.textContent = "회의실 준비 중입니다. 곧 열립니다.";
  } else if (DEMO) {
    status.textContent = "미리보기 모드: 실제 AI가 아닌 예시 문장으로 화면만 보여 줍니다.";
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    start(input.value);
  });

  let running = false;

  // 추천 주제는 미리 만들어 둔 대화(ai-room-saved.json)를 보여 줌 → 비용 0원
  let saved = null;
  const savedReady = fetch("ai-room-saved.json?v=1")
    .then((r) => (r.ok ? r.json() : []))
    .then((list) => { saved = Object.fromEntries(list.map((c) => [c.topic, c])); })
    .catch(() => { saved = {}; });

  async function start(raw, fromChip = false) {
    const topic = String(raw || "").replace(/\s+/g, " ").trim();
    if (running) return;
    if (topic.length < 2 || topic.length > 40) { status.textContent = ERRORS.bad_topic; return; }
    running = true;
    setBusy(true);
    log.innerHTML = "";
    log.hidden = false;
    if (fromChip) await savedReady;
    const rec = fromChip && saved && saved[topic];
    addTopic(rec ? `저장된 회의 · ${topic}` : `주제 · ${topic}`);
    status.textContent = "";
    let cast = rec && rec.cast ? rec.cast : ["claude", "muse"];
    let typing = addTyping("claude");

    const onLine = async (msg) => {
      if (msg.error) throw new Error(msg.error);
      if (msg.done) return;
      if (msg.cast) { cast = msg.cast.filter((w) => NAMES[w]); return; }
      typing.remove();
      addBubble(msg.who, msg.text);
      const next = cast[(cast.indexOf(msg.who) + 1) % cast.length] || "claude";
      await wait(900); // 읽을 틈
      typing = addTyping(next);
    };

    try {
      if (rec) await replay(rec, onLine);
      else if (DEMO) await demo(topic, onLine);
      else await stream(topic, onLine);
      status.textContent = "회의가 끝났습니다. 다른 주제로도 열어 보세요.";
    } catch (e) {
      status.textContent = ERRORS[e.message] || ERRORS.network;
    } finally {
      typing.remove();
      running = false;
      setBusy(false);
    }
  }

  async function stream(topic, onLine) {
    const res = await fetch(WORKER_URL.replace(/\/$/, "") + "/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topic }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || "network");
    }
    const reader = res.body.getReader();
    const dec = new TextDecoder();
    let buf = "";
    let finished = false;
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += dec.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf("\n")) >= 0) {
        const line = buf.slice(0, i).trim();
        buf = buf.slice(i + 1);
        if (!line) continue;
        const msg = JSON.parse(line);
        if (msg.done) finished = true;
        await onLine(msg);
      }
    }
    if (!finished) throw new Error("ai_error");
  }

  // 저장된 대화를 실시간처럼 한 줄씩 (글 길이에 맞춰 잠깐씩 "생각 중")
  async function replay(rec, onLine) {
    for (const l of rec.lines) {
      await wait(Math.min(2200, 700 + l.text.length * 6));
      await onLine({ who: l.who, text: l.text });
    }
    await onLine({ done: true });
  }

  // 미리보기 전용 예시 (실제 AI 응답 아님, 로컬에서만 동작)
  async function demo(topic, onLine) {
    const lines = [
      ["claude", `「${topic}」, 좋은 주제입니다. 먼저 누구를 위한 이야기인지부터 정하면 좋겠습니다. Muse는 어디서 시작하고 싶으신가요?`],
      ["muse", "저는 반대로 가장 엉뚱한 장면 하나를 먼저 떠올려 보고 싶어요. 거기서 거꾸로 이유를 붙이면 의외로 재미있는 답이 나오거든요."],
      ["clova", "두 분 의견에 한국 사정을 하나 더하면, 동네 사람들이 실제로 쓰는 말과 장소를 넣을 때 반응이 훨씬 좋습니다."],
      ["claude", "정리하면, 엉뚱하게 떠올리고 현지 감각으로 다듬어 하나만 고르는 방식입니다. 미리보기는 여기까지입니다."],
    ];
    await onLine({ cast: ["claude", "muse", "clova"] });
    for (const [who, text] of lines) {
      await wait(1100);
      await onLine({ who, text });
    }
    await onLine({ done: true });
  }

  function addTopic(topic) {
    const p = document.createElement("p");
    p.className = "room-topic";
    p.textContent = topic;
    log.appendChild(p);
  }

  function addBubble(who, text) {
    if (!NAMES[who]) return;
    const row = document.createElement("div");
    row.className = `room-msg ${who}`;
    const av = document.createElement("span");
    av.className = "room-av";
    av.textContent = AV[who];
    av.setAttribute("aria-hidden", "true");
    const body = document.createElement("div");
    const name = document.createElement("b");
    name.textContent = NAMES[who];
    const p = document.createElement("p");
    p.textContent = text;
    body.append(name, p);
    row.append(av, body);
    log.appendChild(row);
    scrollLog();
  }

  function addTyping(who) {
    const row = document.createElement("div");
    row.className = `room-msg ${who} typing`;
    row.innerHTML = `<span class="room-av" aria-hidden="true">${AV[who]}</span><div><b>${NAMES[who]}</b><p><i></i><i></i><i></i></p></div>`;
    row.setAttribute("aria-label", `${NAMES[who]} 생각 중`);
    log.appendChild(row);
    scrollLog();
    return row;
  }

  function scrollLog() { body.scrollTop = body.scrollHeight; }

  function setBusy(on) {
    btn.disabled = on;
    input.disabled = on;
    chips.querySelectorAll("button").forEach((b) => (b.disabled = on));
  }

  function wait(ms) { return new Promise((r) => setTimeout(r, ms)); }
})();
