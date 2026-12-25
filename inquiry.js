// 업체 문의 창. 적은 내용은 서버에 저장하지 않고, 방문자의 문자·메일 앱에 옮겨 적어 준다.
(() => {
  const dlg = document.getElementById("inquiry"), form = document.getElementById("iq-form");
  const main = document.getElementById("iq-open"), bar = document.getElementById("iq-float");
  const note = document.getElementById("iq-note");
  if (!dlg || !dlg.showModal) return;   // 오래된 브라우저에서는 버튼이 그대로 전화로 연결됨
  const TEL = main.getAttribute("href").slice(4);
  const phone = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  const open = (e) => { if (e) e.preventDefault(); note.textContent = ""; if (!dlg.open) dlg.showModal(); };
  main.addEventListener("click", open);
  bar.addEventListener("click", open);
  document.getElementById("iq-close").addEventListener("click", () => dlg.close());
  dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  const byHash = () => { if (location.hash === "#inquiry") open(); };
  addEventListener("hashchange", byHash);
  byHash();

  // 첫 화면의 문의 버튼이 안 보일 때만 왼쪽 아래 버튼을 띄움
  new IntersectionObserver(([x]) => { bar.hidden = x.isIntersecting; }).observe(main);

  const message = () => {
    const d = new FormData(form), need = d.getAll("need").join(", ");
    return ["[JEJU-AI 업체 문의]", `가게 이름: ${d.get("shop").trim()}`,
      need && `필요한 일: ${need}`, d.get("memo").trim() && `내용: ${d.get("memo").trim()}`].filter(Boolean).join("\n");
  };
  const mail = () => document.querySelector('#contacts a[href^="mailto:"]');

  document.getElementById("iq-send").textContent = phone ? "문자로 보내기" : "메일로 보내기";
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const body = encodeURIComponent(message());
    if (phone) {
      location.href = `sms:${TEL.replace(/-/g, "")}?&body=${body}`;
      note.textContent = "문자 앱이 열리면 전송을 눌러야 문의가 접수됩니다.";
    } else if (mail()) {
      location.href = `${mail().getAttribute("href")}?subject=${encodeURIComponent("JEJU-AI 업체 문의")}&body=${body}`;
      note.textContent = `메일 앱이 열리면 전송을 눌러야 문의가 접수됩니다. 열리지 않으면 내용을 복사해 ${TEL}로 문자를 보내면 됩니다.`;
    } else note.textContent = `내용을 복사해 ${TEL}로 문자를 보내면 됩니다.`;
  });
  document.getElementById("iq-copy").addEventListener("click", async () => {
    if (!form.reportValidity()) return;
    try { await navigator.clipboard.writeText(message()); note.textContent = `복사했습니다. ${TEL}로 보내는 문자에 붙여 넣으면 됩니다.`; }
    catch { note.textContent = `복사하지 못했습니다. ${TEL}로 전화 또는 문자 문의가 가능합니다.`; }
  });
})();
