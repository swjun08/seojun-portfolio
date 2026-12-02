/* 이편한자막 유튜브 데모 — easysub.kr의 lib/demo.js(mountYouTubeDemo)를 그대로 옮긴 것.
   달라진 점: 수어사전 조회 API 대신, 데모 낱말 12개의 국립국어원 한국수어사전 영상 주소를 미리 받아 넣었다(2026-12-02).
   자막 모드(원문·쉬운말·수어 어순) 전환, 오른쪽 스크립트 패널, 낱말을 누르면 수어 영상. */

const LOGO = "img/es-logo-mark.png";

const SIGN = (path, no) => ({
  videoUrl: `https://sldict.korean.go.kr/multimedia/multimedia_files/convert/${path}_700X466.mp4`,
  pageUrl: `https://sldict.korean.go.kr/front/sign/signContentsView.do?origin_no=${no}&top_category=CTE`,
});
const SIGNS = {
  "내일": SIGN("20191014/627261/MOV000251976", 6442),
  "아침": SIGN("20191015/627813/MOV000239897", 2231),
  "바람": SIGN("20200824/735134/MOV000241109", 2116),
  "비": SIGN("20191014/627272/MOV000253082", 6463),
  "내리다": SIGN("20191011/626618/MOV000251848", 6177),
  "우산": SIGN("20191029/632244/MOV000255031", 12059),
  "챙기다": SIGN("20191016/628158/MOV000257528", 7480),
  "학교": SIGN("20191001/623672/MOV000236222", 1352),
  "춥다": SIGN("20191016/628264/MOV000259166", 9670),
  "따뜻하다": SIGN("20191015/627650/MOV000241390", 1722),
  "옷": SIGN("20191016/628023/MOV000256765", 7160),
  "준비": SIGN("20191016/628158/MOV000257528", 7480),
};
const lookupSign = (term) => Promise.resolve(SIGNS[term] ? [SIGNS[term]] : []);

function h(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === "class") node.className = v;
    else if (k === "text") node.textContent = v;
    else if (k === "html") node.innerHTML = v;
    else if (k.startsWith("on") && typeof v === "function") node.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k in node && typeof v !== "string") node[k] = v;
    else node.setAttribute(k, v === true ? "" : v);
  }
  for (const c of children.flat(Infinity)) {
    if (c === null || c === undefined || c === false) continue;
    node.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return node;
}

const SVG = {
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13l10.5-6.5z"/></svg>',
  speaker: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>',
  chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/></svg>',
  book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M6 3.5h12v17l-6-4-6 4z"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
  back: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m15 18-6-6 6-6"/></svg>',
  search: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
};
const icon = (name) => h("i", { html: SVG[name], "aria-hidden": "true" });
const zoomOf = (el) => el.getBoundingClientRect().width / el.offsetWidth || 1;

function speak(text) {
  if (!("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "ko-KR";
  u.rate = 0.95;
  speechSynthesis.speak(u);
}

// 수어 영상은 화면에 보일 때만 받고 보일 때만 재생한다
const videoIO = "IntersectionObserver" in window && new IntersectionObserver((es) => es.forEach(({ target: v, isIntersecting }) => {
  if (isIntersecting) {
    if (!v.src) v.src = v.dataset.src;
    v.play().catch(() => {});
  } else v.pause();
}), { rootMargin: "200px 0px" });

function stage(it, word, { badge } = {}) {
  const box = h("div", { class: "yw-stage" });
  if (!it) { box.textContent = `‘${word}’은(는) 한국수어사전에 영상이 없어요`; return box; }
  const v = h("video", { muted: true, loop: true, playsInline: true, preload: "none", "data-src": it.videoUrl, "aria-label": `${word} 수어 영상` });
  v.muted = true;
  box.replaceChildren(v, badge ? h("span", { class: "yw-badge", text: badge }) : "");
  if (videoIO) videoIO.observe(v);
  else { v.src = it.videoUrl; v.play().catch(() => {}); }
  return box;
}

function weatherScene() {
  const RAIN = '<svg viewBox="0 0 32 32" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M9 20a6 6 0 0 1 .6-12A7.5 7.5 0 0 1 24 10.5 4.8 4.8 0 0 1 23.5 20z" fill="#fff" stroke="#9fb2c8" stroke-width="1.6"/><path d="M11 24l-1.5 3M16.5 24L15 27M22 24l-1.5 3" stroke="#1366e4" stroke-width="2"/></svg>';
  const WIND = '<svg viewBox="0 0 32 32" fill="none" stroke="#5b6b80" stroke-width="2.2" stroke-linecap="round"><path d="M4 12h15a4 4 0 1 0-4-4M4 18h20a4 4 0 1 1-4 4M4 24h9"/></svg>';
  const city = (name, ic, lo, hi) => h("div", { class: "yw-city" }, h("b", { text: name }), h("i", { html: ic }), h("span", {}, h("em", { text: `${lo}°` }), ` / ${hi}°`));
  return h("div", { class: "yt-scene yt-weather", "aria-hidden": "true" },
    h("p", { class: "yw-head" }, h("b", { text: "10월 1일 수요일" }), "전국 비바람"),
    h("div", { class: "yw-cities" }, city("서울", RAIN, 7, 12), city("대전", RAIN, 8, 14), city("광주", RAIN, 11, 16), city("부산", WIND, 13, 18)));
}

function browser(url, body) {
  return h("div", { class: "dm dm-browser" },
    h("div", { class: "dm-bar" },
      h("span", { class: "dm-dots" }, h("i"), h("i"), h("i")),
      h("span", { class: "dm-url", text: url }),
      h("span", { class: "dm-ext" }, h("img", { src: LOGO, alt: "" }))),
    body);
}

function modeSeg(cls, onPick) {
  const seg = h("div", { class: `dm-seg ${cls}`, role: "group", "aria-label": "자막 모드" },
    [["original", "원문"], ["easy", "쉬운말"], ["ksl", "수어 어순"]].map(([m, label]) =>
      h("button", { type: "button", "data-m": m, text: label, onClick: () => onPick(m) })));
  seg.sync = (mode) => {
    seg.dataset.mode = mode;
    seg.style.setProperty("--i", String(["original", "easy", "ksl"].indexOf(mode)));
    seg.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.m === mode)));
  };
  return seg;
}

// 낱말은 "보이는 글=찾을 말"(찾을 말이 없으면 누를 수 없음)
const LINES = [
  { t: 3, original: "내일=내일 아침에는=아침 전국에 강한 바람과=바람 함께 비가=비 내리겠습니다.=내리다",
    easy: "내일=내일 아침에는=아침 온 나라에 바람이=바람 세게 불고 비가=비 와요.",
    ksl: "내일=내일 아침=아침 전국 바람=바람 강하다 비=비 내리다=내리다" },
  { t: 9, original: "출근길에는 우산을=우산 꼭 챙기시기=챙기다 바랍니다.",
    easy: "회사나 학교=학교 갈 때 우산을=우산 꼭 챙기세요.=챙기다",
    ksl: "출근 때 우산=우산 꼭 챙기다=챙기다" },
  { t: 14, original: "낮부터는 기온이 크게 떨어져 추워지겠습니다.=춥다",
    easy: "낮부터는 많이 추워져요.=춥다",
    ksl: "낮 부터 기온 많이 떨어지다 춥다=춥다" },
  { t: 20, original: "따뜻한=따뜻하다 옷을=옷 준비하시는=준비 것이 좋겠습니다.",
    easy: "따뜻한=따뜻하다 옷을=옷 입으세요.=옷",
    ksl: "따뜻하다=따뜻하다 옷=옷 준비=준비 좋다" },
  { t: 26, original: "아침=아침 기온은 영하로 떨어지는 곳이 많겠습니다.",
    easy: "아침에는=아침 아주 추운=춥다 곳이 많아요.",
    ksl: "아침=아침 기온 영하 떨어지다 곳 많다" },
  { t: 32, original: "학교=학교 가는 길 빙판에 주의하시기 바랍니다.",
    easy: "학교=학교 가는 길이 미끄러우니 조심하세요.",
    ksl: "학교=학교 가다 길 미끄럽다 조심" },
];
const TOTAL = 38;
const time = (s) => `0:${String(s).padStart(2, "0")}`;

function mountYouTubeDemo(root, { autoplay = true } = {}) {
  const S = { mode: "original", line: 0, word: null, playing: autoplay, resume: autoplay };
  const cap = h("p", { class: "yt-cap", "aria-live": "polite" });
  const track = h("i");
  const clock = h("span", { class: "yt-time" });
  const capModes = modeSeg("yt-modes", setMode);
  const panelModes = modeSeg("yp-modes", setMode);
  const body = h("div", { class: "yp-body" });
  const panel = h("aside", { class: "yt-panel", "aria-label": "이편한자막 패널" },
    h("div", { class: "yp-head" },
      h("span", { class: "yp-brand" }, h("img", { src: LOGO, alt: "" }), "이(耳)편한자막"),
      h("span", { class: "yp-icons" }, icon("user"), icon("chat"), icon("book"), icon("gear"))),
    panelModes, body);
  const player = h("div", { class: "yt-player" },
    weatherScene(),
    h("div", { class: "yt-anchor", text: "내일 날씨" }),
    h("div", { class: "yt-cap-zone" }, capModes, cap),
    h("div", { class: "yt-controls" },
      h("div", { class: "yt-track" }, track),
      h("span", { class: "yt-play", html: SVG.play }), clock,
      h("span", { class: "yt-ext", title: "이편한자막 켜짐" }, h("img", { src: LOGO, alt: "" }), h("span"))));
  root.replaceChildren(browser("youtube.com/watch?v=weather", h("div", { class: "yt-body" }, player, panel, h("div", { class: "yt-title", text: "[날씨] 내일 전국 비바람…출근길 우산 챙기세요" }))));
  // 처음 낱말을 누를 때까지 자막의 첫 낱말 아래에 말풍선
  const hint = h("div", { class: "dm-hint", "aria-hidden": "true", text: "낱말을 눌러 보세요" });
  player.append(hint);
  const placeHint = () => {
    const w = !S.touched && cap.querySelector(".w");
    hint.hidden = !w;
    if (!w) return;
    const p = player.getBoundingClientRect(), r = w.getBoundingClientRect(), k = zoomOf(player);
    hint.style.left = `${(r.left - p.left + r.width / 2) / k}px`;
    hint.style.top = `${(r.bottom - p.top) / k + 8}px`;
  };

  const tokens = (text, onWord) => text.split(" ").flatMap((tok, i) => {
    const [shown, term] = tok.split("=");
    const el = term
      ? h("span", { class: `w${term === S.word ? " sel" : ""}`, role: "button", tabindex: "0", text: shown, onClick: (e) => { e.stopPropagation(); onWord(term); }, onKeydown: (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onWord(term); } } })
      : document.createTextNode(shown);
    return i ? [" ", el] : [el];
  });

  function paintCap() {
    cap.replaceChildren(...tokens(LINES[S.line][S.mode], (term) => openWord(term, S.line)));
    cap.classList.remove("fade"); void cap.offsetWidth; cap.classList.add("fade");
    requestAnimationFrame(placeHint);
    capModes.sync(S.mode);
    panelModes.sync(S.mode);
    panel.dataset.mode = S.mode;
    clock.textContent = `${time(LINES[S.line].t)} / ${time(TOTAL)}`;
    track.style.setProperty("--p", `${((LINES[S.line].t + 3) / TOTAL) * 100}%`);
  }

  // 스크립트 목록은 한 번 그려 두고 재생 줄만 옮긴다(목록만 굴리고 페이지는 안 굴린다)
  let rows = [], rowsMode = null;
  function paintList(instant) {
    if (S.word) return;
    if (rowsMode !== S.mode || !body.contains(rows[0])) {
      rowsMode = S.mode;
      rows = LINES.map((L, i) => h("div", { class: "yp-row", onClick: () => { S.line = i; paint(); } },
        h("time", { text: time(L.t) }),
        h("span", {}, tokens(L[S.mode], (term) => openWord(term, i)))));
      body.replaceChildren(h("div", { class: "yp-search" }, h("span", { html: SVG.search }), "스크립트 검색"), ...rows);
      instant = true;
    }
    rows.forEach((r, i) => r.classList.toggle("on", i === S.line));
    const top = rows[S.line].offsetTop - body.clientHeight * 0.3;
    body.scrollTo({ top: Math.max(0, top), behavior: instant ? "auto" : "smooth" });
  }

  async function openWord(term, lineIdx) {
    S.touched = true;
    hint.hidden = true;
    if (!S.word) S.resume = S.playing; // 낱말을 닫으면 원래대로 이어서 흐른다
    S.word = term;
    S.playing = false;
    if (Number.isInteger(lineIdx)) S.line = lineIdx;
    paintCap();
    body.scrollTop = 0;
    const items = await lookupSign(term);
    if (S.word !== term) return;
    const it = items[0] || null;
    body.replaceChildren(h("div", { class: "yw" },
      h("button", { class: "yw-back", type: "button", onClick: () => { S.word = null; S.playing = S.resume; paintCap(); paintList(true); } }, h("span", { html: SVG.back }), "스크립트"),
      h("div", { class: "yw-title" }, term, h("button", { type: "button", "aria-label": `${term} 소리로 듣기`, html: SVG.speaker, onClick: () => speak(term) })),
      h("div", { class: "yw-tabs", "aria-hidden": "true" }, h("span", { class: "on", text: "낱말" }), h("span", { text: "문장" })),
      stage(it, term, { badge: term }),
      h("div", { class: "yw-actions" },
        h("button", { type: "button", text: "단어장에 담기", onClick: (e) => { e.currentTarget.classList.toggle("on"); e.currentTarget.textContent = e.currentTarget.classList.contains("on") ? "단어장에 담음" : "단어장에 담기"; } }),
        it?.pageUrl ? h("a", { href: it.pageUrl, target: "_blank", rel: "noopener", text: "한국수어사전 ↗" }) : null)));
  }

  function setMode(m) { S.mode = m; paint(); }
  function paint() { paintCap(); paintList(); }

  // 자막이 흐르듯 한 줄씩(누르거나 고르면 멈춘다). 화면 밖이면 쉰다.
  let visible = true;
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; root.firstChild?.classList.toggle("paused", !visible); }).observe(root);
  addEventListener("resize", placeHint);
  setInterval(() => {
    if (!S.playing || !visible || document.hidden) return;
    S.line = (S.line + 1) % LINES.length;
    if (S.line === 0) S.mode = ["original", "easy", "ksl"][(["original", "easy", "ksl"].indexOf(S.mode) + 1) % 3];
    paint();
  }, 3200);
  player.addEventListener("click", () => { S.playing = !S.playing; });
  paint();
}

const root = document.getElementById("es-live");
if (root) mountYouTubeDemo(root, { autoplay: !matchMedia("(prefers-reduced-motion: reduce)").matches });
