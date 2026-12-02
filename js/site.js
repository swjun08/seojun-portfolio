/* 박서준 개인 사이트 · 공통 모션과 헤더 (site.js)
   - <head> 의 한 줄 스크립트가 html.js 를 붙인 뒤에만 숨김 상태가 적용된다. 이 파일이 실패하면 2.5초 뒤 html.js 를 떼어 전부 보이게 한다.
   - prefers-reduced-motion: reduce 이면 모든 모션 없이 최종 상태.
   - 홈→상세→복귀 시 원래 자리 (기획서 요구 12): sessionStorage + history.back() + pageshow/bfcache. */
(function () {
  'use strict';
  var html = document.documentElement;
  window.__site = true;

  /* ---------- 복사 버튼: [data-copy="텍스트"] (+ 선택 [data-copy-status] 대상) ---------- */
  document.querySelectorAll('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var text = btn.getAttribute('data-copy');
      var out = document.querySelector(btn.getAttribute('data-copy-status') || '#copy-status');
      var done = function (ok) { if (out) out.textContent = ok ? '복사했습니다' : '복사하지 못했습니다. 직접 선택해 주세요'; };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
      else {
        var t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
        document.body.appendChild(t); t.select();
        var ok = false; try { ok = document.execCommand('copy'); } catch (err) {}
        t.remove(); done(ok);
      }
    });
  });
  // 인라인 폴백이 이미 html.js 를 뗐으면(이 파일이 2.5초 넘게 늦음) 보이는 상태 그대로 두고 모션은 쓰지 않는다
  if (!html.classList.contains('js')) return;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var KEY_POS = 'home:pos';        // 홈을 떠날 때의 스크롤 위치
  var KEY_RESTORE = 'home:restore'; // 상세의 '홈으로' 링크로 새로 열 때 복원 요청
  var store = {
    get: function (k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} },
    del: function (k) { try { sessionStorage.removeItem(k); } catch (e) {} }
  };
  function isHomePath(p) { return /(^|\/)(index(\.html)?)?$/.test(p); }
  var isHome = !!document.querySelector('[data-home]') || isHomePath(location.pathname);
  var navType = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0] || {}).type;
  var restoring = navType === 'back_forward';

  /* ---------- 등장: [data-reveal], [data-stagger] ---------- */
  var pending = [];
  function show(el, instant) {
    if (el.classList.contains('is-in')) return;
    if (instant) {
      el.classList.add('no-anim');
      el.classList.add('is-in');
      requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.remove('no-anim'); }); });
    } else {
      el.classList.add('is-in');
    }
    el.querySelectorAll('[data-count]').forEach(function (c) { if (instant) finishCount(c); });
  }
  document.querySelectorAll('[data-stagger]').forEach(function (box) {
    Array.prototype.forEach.call(box.children, function (c, i) { c.style.setProperty('--i', Math.min(i, 10)); });
  });

  var io = null;
  if ('IntersectionObserver' in window && !reduce) {
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        show(e.target, false);
        io.unobserve(e.target);
      });
    }, { rootMargin: '0px 0px -15% 0px', threshold: 0 });
    document.querySelectorAll('[data-reveal], [data-stagger]').forEach(function (el) { pending.push(el); io.observe(el); });
  } else {
    document.querySelectorAll('[data-reveal], [data-stagger]').forEach(function (el) { el.classList.add('is-in'); });
  }

  /* 화면 위로 지나간 요소, 또는 복원 직후 화면 안의 요소는 즉시 표시 */
  function settle(instantInView) {
    var vh = window.innerHeight;
    pending = pending.filter(function (el) {
      if (el.classList.contains('is-in')) return false;
      var r = el.getBoundingClientRect();
      if (r.bottom < 0 || (instantInView && r.top < vh)) { show(el, true); if (io) io.unobserve(el); return false; }
      return true;
    });
    if (instantInView) {
      document.querySelectorAll('[data-count]').forEach(function (c) {
        if (c.getBoundingClientRect().top < vh) finishCount(c);
      });
    }
  }

  /* ---------- 숫자 카운트업: [data-count] (HTML 에는 최종값을 적어 둔다) ---------- */
  function parseCount(el) {
    var raw = (el.getAttribute('data-count') || el.textContent).trim();
    var m = raw.match(/-?[\d,]*\.?\d+/);
    if (!m) return null;
    var s = m[0];
    return { text: raw, num: parseFloat(s.replace(/,/g, '')), dec: (s.split('.')[1] || '').length, comma: s.indexOf(',') > -1, pre: raw.slice(0, m.index), post: raw.slice(m.index + s.length) };
  }
  function fmt(c, v) {
    var s = v.toFixed(c.dec);
    if (c.comma) { var p = s.split('.'); p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ','); s = p.join('.'); }
    return c.pre + s + c.post;
  }
  function finishCount(el) {
    if (el._c) { el._done = true; el.textContent = el._c.text; }
    el.setAttribute('data-counted', '');
  }
  function runCount(el) {
    if (el.hasAttribute('data-counted')) return;
    var c = parseCount(el);
    el.setAttribute('data-counted', '');
    if (!c) return;
    el._c = c;
    var w = el.getBoundingClientRect().width;
    if (w) el.style.minWidth = w + 'px';            // 숫자가 바뀌는 동안 폭 고정
    var t0 = performance.now(), dur = 900;
    (function tick(now) {
      if (el._done) return;
      var p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = p < 1 ? fmt(c, c.num * e) : c.text;
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
  }
  if ('IntersectionObserver' in window && !reduce) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        cio.unobserve(e.target);
        runCount(e.target);
      });
    }, { rootMargin: '0px 0px -15% 0px' });
    document.querySelectorAll('[data-count]').forEach(function (el) { cio.observe(el); });
  }

  /* ---------- 헤더: 숨김/표시, 아래 장의 밝기에 맞춘 색 ---------- */
  var header = document.querySelector('.site-header');
  var themed = Array.prototype.slice.call(document.querySelectorAll('main [data-theme], body > footer[data-theme]'));
  var lastY = window.scrollY;
  function headerTheme() {
    if (!header) return;
    var y = header.offsetHeight / 2, theme = 'dark';
    for (var i = themed.length - 1; i >= 0; i--) {
      var r = themed[i].getBoundingClientRect();
      if (r.top <= y && r.bottom > y) { theme = themed[i].getAttribute('data-theme'); break; }
    }
    header.setAttribute('data-theme', theme);
    header.classList.toggle('is-top', window.scrollY < 8 && header.hasAttribute('data-transparent-top'));
  }
  function headerScroll() {
    if (!header) return;
    var y = window.scrollY, d = y - lastY;
    if (y < 80 || header.contains(document.activeElement)) header.classList.remove('is-hidden');
    else if (d > 6 && !reduce) header.classList.add('is-hidden');
    else if (d < -6) header.classList.remove('is-hidden');
    lastY = y;
  }
  function resetHeader() { lastY = window.scrollY; if (header) header.classList.remove('is-hidden'); headerTheme(); }
  if (header) header.addEventListener('focusin', function () { header.classList.remove('is-hidden'); });

  /* ---------- 시차: [data-parallax] (최대 ±32px, 모바일 절반) ---------- */
  var plx = reduce ? [] : Array.prototype.slice.call(document.querySelectorAll('[data-parallax]'));
  function parallax() {
    if (!plx.length) return;
    var vh = window.innerHeight, max = window.innerWidth < 640 ? 16 : 32;
    plx.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      var amt = parseFloat(el.getAttribute('data-parallax')) || 1;
      var p = ((r.top + r.height / 2) - vh / 2) / (vh / 2 + r.height / 2); // -1..1
      p = Math.max(-1, Math.min(1, p));
      el.style.setProperty('--py', (p * max * amt).toFixed(1) + 'px');
    });
  }

  /* ---------- 읽기 진행 막대: [data-progress] ---------- */
  var bar = document.querySelector('[data-progress]');
  var barSel = bar && bar.getAttribute('data-progress');
  var barTarget = bar && ((barSel && document.querySelector(barSel)) || document.documentElement);
  function progress() {
    if (!bar) return;
    var p;
    if (barTarget === document.documentElement) {
      var h = html.scrollHeight - window.innerHeight;
      p = h > 0 ? window.scrollY / h : 0;
    } else {
      var r = barTarget.getBoundingClientRect();
      p = -r.top / Math.max(1, r.height - window.innerHeight);
    }
    bar.style.setProperty('--progress', Math.max(0, Math.min(1, p)).toFixed(4));
  }

  /* ---------- 스크롤 루프 ---------- */
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      headerScroll(); headerTheme(); parallax(); progress(); settle(false);
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });

  /* ---------- 홈 왼쪽 고정 칸: 화면보다 길면 버튼이 잘리지 않게 고정 위치를 위로 올린다 ---------- */
  var sides = document.querySelectorAll('.pin__side');
  function fitSides() {
    sides.forEach(function (s) {
      s.style.top = '';
      var cs = getComputedStyle(s);
      if (cs.position !== 'sticky') return;
      var top = parseFloat(cs.top), over = top + s.offsetHeight + 24 - window.innerHeight;
      if (over > 0) s.style.top = (top - over) + 'px';
    });
  }
  if (sides.length) {
    fitSides();
    window.addEventListener('resize', fitSides, { passive: true });
    window.addEventListener('load', fitSides);
  }

  /* ---------- 홈 위치 저장·복원 (요구 12) ---------- */
  // to: 홈에서 누른 링크의 경로. 상세 페이지는 자기 경로와 같을 때만 이 위치로 돌아간다.
  function savePos(to) {
    var prev = readPos();
    store.set(KEY_POS, JSON.stringify({ y: Math.round(window.scrollY), to: to || (prev && prev.to) || '' }));
  }
  function pageName(p) { return ((p || '').split('/').pop() || 'index').replace(/\.html$/, ''); }
  function readPos() { try { return JSON.parse(store.get(KEY_POS) || 'null'); } catch (e) { return null; } }
  function afterRestore() {
    resetHeader(); parallax(); settle(true);
  }

  if (isHome) {
    // 홈에서 다른 페이지로 가는 모든 링크: 떠나기 전 위치 저장
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || a.target === '_blank' || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var u = new URL(a.href, location.href);
      if (u.origin !== location.origin || u.pathname === location.pathname) return;
      savePos(pageName(u.pathname));
    });
    window.addEventListener('pagehide', function () { savePos(); });

    // '홈으로' 링크로 새로 연 경우: 저장 위치로 이동 (해시보다 우선)
    var want = store.get(KEY_RESTORE) && readPos();
    store.del(KEY_RESTORE);
    if (want) {
      restoring = true;
      var go = function () { window.scrollTo(0, want.y); afterRestore(); };
      go();
      window.addEventListener('load', go, { once: true });
    }
  } else {
    // 홈에서 온 항목에 표시. 해시 이동(스킵 링크·목차)으로 생긴 항목에는 표시가 없다
    var ref = null;
    try { ref = document.referrer ? new URL(document.referrer) : null; } catch (err) {}
    if (ref && ref.origin === location.origin && isHomePath(ref.pathname) && !location.hash) {
      try { history.replaceState(Object.assign({}, history.state, { fromHome: 1 }), ''); } catch (err) {}
    }
    // 상세 페이지의 '홈으로' 링크: 바로 앞 항목이 홈이면 history.back(), 아니면 저장 위치 복원 요청 후 이동
    document.querySelectorAll('[data-back-home]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
        if (history.state && history.state.fromHome) { e.preventDefault(); history.back(); return; }
        var pos = readPos();
        if (pos && pos.to === pageName(location.pathname)) store.set(KEY_RESTORE, '1');
      });
    });
  }

  /* 뒤로 가기: bfcache 로 돌아오면 DOM 은 그대로, 헤더·시차만 맞춘다.
     bfcache 가 아니어도 브라우저가 스크롤을 복원하므로(scrollRestoration=auto) 그 위치 기준으로 즉시 표시 */
  window.addEventListener('pageshow', function (e) {
    if (e.persisted) { restoring = true; afterRestore(); }
  });

  /* ---------- 시작 ---------- */
  function start() {
    headerTheme(); parallax(); progress();
    if (restoring || window.scrollY > 0) settle(true);
    else if (io) {
      // 첫 화면 아래쪽 15% 안에 걸친 요소도 스크롤 없이 등장
      var vh = window.innerHeight;
      pending = pending.filter(function (el) {
        if (el.getBoundingClientRect().top >= vh) return true;
        show(el, false); io.unobserve(el); return false;
      });
      document.querySelectorAll('[data-count]').forEach(function (c) {
        if (c.getBoundingClientRect().top < vh && cio) { cio.unobserve(c); runCount(c); }
      });
    }
    requestAnimationFrame(function () { html.classList.add('is-loaded'); });
    if (restoring) {
      // 브라우저의 스크롤 복원이 load 전후로 늦게 적용되는 경우 대비
      var until = performance.now() + 1200;
      var watch = function () { afterRestore(); if (performance.now() < until) requestAnimationFrame(watch); };
      requestAnimationFrame(watch);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
  window.addEventListener('load', function () { if (restoring || window.scrollY > 0) afterRestore(); });

})();
