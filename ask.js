// AI 창의 「물어보기」 탭: 방문자 질문에 Claude가 포트폴리오(works.json)만 보고 답함 (중계 서버: claud/ai-room-worker의 /ask)
(() => {
  const WORKER_URL = "https://ai-room.jeju-ai.workers.dev";
  const LOCAL = ["localhost", "127.0.0.1"].includes(location.hostname);
  const DEMO = LOCAL && new URLSearchParams(location.search).has("demo");

  const SUGGEST = [
    "어떤 작업을 하시나요?",
    "식당 홍보 영상도 만드시나요?",
    "쇼핑몰 업무 자동화는 뭘 해 주나요?",
    "작업 문의는 어떻게 하나요?",
  ];
  const ERRORS = {
    daily_limit: "오늘 질문 접수가 모두 끝났습니다. 내일 다시 이용해 주세요.",
    ip_limit: "오늘 하실 수 있는 질문 횟수를 모두 쓰셨습니다. 내일 다시 이용해 주세요.",
    bad_question: "질문은 2~200자로 적어 주세요.",
    ai_error: "답을 만들지 못했습니다. 조금 뒤 다시 시도해 주세요.",
    network: "서버에 연결하지 못했습니다. 조금 뒤 다시 시도해 주세요.",
  };

  const pane = document.getElementById("pane-ask");
  if (!pane) return;
  const chips = pane.querySelector(".room-chips");
  const form = pane.querySelector(".room-form");
  const input = form.querySelector("input");
  const btn = form.querySelector("button");
  const log = pane.querySelector(".room-log");
  const status = pane.querySelector(".room-status");
  const body = pane.querySelector(".room-body");

  const history = []; // {role, text} — 앞 대화를 이어서 묻도록 최근 몇 개만 서버에 보냄
  let busy = false;

  SUGGEST.forEach((q) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = q;
    b.addEventListener("click", () => ask(q));
    chips.appendChild(b);
  });
  if (DEMO) status.textContent = "미리보기 모드: 실제 AI가 아닌 예시 답변입니다.";

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    ask(input.value);
  });

  async function ask(raw) {
    const q = String(raw || "").replace(/\s+/g, " ").trim();
    if (busy) return;
    if (q.length < 2 || q.length > 200) { status.textContent = ERRORS.bad_question; return; }
    busy = true;
    setBusy(true);
    status.textContent = "";
    input.value = "";
    addMine(q);
    const typing = addTyping();
    try {
      const data = DEMO ? await demo(q) : await post(q);
      typing.remove();
      addAnswer(data.answer, data.works || []);
      history.push({ role: "user", text: q }, { role: "assistant", text: data.answer });
      if (history.length > 6) history.splice(0, history.length - 6);
    } catch (e) {
      typing.remove();
      status.textContent = ERRORS[e.message] || ERRORS.network;
    } finally {
      busy = false;
      setBusy(false);
      input.focus({ preventScroll: true });
    }
  }

  async function post(q) {
    const res = await fetch(WORKER_URL + "/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ q, history }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.answer) throw new Error(data.error || "network");
    return data;
  }

  // 미리보기 전용 예시 (로컬에서 ?demo 일 때만)
  async function demo(q) {
    await new Promise((r) => setTimeout(r, 900));
    return {
      answer: `「${q}」에 대한 예시 답변입니다. 실제로는 Claude가 포트폴리오 내용만 보고 답하고, 관련 작업물을 아래 버튼으로 보여 줍니다.`,
      works: ["홍열이네 크리스마스 산타 쇼츠 4부작", "주문·입고 자동 기록 · 쇼핑몰 운영판"],
    };
  }

  function addMine(text) {
    const row = document.createElement("div");
    row.className = "room-msg me";
    const p = document.createElement("p");
    p.textContent = text;
    row.append(p);
    log.appendChild(row);
    scroll();
  }

  function addAnswer(text, works) {
    const row = document.createElement("div");
    row.className = "room-msg claude";
    row.innerHTML = '<span class="room-av" aria-hidden="true">C</span><div><b>안내 비서 · Claude</b><p></p></div>';
    row.querySelector("p").textContent = text;
    const open = works.filter((t) => window.portfolio && window.portfolio.canOpen(t));
    if (open.length) {
      const box = document.createElement("div");
      box.className = "ask-works";
      for (const t of open) {
        const b = document.createElement("button");
        b.type = "button";
        b.textContent = "▶ " + t;
        b.addEventListener("click", () => window.portfolio.open(t));
        box.appendChild(b);
      }
      row.lastElementChild.appendChild(box);
    }
    log.appendChild(row);
    scroll();
  }

  function addTyping() {
    const row = document.createElement("div");
    row.className = "room-msg claude typing";
    row.innerHTML = '<span class="room-av" aria-hidden="true">C</span><div><b>안내 비서 · Claude</b><p><i></i><i></i><i></i></p></div>';
    row.setAttribute("aria-label", "답변 작성 중");
    log.appendChild(row);
    scroll();
    return row;
  }

  function scroll() { body.scrollTop = body.scrollHeight; }

  function setBusy(on) {
    btn.disabled = on;
    input.disabled = on;
    chips.querySelectorAll("button").forEach((b) => (b.disabled = on));
  }
})();
