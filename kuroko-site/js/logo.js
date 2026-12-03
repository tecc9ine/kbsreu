/* ZAVET — логотип: заглавная Z, повёрнутая ровно на 45°, стиль Liquid Glass + Liquid Metal.
   Самостоятельный графический символ (не шрифт): контур Z задан точками, повёрнут математически (rotate 45° вокруг центра),
   поэтому все слои (металл, стекло, блики) лежат в экранных координатах и живут своей жизнью независимо от поворота.
   Варианты: 'mark' (шапка, лёгкий, без фильтров), 'hero' (главная, с жидкой деформацией), 'flat' (favicon / статичный файл).
   Без библиотек. Уважает prefers-reduced-motion. */
(function (root) {
  'use strict';
  // Контур Z до поворота (центр 100,100): срезанные углы дают узнаваемый силуэт
  var Z = [[52, 42], [164, 42], [164, 68], [86, 132], [164, 132], [164, 144], [150, 158], [38, 158], [38, 132], [116, 68], [38, 68], [38, 56]];
  var ANG = Math.PI / 4; // ровно 45°
  function rot(p) {
    var x = p[0] - 100, y = p[1] - 100, c = Math.cos(ANG), s = Math.sin(ANG);
    return [100 + x * c - y * s, 100 + x * s + y * c];
  }
  function path(off) {
    off = off || [0, 0];
    return 'M' + Z.map(function (p) { var r = rot(p); return (r[0] + off[0]).toFixed(1) + ' ' + (r[1] + off[1]).toFixed(1); }).join('L') + 'Z';
  }
  // Блик-«струи» вдоль диагонали Z (в повёрнутой системе они идут горизонтально/вертикально — рисуем в экранных координатах)
  var uid = 0;

  function svg(v) {
    v = v || 'hero';
    var n = ++uid, id = function (s) { return 'zl' + n + s; };
    var d = path(), flat = v === 'flat', hero = v === 'hero';
    var defs =
      '<defs>' +
      '<linearGradient id="' + id('m') + '" gradientUnits="userSpaceOnUse" x1="28" y1="14" x2="172" y2="186">' +
      '<stop offset="0" stop-color="#f7faff"/><stop offset=".16" stop-color="#a9bde3"/><stop offset=".32" stop-color="#36425f"/>' +
      '<stop offset=".48" stop-color="#eaf2ff"/><stop offset=".64" stop-color="#6b7ca6"/><stop offset=".8" stop-color="#1c2540"/><stop offset="1" stop-color="#bcd0f4"/></linearGradient>' +
      '<linearGradient id="' + id('t') + '" gradientUnits="userSpaceOnUse" x1="30" y1="170" x2="170" y2="30">' +
      '<stop offset="0" stop-color="#7fdcff" stop-opacity=".55"/><stop offset=".55" stop-color="#9b7bff" stop-opacity=".25"/><stop offset="1" stop-color="#ff9bd8" stop-opacity=".4"/></linearGradient>' +
      '<linearGradient id="' + id('g') + '" gradientUnits="userSpaceOnUse" x1="40" y1="30" x2="150" y2="170">' +
      '<stop offset="0" stop-color="#fff" stop-opacity=".62"/><stop offset=".5" stop-color="#fff" stop-opacity=".04"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient>' +
      '<linearGradient id="' + id('r') + '" gradientUnits="userSpaceOnUse" x1="30" y1="20" x2="170" y2="180">' +
      '<stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".5" stop-color="#9fe6ff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity=".7"/></linearGradient>' +
      '<radialGradient id="' + id('s') + '" gradientUnits="userSpaceOnUse" cx="78" cy="62" r="62">' +
      '<stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".35" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="' + id('c') + '" gradientUnits="userSpaceOnUse" cx="124" cy="140" r="54">' +
      '<stop offset="0" stop-color="#7fdcff" stop-opacity=".8"/><stop offset=".5" stop-color="#9b7bff" stop-opacity=".28"/><stop offset="1" stop-color="#9b7bff" stop-opacity="0"/></radialGradient>' +
      '<clipPath id="' + id('k') + '"><path d="' + d + '"/></clipPath>' +
      (hero ? '<filter id="' + id('f') + '" x="-12%" y="-12%" width="124%" height="124%" color-interpolation-filters="sRGB">' +
        '<feTurbulence type="fractalNoise" baseFrequency=".011 .017" numOctaves="2" seed="7" result="n"/>' +
        '<feDisplacementMap in="SourceGraphic" in2="n" scale="0" xChannelSelector="R" yChannelSelector="G"/></filter>' +
        '<filter id="' + id('b') + '" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="7"/></filter>' : '') +
      '</defs>';
    var shadow = hero ? '<path d="' + path([5, 10]) + '" fill="#000" opacity=".38" filter="url(#' + id('b') + ')" class="z-sh"/>' : '';
    var body =
      '<g' + (hero ? ' filter="url(#' + id('f') + ')"' : '') + ' class="z-body">' +
      '<path d="' + d + '" fill="url(#' + id('m') + ')" class="z-metal"/>' +
      '<path d="' + d + '" fill="url(#' + id('t') + ')" style="mix-blend-mode:screen" class="z-tint"/>' +
      '<path d="' + d + '" fill="url(#' + id('g') + ')"/>' +
      '<g clip-path="url(#' + id('k') + ')">' +
      '<rect width="200" height="200" fill="url(#' + id('c') + ')" style="mix-blend-mode:screen" class="z-caustic"/>' +
      (flat ? '' : '<g class="z-streaks" opacity=".7"><path d="M20 118 L120 18" stroke="#fff" stroke-opacity=".5" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M60 188 L190 58" stroke="#fff" stroke-opacity=".3" stroke-width="1.2" fill="none" stroke-linecap="round"/></g>') +
      '<rect width="200" height="200" fill="url(#' + id('s') + ')" class="z-spec"/>' +
      '</g>' +
      '<path d="' + d + '" fill="none" stroke="url(#' + id('r') + ')" stroke-width="3" stroke-linejoin="round" clip-path="url(#' + id('k') + ')"/>' +
      '</g>' +
      '<path d="' + d + '" fill="none" style="stroke:var(--z-edge,rgba(190,220,255,.5))" stroke-width=".9" stroke-linejoin="round"/>';
    return '<svg class="zsvg zsvg-' + v + '" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="ZAVET" focusable="false">' + defs + shadow + body + '</svg>';
  }

  function mount(el, v) {
    if (!el) return;
    v = v || el.getAttribute('data-zlogo') || 'mark';
    el.classList.add('zlogo');
    el.innerHTML = svg(v);
    var s = el.firstElementChild, RM = matchMedia('(prefers-reduced-motion:reduce)').matches;
    if (RM) return;
    var q = function (c) { return s.querySelector(c); };
    var spec = q('.z-spec'), caus = q('.z-caustic'), metal = q('.z-metal'), streaks = q('.z-streaks'),
      disp = s.querySelector('feDisplacementMap'), turb = s.querySelector('feTurbulence'), sh = q('.z-sh');
    var gM = metal.getAttribute('fill').slice(5, -1), grad = s.querySelector('#' + gM), gS = spec.getAttribute('fill').slice(5, -1), gSp = s.querySelector('#' + gS);
    var gC = caus.getAttribute('fill').slice(5, -1), gCa = s.querySelector('#' + gC);
    var cur = { x: 0, y: 0, h: 0 }, tg = { x: 0, y: 0, h: 0 }, raf = 0, t0 = performance.now(), hold = 0;
    function frame(now) {
      raf = 0;
      var k = 0.12;
      cur.x += (tg.x - cur.x) * k; cur.y += (tg.y - cur.y) * k; cur.h += (tg.h - cur.h) * 0.09;
      // зеркальный блик: следует за курсором; металл «перетекает» в противоположную сторону; каустика уходит в противофазу
      gSp.setAttribute('cx', (78 + cur.x * 70).toFixed(1)); gSp.setAttribute('cy', (62 + cur.y * 70).toFixed(1));
      gSp.setAttribute('r', (62 + cur.h * 16).toFixed(1));
      gCa.setAttribute('cx', (124 - cur.x * 60).toFixed(1)); gCa.setAttribute('cy', (140 - cur.y * 60).toFixed(1));
      grad.setAttribute('x1', (28 - cur.x * 46).toFixed(1)); grad.setAttribute('y1', (14 - cur.y * 46).toFixed(1));
      grad.setAttribute('x2', (172 - cur.x * 46).toFixed(1)); grad.setAttribute('y2', (186 - cur.y * 46).toFixed(1));
      if (streaks) streaks.setAttribute('transform', 'translate(' + (cur.x * 26).toFixed(1) + ' ' + (cur.y * 26).toFixed(1) + ')');
      if (disp) {
        var w = (now - t0) / 1000;
        disp.setAttribute('scale', (cur.h * 9).toFixed(2));
        turb.setAttribute('baseFrequency', (0.011 + Math.sin(w * 1.3) * 0.002 * cur.h).toFixed(4) + ' ' + (0.017 + Math.cos(w * 1.1) * 0.003 * cur.h).toFixed(4));
      }
      if (sh) sh.setAttribute('transform', 'translate(' + (-cur.x * 6).toFixed(1) + ' ' + (-cur.y * 6).toFixed(1) + ')');
      if (v === 'hero') {
        s.style.setProperty('--zx', (-cur.y * 8).toFixed(2) + 'deg');
        s.style.setProperty('--zy', (cur.x * 10).toFixed(2) + 'deg');
      }
      var busy = tg.h > 0 || cur.h > 0.003 || Math.abs(cur.x - tg.x) > 0.002 || Math.abs(cur.y - tg.y) > 0.002;
      if (busy) raf = requestAnimationFrame(frame);
    }
    function kick() { if (!raf) raf = requestAnimationFrame(frame); }
    function point(e) {
      var r = s.getBoundingClientRect();
      tg.x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
      tg.y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2));
      tg.h = 1; kick();
    }
    function leave() { tg.x = 0; tg.y = 0; tg.h = 0; kick(); }
    el.addEventListener('pointerenter', point); el.addEventListener('pointermove', point); el.addEventListener('pointerleave', leave); el.addEventListener('pointercancel', leave);
    // касание: короткая «волна» без залипания
    el.addEventListener('pointerdown', function (e) { point(e); clearTimeout(hold); if (e.pointerType === 'touch') hold = setTimeout(leave, 900); });
    // родительская ссылка/кнопка тоже будит эффект (клавиатура)
    var p = el.closest('a,button');
    if (p) { p.addEventListener('focus', function () { tg.x = 0.2; tg.y = 0.2; tg.h = 1; kick(); }); p.addEventListener('blur', leave); }
  }

  function mountAll(scope) { (scope || document).querySelectorAll('[data-zlogo]:not(.zlogo)').forEach(function (e) { mount(e); }); }

  // Автомонтаж: шапка сразу, главная — при отрисовке #app
  function auto() {
    mountAll();
    var app = document.getElementById('app');
    if (app && typeof MutationObserver !== 'undefined') new MutationObserver(function () { mountAll(app); }).observe(app, { childList: true, subtree: true });
  }
  if (typeof document !== 'undefined') { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto); else auto(); }

  var API = { svg: svg, mount: mount, mountAll: mountAll, path: path };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.ZLogo = API;
})(typeof window !== 'undefined' ? window : globalThis);
