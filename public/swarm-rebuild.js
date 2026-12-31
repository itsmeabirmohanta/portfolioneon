/*!
 * Swarm Rebuild - React-safe edition
 * ------------------------------------------------------------------
 * Drop-in page entrance: a scan screen with orbiting cursors, then a swarm
 * of cursor agents rebuilds every layer of the page as the visitor scrolls,
 * then follows the mouse.
 *
 * Usage (first element inside <body>, BEFORE the React root):
 *   <script src="/swarm-rebuild.js" data-agents="14" data-bg="#0A0B0E"
 *           data-accent="#3D8BFF"></script>
 *
 * Options (all optional):
 *   data-agents  number of cursors, 1-16 (default 14, max 8 under 640px)
 *   data-speed   1 | 2 | 4 (default 1)
 *   data-line    build line as a fraction of viewport height (default 0.88)
 *   data-bg      scan screen colour - match your site's background
 *   data-accent  selection / guide colour (default #3D8BFF)
 *   data-once    "session" | "forever" - only play once per session / ever
 *                (add ?intro to the URL to see it again)
 *   data-auto    build the whole page unattended, scroll back to the top, then leave
 *   data-sr-skip put on any element (and its children) to leave it alone
 *   data-sr-logo put on your logo; it is cloned into the scan screen
 *   data-sr-replay put on any button; clicking it replays the build
 *   data-sr-stat  layers | texts | frames | agents  (optional live counters;
 *                 only use on elements React does not re-render)
 *
 * React safety notes:
 *   - waits for the app to mount and the DOM to go quiet before scanning
 *   - original text nodes are detached and re-inserted as the SAME node
 *     objects, so React's references stay valid
 *   - hiding uses data-attributes (not classes) so className updates by
 *     React cannot wipe them
 *   - fails open: on any error the page is restored to exactly as rendered
 */
(function () {
  'use strict';

  var win = window, doc = document, root = doc.documentElement;
  if (win.__swarmRebuildLoaded) return;
  win.__swarmRebuildLoaded = true;

  var noop = function () {};
  var NOOP_API = {
    replay: noop, skip: noop, setSpeed: noop, tour: noop, destroy: noop,
    layers: function () { return { total: 0, texts: 0, frames: 0, done: 0 }; }
  };

  var script = doc.currentScript || doc.querySelector('script[src*="swarm-rebuild"]');
  var ds = (script && script.dataset) || {};

  /* ---------- bail-outs: reduced motion, "play once" ---------- */
  var reduce = false;
  try { reduce = win.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var seen = false, onceKey = 'sr-seen';
  try {
    if (ds.once === 'session') { seen = win.sessionStorage.getItem(onceKey) === '1'; if (!seen) win.sessionStorage.setItem(onceKey, '1'); }
    else if (ds.once === 'forever') { seen = win.localStorage.getItem(onceKey) === '1'; if (!seen) win.localStorage.setItem(onceKey, '1'); }
  } catch (e) {}
  if (/[?&]intro\b/.test(win.location.search)) seen = false;
  if (reduce || seen) { win.SwarmRebuild = NOOP_API; return; }

  /* ---------- helpers ---------- */
  var TAU = Math.PI * 2;
  var BASE = -2.007; // direction the arrow tip points at rotation 0 (radians)
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ease3(p) { return 1 - Math.pow(1 - p, 3); }
  function damp(k, dt) { return 1 - Math.exp(-k * dt); }
  function angDelta(a, b) { var d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function safeColor(v, d) { return (typeof v === 'string' && /^[#(),.%\sa-zA-Z0-9-]{3,60}$/.test(v)) ? v : d; }
  function isLight(c) {
    var r, g, b, m = c.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (m) {
      var h = m[1]; if (h.length === 3) h = h.replace(/./g, '$&$&');
      r = parseInt(h.substr(0, 2), 16); g = parseInt(h.substr(2, 2), 16); b = parseInt(h.substr(4, 2), 16);
    } else {
      m = c.match(/rgba?\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+)/);
      if (!m) return false;
      r = +m[1]; g = +m[2]; b = +m[3];
    }
    return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.6;
  }
  function mk(tag, id, cls, html) {
    var e = doc.createElement(tag);
    if (id) e.id = id;
    if (cls) e.className = cls;
    if (html) e.innerHTML = html;
    return e;
  }

  /* ---------- config ---------- */
  var sp0 = parseFloat(ds.speed);
  var cfg = {
    agents: clamp(parseInt(ds.agents, 10) || 14, 1, 16),
    speed: (sp0 === 1 || sp0 === 4) ? sp0 : 2,
    line: clamp(parseFloat(ds.line) || 0.88, 0.2, 1.2),
    bg: safeColor(ds.bg, '#000'),
    accent: safeColor(ds.accent, '#3D8BFF'),
    auto: ds.auto !== undefined
  };
  if (win.innerWidth < 640) cfg.agents = Math.min(cfg.agents, 8);

  var COLORS = ['#FF5C8A', '#FFC233', '#A970FF', '#2DD4BF', '#4ADE80', '#FF8A3D', '#38BDF8', '#F43F5E', '#C084FC', '#FACC15', '#34D399', '#60A5FA', '#FB7185', '#F97316', '#22D3EE', '#A3E635'];
  var NAMES = ['Ada', 'Bo', 'Cyd', 'Dex', 'Eli', 'Fen', 'Gus', 'Hal', 'Ivy', 'Jun', 'Kai', 'Lux', 'Mo', 'Nia', 'Oz', 'Pip'];
  var SKIP_TAG = { script: 1, style: 1, template: 1, meta: 1, br: 1, noscript: 1, link: 1, title: 1 };
  var MEDIA_TAG = { img: 1, svg: 1, canvas: 1, video: 1, audio: 1, picture: 1, input: 1, textarea: 1, select: 1, iframe: 1, hr: 1, progress: 1, meter: 1, object: 1, embed: 1 };
  var SCROLL_KEYS = { ' ': 1, ArrowUp: 1, ArrowDown: 1, PageUp: 1, PageDown: 1, Home: 1, End: 1 };

  /* ---------- state ---------- */
  var S = {
    phase: 'scan', speed: cfg.speed, layers: [], queue: [], ready: false, skipWanted: false,
    touring: false, tourAcc: 0, locked: true, doneCount: 0, scanT0: 0, buildT0: 0, elapsed: 0,
    dirty: true, wantAuto: cfg.auto, auto: false, homeT: 0, bottomT: 0, lastH: 0, lastEval: -9, guide: 0, lastWork: -9, scanCount: 0, drawn: false, leaveT: 0, dead: false
  };
  var W = win.innerWidth, H = win.innerHeight, T = 0, lastTs = 0, raf = 0;
  var timers = [], offs = [], agents = [], framePool = [], els = {}, ctx = null, dpr = 1;
  var mouse = { on: false, init: false, x: 0, y: 0, cx: 0, cy: 0, dx: 0, dy: -1, lastMove: -9, lastScroll: -9 };

  function later(fn, ms) { var id = setTimeout(fn, ms); timers.push(id); return id; }
  function on(t, type, fn, o) { t.addEventListener(type, fn, o); offs.push(function () { t.removeEventListener(type, fn, o); }); }

  /* ---------- CSS ---------- */
  function buildCss() {
    var ac = cfg.accent, Z = 2147483000;
    return [
      'html.sr-lock{overflow:hidden!important;scrollbar-gutter:stable}',
      'html.sr-lock body{overflow:hidden!important}',
      '[data-sr-h="p"]{background-color:transparent!important;background-image:none!important;border-color:transparent!important;box-shadow:none!important;outline-color:transparent!important;border-image-source:none!important}',
      '[data-sr-h="m"]{opacity:0!important}',
      '[data-sr-rv]{transition:background-color .45s,border-color .45s,box-shadow .6s,opacity .45s!important}',
      '.sr-w{display:inline}',
      '.sr-rest{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important}',
      '#sr-root,#sr-agents,#sr-scan{position:fixed;left:0;top:0;width:100%;height:100%;margin:0;padding:0;border:0}',
      '#sr-root{z-index:' + Z + ';pointer-events:none;overflow:hidden}',
      '#sr-root canvas{position:absolute;left:0;top:0;width:100%;height:100%}',
      '#sr-scan{z-index:' + (Z + 1) + ';background:' + cfg.bg + ';display:flex;align-items:center;justify-content:center;transition:opacity .26s ease}',
      '#sr-scan.sr-out{opacity:0;pointer-events:none}',
      '#sr-agents{z-index:' + (Z + 2) + ';pointer-events:none;overflow:hidden}',
      '.sr-chip{width:64px;height:64px;border-radius:18px;display:flex;align-items:center;justify-content:center;color:#ECEEF4;background:linear-gradient(145deg,rgba(255,255,255,.14),rgba(255,255,255,.04));border:1px solid rgba(255,255,255,.18);box-shadow:0 8px 30px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.18);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);animation:sr-pulse 1.4s ease-in-out infinite}',
      '#sr-scan.sr-light .sr-chip{color:#111;background:linear-gradient(145deg,rgba(0,0,0,.08),rgba(0,0,0,.02));border-color:rgba(0,0,0,.12);box-shadow:0 8px 30px rgba(0,0,0,.12),inset 0 1px 0 rgba(255,255,255,.6)}',
      '@keyframes sr-pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.07)}}',
      '.sr-logo{width:36px;height:36px;display:flex;align-items:center;justify-content:center;overflow:hidden}',
      '.sr-logo>svg,.sr-logo>img{width:36px!important;height:36px!important;object-fit:contain;margin:0!important}',
      '.sr-logo>*{max-width:100%;max-height:100%;position:static!important;margin:0!important}',
      '.sr-ag{position:absolute;left:0;top:0;will-change:transform;pointer-events:none}',
      '.sr-arr{position:absolute;left:0;top:0;overflow:visible;transform-origin:0 0;filter:drop-shadow(0 1px 2px rgba(0,0,0,.45))}',
      '.sr-beam{position:absolute;left:-6px;top:-11px;overflow:visible;display:none;filter:drop-shadow(0 1px 2px rgba(0,0,0,.4))}',
      '.sr-tag{position:absolute;left:12px;top:20px;padding:0 6px;border-radius:7px;font:600 10.5px/16px ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#0a0b0e;white-space:nowrap;opacity:0;transition:opacity .15s}',
      '.sr-ag.sr-work .sr-tag{opacity:1}',
      '.sr-caret{position:absolute;left:0;top:0;width:2px;margin-left:-1px;border-radius:1px;display:none;will-change:transform}',
      '.sr-frame{position:absolute;left:0;top:0;width:0;height:0;border:1px solid ' + ac + ';box-sizing:border-box;display:none;will-change:transform}',
      '.sr-frame.sr-on{display:block;opacity:1}',
      '.sr-frame.sr-fade{opacity:0;transition-property:opacity;transition-timing-function:linear;transition-duration:.25s}',
      '.sr-hd{position:absolute;width:7px;height:7px;background:#fff;border:1px solid ' + ac + ';box-sizing:border-box}',
      '.sr-hd.a{left:-4px;top:-4px}.sr-hd.b{right:-4px;top:-4px}.sr-hd.c{left:-4px;bottom:-4px}.sr-hd.d{right:-4px;bottom:-4px}',
      '.sr-frame.sr-t .sr-hd{display:none}',
      '.sr-lbl{position:absolute;left:50%;top:100%;margin-top:6px;transform:translateX(-50%);background:' + ac + ';color:#fff;font:500 10px/1 "Geist Mono",ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;padding:3px 6px;border-radius:4px;white-space:nowrap}',
      '#sr-hud{position:fixed;left:50%;bottom:calc(18px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:' + (Z + 3) + ';display:flex;align-items:center;gap:10px;padding:6px 6px 6px 12px;border-radius:13px;background:rgba(22,23,27,.9);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.08);box-shadow:0 8px 28px rgba(0,0,0,.4);color:#ECEEF4;font:500 12.5px/1 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;white-space:nowrap;max-width:calc(100vw - 24px);font-variant-numeric:tabular-nums;user-select:none;-webkit-user-select:none}',
      '#sr-hud *{box-sizing:border-box}',
      '.sr-avs{display:none;align-items:center}',
      '#sr-hud.sr-ph-build .sr-avs{display:flex}',
      '.sr-av{width:20px;height:20px;border-radius:50%;margin-left:-6px;border:2px solid #16171b;font:700 9px/16px ui-sans-serif,system-ui,sans-serif;text-align:center;color:#0a0b0e}',
      '.sr-av:first-child{margin-left:0}',
      '.sr-n{margin-right:10px;opacity:.7}',
      '.sr-bar{display:none;width:64px;height:4px;border-radius:2px;background:rgba(255,255,255,.12);overflow:hidden}',
      '#sr-hud.sr-ph-build .sr-bar{display:block}',
      '.sr-bar i{display:block;height:100%;width:0;background:' + ac + '}',
      '.sr-b{appearance:none;-webkit-appearance:none;border:0;margin:0;cursor:pointer;padding:6px 9px;border-radius:8px;background:rgba(255,255,255,.08);color:#ECEEF4;font:inherit;font-size:12px;line-height:1}',
      '.sr-b:hover{background:rgba(255,255,255,.16)}',
      '.sr-b:focus-visible{outline:2px solid ' + ac + ';outline-offset:1px}',
      '#sr-hud.sr-ph-scan .sr-tour{display:none}',
      '@media (max-width:559px){#sr-hud .sr-avs,#sr-hud .sr-bar,#sr-hud .sr-n{display:none!important}}'
    ].join('\n');
  }

  /* ---------- overlay ---------- */
  function buildOverlay() {
    var st = mk('style', 'sr-style');
    st.textContent = buildCss();
    (doc.head || root).appendChild(st);
    els.style = st;

    els.root = mk('div', 'sr-root');
    els.root.setAttribute('aria-hidden', 'true');
    els.canvas = doc.createElement('canvas');
    els.root.appendChild(els.canvas);
    ctx = els.canvas.getContext('2d');

    els.scan = mk('div', 'sr-scan', isLight(cfg.bg) ? 'sr-light' : '');
    els.scan.setAttribute('aria-hidden', 'true');
    els.chip = mk('div', null, 'sr-chip');
    els.logoBox = mk('div', null, 'sr-logo',
      '<svg width="24" height="24" viewBox="0 0 24 24"><path d="M12 2L14.2 9.8L22 12L14.2 14.2L12 22L9.8 14.2L2 12L9.8 9.8Z" fill="currentColor"/></svg>');
    els.chip.appendChild(els.logoBox);
    els.scan.appendChild(els.chip);

    els.agents = mk('div', 'sr-agents');
    els.agents.setAttribute('aria-hidden', 'true');

    els.hud = mk('div', 'sr-hud', 'sr-ph-scan',
      '<div class="sr-avs"></div>' +
      '<span class="sr-st"><span class="sr-n"></span><span class="sr-l"></span></span>' +
      '<span class="sr-bar"><i></i></span>' +
      '<button type="button" class="sr-b sr-tour">Tour</button>' +
      '<button type="button" class="sr-b sr-spd">' + cfg.speed + '\u00d7</button>' +
      '<button type="button" class="sr-b sr-x" aria-label="Skip the animation">\u00d7</button>');

    root.appendChild(els.root);
    root.appendChild(els.scan);
    root.appendChild(els.agents);
    root.appendChild(els.hud);

    els.n = els.hud.querySelector('.sr-n');
    els.l = els.hud.querySelector('.sr-l');
    els.barI = els.hud.querySelector('.sr-bar i');
    els.tourB = els.hud.querySelector('.sr-tour');
    els.spdB = els.hud.querySelector('.sr-spd');
    els.xB = els.hud.querySelector('.sr-x');
    els.avs = els.hud.querySelector('.sr-avs');
    sizeCanvas();
  }

  function sizeCanvas() {
    dpr = Math.min(2, win.devicePixelRatio || 1);
    els.canvas.width = Math.round(W * dpr);
    els.canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    S.drawn = true;
  }

  /* ---------- agents ---------- */
  function makeAgent(i) {
    var c = COLORS[i % 16], nm = NAMES[i % 16];
    var e = mk('div', null, 'sr-ag',
      '<svg class="sr-arr" width="22" height="24" viewBox="0 0 22 24"><path d="M0 0V16.5L4.6 12.4L7.6 19L10.4 17.8L7.5 11.3H13.4Z" fill="' + c + '" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/></svg>' +
      '<svg class="sr-beam" width="12" height="22" viewBox="0 0 12 22"><path d="M3 1.5H9M6 1.5V20.5M3 20.5H9" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M3 1.5H9M6 1.5V20.5M3 20.5H9" fill="none" stroke="' + c + '" stroke-width="1.8" stroke-linecap="round"/></svg>' +
      '<span class="sr-tag" style="background:' + c + '">' + nm + '</span>');
    var caret = mk('div', null, 'sr-caret');
    caret.style.background = c;
    els.agents.appendChild(e);
    els.root.appendChild(caret);
    var side = Math.floor(Math.random() * 4), x, y;
    if (side === 0) { x = rnd(0, W); y = -40; } else if (side === 1) { x = rnd(0, W); y = H + 40; }
    else if (side === 2) { x = -40; y = rnd(0, H); } else { x = W + 40; y = rnd(0, H); }
    return {
      i: i, e: e, arr: e.querySelector('.sr-arr'), beam: e.querySelector('.sr-beam'), caret: caret, c: c, nm: nm,
      x: x, y: y, px: x, py: y, vx: 0, vy: 0, rot: 0, rmode: 1, ox: 0, oy: 0, task: null, wx: x, wy: y, wt: 0
    };
  }

  function buildAgents() {
    var html = '';
    for (var i = 0; i < cfg.agents; i++) {
      agents.push(makeAgent(i));
      if (i < 5) html += '<span class="sr-av" style="background:' + COLORS[i] + '">' + NAMES[i].charAt(0) + '</span>';
    }
    els.avs.innerHTML = html;
  }

  function glide(a, tx, ty, k, dt) {
    var f = damp(k, dt);
    a.x += (tx - a.x) * f;
    a.y += (ty - a.y) * f;
  }

  /* ---------- selection frames ---------- */
  function getFrame() {
    var f = framePool.pop();
    if (!f) {
      var e = mk('div', null, 'sr-frame',
        '<div class="sr-hd a"></div><div class="sr-hd b"></div><div class="sr-hd c"></div><div class="sr-hd d"></div><span class="sr-lbl"></span>');
      els.root.appendChild(e);
      f = { el: e, lbl: e.querySelector('.sr-lbl'), lt: '' };
    }
    return f;
  }
  function releaseFrame(f) {
    f.el.className = 'sr-frame';
    f.el.style.transitionDuration = '';
    framePool.push(f);
  }
  function setFrame(f, x, y, w, h, label) {
    f.el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
    f.el.style.width = Math.max(0, w).toFixed(1) + 'px';
    f.el.style.height = Math.max(0, h).toFixed(1) + 'px';
    if (label !== f.lt) { f.lt = label; f.lbl.textContent = label; }
  }

  /* ---------- layer collection ---------- */
  function alphaOf(c) {
    if (!c || c === 'transparent') return 0;
    var m = c.match(/\/\s*([\d.]+)(%?)\s*\)/);
    if (m) return parseFloat(m[1]) / (m[2] ? 100 : 1);
    m = c.match(/^rgba\(\s*[^,]+,[^,]+,[^,]+,\s*([\d.]+)\s*\)/);
    if (m) return parseFloat(m[1]);
    return 1;
  }
  var SIDES = ['Top', 'Right', 'Bottom', 'Left'];
  function hasPaint(cs) {
    if (alphaOf(cs.backgroundColor) > 0) return true;
    if (cs.backgroundImage && cs.backgroundImage !== 'none') return true;
    if (cs.boxShadow && cs.boxShadow !== 'none') return true;
    for (var i = 0; i < 4; i++) {
      var s = SIDES[i], st = cs['border' + s + 'Style'];
      if (parseFloat(cs['border' + s + 'Width']) > 0 && st !== 'none' && st !== 'hidden' && alphaOf(cs['border' + s + 'Color']) > 0) return true;
    }
    return false;
  }

  function newLayer(kind, el, parent, node) {
    return {
      kind: kind, el: el, parent: parent || null, node: node || null, hasText: kind === 'text',
      state: 0, trig: false, wrapper: null, typed: null, rest: null, full: '', nodes: null,
      l: 0, t: 0, w: 0, h: 0
    };
  }

  function collect(rootEl) {
    var out = [];
    function walkKids(el, cur) {
      for (var n = el.firstChild; n; n = n.nextSibling) {
        if (n.nodeType === 1) walk(n, cur);
        else if (n.nodeType === 3 && n.nodeValue.trim() !== '') out.push(newLayer('text', el, cur, n));
      }
    }
    function walk(el, parent) {
      var tag = el.tagName.toLowerCase();
      if (SKIP_TAG[tag]) return;
      if (el.id && el.id.indexOf('sr-') === 0) return;
      if (el.hasAttribute('data-sr-skip') || el.hasAttribute('aria-live') || el.isContentEditable) return;
      if (el.hasAttribute('data-sr-h') || el.classList.contains('sr-w')) return;
      var cs = win.getComputedStyle(el);
      if (cs.display === 'none') return;
      if (MEDIA_TAG[tag]) { out.push(newLayer('media', el, parent)); return; }
      var own = null;
      if (hasPaint(cs)) { own = newLayer('box', el, parent); out.push(own); }
      var cur = own || parent;
      if (el.children.length === 0) {
        if (el.textContent.trim() !== '') {
          if (own) own.hasText = true;
          else out.push(newLayer('text', el, parent));
        }
        return;
      }
      walkKids(el, cur);
    }
    var target = rootEl || doc.body;
    if (target) {
      if (rootEl && rootEl !== doc.body) walk(rootEl, null);
      else walkKids(target, null);
    }
    return out;
  }

  function fillStats(layers) {
    var nodes = doc.querySelectorAll('[data-sr-stat]');
    if (!nodes.length) return;
    var texts = 0, frames = 0, i;
    for (i = 0; i < layers.length; i++) {
      if (layers[i].hasText) texts++;
      if (layers[i].kind !== 'text') frames++;
    }
    var vals = { layers: layers.length, texts: texts, frames: frames, agents: agents.length };
    for (i = 0; i < nodes.length; i++) {
      var k = nodes[i].getAttribute('data-sr-stat');
      if (vals[k] !== undefined && nodes[i].children.length === 0) nodes[i].textContent = vals[k].toLocaleString();
    }
  }

  /* ---------- hide / reveal / restore ---------- */
  function hideLayer(L) {
    if (L.kind === 'media') { L.el.setAttribute('data-sr-h', 'm'); return true; }
    if (L.hasText) {
      var nodes = L.node ? [L.node] : [].filter.call(L.el.childNodes, function (n) { return n.nodeType === 3; });
      var full = nodes.map(function (n) { return n.nodeValue; }).join('');
      if (!nodes.length || full.trim() === '' || !nodes[0].parentNode) {
        if (L.kind === 'text') return false;
        L.hasText = false;
      } else {
        var parent = nodes[0].parentNode;
        var w = doc.createElement('span'); w.className = 'sr-w';
        var ty = doc.createElement('span'); ty.className = 'sr-typed'; ty.appendChild(doc.createTextNode(''));
        var rs = doc.createElement('span'); rs.className = 'sr-rest'; rs.appendChild(doc.createTextNode(full));
        w.appendChild(ty); w.appendChild(rs);
        parent.insertBefore(w, nodes[0]);
        // detach (NOT destroy) the original text nodes so React keeps valid references
        for (var i = 0; i < nodes.length; i++) if (nodes[i].parentNode === parent) parent.removeChild(nodes[i]);
        L.nodes = nodes; L.full = full; L.wrapper = w; L.typed = ty; L.rest = rs;
      }
    }
    if (L.kind === 'box') L.el.setAttribute('data-sr-h', 'p');
    return true;
  }

  function restoreText(L) {
    var w = L.wrapper;
    if (!w) return;
    var p = w.parentNode;
    if (p && L.nodes) {
      for (var i = 0; i < L.nodes.length; i++) p.insertBefore(L.nodes[i], w);
      p.removeChild(w);
    }
    L.wrapper = L.typed = L.rest = null;
  }

  function reveal(L, animate) {
    if (L.kind === 'text') return;
    var e = L.el;
    if (!e.hasAttribute('data-sr-h')) return;
    if (animate) {
      e.setAttribute('data-sr-rv', '');
      e.removeAttribute('data-sr-h');
      later(function () { e.removeAttribute('data-sr-rv'); }, 800);
    } else {
      e.removeAttribute('data-sr-h');
    }
  }

  function finishInstant(L) {
    if (L.state === 2) return;
    restoreText(L);
    reveal(L, false);
    L.state = 2;
    S.doneCount++;
  }

  /* ---------- waiting for the (React) app to settle ---------- */
  function hasContent() {
    var b = doc.body;
    if (!b) return false;
    for (var i = 0; i < b.children.length; i++) {
      var c = b.children[i], t = c.tagName.toLowerCase();
      if (SKIP_TAG[t]) continue;
      if (c.id && c.id.indexOf('sr-') === 0) continue;
      if (c.children.length || c.textContent.trim().length) return true;
    }
    return false;
  }

  function isAppBusy() {
    return !!doc.querySelector('[role="status"][aria-label*="loading" i], [aria-busy="true"]');
  }

  function waitForApp(cb, fast) {
    if (fast) { win.requestAnimationFrame(function () { later(cb, 30); }); return; }
    var finished = false, quiet = false, waitingForFonts = false, fontsOk = false, qt = null, mo = null, cap = null;
    function fin() {
      if (finished) return;
      finished = true;
      clearTimeout(qt); clearTimeout(cap);
      cb();
    }
    function maybe() {
      if (finished || !quiet || !hasContent() || isAppBusy()) return;
      if (fontsOk) fin();
      else if (!waitingForFonts) fonts();
    }
    function handleMutations(mutations) {
      if (finished) {
        if (S.phase === 'scan' || S.phase === 'build') {
          for (var m = 0; m < mutations.length; m++) {
            var added = mutations[m].addedNodes;
            for (var a = 0; a < added.length; a++) {
              if (added[a].nodeType === 1 && (!added[a].id || added[a].id.indexOf('sr-') !== 0)) {
                collectAndHide(added[a]);
              }
            }
          }
        }
        return;
      }
      quiet = false;
      clearTimeout(qt);
      qt = setTimeout(function () { quiet = true; maybe(); }, isAppBusy() ? 200 : 80);
    }
    function fonts() {
      waitingForFonts = true;
      var done = false;
      function ok() { if (done) return; done = true; fontsOk = true; maybe(); }
      timers.push(setTimeout(ok, 350));
      try { if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(ok, ok); else ok(); } catch (e) { ok(); }
    }
    cap = setTimeout(fin, 3500); // never wait longer than this
    timers.push(cap);
    try {
      mo = new MutationObserver(handleMutations);
      mo.observe(doc.body, { childList: true, subtree: true, characterData: true });
      offs.push(function () { mo.disconnect(); });
    } catch (e) { quiet = true; }
    handleMutations([]);
  }

  function collectAndHide(rootEl) {
    if (S.dead) return;
    try {
      var layers = collect(rootEl);
      fillStats(layers);
      var live = [];
      for (var i = 0; i < layers.length; i++) if (hideLayer(layers[i])) live.push(layers[i]);
      if (rootEl && rootEl !== doc.body) {
        S.layers = S.layers.concat(live);
      } else {
        S.layers = live;
      }
      S.ready = true;
      S.dirty = true;
      if (S.skipWanted) skip();
    } catch (err) { fail(err); }
  }

  /* ---------- scan / build lifecycle ---------- */
  function setLogo() {
    if (els.logoSet) return;
    var src = doc.querySelector('[data-sr-logo]');
    if (!src) return;
    var c = src.cloneNode(true);
    c.removeAttribute('data-sr-logo');
    c.removeAttribute('id');
    var ids = c.querySelectorAll('[id]');
    for (var i = 0; i < ids.length; i++) ids[i].removeAttribute('id');
    els.logoBox.innerHTML = '';
    els.logoBox.appendChild(c);
    els.logoSet = true;
  }

  function lock(on_) {
    S.locked = on_;
    if (on_) root.classList.add('sr-lock'); else root.classList.remove('sr-lock');
  }

  function startScan(fast) {
    S.phase = 'scan'; S.ready = false; S.skipWanted = false; S.queue = []; S.layers = [];
    S.doneCount = 0; S.touring = false; S.scanT0 = T; S.scanCount = 0; S.guide = 0;
    lock(true);
    els.scan.style.display = '';
    void els.scan.offsetWidth;
    els.scan.classList.remove('sr-out');
    try { win.scrollTo({ top: 0, left: 0, behavior: 'instant' }); } catch (e) { win.scrollTo(0, 0); }
    if (doc.body) waitForApp(collectAndHide, fast);
    else doc.addEventListener('DOMContentLoaded', function () { waitForApp(collectAndHide, fast); }, { once: true });
  }

  function endScan() {
    S.phase = 'build'; S.buildT0 = T; S.dirty = true;
    if (S.wantAuto) { S.wantAuto = false; S.auto = S.touring = true; S.homeT = S.bottomT = 0; }
    els.scan.classList.add('sr-out');
    later(function () { if (S.phase !== 'scan') { els.scan.style.display = 'none'; lock(false); } }, 280);
  }

  function endTask(a, instant) {
    var tk = a.task;
    if (!tk) return;
    var L = tk.L;
    restoreText(L);
    reveal(L, false);
    if (L.state !== 2) { L.state = 2; S.doneCount++; }
    if (tk.fr) {
      var f = tk.fr;
      if (instant) releaseFrame(f);
      else {
        f.el.style.transitionDuration = (0.25 / S.speed) + 's';
        f.el.classList.add('sr-fade');
        later(function () { releaseFrame(f); }, 250 / S.speed + 20);
      }
    }
    a.caret.style.display = 'none';
    a.beam.style.display = 'none';
    a.arr.style.display = '';
    a.e.classList.remove('sr-work');
    a.ox = a.oy = 0;
    a.task = null;
  }

  function finishEverything() {
    for (var i = 0; i < agents.length; i++) if (agents[i].task) endTask(agents[i], true);
    for (var j = 0; j < S.layers.length; j++) if (S.layers[j].state !== 2) finishInstant(S.layers[j]);
  }

  function reduceAgentsHalf() {
    var keep = Math.ceil(agents.length / 2);
    for (var i = keep; i < agents.length; i++) {
      var a = agents[i];
      if (!a.leaving && !a.dead) {
        a.leaving = true;
        a.leaveX = a.x < W / 2 ? -90 : W + 90;
      }
    }
  }

  function setDone() {
    if (S.phase === 'done' || S.dead) return;
    S.phase = 'done';
    S.elapsed = Math.max(0, T - S.buildT0);
    S.touring = false;
    /* everything is built: send the cursors off instead of leaving them trailing the mouse */
    dismiss();
  }

  function skip() {
    if (S.dead) return;
    if (S.phase === 'scan' && !S.ready) { S.skipWanted = true; return; }
    if (S.phase !== 'scan' && S.phase !== 'build') return;
    S.wantAuto = S.auto = S.touring = false;
    finishEverything();
    if (S.phase === 'scan') { endScan(); S.auto = S.touring = false; }
    setDone();
  }

  function replay() {
    if (S.dead) return;
    if (S.phase === 'scan' && !S.ready) return;
    finishEverything();
    for (var i = 0; i < agents.length; i++) {
      agents[i].leaving = false;
      agents[i].dead = false;
      agents[i].e.style.display = '';
      var side = Math.floor(Math.random() * 4);
      if (side === 0) { agents[i].x = rnd(0, W); agents[i].y = -40; }
      else if (side === 1) { agents[i].x = rnd(0, W); agents[i].y = H + 40; }
      else if (side === 2) { agents[i].x = -40; agents[i].y = rnd(0, H); }
      else { agents[i].x = W + 40; agents[i].y = rnd(0, H); }
      agents[i].px = agents[i].x; agents[i].py = agents[i].y;
    }
    els.agents.style.display = '';
    els.hud.style.display = '';
    startScan(true);
  }

  function dismiss() {
    if (S.phase !== 'done') return;
    S.phase = 'leaving'; S.leaveT = T;
    for (var i = 0; i < agents.length; i++) {
      agents[i].leaving = true;
      agents[i].leaveX = agents[i].x < W / 2 ? -90 : W + 90;
    }
  }

  function setSpeed(n) { n = +n; if (n === 1 || n === 2 || n === 4) S.speed = n; }
  function tour() {
    if (S.phase === 'done') { replay(); return; }
    if (S.phase === 'build' && !S.locked) { S.auto = false; S.touring = !S.touring; }
  }

  /* ---------- unattended intro ---------- */
  function atBottom() {
    return (win.pageYOffset || 0) + H >= root.scrollHeight - 2;
  }
  function toTop(behavior) {
    try { win.scrollTo({ top: 0, behavior: behavior }); } catch (e) { win.scrollTo(0, 0); }
  }
  // scroll to the end, wait for the page to stop growing, go back up, then leave
  function autoStep() {
    if (S.locked) return;
    if (S.homeT) {
      var late = T - S.homeT > 2.5;
      if ((win.pageYOffset || 0) > 2 && !late) return;
      if (late) toTop('instant');
      S.auto = false;
      finishEverything(); // anything that mounted on the way up
      setDone();
      return;
    }
    if (!atBottom()) { S.touring = true; S.bottomT = 0; return; }
    if (!S.bottomT || root.scrollHeight !== S.lastH) { S.bottomT = T; S.lastH = root.scrollHeight; }
    var idle = T - S.bottomT;
    if ((idle > 0.6 && S.doneCount >= S.layers.length) || idle > 3) {
      finishEverything();
      S.touring = false;
      S.homeT = T;
      toTop('smooth');
    }
  }
  // the visitor scrolled, tapped or typed during the intro: finish at once and leave them where they are
  function takeOver(e) {
    if (S.auto && !(e && e.target && els.hud.contains(e.target))) skip();
  }
  // the close button and Escape also go back to the hero
  function dismissIntro() {
    var auto = S.auto;
    skip();
    if (auto) toTop('smooth');
  }

  /* ---------- trigger evaluation ---------- */
  function evaluate() {
    S.lastEval = T; S.dirty = false;
    // at the very end nothing can scroll any higher, so everything on screen counts
    var lim = atBottom() ? H + 1 : H * cfg.line, fin = [], layers = S.layers, i, L, r;
    for (i = 0; i < layers.length; i++) {
      L = layers[i];
      if (L.state !== 0) continue;
      var e = L.kind === 'text' ? L.wrapper : L.el;
      if (!e || !e.isConnected) { fin.push(L); continue; }
      r = e.getBoundingClientRect();
      L.l = r.left; L.t = r.top; L.w = r.width; L.h = r.height;
      var trig = r.top < lim;
      if (r.bottom < -60 || (trig && (r.width === 0 || r.height === 0 || r.right <= 0 || r.left >= W))) fin.push(L);
      else if (trig) L.trig = true;
    }
    for (i = 0; i < fin.length; i++) finishInstant(fin[i]);
    var q = [];
    for (i = 0; i < layers.length; i++) {
      L = layers[i];
      if (L.state === 0 && L.trig) {
        q.push(L);
        var p = L.parent;
        while (p && p.state === 0 && !p.trig) { p.trig = true; q.push(p); p = p.parent; }
      }
    }
    S.queue = q;
  }

  function assign() {
    var q = S.queue;
    if (!q.length) return;
    for (var ai = 0; ai < agents.length; ai++) {
      var a = agents[ai];
      if (a.task) continue;
      var best = null, bs = 1e12;
      for (var i = 0; i < q.length; i++) {
        var L = q[i];
        if (L.state !== 0) continue;
        if (L.parent && L.parent.state === 0) continue; // parent must have started
        var dx = a.x - L.l, dy = a.y - L.t;
        var sc = L.t + 0.3 * Math.sqrt(dx * dx + dy * dy);
        if (sc < bs) { bs = sc; best = L; }
      }
      if (best) {
        best.state = 1;
        a.task = { L: best, ph: 'travel', t: 0, rd: false, fr: null, typeInit: false };
        a.e.classList.add('sr-work');
      }
    }
  }

  function pendingCount() {
    var n = 0, q = S.queue;
    for (var i = 0; i < q.length; i++) if (q[i].state === 0) n++;
    return n;
  }

  /* ---------- per-task reads / updates ---------- */
  function readTask(a) {
    var tk = a.task, L = tk.L;
    var e = L.kind === 'text' ? L.wrapper : L.el;
    if (!e || !e.isConnected) { tk.gone = true; return; }
    var r = e.getBoundingClientRect();
    tk.x = r.left; tk.y = r.top; tk.w = r.width; tk.h = r.height;
    if (tk.ph === 'travel' && L.kind === 'text') {
      var rs = L.wrapper.getClientRects(), f0 = rs[0] || r;
      tk.sx = f0.left; tk.sy = f0.top;
    }
    if (tk.ph === 'type' || tk.ph === 'hold') {
      if (L.hasText && L.typed) {
        var tr = L.typed.getClientRects(), c;
        if (tr.length) { c = tr[tr.length - 1]; tk.cx = c.right; }
        else { var rr = L.rest.getClientRects(); c = rr[0] || r; tk.cx = c.left; }
        tk.cy = c.top; tk.ch = c.height || 16;
      }
    }
    tk.rd = true;
  }

  function updTask(a, dt, act) {
    var tk = a.task, L = tk.L, sp = S.speed;
    if (tk.gone) { endTask(a, true); return; }
    if (!tk.rd) return;
    tk.t += dt;
    a.rmode = 0;
    var ph = tk.ph;

    if (ph === 'travel') {
      var tx = L.kind === 'text' ? tk.sx : tk.x, ty = L.kind === 'text' ? tk.sy : tk.y;
      if (tk.y + tk.h < -200) { endTask(a, true); return; }
      glide(a, tx, ty, 6 + 3 * sp, dt);
      var dx = tx - a.x, dy = ty - a.y;
      if (Math.sqrt(dx * dx + dy * dy) < 3 || tk.t > 1.2 / sp) {
        var f = getFrame();
        tk.fr = f;
        f.el.className = 'sr-frame sr-on' + (L.kind === 'text' ? ' sr-t' : '');
        f.el.style.transitionDuration = '';
        tk.ph = L.kind === 'text' ? 'type' : 'draw';
        tk.t = 0;
        ph = tk.ph;
        if (L.kind === 'text') { tk.rd = false; return; } // re-read caret before typing
      } else return;
    }

    if (ph === 'draw') {
      var dur = (0.22 + Math.min(0.34, Math.sqrt(tk.w * tk.h) / 1600)) / sp;
      var p = clamp(tk.t / dur, 0, 1), e3 = ease3(p);
      var fw = tk.w * e3, fh = tk.h * e3;
      setFrame(tk.fr, tk.x, tk.y, fw, fh, Math.round(fw) + ' \u00d7 ' + Math.round(fh));
      act.push({ x: tk.x, y: tk.y, w: fw, h: fh });
      glide(a, tk.x + fw, tk.y + fh, 25, dt);
      if (p >= 1) { tk.ph = 'fill'; tk.t = 0; reveal(L, true); }
      return;
    }

    if (ph === 'fill') {
      var fd = 0.32 / sp;
      setFrame(tk.fr, tk.x, tk.y, tk.w, tk.h, Math.round(tk.w) + ' \u00d7 ' + Math.round(tk.h));
      act.push({ x: tk.x, y: tk.y, w: tk.w, h: tk.h });
      glide(a, tk.x + tk.w, tk.y + tk.h, 25, dt);
      var damper = 1 - clamp(tk.t / fd, 0, 1);
      a.ox = Math.sin(tk.t * 38 * sp) * 3 * damper;
      a.oy = Math.cos(tk.t * 31 * sp) * 2 * damper;
      if (tk.t >= fd) {
        a.ox = a.oy = 0; tk.t = 0;
        tk.ph = L.hasText && L.typed ? 'type' : 'hold';
        tk.rd = false;
      }
      return;
    }

    if (ph === 'type') {
      if (!tk.typeInit) {
        tk.typeInit = true;
        tk.len = L.full.length;
        tk.dur = clamp(tk.len * 0.018, 0.25, 1.3) / sp;
        tk.t = 0; tk.n = -1;
        a.arr.style.display = 'none';
        a.beam.style.display = 'block';
        a.caret.style.display = 'block';
        a.caret.style.background = a.c;
      }
      var pt = clamp(tk.t / tk.dur, 0, 1);
      var n = pt >= 1 ? tk.len : Math.floor(tk.len * pt);
      if (n !== tk.n && L.typed) {
        tk.n = n;
        L.typed.firstChild.nodeValue = L.full.slice(0, n);
        L.rest.firstChild.nodeValue = L.full.slice(n);
      }
      setFrame(tk.fr, tk.x, tk.y, tk.w, tk.h, Math.round(tk.w) + ' \u00d7 ' + Math.round(tk.h));
      act.push({ x: tk.x, y: tk.y, w: tk.w, h: tk.h });
      if (tk.cx !== undefined) {
        a.caret.style.height = tk.ch + 'px';
        a.caret.style.transform = 'translate(' + tk.cx.toFixed(1) + 'px,' + tk.cy.toFixed(1) + 'px)';
        glide(a, tk.cx, tk.cy + tk.ch / 2, 14, dt);
      }
      if (pt >= 1) { tk.ph = 'hold'; tk.t = 0; }
      return;
    }

    if (ph === 'hold') {
      setFrame(tk.fr, tk.x, tk.y, tk.w, tk.h, Math.round(tk.w) + ' \u00d7 ' + Math.round(tk.h));
      act.push({ x: tk.x, y: tk.y, w: tk.w, h: tk.h });
      if (L.hasText && tk.cx !== undefined) glide(a, tk.cx, tk.cy + tk.ch / 2, 14, dt);
      else glide(a, tk.x + tk.w, tk.y + tk.h, 25, dt);
      if (tk.t >= 0.16 / sp) endTask(a, false);
    }
  }

  /* ---------- free agents ---------- */
  function updFree(a, dt, free, activeList) {
    if (a.leaving) {
      glide(a, a.leaveX, a.y, 3.2, dt);
      a.rmode = 1;
      if (Math.abs(a.x - a.leaveX) < 15) {
        a.e.style.display = 'none';
        a.caret.style.display = 'none';
        a.dead = true;
      }
      return;
    }
    var list = activeList || agents;
    var n = list.length || 1;
    var idx = list.indexOf(a);
    if (idx < 0) idx = a.i;
    if (free) {
      if (T - mouse.lastMove < 0.35) {
        var lag = 34 + (idx % 5) * 11, spread = (((idx * 37) % 60) - 30) * 0.9;
        var tx = mouse.x - mouse.dx * lag + (-mouse.dy) * spread;
        var ty = mouse.y - mouse.dy * lag + mouse.dx * spread;
        glide(a, tx, ty, 3.2 + (idx % 4) * 0.9, dt);
        a.rmode = 1;
      } else {
        var ang = TAU * idx / n + T * 0.35, rad = Math.max(46, n * 4.4);
        glide(a, mouse.x + Math.cos(ang) * rad, mouse.y + Math.sin(ang) * rad, 5, dt);
        a.rmode = 2;
      }
    } else {
      if (T > a.wt) { a.wx = rnd(20, Math.max(40, W - 20)); a.wy = rnd(20, Math.max(40, H * 0.88)); a.wt = T + rnd(1.2, 3.2); }
      glide(a, a.wx, a.wy, 1.4, dt);
      a.rmode = 1;
    }
  }

  function updScan(a, dt) {
    var f = a.i % 3, idx = Math.floor(a.i / 3), cnt = Math.ceil((agents.length - f) / 3) || 1;
    var rx = Math.min(W * 0.32, 230), ry = Math.min(H * 0.28, 170);
    var dir = f === 1 ? -1 : 1;
    var th = dir * (T - S.scanT0) * 1.3 + idx * (TAU / cnt) + f * (TAU / 3);
    var wx = Math.sin(T * 3 + a.i * 1.7) * 10, wy = Math.cos(T * 2.6 + a.i * 2.3) * 10;
    glide(a, W / 2 + Math.cos(th) * rx + wx, H / 2 + Math.sin(th) * ry + wy, 3.5, dt);
    a.rmode = 1;
  }

  function renderAgent(a, dt) {
    if (a.dead) return;
    if (dt > 0.0001) {
      a.vx = a.vx * 0.6 + ((a.x - a.px) / dt) * 0.4;
      a.vy = a.vy * 0.6 + ((a.y - a.py) / dt) * 0.4;
    }
    a.px = a.x; a.py = a.y;
    var target = a.rot;
    if (a.rmode === 0) target = 0;
    else if (a.rmode === 1) { if (a.vx * a.vx + a.vy * a.vy > 900) target = Math.atan2(a.vy, a.vx) - BASE; }
    else if (a.rmode === 2) target = Math.atan2(mouse.y - a.y, mouse.x - a.x) - BASE;
    a.rot += angDelta(a.rot, target) * damp(a.rmode === 0 ? 8 : 12, dt);
    a.e.style.transform = 'translate3d(' + (a.x + a.ox).toFixed(1) + 'px,' + (a.y + a.oy).toFixed(1) + 'px,0)';
    a.arr.style.transform = 'rotate(' + a.rot.toFixed(3) + 'rad)';
  }

  /* ---------- guides (build line, rulers, dotted lines) ---------- */
  function drawGuides(dt, act, working) {
    if (working) S.lastWork = T;
    var tgt = (working || T - S.lastWork < 1.2) ? 1 : 0;
    S.guide += (tgt - S.guide) * damp(9, dt);
    var c = ctx;
    if (S.guide < 0.01) {
      if (S.drawn) { c.clearRect(0, 0, W, H); S.drawn = false; }
      return;
    }
    S.drawn = true;
    var g = S.guide, i, rul = W >= 700, RW = 20;
    c.clearRect(0, 0, W, H);
    c.globalAlpha = g;

    // build line
    var by = Math.round(H * cfg.line) + 0.5;
    c.strokeStyle = '#FF453A'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(0, by); c.lineTo(W, by); c.stroke();
    c.font = '600 9px "Geist Mono",ui-monospace,Menlo,Consolas,monospace';
    var lw = c.measureText('BUILD LINE').width;
    c.fillStyle = '#FF453A'; c.fillRect(W - lw - 18, by - 15, lw + 10, 14);
    c.fillStyle = '#fff'; c.fillText('BUILD LINE', W - lw - 13, by - 5);

    if (rul) {
      var sx = win.pageXOffset || 0, sy = win.pageYOffset || 0, p, x, y, len;
      c.fillStyle = 'rgba(17,18,22,.96)';
      c.fillRect(0, 0, W, RW); c.fillRect(0, 0, RW, H);
      // shade the span of every active frame
      c.globalAlpha = g * 0.3; c.fillStyle = cfg.accent;
      for (i = 0; i < act.length; i++) { c.fillRect(act[i].x, 0, act[i].w, RW); c.fillRect(0, act[i].y, RW, act[i].h); }
      c.globalAlpha = g;
      // ticks (page coordinates)
      c.strokeStyle = 'rgba(236,238,244,.38)'; c.beginPath();
      for (p = Math.ceil((sx + RW) / 10) * 10; p - sx <= W; p += 10) {
        x = Math.round(p - sx) + 0.5; len = p % 100 === 0 ? RW : p % 50 === 0 ? 7 : 4;
        c.moveTo(x, RW); c.lineTo(x, RW - len);
      }
      for (p = Math.ceil((sy + RW) / 10) * 10; p - sy <= H; p += 10) {
        y = Math.round(p - sy) + 0.5; len = p % 100 === 0 ? RW : p % 50 === 0 ? 7 : 4;
        c.moveTo(RW, y); c.lineTo(RW - len, y);
      }
      c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.08)';
      c.beginPath(); c.moveTo(0, RW + 0.5); c.lineTo(W, RW + 0.5); c.moveTo(RW + 0.5, 0); c.lineTo(RW + 0.5, H); c.stroke();
      // labels
      c.font = '9px "Geist Mono",ui-monospace,Menlo,Consolas,monospace';
      c.fillStyle = 'rgba(236,238,244,.6)';
      for (p = Math.ceil((sx + RW) / 100) * 100; p - sx <= W; p += 100) c.fillText(String(p), Math.round(p - sx) + 3, 9);
      for (p = Math.ceil((sy + RW) / 100) * 100; p - sy <= H; p += 100) {
        c.save(); c.translate(9, Math.round(p - sy) - 3); c.rotate(-Math.PI / 2); c.fillText(String(p), 0, 0); c.restore();
      }
    }

    // dotted guides from each active frame's top-left corner to the rulers
    if (act.length) {
      c.setLineDash([2, 3]); c.strokeStyle = cfg.accent; c.globalAlpha = g * 0.55; c.lineWidth = 1;
      var o = rul ? RW : 0;
      c.beginPath();
      for (i = 0; i < act.length; i++) {
        var A = act[i];
        c.moveTo(o, Math.round(A.y) + 0.5); c.lineTo(A.x, Math.round(A.y) + 0.5);
        c.moveTo(Math.round(A.x) + 0.5, o); c.lineTo(Math.round(A.x) + 0.5, A.y);
      }
      c.stroke(); c.setLineDash([]);
    }
    c.globalAlpha = 1;
  }

  /* ---------- toolbar ---------- */
  var hudCache = { cls: '', n: '', l: '', tour: '', spd: '', bar: '' };
  function updateHud(dt) {
    var ph = S.phase, cls = 'sr-ph-' + (ph === 'scan' ? 'scan' : ph === 'build' ? 'build' : 'done');
    if (cls !== hudCache.cls) { hudCache.cls = cls; els.hud.className = cls; }
    var n = '', l = '', tourT = 'Tour', bar = '0%', total = S.layers.length;
    if (ph === 'scan') {
      var fake = Math.min(900, (T - S.scanT0) * 260), tg = S.ready ? total : fake;
      S.scanCount = S.ready ? Math.min(total, S.scanCount + (tg - S.scanCount) * damp(6, dt) + 0.5) : Math.max(S.scanCount, fake);
      l = 'Scanning page\u2026 ' + Math.floor(S.scanCount).toLocaleString() + ' layers';
    } else if (ph === 'build') {
      n = agents.length + ' agents';
      l = S.doneCount.toLocaleString() + ' / ' + total.toLocaleString() + ' layers';
      bar = (total ? S.doneCount / total * 100 : 100).toFixed(1) + '%';
      tourT = S.touring ? 'Pause' : 'Tour';
    } else {
      l = 'Rebuilt ' + total.toLocaleString() + ' layers in ' + S.elapsed.toFixed(1) + 's';
      tourT = 'Replay';
    }
    if (n !== hudCache.n) { hudCache.n = n; els.n.textContent = n; els.n.style.display = n ? '' : 'none'; }
    if (l !== hudCache.l) { hudCache.l = l; els.l.textContent = l; }
    if (tourT !== hudCache.tour) { hudCache.tour = tourT; els.tourB.textContent = tourT; }
    if (bar !== hudCache.bar) { hudCache.bar = bar; els.barI.style.width = bar; }
    var sp = S.speed + '\u00d7';
    if (sp !== hudCache.spd) { hudCache.spd = sp; els.spdB.textContent = sp; }
  }

  /* ---------- main loop ---------- */
  var hudAcc = 0;
  function loop(ts) {
    raf = win.requestAnimationFrame(loop);
    if (S.dead) return;
    try { step(ts / 1000); } catch (err) { fail(err); }
  }

  function step(now) {
    var dt = lastTs ? Math.min(0.05, Math.max(0, now - lastTs)) : 0;
    lastTs = now; T += dt;
    var ph = S.phase, i, a;
    if (ph === 'gone') return;

    if (ph === 'scan' && !els.logoSet && ((T * 10) | 0) !== S.logoTick) { S.logoTick = (T * 10) | 0; setLogo(); }

    /* READ phase */
    if (ph === 'build' && (S.dirty || T - S.lastEval > 0.35)) evaluate();
    for (i = 0; i < agents.length; i++) if (agents[i].task) readTask(agents[i]);

    /* WRITE phase */
    var act = [], working = false;
    if (ph === 'scan') {
      for (i = 0; i < agents.length; i++) updScan(agents[i], dt);
      if (S.ready && T - S.scanT0 >= 1.2 / S.speed) endScan();
    } else if (ph === 'build' || ph === 'done') {
      if (ph === 'build') assign();
      var anyTask = false;
      for (i = 0; i < agents.length; i++) if (agents[i].task) { anyTask = true; break; }
      var free = mouse.on && T - mouse.lastScroll > 0.5 && !anyTask && pendingCount() === 0;
      var activeList = [];
      for (i = 0; i < agents.length; i++) {
        if (!agents[i].leaving && !agents[i].dead) activeList.push(agents[i]);
      }
      for (i = 0; i < agents.length; i++) {
        a = agents[i];
        if (a.dead) continue;
        if (a.task) { updTask(a, dt, act); if (a.task) working = true; }
        else updFree(a, dt, free, activeList);
      }
      if (ph === 'build') {
        if (S.touring) {
          // the intro keeps a steady pace (about 14s for any page); what scrolls past is completed at once
          S.tourAcc += (S.auto ? Math.max(600, root.scrollHeight / 14) : 240 * S.speed) * dt;
          var whole = Math.floor(S.tourAcc);
          if ((S.auto || pendingCount() < 0.6 * agents.length) && whole >= 1) {
            S.tourAcc -= whole;
            var de = doc.documentElement;
            if ((win.pageYOffset || 0) + H >= Math.max(de.scrollHeight, doc.body ? doc.body.scrollHeight : 0) - 2) S.touring = false;
            else { try { win.scrollTo({ top: (win.pageYOffset || 0) + whole, behavior: 'instant' }); } catch (e) { win.scrollBy(0, whole); } }
          } else if (whole >= 1) S.tourAcc = 0;
        }
        var anyLeft = false;
        for (i = 0; i < agents.length; i++) if (agents[i].task) { anyLeft = true; break; }
        if (S.auto) autoStep();
        else if (S.doneCount >= S.layers.length && !anyLeft) {
          setDone();
        }
      }
    } else if (ph === 'leaving') {
      for (i = 0; i < agents.length; i++) {
        a = agents[i];
        glide(a, a.leaveX, a.y, 3.2, dt);
        a.rmode = 1;
      }
      if (T - S.leaveT > 1.8) {
        S.phase = 'gone';
        els.agents.style.display = 'none';
        els.hud.style.display = 'none';
        for (i = 0; i < agents.length; i++) agents[i].caret.style.display = 'none';
        ctx.clearRect(0, 0, W, H);
      }
    }
    for (i = 0; i < agents.length; i++) renderAgent(agents[i], dt);
    drawGuides(dt, act, working);

    hudAcc += dt;
    if (hudAcc > 0.1 || ph !== S.phase) { updateHud(hudAcc); hudAcc = 0; }
  }

  /* ---------- fail-open / teardown ---------- */
  function fail(err) {
    try { if (win.console) console.warn('[swarm-rebuild] stopped, page restored:', err); } catch (e) {}
    destroy();
  }

  function destroy() {
    if (S.dead) return;
    S.dead = true;
    try { win.cancelAnimationFrame(raf); } catch (e) {}
    for (var i = 0; i < timers.length; i++) clearTimeout(timers[i]);
    try {
      for (var a = 0; a < agents.length; a++) if (agents[a].task) endTask(agents[a], true);
      for (var j = 0; j < S.layers.length; j++) {
        var L = S.layers[j];
        try { restoreText(L); } catch (e) {}
        if (L.el && L.el.removeAttribute) { L.el.removeAttribute('data-sr-h'); L.el.removeAttribute('data-sr-rv'); }
      }
    } catch (e) {}
    for (var k = 0; k < offs.length; k++) { try { offs[k](); } catch (e) {} }
    root.classList.remove('sr-lock');
    ['style', 'root', 'scan', 'agents', 'hud'].forEach(function (n) {
      var e = els[n];
      if (e && e.parentNode) e.parentNode.removeChild(e);
    });
    win.SwarmRebuild = NOOP_API;
  }

  /* ---------- input ---------- */
  function bindInput() {
    on(win, 'pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var x = e.clientX, y = e.clientY;
      mouse.on = true; mouse.x = x; mouse.y = y;
      if (!mouse.init) { mouse.init = true; mouse.cx = x; mouse.cy = y; return; }
      var dx = x - mouse.cx, dy = y - mouse.cy, d = Math.sqrt(dx * dx + dy * dy);
      if (d > 2) {
        var ux = dx / d, uy = dy / d, k = Math.min(1, d / 40);
        var nx = mouse.dx * (1 - k) + ux * k, ny = mouse.dy * (1 - k) + uy * k, nl = Math.sqrt(nx * nx + ny * ny) || 1;
        mouse.dx = nx / nl; mouse.dy = ny / nl;
        mouse.cx = x; mouse.cy = y; mouse.lastMove = T;
      }
    }, { passive: true });
    on(root, 'mouseleave', function () { mouse.on = false; });
    on(win, 'blur', function () { mouse.on = false; });
    on(win, 'scroll', function () {
      mouse.lastScroll = T; S.dirty = true;
      if (S.locked && (win.pageYOffset || win.pageXOffset)) win.scrollTo(0, 0);
    }, { passive: true });
    on(win, 'resize', function () { W = win.innerWidth; H = win.innerHeight; sizeCanvas(); S.dirty = true; }, { passive: true });
    on(win, 'wheel', function (e) { if (S.locked) e.preventDefault(); else { takeOver(e); S.touring = false; } }, { passive: false });
    on(win, 'touchmove', function (e) { if (S.locked && e.cancelable) e.preventDefault(); }, { passive: false });
    on(win, 'touchstart', function (e) { if (!S.locked && !els.hud.contains(e.target)) { takeOver(e); S.touring = false; } }, { passive: true });
    on(win, 'pointerdown', takeOver, { capture: true, passive: true });
    on(doc, 'keydown', function (e) {
      if (e.key === 'Escape') { dismissIntro(); return; }
      if (e.key === 'Tab' && !S.locked) takeOver(e);
      if (SCROLL_KEYS[e.key]) { if (S.locked) e.preventDefault(); else { takeOver(e); S.touring = false; } }
    });
    on(doc, 'click', function (e) {
      var t = e.target, r = t && t.closest ? t.closest('[data-sr-replay]') : null;
      if (r) { e.preventDefault(); replay(); }
    });
    on(els.tourB, 'click', function () { tour(); });
    on(els.spdB, 'click', function () { setSpeed(S.speed === 1 ? 2 : S.speed === 2 ? 4 : 1); });
    on(els.xB, 'click', function () { if (S.phase === 'done') dismiss(); else dismissIntro(); });
    // if React throws because it lost track of a node, restore everything at once
    on(win, 'error', function (ev) {
      var m = (ev && ev.message) || '';
      if (/removeChild|insertBefore|not a child of this node/i.test(m)) { try { finishEverything(); S.phase = 'done'; S.elapsed = T - S.buildT0; } catch (e) {} }
    });
  }

  /* ---------- boot ---------- */
  try {
    try { if ('scrollRestoration' in win.history) win.history.scrollRestoration = 'manual'; } catch (e) {}
    root.classList.add('sr-lock');
    buildOverlay();
    buildAgents();
    bindInput();
    startScan(false);
    raf = win.requestAnimationFrame(loop);
    // watchdog: never leave a visitor stuck behind the scan screen
    later(function () { if (!S.dead && S.phase === 'scan') { if (S.ready) skip(); else destroy(); } }, 12000);

    win.SwarmRebuild = {
      replay: replay, skip: skip, setSpeed: setSpeed, tour: tour, destroy: destroy,
      layers: function () {
        var t = 0, f = 0;
        for (var i = 0; i < S.layers.length; i++) { if (S.layers[i].hasText) t++; if (S.layers[i].kind !== 'text') f++; }
        return { total: S.layers.length, texts: t, frames: f, done: S.doneCount };
      }
    };
  } catch (err) {
    fail(err);
  }
})();