(() => {
  "use strict";

  const C = {
    ink: "#17211f", soft: "#667570", night: "#0b1514", lime: "#c6ff3d",
    coral: "#ff7356", cyan: "#67e1d5", violet: "#786cff", amber: "#ffc85b",
    white: "#fffdf7", grid: "rgba(255,255,255,.12)", darkGrid: "rgba(23,33,31,.13)"
  };
  const TAU = Math.PI * 2;
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  function fit(canvas) {
    const rect = canvas.getBoundingClientRect();
    const d = Math.min(devicePixelRatio || 1, 2);
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) {
      canvas.width = Math.round(w * d);
      canvas.height = Math.round(h * d);
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(d, 0, 0, d, 0, 0);
    return { ctx, w, h };
  }

  function clear(ctx, w, h, color = null) {
    ctx.clearRect(0, 0, w, h);
    if (color) {
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, w, h);
    }
  }

  function line(ctx, x1, y1, x2, y2, color = C.grid, width = 1, dash = []) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.stroke();
    ctx.restore();
  }

  function circle(ctx, x, y, r, fill, stroke = null, sw = 1) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.stroke(); }
  }

  function arrow(ctx, x1, y1, x2, y2, color = C.lime, width = 2, head = 8) {
    line(ctx, x1, y1, x2, y2, color, width);
    const a = Math.atan2(y2 - y1, x2 - x1);
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - head * Math.cos(a - Math.PI / 6), y2 - head * Math.sin(a - Math.PI / 6));
    ctx.lineTo(x2 - head * Math.cos(a + Math.PI / 6), y2 - head * Math.sin(a + Math.PI / 6));
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function text(ctx, value, x, y, color = C.white, size = 11, align = "center") {
    ctx.save();
    ctx.fillStyle = color;
    ctx.font = `700 ${size}px ui-sans-serif, system-ui, sans-serif`;
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.fillText(value, x, y);
    ctx.restore();
  }

  function path(ctx, points, color, width = 2, fill = null) {
    if (!points.length) return;
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    points.slice(1).forEach(([x, y]) => ctx.lineTo(x, y));
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }

  function renderMath(root = document) {
    if (!window.renderMathInElement) return;
    renderMathInElement(root, {
      delimiters: [
        { left: "\\[", right: "\\]", display: true },
        { left: "\\(", right: "\\)", display: false }
      ],
      throwOnError: false
    });
  }

  function setMath(el, latex, display = false) {
    if (!el) return;
    if (window.katex) katex.render(latex, el, { throwOnError: false, displayMode: display });
    else el.textContent = latex;
  }

  function watch(canvas, draw) {
    if (!canvas) return;
    new ResizeObserver(draw).observe(canvas);
    draw();
  }

  const visible = new WeakMap();
  function observeVisibility(canvas) {
    visible.set(canvas, true);
    new IntersectionObserver(([entry]) => visible.set(canvas, entry.isIntersecting), { rootMargin: "100px" }).observe(canvas);
  }

  function initNavigation() {
    const progress = $("#progress-bar");
    const menu = $("#menu-button");
    const nav = $("#main-nav");
    const navLinks = $$("a", nav);
    const drawer = $("#chapter-drawer");
    const drawerButton = $("#chapter-button");
    const drawerClose = $("#chapter-close");
    const backdrop = $("#drawer-backdrop");
    const chapterNumber = $("#chapter-number");
    const chapterLinks = $$("[data-chapter]");
    const chapterSections = $$(".chapter-section");

    const update = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      progress.style.width = `${max > 0 ? scrollY / max * 100 : 0}%`;
      const marker = Math.min(240, innerHeight * .34);
      let current = chapterSections[0];
      chapterSections.forEach(section => {
        if (section.getBoundingClientRect().top <= marker) current = section;
      });
      if (current) {
        const n = current.dataset.chapter;
        chapterNumber.textContent = n;
        chapterLinks.forEach(a => a.classList.toggle("active", a.dataset.chapter === n));
      }
    };
    addEventListener("scroll", update, { passive: true });
    update();

    menu.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      menu.setAttribute("aria-expanded", String(open));
    });
    navLinks.forEach(a => a.addEventListener("click", () => nav.classList.remove("open")));

    const setDrawer = open => {
      drawer.classList.toggle("open", open);
      backdrop.classList.toggle("open", open);
      document.body.classList.toggle("drawer-open", open);
      drawerButton.setAttribute("aria-expanded", String(open));
    };
    drawerButton.addEventListener("click", () => setDrawer(!drawer.classList.contains("open")));
    drawerClose.addEventListener("click", () => setDrawer(false));
    backdrop.addEventListener("click", () => setDrawer(false));
    chapterLinks.forEach(a => a.addEventListener("click", () => {
      chapterNumber.textContent = a.dataset.chapter;
      setDrawer(false);
    }));
    addEventListener("keydown", e => { if (e.key === "Escape") setDrawer(false); });

    const sectionObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        navLinks.forEach(a => a.classList.toggle("active", a.hash === `#${entry.target.id}`));
      });
    }, { rootMargin: "-25% 0px -65%" });
    navLinks.map(a => $(a.hash)).filter(Boolean).forEach(s => sectionObserver.observe(s));
  }

  function initHero() {
    const canvas = $("#hero-canvas");
    observeVisibility(canvas);
    function draw(t = 0) {
      const { ctx, w, h } = fit(canvas);
      clear(ctx, w, h, C.night);
      const rows = w < 700 ? 7 : 10;
      const cols = w < 700 ? 13 : 22;
      const dx = Math.min(62, w / (cols + 2));
      const dy = 58;
      const ox = w * .54;
      const oy = h * .23;
      const time = t * .001;
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const phase = i * .58 + j * .35;
          const y = oy + j * dy + Math.sin(phase - time * 1.4) * 15;
          const x = ox + i * dx + Math.sin(j * .5) * 12;
          if (i < cols - 1) {
            const np = (i + 1) * .58 + j * .35;
            const ny = oy + j * dy + Math.sin(np - time * 1.4) * 15;
            line(ctx, x, y, ox + (i + 1) * dx + Math.sin(j * .5) * 12, ny, "rgba(103,225,213,.08)");
          }
          circle(ctx, x, y, 2.8 + Math.sin(phase) * .35, `rgba(198,255,61,${.25 + .34 * (i / cols)})`);
        }
      }
      const glow = ctx.createRadialGradient(w * .75, h * .5, 0, w * .75, h * .5, w * .37);
      glow.addColorStop(0, "rgba(103,225,213,.08)");
      glow.addColorStop(1, "rgba(103,225,213,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
    }
    watch(canvas, () => draw(performance.now()));
    if (!reducedMotion) {
      const loop = t => { if (visible.get(canvas)) draw(t); requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
    }
  }

  function initPotential() {
    const canvas = $("#potential-canvas");
    const uInput = $("#u-range");
    const real = $("#real-potential");
    const output = $("#u-output");
    const force = $("#force-output");
    const labelEl = $("#potential-label");

    const morse = x => 1.5 * (Math.exp(-1.25 * x) - 1) ** 2;
    const harmonic = x => 2.34 * x * x;
    const morseForce = x => -3.75 * Math.exp(-1.25 * x) * (1 - Math.exp(-1.25 * x));

    function draw() {
      const { ctx, w, h } = fit(canvas);
      clear(ctx, w, h, C.night);
      const pad = { l: 62, r: 28, t: 35, b: 55 };
      const xmin = -1.25, xmax = 2.1, ymax = 5.2;
      const X = x => pad.l + (x - xmin) / (xmax - xmin) * (w - pad.l - pad.r);
      const Y = y => h - pad.b - y / ymax * (h - pad.t - pad.b);
      for (let i = 0; i <= 5; i++) line(ctx, pad.l, Y(i), w - pad.r, Y(i), "rgba(255,255,255,.07)");
      line(ctx, X(0), pad.t, X(0), h - pad.b, "rgba(255,255,255,.16)", 1, [4, 5]);
      line(ctx, pad.l, h - pad.b, w - pad.r, h - pad.b, "rgba(255,255,255,.28)");
      const hPoints = [], rPoints = [];
      for (let i = 0; i <= 260; i++) {
        const x = lerp(xmin, xmax, i / 260);
        hPoints.push([X(x), Y(Math.min(ymax, harmonic(x)))]);
        rPoints.push([X(x), Y(Math.min(ymax, morse(x)))]);
      }
      path(ctx, hPoints, C.cyan, 2);
      if (real.checked) path(ctx, rPoints, C.coral, 2.5);
      const u = Number(uInput.value);
      const energy = real.checked ? morse(u) : harmonic(u);
      line(ctx, X(u), Y(0), X(u), Y(energy), "rgba(198,255,61,.3)", 1, [4,4]);
      circle(ctx, X(u), Y(energy), 7, C.lime, C.white, 2);
      circle(ctx, X(0), Y(0), 5, C.white);
      text(ctx, "r₀", X(0), h - 31, C.white, 11);
      text(ctx, "U(r)", 27, pad.t + 7, C.white, 11);
      text(ctx, "гармоническая", w - 100, Y(harmonic(.75)) - 12, C.cyan, 9);
      if (real.checked) text(ctx, "реальная", w - 75, Y(morse(1.4)) - 15, C.coral, 9);
      const f = real.checked ? morseForce(u) : -4.68 * u;
      arrow(ctx, X(u), Y(energy) - 18, X(u) + clamp(f * 18, -70, 70), Y(energy) - 18, C.lime, 2);
      output.value = u.toFixed(2);
      setMath(force, `F\\approx ${f.toFixed(2)}\\,\\beta`);
      labelEl.textContent = Math.abs(u) < .7 ? "малые колебания" : "ангармонизм заметен";
    }
    [uInput, real].forEach(el => el.addEventListener("input", draw));
    watch(canvas, draw);
  }

  function initRing() {
    const canvas = $("#ring-canvas");
    observeVisibility(canvas);
    function draw(t = 0) {
      const { ctx, w, h } = fit(canvas);
      clear(ctx, w, h, "rgba(0,0,0,.04)");
      const cx = w / 2, cy = h / 2, R = Math.min(w, h) * .33;
      const N = 18;
      const pts = [];
      for (let i = 0; i < N; i++) {
        const a = TAU * i / N - Math.PI / 2;
        const displacement = Math.sin(3 * a - t * .0017) * 10;
        pts.push([cx + (R + displacement) * Math.cos(a), cy + (R + displacement) * Math.sin(a)]);
      }
      pts.forEach((p, i) => {
        const q = pts[(i + 1) % N];
        line(ctx, p[0], p[1], q[0], q[1], "rgba(255,255,255,.25)", 1.2);
      });
      pts.forEach((p, i) => circle(ctx, p[0], p[1], 5.5, i === 0 ? C.lime : C.white));
      text(ctx, "n", pts[0][0], pts[0][1] - 18, C.lime, 10);
      text(ctx, "n + N ≡ n", cx, cy, C.white, 12);
    }
    watch(canvas, () => draw(performance.now()));
    if (!reducedMotion) {
      const loop = t => { if (visible.get(canvas)) draw(t); requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
    }
  }

  function initModes() {
    const canvas = $("#mode-canvas");
    const alias = $("#alias-canvas");
    const jInput = $("#j-range");
    const nInput = $("#n-range");
    observeVisibility(canvas);

    function drawMode(t = 0) {
      const { ctx, w, h } = fit(canvas);
      clear(ctx, w, h, C.night);
      const N = Number(nInput.value), j = Number(jInput.value);
      const left = 38, right = w - 30, y0 = h * .55;
      const dx = (right - left) / (N - 1);
      const amp = Math.min(55, h * .13);
      const time = t * .0015;
      line(ctx, left, y0, right, y0, "rgba(255,255,255,.2)", 1, [5,5]);
      const wave = [];
      for (let n = 0; n < N; n++) {
        const x = left + n * dx;
        const u = amp * Math.sin(TAU * j * n / N - time);
        wave.push([x, y0 - u]);
        line(ctx, x, y0, x, y0 - u, "rgba(103,225,213,.18)");
        circle(ctx, x, y0, 2.4, "rgba(255,255,255,.35)");
        circle(ctx, x, y0 - u, 4.5, C.lime);
      }
      path(ctx, wave, "rgba(103,225,213,.6)", 1.5);
      arrow(ctx, left, h * .2, left + Math.max(0, N / Math.max(1,Math.abs(j))) * dx, h * .2, C.coral, 1.5);
      text(ctx, j === 0 ? "λ = ∞" : "λ", left + 50, h * .2 - 14, C.coral, 10);
      $("#j-output").value = j;
      $("#n-output").value = N;
      setMath($("#mode-equation"), `q_j=\\frac{2\\pi\\,${j}}{${N}a}`, true);
    }

    function drawAlias() {
      const { ctx, w, h } = fit(alias);
      clear(ctx, w, h, C.night);
      const N = 16, left = 28, right = w - 25, y1 = h * .35, y2 = h * .68;
      const dx = (right - left) / (N - 1);
      const q = .28 * Math.PI;
      const pts1 = [], pts2 = [];
      for (let n = 0; n < N; n++) {
        const x = left + n * dx;
        const u1 = Math.sin(q * n);
        const u2 = Math.sin((q + TAU) * n);
        pts1.push([x, y1 - 42 * u1]);
        pts2.push([x, y2 - 42 * u2]);
        circle(ctx, x, y1 - 42 * u1, 4, C.cyan);
        circle(ctx, x, y2 - 42 * u2, 4, C.coral);
      }
      path(ctx, pts1, C.cyan, 1.5);
      path(ctx, pts2, C.coral, 1.5);
      text(ctx, "q", 20, y1, C.cyan, 10);
      text(ctx, "q + G", 25, y2, C.coral, 10);
      text(ctx, "в узлах значения совпадают", w / 2, h - 20, "rgba(255,255,255,.42)", 9);
    }
    [jInput, nInput].forEach(el => el.addEventListener("input", () => drawMode(performance.now())));
    watch(canvas, () => drawMode(performance.now()));
    watch(alias, drawAlias);
    if (!reducedMotion) {
      const loop = t => { if (visible.get(canvas)) drawMode(t); requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
    }
  }

  function initDispersion() {
    const chart = $("#dispersion-canvas");
    const phase = $("#phase-canvas");
    const qInput = $("#q-range"), kInput = $("#k-range"), mInput = $("#mass-range");
    observeVisibility(phase);
    const omega = q => 2 * Math.sqrt(Number(kInput.value) / Number(mInput.value)) * Math.abs(Math.sin(q * Math.PI / 2));

    function drawChart() {
      const { ctx, w, h } = fit(chart);
      clear(ctx, w, h, C.night);
      const pad = { l: 62, r: 28, t: 42, b: 58 };
      const maxO = 2 * Math.sqrt(2.2 / .5) * 1.08;
      const X = q => pad.l + (q + 1) / 2 * (w - pad.l - pad.r);
      const Y = o => h - pad.b - o / maxO * (h - pad.t - pad.b);
      for (let i = -1; i <= 1; i += .5) line(ctx, X(i), pad.t, X(i), h - pad.b, "rgba(255,255,255,.07)");
      for (let i = 0; i <= 4; i++) line(ctx, pad.l, Y(i), w - pad.r, Y(i), "rgba(255,255,255,.07)");
      line(ctx, pad.l, h - pad.b, w - pad.r, h - pad.b, "rgba(255,255,255,.3)");
      line(ctx, X(0), pad.t, X(0), h - pad.b, "rgba(255,255,255,.3)");
      const pts = [];
      for (let i = 0; i <= 300; i++) {
        const q = -1 + 2 * i / 300;
        pts.push([X(q), Y(omega(q))]);
      }
      path(ctx, pts, C.cyan, 3);
      const slope = Math.PI * Math.sqrt(Number(kInput.value) / Number(mInput.value));
      line(ctx, X(-.45), Y(slope * .45), X(.45), Y(slope * .45), "rgba(255,200,91,.55)", 1.5, [6,5]);
      const q = Number(qInput.value), o = omega(q);
      circle(ctx, X(q), Y(o), 8, C.lime, C.white, 2);
      line(ctx, X(q), Y(0), X(q), Y(o), "rgba(198,255,61,.26)", 1, [4,4]);
      text(ctx, "−π/a", X(-1), h - 30, C.white, 10);
      text(ctx, "0", X(0), h - 30, C.white, 10);
      text(ctx, "π/a", X(1), h - 30, C.white, 10);
      text(ctx, "ω", 27, pad.t, C.white, 11);
      $("#q-output").value = q.toFixed(2);
      $("#k-output").value = Number(kInput.value).toFixed(2);
      $("#mass-output").value = Number(mInput.value).toFixed(2);
      $("#omega-output").textContent = `ω = ${o.toFixed(2)}`;
      $("#phase-caption").textContent = Math.abs(q) < .2 ? "Соседи колеблются почти в фазе." : Math.abs(q) > .8 ? "Соседи почти в противофазе: стоячая волна." : "Фаза заметно меняется от узла к узлу.";
    }

    function drawPhase(t = 0) {
      const { ctx, w, h } = fit(phase);
      clear(ctx, w, h, "#f4f1e9");
      const N = 22, left = 35, right = w - 35, y = h * .52, dx = (right - left) / (N - 1);
      const q = Number(qInput.value) * Math.PI;
      const time = t * .002;
      for (let n = 0; n < N - 1; n++) line(ctx, left + n * dx, y, left + (n + 1) * dx, y, "rgba(23,33,31,.18)");
      for (let n = 0; n < N; n++) {
        const x0 = left + n * dx;
        const x = x0 + 10 * Math.sin(q * n - time);
        line(ctx, x0, y - 16, x, y - 16, "rgba(255,115,86,.3)");
        circle(ctx, x, y, 6.5, n % 2 ? C.ink : C.coral);
      }
    }
    [qInput, kInput, mInput].forEach(el => el.addEventListener("input", () => { drawChart(); drawPhase(performance.now()); }));
    watch(chart, drawChart);
    watch(phase, () => drawPhase(performance.now()));
    if (!reducedMotion) {
      const loop = t => { if (visible.get(phase)) drawPhase(t); requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
    }
  }

  function branchFrequencies(q, m1, m2, K = 1) {
    const root = Math.sqrt(Math.max(0, (m1 + m2) ** 2 - 4 * m1 * m2 * Math.sin(Math.PI * q) ** 2));
    return {
      ac: Math.sqrt(K / (m1 * m2) * (m1 + m2 - root)),
      op: Math.sqrt(K / (m1 * m2) * (m1 + m2 + root))
    };
  }

  function initBranches() {
    const chart = $("#branches-canvas");
    const acCanvas = $("#acoustic-canvas");
    const opCanvas = $("#optical-canvas");
    const m1Input = $("#m1-range"), m2Input = $("#m2-range"), qInput = $("#branch-q-range");
    observeVisibility(acCanvas); observeVisibility(opCanvas);

    function drawChart() {
      const { ctx, w, h } = fit(chart);
      clear(ctx, w, h, C.night);
      const m1 = Number(m1Input.value), m2 = Math.max(Number(m2Input.value), m1 + .02);
      const pad = { l: 58, r: 28, t: 42, b: 58 };
      const maxO = Math.sqrt(2 * (1 / m1 + 1 / m2)) * 1.12;
      const X = q => pad.l + (q + .5) * (w - pad.l - pad.r);
      const Y = o => h - pad.b - o / maxO * (h - pad.t - pad.b);
      for (let i = -.5; i <= .5; i += .25) line(ctx, X(i), pad.t, X(i), h - pad.b, "rgba(255,255,255,.07)");
      line(ctx, pad.l, h - pad.b, w - pad.r, h - pad.b, "rgba(255,255,255,.28)");
      const ac = [], op = [];
      for (let i = 0; i <= 260; i++) {
        const q = -.5 + i / 260;
        const f = branchFrequencies(q, m1, m2);
        ac.push([X(q), Y(f.ac)]);
        op.push([X(q), Y(f.op)]);
      }
      path(ctx, ac, C.cyan, 3);
      path(ctx, op, C.coral, 3);
      const q = Number(qInput.value), f = branchFrequencies(q, m1, m2);
      circle(ctx, X(q), Y(f.ac), 7, C.cyan, C.white, 2);
      circle(ctx, X(q), Y(f.op), 7, C.coral, C.white, 2);
      text(ctx, "AC", X(.37), Y(branchFrequencies(.37,m1,m2).ac) + 18, C.cyan, 10);
      text(ctx, "OP", X(.37), Y(branchFrequencies(.37,m1,m2).op) - 18, C.coral, 10);
      text(ctx, "−π/2a", X(-.5), h - 30, C.white, 9);
      text(ctx, "0", X(0), h - 30, C.white, 9);
      text(ctx, "π/2a", X(.5), h - 30, C.white, 9);
      const low = Math.sqrt(2 / m2), high = Math.sqrt(2 / m1);
      $("#gap-output").textContent = `Δω = ${(high - low).toFixed(2)}`;
      $("#m1-output").value = m1.toFixed(2);
      $("#m2-output").value = m2.toFixed(2);
      $("#branch-q-output").value = q.toFixed(2);
    }

    function drawPolarization(canvas, optical, t = 0) {
      const { ctx, w, h } = fit(canvas);
      clear(ctx, w, h, "rgba(0,0,0,0)");
      const pairs = 5, left = 40, right = w - 25, y = h * .55, dx = (right - left) / (pairs * 2 - 1);
      const q = Number(qInput.value) * Math.PI;
      const time = t * .002;
      for (let i = 0; i < pairs * 2 - 1; i++) line(ctx, left + i * dx, y, left + (i + 1) * dx, y, "rgba(255,255,255,.18)");
      for (let i = 0; i < pairs * 2; i++) {
        const light = i % 2 === 0;
        const cell = Math.floor(i / 2);
        const sign = optical && !light ? -1 : 1;
        const amp = (light ? 13 : 7) * sign;
        const x = left + i * dx + amp * Math.sin(q * cell - time);
        circle(ctx, x, y, light ? 8 : 12, light ? C.coral : C.cyan, C.white, 1.2);
      }
    }
    [m1Input,m2Input,qInput].forEach(el => el.addEventListener("input", () => { drawChart(); drawPolarization(acCanvas,false,performance.now()); drawPolarization(opCanvas,true,performance.now()); }));
    watch(chart, drawChart);
    watch(acCanvas, () => drawPolarization(acCanvas,false,performance.now()));
    watch(opCanvas, () => drawPolarization(opCanvas,true,performance.now()));
    if (!reducedMotion) {
      const loop = t => {
        if (visible.get(acCanvas)) drawPolarization(acCanvas,false,t);
        if (visible.get(opCanvas)) drawPolarization(opCanvas,true,t);
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }
  }

  function initFourierAndPhonon() {
    const atoms = $("#fourier-atoms-canvas"), modes = $("#fourier-modes-canvas"), ladder = $("#ladder-canvas");
    let mix = "one", nPh = 2;
    const components = () => mix === "one" ? [[2,.9]] : mix === "three" ? [[1,.55],[3,.8],[6,.36]] : [[3,.4],[4,.7],[5,.95],[6,.7],[7,.4]];

    function drawFourier() {
      const A = fit(atoms), M = fit(modes);
      clear(A.ctx,A.w,A.h,C.night); clear(M.ctx,M.w,M.h,C.night);
      const N = 28, left = 25, right = A.w - 20, y = A.h * .55, dx = (right-left)/(N-1);
      const comps = components();
      const values = [];
      for (let i=0;i<N;i++) {
        const u = comps.reduce((s,[q,a]) => s + a*Math.sin(TAU*q*i/N),0) / Math.sqrt(comps.length);
        values.push(u);
        circle(A.ctx,left+i*dx,y-u*72,4.5,C.lime);
        line(A.ctx,left+i*dx,y,left+i*dx,y-u*72,"rgba(103,225,213,.2)");
      }
      path(A.ctx,values.map((u,i)=>[left+i*dx,y-u*72]),C.cyan,1.6);
      line(A.ctx,left,y,right,y,"rgba(255,255,255,.2)",1,[4,4]);
      const bars = 10, base = M.h * .82, bw = (M.w-50)/bars;
      for (let q=0;q<bars;q++) {
        const amp = comps.find(c=>c[0]===q)?.[1] || 0;
        const bh = amp * M.h * .55;
        M.ctx.fillStyle = amp ? C.coral : "rgba(255,255,255,.08)";
        M.ctx.fillRect(25+q*bw,base-bh,bw*.62,bh);
        text(M.ctx,String(q),25+q*bw+bw*.31,base+17,"rgba(255,255,255,.4)",8);
      }
      text(M.ctx,"|Aq|",19,25,C.white,10,"left");
    }

    function drawLadder() {
      const {ctx,w,h}=fit(ladder); clear(ctx,w,h,"rgba(0,0,0,0)");
      const left=50,right=w-45,bottom=h-45,step=(h-85)/6;
      for(let n=0;n<6;n++){
        const y=bottom-n*step;
        line(ctx,left,y,right,y,n===nPh?C.lime:"rgba(255,255,255,.35)",n===nPh?3:1.3);
        text(ctx,`n = ${n}`,left-12,y,n===nPh?C.lime:"rgba(255,255,255,.5)",9,"right");
        text(ctx,`${n}+½`,right+10,y,n===nPh?C.lime:"rgba(255,255,255,.4)",8,"left");
      }
      arrow(ctx,w*.55,bottom-nPh*step-10,w*.55,bottom-(nPh+1)*step+10,C.coral,2,8);
      text(ctx,"ℏω",w*.55+18,bottom-(nPh+.5)*step,C.coral,10,"left");
      text(ctx,"½ℏω — нулевые колебания",w/2,h-15,"rgba(255,255,255,.43)",9);
    }
    $$("[data-wave-mix]").forEach(btn=>btn.addEventListener("click",()=>{
      mix=btn.dataset.waveMix;
      $$("[data-wave-mix]").forEach(b=>b.classList.toggle("active",b===btn));
      drawFourier();
    }));
    $("#phonon-minus").addEventListener("click",()=>{nPh=clamp(nPh-1,0,5);$("#phonon-count").textContent=`n = ${nPh}`;drawLadder();});
    $("#phonon-plus").addEventListener("click",()=>{nPh=clamp(nPh+1,0,5);$("#phonon-count").textContent=`n = ${nPh}`;drawLadder();});
    watch(atoms,drawFourier); watch(modes,drawFourier); watch(ladder,drawLadder);
  }

  function einsteinCv(T, theta) {
    const x = theta / Math.max(T, 1e-6);
    if (x > 50) return 0;
    const ex = Math.exp(x);
    return 3 * x * x * ex / ((ex - 1) ** 2);
  }

  function simpson(f,a,b,n=240){
    if(n%2)n++;
    const h=(b-a)/n;
    let s=f(a)+f(b);
    for(let i=1;i<n;i++)s+=f(a+i*h)*(i%2?4:2);
    return s*h/3;
  }

  function debyeCv(T, theta) {
    const upper = theta / Math.max(T, 1e-6);
    if (upper > 45) return 12*Math.PI**4/5*(T/theta)**3;
    const f=x=>{
      if(x<1e-4)return x*x;
      const ex=Math.exp(x);
      return x**4*ex/(ex-1)**2;
    };
    return 9*(T/theta)**3*simpson(f,0,upper,Math.max(100,Math.round(upper*28)));
  }

  function initHeat() {
    const canvas=$("#heat-canvas"), dos=$("#dos-canvas");
    const eInput=$("#theta-e-range"),dInput=$("#theta-d-range"),tInput=$("#temp-range");
    function drawHeat(){
      const {ctx,w,h}=fit(canvas);clear(ctx,w,h,C.night);
      const thetaE=Number(eInput.value),thetaD=Number(dInput.value),selectedT=Number(tInput.value);
      const maxT=800,pad={l:60,r:25,t:42,b:55};
      const X=T=>pad.l+T/maxT*(w-pad.l-pad.r),Y=cv=>h-pad.b-cv/3.2*(h-pad.t-pad.b);
      for(let i=0;i<=3;i++)line(ctx,pad.l,Y(i),w-pad.r,Y(i),"rgba(255,255,255,.07)");
      line(ctx,pad.l,Y(0),w-pad.r,Y(0),"rgba(255,255,255,.3)");
      line(ctx,pad.l,Y(3),w-pad.r,Y(3),C.amber,1.5,[6,5]);
      const ep=[],dp=[];
      for(let i=1;i<=240;i++){
        const T=maxT*i/240;
        ep.push([X(T),Y(einsteinCv(T,thetaE))]);
        dp.push([X(T),Y(debyeCv(T,thetaD))]);
      }
      path(ctx,ep,C.coral,2.6);path(ctx,dp,C.cyan,2.6);
      const cvE=einsteinCv(selectedT,thetaE),cvD=debyeCv(selectedT,thetaD);
      line(ctx,X(selectedT),pad.t,X(selectedT),Y(0),"rgba(198,255,61,.25)",1,[4,4]);
      circle(ctx,X(selectedT),Y(cvE),7,C.coral,C.white,2);
      circle(ctx,X(selectedT),Y(cvD),7,C.cyan,C.white,2);
      text(ctx,"T",w-pad.r,h-30,C.white,10);
      text(ctx,"Cᵥ/R",25,pad.t,C.white,10);
      text(ctx,"3R",pad.l-12,Y(3),C.amber,9,"right");
      $("#theta-e-output").value=`${thetaE} K`;$("#theta-d-output").value=`${thetaD} K`;$("#temp-output").value=`${selectedT} K`;
      $("#cv-e-output").textContent=`${cvE.toFixed(2)} R`;$("#cv-d-output").textContent=`${cvD.toFixed(2)} R`;
    }
    function drawDos(){
      const {ctx,w,h}=fit(dos);clear(ctx,w,h,C.night);
      const pad={l:55,r:30,t:40,b:50},X=x=>pad.l+x*(w-pad.l-pad.r),Y=y=>h-pad.b-y*(h-pad.t-pad.b);
      line(ctx,pad.l,Y(0),w-pad.r,Y(0),"rgba(255,255,255,.3)");
      line(ctx,pad.l,Y(0),pad.l,pad.t,"rgba(255,255,255,.3)");
      const pts=[];
      for(let i=0;i<=120;i++){const x=i/120;pts.push([X(x),Y(x*x*.9)]);}
      ctx.beginPath();ctx.moveTo(X(0),Y(0));pts.forEach(p=>ctx.lineTo(...p));ctx.lineTo(X(1),Y(0));ctx.closePath();ctx.fillStyle="rgba(103,225,213,.12)";ctx.fill();
      path(ctx,pts,C.cyan,2.7);
      line(ctx,X(1),Y(0),X(1),Y(.9),C.coral,1.5,[5,4]);
      text(ctx,"ωD",X(1),h-28,C.coral,10);text(ctx,"ω",w-pad.r,h-28,C.white,10);text(ctx,"g(ω)",27,pad.t,C.white,10);
      text(ctx,"∝ ω²",X(.7),Y(.58),C.cyan,12);
    }
    [eInput,dInput,tInput].forEach(el=>el.addEventListener("input",drawHeat));
    watch(canvas,drawHeat);watch(dos,drawDos);
  }

  function initTransport() {
    const potential=$("#anharmonic-canvas"),scatter=$("#scattering-canvas"),conduct=$("#conductivity-canvas");
    const cubic=$("#cubic-range"),amp=$("#amplitude-range");
    let process="normal";
    function drawAnharmonic(){
      const {ctx,w,h}=fit(potential);clear(ctx,w,h,C.night);
      const c=Number(cubic.value),A=Number(amp.value),pad={l:60,r:25,t:35,b:55},xmin=-1.45,xmax=1.8,ymax=3.6;
      const U=x=>.8*x*x-c*x*x*x+.12*x**4;
      const X=x=>pad.l+(x-xmin)/(xmax-xmin)*(w-pad.l-pad.r),Y=y=>h-pad.b-y/ymax*(h-pad.t-pad.b);
      line(ctx,pad.l,Y(0),w-pad.r,Y(0),"rgba(255,255,255,.28)");
      line(ctx,X(0),pad.t,X(0),h-pad.b,"rgba(255,255,255,.15)",1,[4,4]);
      const pts=[];for(let i=0;i<=260;i++){const x=lerp(xmin,xmax,i/260);pts.push([X(x),Y(Math.min(ymax,U(x)))]);}
      path(ctx,pts,C.coral,2.6);
      const energy=U(A);
      let xl=0,xr=0;
      for(let x=-.01;x>=xmin;x-=.005){if(U(x)>=energy){xl=x;break;}}
      for(let x=.01;x<=xmax;x+=.005){if(U(x)>=energy){xr=x;break;}}
      const mean=(xl+xr)/2;
      line(ctx,X(xl),Y(energy),X(xr),Y(energy),C.cyan,2);
      circle(ctx,X(xl),Y(energy),5,C.cyan);circle(ctx,X(xr),Y(energy),5,C.cyan);
      line(ctx,X(mean),Y(0),X(mean),Y(energy),"rgba(198,255,61,.55)",2,[5,4]);
      text(ctx,"〈u〉",X(mean),h-28,C.lime,10);
      text(ctx,"U(u)",26,pad.t,C.white,10);
      cubic.value=c;$("#cubic-output").value=c.toFixed(2);$("#amplitude-output").value=A.toFixed(2);$("#mean-position").textContent=`〈u〉 = ${mean>=0?"+":""}${mean.toFixed(2)}`;
    }
    function drawScatter(){
      const {ctx,w,h}=fit(scatter);clear(ctx,w,h,"rgba(0,0,0,.06)");
      const cx=w/2,cy=h/2,R=Math.min(w,h)*.3;
      ctx.beginPath();ctx.arc(cx,cy,R,0,TAU);ctx.strokeStyle="rgba(255,255,255,.25)";ctx.lineWidth=1.5;ctx.stroke();
      text(ctx,"I зона Бриллюэна",cx,cy+R+25,"rgba(255,255,255,.45)",9);
      if(process==="normal"){
        arrow(ctx,cx,cy,cx+R*.62,cy-R*.22,C.cyan,3);
        arrow(ctx,cx,cy,cx-R*.16,cy-R*.58,C.amber,3);
        arrow(ctx,cx,cy,cx+R*.46,cy-R*.8,C.lime,3);
        text(ctx,"q₁",cx+R*.34,cy-R*.12,C.cyan,10);text(ctx,"q₂",cx-R*.1,cy-R*.36,C.amber,10);text(ctx,"q₃",cx+R*.29,cy-R*.56,C.lime,10);
      }else if(process==="umklapp"){
        arrow(ctx,cx,cy,cx+R*.72,cy-R*.28,C.cyan,3);arrow(ctx,cx,cy,cx+R*.55,cy+R*.5,C.amber,3);
        arrow(ctx,cx,cy,cx-R*.73,cy+R*.18,C.lime,3);
        line(ctx,cx+R*.73,cy+R*.12,cx-R*.72,cy+R*.18,C.coral,2,[6,5]);
        text(ctx,"+ G",cx,cy+R*.14,C.coral,11);
      }else{
        arrow(ctx,cx,cy,cx+R*.08,cy-R*.8,C.coral,3);
        arrow(ctx,cx,cy,cx-R*.55,cy-R*.28,C.cyan,3);arrow(ctx,cx,cy,cx+R*.63,cy-R*.35,C.amber,3);
      }
    }
    const processInfo={
      normal:["Нормальный процесс сохраняет суммарный квазиимпульс внутри первой зоны и сам по себе слабо тормозит тепловой поток.","\\mathbf q_1+\\mathbf q_2=\\mathbf q_3,\\qquad \\omega_1+\\omega_2=\\omega_3"],
      umklapp:["При процессе переброса сумма выходит за первую зону и возвращается вычитанием G. Для теплового потока это выглядит как передача квазиимпульса решётке.","\\mathbf q_1+\\mathbf q_2=\\mathbf q_3+\\mathbf G,\\qquad \\omega_1+\\omega_2=\\omega_3"],
      decay:["Один высокочастотный фонон распадается на два низкочастотных при сохранении энергии и квазиимпульса с точностью до G.","\\mathbf q_1=\\mathbf q_2+\\mathbf q_3+\\mathbf G,\\qquad \\omega_1=\\omega_2+\\omega_3"]
    };
    function selectProcess(next){
      process=next;$$("[data-process]").forEach(b=>b.classList.toggle("active",b.dataset.process===process));
      $("#process-description").textContent=processInfo[process][0];setMath($("#process-equation"),processInfo[process][1],true);drawScatter();
    }
    function drawConductivity(){
      const {ctx,w,h}=fit(conduct);clear(ctx,w,h,C.night);
      const pad={l:58,r:28,t:38,b:52},X=x=>pad.l+x*(w-pad.l-pad.r),Y=y=>h-pad.b-y*(h-pad.t-pad.b);
      line(ctx,pad.l,Y(0),w-pad.r,Y(0),"rgba(255,255,255,.3)");line(ctx,pad.l,Y(0),pad.l,pad.t,"rgba(255,255,255,.3)");
      const pts=[];
      for(let i=0;i<=260;i++){const x=i/260;const y=7*x**3*Math.exp(-5.2*x)+.02;pts.push([X(x),Y(y/.2)]);}
      path(ctx,pts,C.lime,3);
      line(ctx,X(.27),pad.t,X(.27),Y(0),"rgba(103,225,213,.2)",1,[5,5]);
      text(ctx,"границы",X(.08),Y(.12),C.cyan,9);text(ctx,"U-процессы",X(.72),Y(.08),C.coral,9);
      text(ctx,"T",w-pad.r,h-28,C.white,10);text(ctx,"λ",25,pad.t,C.white,10);
    }
    [cubic,amp].forEach(el=>el.addEventListener("input",drawAnharmonic));
    $$("[data-process]").forEach(b=>b.addEventListener("click",()=>selectProcess(b.dataset.process)));
    watch(potential,drawAnharmonic);watch(scatter,drawScatter);watch(conduct,drawConductivity);
  }

  function initQuiz() {
    const questions=[
      {q:"Почему акустическая ветвь начинается с нуля?",o:["При q=0 вся решётка сдвигается как целое без деформации","Потому что атомы перестают двигаться","Это условие квантования фононов"],a:0,e:"Однородный перенос не растягивает связи, поэтому возвращающей силы и частоты нет."},
      {q:"Почему модель Эйнштейна ошибается при низких T?",o:["Не учитывает нулевую энергию","Заменяет спектр одной частотой и теряет низкочастотные моды","Использует классическую статистику"],a:1,e:"Именно длинноволновые акустические моды с малой энергией дают степенной закон Дебая."},
      {q:"Что переносит один фонон?",o:["Один конкретный атом","Квант коллективной моды энергии ℏω","Фиксированное количество тепла kBT"],a:1,e:"Фонон относится к нормальной моде всего кристалла и имеет энергию ℏωq."},
      {q:"Зачем нужен ангармонизм?",o:["Только для оптических ветвей","Чтобы моды взаимодействовали, возникли расширение и конечная λ","Чтобы получить первую зону Бриллюэна"],a:1,e:"В гармонической модели нормальные моды независимы и среднее положение атомов не смещается."}
    ];
    let index=0;
    const qEl=$("#quiz-question"),opts=$("#quiz-options"),feed=$("#quiz-feedback");
    function render(){
      const q=questions[index];qEl.textContent=q.q;opts.innerHTML=q.o.map((o,i)=>`<button data-answer="${i}">${o}</button>`).join("");feed.textContent="Выберите ответ — затем объясним физику.";
    }
    opts.addEventListener("click",e=>{
      const b=e.target.closest("[data-answer]");if(!b)return;
      const q=questions[index],a=Number(b.dataset.answer);
      $$("button",opts).forEach((x,i)=>{x.disabled=true;if(i===q.a)x.classList.add("correct");});
      if(a!==q.a)b.classList.add("wrong");
      feed.textContent=`${a===q.a?"Верно.":"Не совсем."} ${q.e}`;
      setTimeout(()=>{index=(index+1)%questions.length;render();},3500);
    });
    render();
  }

  function init() {
    renderMath();
    initNavigation();
    initHero();
    initPotential();
    initRing();
    initModes();
    initDispersion();
    initBranches();
    initFourierAndPhonon();
    initHeat();
    initTransport();
    initQuiz();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
