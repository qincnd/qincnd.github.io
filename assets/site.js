// 拾遗 · 交互引擎（零框架、零依赖，原生 Canvas 光学场 + 卡片微光 + 目录追踪 + 检索面板）
(() => {
  const root = document.documentElement;
  const base = root.dataset.base || "";
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ========================================================================
     1. 顶栏滚动态
     ======================================================================== */
  const topbar = document.querySelector(".topbar");
  if (topbar) {
    const syncTopbar = () => topbar.classList.toggle("is-scrolled", window.scrollY > 8);
    window.addEventListener("scroll", syncTopbar, { passive: true });
    syncTopbar();
  }

  /* ========================================================================
     2. 明暗主题切换
     ======================================================================== */
  const themeBtn = document.querySelector(".theme-toggle");
  const mediaDark = matchMedia("(prefers-color-scheme: dark)");
  const isDark = () => (root.dataset.theme ? root.dataset.theme === "dark" : mediaDark.matches);

  const SUN_SVG =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>';
  const MOON_SVG =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79Z"/></svg>';

  let redrawCanvas = null;

  const paintTheme = () => {
    if (themeBtn) {
      const dark = isDark();
      themeBtn.innerHTML = dark ? SUN_SVG : MOON_SVG;
      themeBtn.setAttribute("aria-label", dark ? "切换到亮色模式" : "切换到暗色模式");
      themeBtn.title = dark ? "切换到亮色" : "切换到暗色";
    }
    if (redrawCanvas) redrawCanvas();
  };

  const toggleTheme = () => {
    const next = isDark() ? "light" : "dark";
    root.dataset.theme = next;
    try { localStorage.setItem("theme", next); } catch (_) {}
    paintTheme();
  };

  if (themeBtn) {
    themeBtn.addEventListener("click", toggleTheme);
    mediaDark.addEventListener("change", paintTheme);
    paintTheme();
  }

  /* ========================================================================
     3. 首页交互式光学数学画布（DeepMind 风格：干涉场 / 素数阵 / 向量流）
     ======================================================================== */
  const canvas = document.getElementById("lab-canvas");
  if (canvas) {
    const ctx = canvas.getContext("2d");
    const stage = canvas.closest(".lab-stage");
    const modeLabel = document.querySelector("[data-lab-label]");
    const modeBtns = [...document.querySelectorAll(".lab-modes button")];

    const MODES = {
      interference: "FIELD 01 · HARMONIC INTERFERENCE",
      primes: "FIELD 02 · PRIME SPIRAL (n ≤ 360)",
      vector: "FIELD 03 · CURL VECTOR LATTICE"
    };

    let mode = "interference";
    let w = 0;
    let h = 0;
    let dpr = 1;
    let t = 0;
    let pointer = { x: 0.62, y: 0.42, tx: 0.62, ty: 0.42, active: false };

    // 预筛素数（供素数阵模式使用）
    const MAX_N = 360;
    const isPrime = new Uint8Array(MAX_N + 1);
    isPrime.fill(1);
    isPrime[0] = isPrime[1] = 0;
    for (let i = 2; i * i <= MAX_N; i++) {
      if (isPrime[i]) for (let j = i * i; j <= MAX_N; j += i) isPrime[j] = 0;
    }

    const resize = () => {
      const rect = stage.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = Math.max(240, rect.width);
      h = Math.max(180, rect.height);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const palette = () =>
      isDark()
        ? {
            line: "rgba(138, 180, 248,",
            cyan: "rgba(103, 232, 249,",
            dim: "rgba(255, 255, 255,",
            glow1: "rgba(66, 133, 244, 0.26)",
            glow2: "rgba(56, 189, 248, 0.14)",
            node: "#a8c7fa"
          }
        : {
            line: "rgba(11, 87, 208,",
            cyan: "rgba(2, 132, 199,",
            dim: "rgba(16, 19, 25,",
            glow1: "rgba(26, 115, 232, 0.16)",
            glow2: "rgba(56, 189, 248, 0.10)",
            node: "#0b57d0"
          };

    const drawInterference = (pal) => {
      const px = pointer.x * w;
      const py = pointer.y * h;
      const s1x = w * 0.34 + Math.cos(t * 0.45) * 18;
      const s1y = h * 0.56 + Math.sin(t * 0.35) * 14;
      const s2x = px;
      const s2y = py;

      // 柔和光学弥散光斑
      const g1 = ctx.createRadialGradient(s2x, s2y, 4, s2x, s2y, Math.max(w, h) * 0.52);
      g1.addColorStop(0, pal.glow1);
      g1.addColorStop(0.55, pal.glow2);
      g1.addColorStop(1, "transparent");
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, w, h);

      // 两组精密波前同心圆（极细 1px 工程曲线）
      const rings = 11;
      for (let i = 0; i < rings; i++) {
        const phase = ((t * 22 + i * 24) % (rings * 24));
        const alpha = Math.sin((phase / (rings * 24)) * Math.PI);
        ctx.beginPath();
        ctx.arc(s2x, s2y, phase + 10, 0, Math.PI * 2);
        ctx.strokeStyle = `${pal.line}${(alpha * 0.42).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.stroke();

        const phase2 = ((t * 15 + i * 28) % (rings * 28));
        const alpha2 = Math.sin((phase2 / (rings * 28)) * Math.PI);
        ctx.beginPath();
        ctx.arc(s1x, s1y, phase2 + 12, 0, Math.PI * 2);
        ctx.strokeStyle = `${pal.cyan}${(alpha2 * 0.28).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // 横向谐波轮廓线
      const rows = 9;
      for (let r = 0; r < rows; r++) {
        const baseY = h * (0.2 + (r / (rows - 1)) * 0.62);
        ctx.beginPath();
        for (let x = -8; x <= w + 8; x += 8) {
          const d1 = Math.hypot(x - s2x, baseY - s2y);
          const d2 = Math.hypot(x - s1x, baseY - s1y);
          const amp =
            Math.sin(d1 * 0.036 - t * 1.4) * Math.exp(-d1 * 0.0042) * 14 +
            Math.sin(d2 * 0.03 - t * 1.0) * Math.exp(-d2 * 0.0048) * 9;
          const y = baseY + amp;
          if (x === -8) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = `${pal.line}${(0.12 + (r % 2) * 0.08).toFixed(2)})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // 焦点极小十字准星
      ctx.fillStyle = pal.node;
      ctx.beginPath();
      ctx.arc(s2x, s2y, 3, 0, Math.PI * 2);
      ctx.fill();
    };

    const drawPrimes = (pal) => {
      const cx = w * 0.52;
      const cy = h * 0.48;
      const px = pointer.x * w;
      const py = pointer.y * h;
      const scale = Math.min(w, h) * 0.0205;

      // 柔和中心光晕
      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, Math.min(w, h) * 0.55);
      g.addColorStop(0, pal.glow1);
      g.addColorStop(1, "transparent");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      // 极坐标参考圆
      for (let r = 1; r <= 4; r++) {
        ctx.beginPath();
        ctx.arc(cx, cy, r * Math.min(w, h) * 0.11, 0, Math.PI * 2);
        ctx.strokeStyle = `${pal.dim}0.06)`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Sacks 素数螺线：r = sqrt(n), theta = 2*pi*sqrt(n)
      const rot = t * 0.08;
      let prevPrime = null;
      for (let n = 1; n <= MAX_N; n++) {
        const sr = Math.sqrt(n);
        const angle = sr * Math.PI * 2 + rot;
        const x = cx + Math.cos(angle) * sr * scale;
        const y = cy + Math.sin(angle) * sr * scale;
        const dist = Math.hypot(x - px, y - py);
        const boost = Math.max(0, 1 - dist / 110);

        if (isPrime[n]) {
          if (prevPrime && boost > 0.15) {
            ctx.beginPath();
            ctx.moveTo(prevPrime.x, prevPrime.y);
            ctx.lineTo(x, y);
            ctx.strokeStyle = `${pal.line}${(boost * 0.32).toFixed(3)})`;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
          ctx.beginPath();
          ctx.arc(x, y, 2 + boost * 2.2, 0, Math.PI * 2);
          ctx.fillStyle = `${pal.line}${(0.58 + boost * 0.42).toFixed(3)})`;
          ctx.fill();
          prevPrime = { x, y };
        } else {
          ctx.beginPath();
          ctx.arc(x, y, 1, 0, Math.PI * 2);
          ctx.fillStyle = `${pal.dim}0.12)`;
          ctx.fill();
        }
      }
    };

    const drawVector = (pal) => {
      const px = pointer.x * w;
      const py = pointer.y * h;

      const g = ctx.createRadialGradient(px, py, 6, px, py, Math.max(w, h) * 0.48);
      g.addColorStop(0, pal.glow1);
      g.addColorStop(1, "transparent");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);

      const cols = 15;
      const rows = 10;
      const padX = w * 0.1;
      const padY = h * 0.14;
      const stepX = (w - padX * 2) / (cols - 1);
      const stepY = (h - padY * 2) / (rows - 1);

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = padX + c * stepX;
          const y = padY + r * stepY;
          const dx = px - x;
          const dy = py - y;
          const dist = Math.hypot(dx, dy);
          const pull = Math.exp(-dist * 0.0065);
          const wave = Math.sin(c * 0.35 + t * 0.8) * 0.45 + Math.cos(r * 0.4 - t * 0.6) * 0.35;
          const targetAngle = Math.atan2(dy, dx);
          const angle = wave * (1 - pull) + targetAngle * pull;
          const len = 7 + pull * 8;

          ctx.beginPath();
          ctx.moveTo(x - Math.cos(angle) * len * 0.4, y - Math.sin(angle) * len * 0.4);
          ctx.lineTo(x + Math.cos(angle) * len * 0.6, y + Math.sin(angle) * len * 0.6);
          ctx.strokeStyle = `${pal.line}${(0.22 + pull * 0.68).toFixed(3)})`;
          ctx.lineWidth = 1 + pull * 0.6;
          ctx.lineCap = "round";
          ctx.stroke();
        }
      }
    };

    const renderFrame = () => {
      ctx.clearRect(0, 0, w, h);
      pointer.x += (pointer.tx - pointer.x) * 0.08;
      pointer.y += (pointer.ty - pointer.y) * 0.08;
      const pal = palette();
      if (mode === "interference") drawInterference(pal);
      else if (mode === "primes") drawPrimes(pal);
      else drawVector(pal);
    };

    let raf = 0;
    const loop = () => {
      t += 0.016;
      renderFrame();
      raf = requestAnimationFrame(loop);
    };

    redrawCanvas = () => {
      renderFrame();
    };

    stage.addEventListener("pointermove", (e) => {
      const rect = stage.getBoundingClientRect();
      pointer.tx = Math.min(0.95, Math.max(0.05, (e.clientX - rect.left) / rect.width));
      pointer.ty = Math.min(0.92, Math.max(0.08, (e.clientY - rect.top) / rect.height));
      pointer.active = true;
      if (reducedMotion) renderFrame();
    });

    stage.addEventListener("pointerleave", () => {
      pointer.tx = 0.62;
      pointer.ty = 0.42;
      pointer.active = false;
    });

    modeBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        mode = btn.dataset.labMode;
        modeBtns.forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
        if (modeLabel && MODES[mode]) modeLabel.textContent = MODES[mode];
        renderFrame();
      });
    });

    resize();
    window.addEventListener("resize", () => {
      resize();
      renderFrame();
    });

    t = 1.4; // 初始即呈现丰满的干涉波态
    renderFrame();
    if (!reducedMotion) raf = requestAnimationFrame(loop);
    document.addEventListener("visibilitychange", () => {
      if (reducedMotion) return;
      if (document.hidden) cancelAnimationFrame(raf);
      else raf = requestAnimationFrame(loop);
    });
  }

  /* ========================================================================
     4. 编辑卡片鼠标跟随光学微光
     ======================================================================== */
  document.querySelectorAll(".story-card").forEach((card) => {
    card.addEventListener("pointermove", (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty("--mx", `${e.clientX - rect.left}px`);
      card.style.setProperty("--my", `${e.clientY - rect.top}px`);
    });
  });

  /* ========================================================================
     5. 首页分类筛选（全部 / 开源项目 / 其他，联动展示区与往期归档）
     ======================================================================== */
  const filter = document.querySelector(".filter");
  if (filter) {
    const buttons = [...filter.querySelectorAll("button")];
    const editorialGrid = document.querySelector(".editorial-grid");
    const cards = editorialGrid ? [...editorialGrid.querySelectorAll(".story-card")] : [];
    const archiveBlock = document.querySelector(".archive-block");
    const archiveItems = archiveBlock ? [...archiveBlock.querySelectorAll(".archive-list li")] : [];
    const countEl = document.querySelector("[data-post-count]");

    const applyFilter = (cat) => {
      if (!buttons.some((b) => b.dataset.filter === cat)) cat = "all";
      buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.filter === cat)));

      let cardVisible = 0;
      const visibleCards = [];
      cards.forEach((c) => {
        const show = cat === "all" || c.dataset.cat === cat;
        c.hidden = !show;
        c.classList.remove("col-2", "col-3", "col-6");
        if (show) {
          cardVisible++;
          visibleCards.push(c);
        }
      });

      // 三三两两式自动分配（1=整行, 2=2, 3=3, 4=2+2, 5=3+2, 6=3+3...）
      const rows = [];
      let rem = visibleCards.length;
      if (rem === 1) rows.push(1);
      else if (rem === 2) rows.push(2);
      else if (rem === 4) rows.push(2, 2);
      else {
        while (rem > 0) {
          if (rem === 4) { rows.push(2, 2); rem = 0; }
          else if (rem === 2) { rows.push(2); rem = 0; }
          else if (rem === 1) { rows.push(1); rem = 0; }
          else { rows.push(3); rem -= 3; }
        }
      }
      let cursor = 0;
      for (const size of rows) {
        const cls = size === 3 ? "col-2" : size === 2 ? "col-3" : "col-6";
        for (let k = 0; k < size; k++) visibleCards[cursor++]?.classList.add(cls);
      }

      if (editorialGrid) {
        editorialGrid.hidden = cardVisible === 0;
        editorialGrid.classList.toggle("is-single", cardVisible === 1);
      }

      let archiveVisible = 0;
      archiveItems.forEach((li) => {
        const show = cat === "all" || li.dataset.cat === cat;
        li.hidden = !show;
        if (show) archiveVisible++;
      });

      if (archiveBlock) archiveBlock.hidden = archiveVisible === 0;
      if (countEl) countEl.textContent = String(cardVisible + archiveVisible).padStart(2, "0");

      const band = document.querySelector(".catalog-band");
      if (band) {
        let emptyEl = band.querySelector(".catalog-empty");
        if (!emptyEl) {
          emptyEl = document.createElement("p");
          emptyEl.className = "catalog-empty";
          emptyEl.textContent = "暂无该分类的文章";
          emptyEl.hidden = true;
          if (editorialGrid) editorialGrid.insertAdjacentElement("afterend", emptyEl);
          else band.appendChild(emptyEl);
        }
        emptyEl.hidden = cardVisible + archiveVisible > 0;
      }
    };

    filter.addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn) return;
      const cat = btn.dataset.filter;
      history.replaceState(null, "", cat === "all" ? location.pathname : "#" + cat);
      applyFilter(cat);
    });

    applyFilter(location.hash.slice(1) || "all");
  }

  /* ========================================================================
     6. 代码块顶栏与右上角一键复制（兼容静态 .code-block 与原生 <pre>）
     ======================================================================== */
  const COPY_ICON =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
  const CHECK_ICON =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg>';

  const bindCopyBtn = (btn, targetEl) => {
    if (!btn || btn.dataset.bound) return;
    btn.dataset.bound = "1";
    btn.innerHTML = `${COPY_ICON}<span>复制</span>`;
    btn.addEventListener("click", async () => {
      const text = (targetEl && targetEl.textContent) || "";
      let ok = false;
      try {
        await navigator.clipboard.writeText(text);
        ok = true;
      } catch (_) {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        try { ok = document.execCommand("copy"); } catch (__) {}
        ta.remove();
      }
      if (ok) {
        btn.innerHTML = `${CHECK_ICON}<span>已复制</span>`;
        btn.classList.add("is-copied");
        setTimeout(() => {
          btn.innerHTML = `${COPY_ICON}<span>复制</span>`;
          btn.classList.remove("is-copied");
        }, 1600);
      }
    });
  };

  document.querySelectorAll(".prose pre").forEach((pre) => {
    const code = pre.querySelector("code");
    const existing = pre.closest(".code-block");
    if (existing) {
      bindCopyBtn(existing.querySelector(".copy-btn"), code || pre);
      return;
    }
    const lang = pre.dataset.lang || (code && code.dataset.lang) || "CODE";

    const wrapper = document.createElement("div");
    wrapper.className = "code-block";

    const head = document.createElement("div");
    head.className = "code-head";
    head.innerHTML = `<span>${lang}</span><button type="button" class="copy-btn" aria-label="复制代码"></button>`;

    pre.parentNode.insertBefore(wrapper, pre);
    wrapper.appendChild(head);
    wrapper.appendChild(pre);

    bindCopyBtn(head.querySelector(".copy-btn"), code || pre);
  });

  /* ========================================================================
     7. 文章页：自动目录导轨 + 顶部阅读进度线 + 百分比
     ======================================================================== */
  const article = document.querySelector("article.prose");
  const progressBar = document.querySelector(".read-progress");
  const tocMount = document.querySelector(".toc");
  let pctEl = null;

  if (article && tocMount) {
    const headings = [...article.querySelectorAll("h2, h3")];
    if (headings.length >= 2) {
      const ul = document.createElement("ul");
      const links = headings.map((h, i) => {
        if (!h.id) h.id = `s-${i + 1}`;
        const li = document.createElement("li");
        if (h.tagName === "H3") li.className = "toc-sub";
        const a = document.createElement("a");
        a.href = `#${h.id}`;
        a.textContent = h.textContent;
        li.appendChild(a);
        ul.appendChild(li);
        return a;
      });
      tocMount.innerHTML = '<div class="toc-head"><span>目录</span><span data-read-pct>0%</span></div>';
      pctEl = tocMount.querySelector("[data-read-pct]");
      tocMount.appendChild(ul);

      const setActive = (id) => {
        links.forEach((a) => a.classList.toggle("is-active", a.getAttribute("href") === `#${id}`));
      };

      const io = new IntersectionObserver(
        (entries) => {
          const visible = entries.find((e) => e.isIntersecting);
          if (visible) setActive(visible.target.id);
        },
        { rootMargin: "-76px 0px -70% 0px", threshold: 0 }
      );
      headings.forEach((h) => io.observe(h));
      setActive(headings[0].id);
    }
  }

  if (article && progressBar) {
    let ticking = false;
    const updateProgress = () => {
      const rect = article.getBoundingClientRect();
      const total = Math.max(1, article.offsetHeight - window.innerHeight * 0.65);
      const passed = Math.min(total, Math.max(0, -rect.top + 96));
      const ratio = passed / total;
      progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
      progressBar.classList.toggle("is-active", window.scrollY > 40);
      if (pctEl) pctEl.textContent = `${Math.round(ratio * 100)}%`;
      ticking = false;
    };
    window.addEventListener("scroll", () => {
      if (!ticking) {
        requestAnimationFrame(updateProgress);
        ticking = true;
      }
    }, { passive: true });
    updateProgress();
  }

  /* ========================================================================
     8. 快捷检索弹窗（/ 或 ⌘K / Ctrl+K）
     ======================================================================== */
  /* STUDIO:ITEMS:START */
  const ITEMS = [
      {
          "title": "ConAH：零第三方依赖的 HyperOS / AOSP / Windows 互传与共享剪贴板桥",
          "meta": "开源项目 · 2026.12",
          "href": "posts/conah.html",
          "kw": "conah oss 开源项目 不装 CatShare、不靠 LSPosed，用纯原生 Android SDK 与手写 Binder IPC 打通 AOSP、HyperOS 和 Windows 的文件互传与双向共享剪贴板。"
      },
      {
          "title": "llmfwl：本地优先、插件化的学习助手桌面应用",
          "meta": "开源项目 · 2026.12",
          "href": "posts/llmfwl.html",
          "kw": "llmfwl oss 开源项目 基于 pywebview 与浏览器扩展中继，整合本地 Ollama、语音转写/克隆、OCR 与多站点模块，默认停在提交前。"
      },
      {
          "title": "Hello World",
          "meta": "2026.12",
          "href": "posts/helloworld.html",
          "kw": "helloworld"
      },
      {
          "title": "首页 · 全部文章",
          "meta": "页面",
          "href": "index.html",
          "kw": "home index"
      },
      {
          "title": "关于",
          "meta": "页面",
          "href": "about.html",
          "kw": "about contact email"
      },
      {
          "title": "切换明暗主题",
          "meta": "操作",
          "action": "theme",
          "kw": "dark light theme 主题 暗色 亮色"
      }
  ];
  /* STUDIO:ITEMS:END */

  const dialog = document.createElement("dialog");
  dialog.className = "cmdk";
  dialog.setAttribute("aria-label", "快捷检索");
  dialog.innerHTML = `
    <div class="cmdk-head">
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
      <input class="cmdk-input" type="search" placeholder="搜索文章、开源项目或操作…" autocomplete="off" spellcheck="false">
      <span class="cmdk-esc">ESC</span>
    </div>
    <ul class="cmdk-list" role="listbox"></ul>
    <div class="cmdk-foot">
      <span>↑↓ 选择</span>
      <span>↵ 打开</span>
      <span>/ 唤起</span>
    </div>
  `;
  document.body.appendChild(dialog);

  const input = dialog.querySelector(".cmdk-input");
  const list = dialog.querySelector(".cmdk-list");
  let filtered = ITEMS;
  let activeIdx = 0;

  const runItem = (item) => {
    if (!item) return;
    dialog.close();
    if (item.action === "theme") toggleTheme();
    else if (item.href) location.href = base + item.href;
  };

  const renderList = () => {
    const q = input.value.trim().toLowerCase();
    filtered = !q
      ? ITEMS
      : ITEMS.filter((it) => `${it.title} ${it.meta} ${it.kw || ""}`.toLowerCase().includes(q));
    activeIdx = Math.min(activeIdx, Math.max(0, filtered.length - 1));

    if (filtered.length === 0) {
      list.innerHTML = '<li class="cmdk-empty">没有找到匹配的内容</li>';
      return;
    }

    list.innerHTML = filtered
      .map(
        (it, idx) =>
          `<li class="cmdk-item" role="option" data-idx="${idx}" aria-selected="${idx === activeIdx}">
            <span class="cmdk-item-title">${it.title}</span>
            <span class="cmdk-item-meta">${it.meta}</span>
          </li>`
      )
      .join("");
  };

  const openCmdk = () => {
    input.value = "";
    activeIdx = 0;
    renderList();
    if (typeof dialog.showModal === "function") dialog.showModal();
    input.focus();
  };

  document.querySelectorAll(".cmd-trigger").forEach((el) => el.addEventListener("click", openCmdk));

  input.addEventListener("input", () => {
    activeIdx = 0;
    renderList();
  });

  list.addEventListener("click", (e) => {
    const li = e.target.closest(".cmdk-item");
    if (!li) return;
    runItem(filtered[Number(li.dataset.idx)]);
  });

  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) dialog.close();
  });

  dialog.addEventListener("keydown", (e) => {
    if (!filtered.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      activeIdx = (activeIdx + 1) % filtered.length;
      renderList();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      activeIdx = (activeIdx - 1 + filtered.length) % filtered.length;
      renderList();
    } else if (e.key === "Enter") {
      e.preventDefault();
      runItem(filtered[activeIdx]);
    }
  });

  document.addEventListener("keydown", (e) => {
    const tag = (e.target && e.target.tagName) || "";
    const inField = tag === "INPUT" || tag === "TEXTAREA" || (e.target && e.target.isContentEditable);

    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      if (dialog.open) dialog.close();
      else openCmdk();
    } else if (!inField && !e.metaKey && !e.ctrlKey && !e.altKey && e.key === "/") {
      e.preventDefault();
      openCmdk();
    }
  });

  /* ========================================================================
     9. 可选访问统计（Cloudflare Worker + D1，未配置 stats-api 时零网络请求）
     ======================================================================== */
  const statsMeta = document.querySelector('meta[name="stats-api"]');
  const statsApi = statsMeta ? statsMeta.content.trim().replace(/\/+$/, "") : "";
  const isLocal =
    location.protocol === "file:" ||
    location.hostname === "localhost" ||
    location.hostname === "127.0.0.1";

  if (statsApi && !isLocal) {
    const showViews =
      document.querySelector('meta[name="stats-show-views"]')?.content === "1";
    const pagePath = location.pathname || "/";
    fetch(`${statsApi}/hit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: pagePath }),
      keepalive: true
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!showViews || !data || typeof data.pv !== "number") return;
        const metaEl = document.querySelector(".post-header .post-meta");
        if (!metaEl) return;
        const span = document.createElement("span");
        span.className = "post-views";
        span.textContent = `· ${data.pv} 次阅读`;
        metaEl.appendChild(span);
      })
      .catch(() => {});
  }
})();
