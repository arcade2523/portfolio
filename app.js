// works.json을 읽어서 자기소개와 작업물 카드를 화면에 그립니다.
// 작업물을 추가할 때는 이 파일이 아니라 works.json만 고치면 됩니다.

const $ = (id) => document.getElementById(id);

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "text") node.textContent = v;
    else node.setAttribute(k, v);
  }
  for (const c of [].concat(children)) if (c) node.append(c);
  return node;
}

// 유튜브 주소(watch, shorts, youtu.be 모두)에서 영상 ID만 꺼냄
function youtubeId(url) {
  if (!url) return "";
  const m = url.match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/);
  return m ? m[1] : "";
}

function renderProfile(p) {
  $("name").textContent = p.name;
  $("tagline").textContent = p.tagline;
  $("intro").textContent = p.intro;
  $("footer-name").textContent = p.name;
  $("year").textContent = new Date().getFullYear();
  if (p.photo) $("photo").style.backgroundImage = `url("${p.photo}")`;
  else { $("photo").textContent = p.name.slice(0, 1); $("photo").classList.add("initial"); }

  $("contacts").replaceChildren();   // 검색용으로 미리 적어 둔 연락처(build_seo.py)를 지우고 다시 그림
  for (const c of p.contacts) {
    const inner = [c.icon && el("img", { src: c.icon, alt: "", width: "24", height: "24" }), el("u", { text: c.label })];
    $("contacts").append(
      c.url
        ? el("a", c.url.startsWith("http")
            ? { href: c.url, target: "_blank", rel: "noopener" }
            : { href: c.url }, inner)   // 메일·전화는 같은 창에서 앱으로 연결
        : el("span", { text: `${c.label} (준비 중)` })
    );
  }
}

// 세로 영상을 크게 보여주는 팝업
function openPlayer(w) {
  // 영상이면 플레이어, 긴 이미지(상세페이지)면 세로로 스크롤해서 보는 창
  const video = w.video
    ? el("video", { src: w.video, controls: "", autoplay: "", playsinline: "" })
    : el("div", { class: "lb-pages", tabindex: "0" }, w.pages.map((src) => el("img", { src, alt: "", loading: "lazy" })));
  const close = el("button", { class: "lb-close", "aria-label": "닫기", text: "✕" });
  const box = el("div", { class: "lightbox", role: "dialog", "aria-label": w.title }, [
    el("div", { class: "lb-inner" }, [video, el("p", { class: "lb-title", text: w.title })]),
    close,
  ]);
  const shut = () => { if (video.pause) video.pause(); box.remove(); document.body.style.overflow = ""; removeEventListener("keydown", onKey); };
  const onKey = (e) => { if (e.key === "Escape") shut(); };
  close.addEventListener("click", shut);
  box.addEventListener("click", (e) => { if (e.target === box) shut(); });
  addEventListener("keydown", onKey);
  document.body.style.overflow = "hidden";
  document.body.append(box);
  close.focus();
}

// 작업 소개 글(works.json의 article)을 읽는 창
function openArticle(w) {
  const close = el("button", { class: "lb-close", "aria-label": "닫기", text: "✕" });
  const body = el("div", { class: "art-body", tabindex: "0" }, [
    el("span", { class: "cat", text: w.category }),
    el("h2", { text: w.title }),
    w.thumb ? el("img", { class: "art-thumb", src: w.thumb, alt: "" }) : null,
    ...w.article.flatMap((s) => [
      el("h3", { text: s.h }),
      ...s.p.map((t) => el("p", { text: t })),
      s.img ? el("figure", { class: "art-shot" }, [
        el("a", { href: s.img, target: "_blank", rel: "noopener", title: "크게 보기" }, el("img", { src: s.img, alt: s.cap || "", loading: "lazy" })),
        s.cap ? el("figcaption", { text: s.cap }) : null,
      ]) : null,
    ]),
  ]);
  const box = el("div", { class: "lightbox art", role: "dialog", "aria-label": w.title }, [body, close]);
  const shut = () => { box.remove(); document.body.style.overflow = ""; removeEventListener("keydown", onKey); };
  const onKey = (e) => { if (e.key === "Escape") shut(); };
  close.addEventListener("click", shut);
  box.addEventListener("click", (e) => { if (e.target === box) shut(); });
  addEventListener("keydown", onKey);
  document.body.style.overflow = "hidden";
  document.body.append(box);
  body.focus();
}

function media(w) {
  const box = el("div", { class: "media" + (w.vertical ? " tall" : "") });
  const vid = youtubeId(w.youtube);
  const thumb = w.thumb || (vid ? `https://i.ytimg.com/vi/${vid}/hqdefault.jpg` : "");

  if (thumb) {
    // 세로 썸네일은 뒤에 흐린 같은 그림을 깔고 가운데 놓음
    if (w.vertical) box.append(el("div", { class: "blur", style: `background-image:url("${thumb}")` }));
    box.append(el("img", { src: thumb, alt: w.title, loading: "lazy" }));
  } else box.append(el("div", { class: "placeholder", text: w.status || "썸네일 준비 중" }));
  if (w.status) box.append(el("span", { class: "badge", text: w.status }));

  // 긴 이미지(상세페이지): 누르면 전체를 스크롤해서 보는 팝업
  if (w.pages) {
    const btn = el("button", { class: "view-all", "aria-label": `${w.title} 전체 보기` }, el("span", { text: "전체 보기 ↗" }));
    btn.addEventListener("click", () => openPlayer(w));
    box.append(btn);
  }

  // 사이트에 올린 영상 파일: 누르면 팝업으로 크게 재생
  if (w.video) {
    const btn = el("button", { class: "play", "aria-label": `${w.title} 재생` });
    btn.addEventListener("click", () => openPlayer(w));
    box.append(btn);
  }

  // 유튜브: 누르면 그 자리에서 재생
  if (vid) {
    const btn = el("button", { class: "play", "aria-label": `${w.title} 재생` });
    btn.addEventListener("click", () => {
      box.replaceChildren(el("iframe", {
        src: `https://www.youtube-nocookie.com/embed/${vid}?autoplay=1`,
        allow: "autoplay; encrypted-media; picture-in-picture",
        allowfullscreen: "",
        title: w.title,
      }));
    });
    box.append(btn);
  }
  return box;
}

function readMore(w) {
  const btn = el("button", { class: "read-more", type: "button", text: "자세히 보기 →" });
  btn.addEventListener("click", () => openArticle(w));
  return btn;
}

function card(w) {
  const links = (w.links || []).filter((l) => l.url);
  const vid = youtubeId(w.youtube);
  if (vid) links.unshift({ label: "유튜브에서 보기", url: w.youtube });

  const hasContent = w.thumb || vid || w.video || w.pages || w.audio || links.length || w.status;

  return el("article", { class: "card" }, [
    media(w),
    el("div", { class: "body" }, [
      el("span", { class: "cat", text: w.category }),
      el("h2", { text: w.title }),
      el("p", { class: "desc", text: w.desc }),
      w.article ? readMore(w) : null,
      w.audio ? el("audio", { controls: "", preload: "none", src: w.audio }) : null,
      links.length
        ? el("div", { class: "links" },
            links.map((l) => el("a", /^https?:/.test(l.url) ? { href: l.url, target: "_blank", rel: "noopener", text: l.label } : { href: l.url, text: l.label })))
        : null,
      hasContent ? null : el("p", { class: "soon", text: "작업물 준비 중" }),
    ]),
  ]);
}

function renderWorks(data) {
  const gen = data.genTab;
  const tabs = ["전체", ...(gen ? [gen] : []), ...data.categories];
  let current = "전체";

  const draw = () => {
    const list = current === "전체" ? data.works
      : current === gen ? data.works.filter((w) => w.gen)
      : data.works.filter((w) => w.category === current);
    $("grid").replaceChildren(...list.map(card));
    $("count").textContent = `작업물 ${list.length}개`;
    for (const b of $("tabs").children) b.setAttribute("aria-selected", b.dataset.cat === current);
  };

  for (const t of tabs) {
    const b = el("button", { class: "tab", role: "tab", "data-cat": t, text: t });
    b.addEventListener("click", () => { current = t; draw(); });
    $("tabs").append(b);
  }
  draw();
}

// 안내 비서(ask.js)가 제목으로 작업물을 여는 통로
window.portfolio = {
  works: [],
  canOpen(title) {
    const w = this.works.find((x) => x.title === title);
    return !!(w && (w.article || w.video || w.pages || youtubeId(w.youtube) || (w.links || []).some((l) => /^https?:/.test(l.url))));
  },
  open(title) {
    const w = this.works.find((x) => x.title === title);
    if (!w) return;
    if (w.article) return openArticle(w);
    if (w.video || w.pages) return openPlayer(w);
    const url = youtubeId(w.youtube) ? w.youtube : ((w.links || []).find((l) => /^https?:/.test(l.url)) || {}).url;
    if (url) window.open(url, "_blank", "noopener");
  },
};

fetch("works.json", { cache: "no-cache" })
  .then((r) => r.json())
  .then((data) => { renderProfile(data.profile); renderWorks(data); window.portfolio.works = data.works; })
  .catch((e) => {
    $("grid").textContent = "works.json을 읽지 못했습니다. 쉼표나 따옴표가 빠졌는지 확인해 주세요.";
    console.error(e);
  });
