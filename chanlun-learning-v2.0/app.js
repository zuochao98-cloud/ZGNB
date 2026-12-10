(() => {
  "use strict";

  const data = window.BOOK_DATA;
  const pages = window.BOOK_PAGES || [];
  const main = document.getElementById("mainContent");
  const nav = document.getElementById("chapterNav");
  const searchInput = document.getElementById("searchInput");
  const searchResults = document.getElementById("searchResults");
  const pageDialog = document.getElementById("pageDialog");
  const pageImage = document.getElementById("pageImage");
  const pageNumber = document.getElementById("pageNumber");
  const diagramDialog = document.getElementById("diagramDialog");
  const diagramDialogStage = document.getElementById("diagramDialogStage");
  const diagramDialogCanvas = document.getElementById("diagramDialogCanvas");
  const sidebar = document.getElementById("sidebar");
  const menuButton = document.getElementById("menuButton");
  const scrim = document.getElementById("sidebarScrim");
  const storageKey = "chanlun-learning-v1";

  if (!data || !window.Diagrams || !window.FullReader) {
    main.innerHTML = '<div class="page"><h1>内容加载失败</h1><p>请确认 assets/content.js、diagrams.js、reader.js 和本页面位于同一项目目录。</p></div>';
    return;
  }

  const state = {
    currentId: "overview",
    currentPage: 1,
    pageZoom: 1,
    diagramZoom: 1,
    activeDiagram: { chapterId: "ch01", mode: "system" },
    diagramModes: {},
    glossaryFilter: "all",
    glossaryFocus: "",
    completed: new Set(readStore("completed", [])),
    notes: readStore("notes", {}),
    quiz: readStore("quiz", {}),
    lastChapter: readStore("lastChapter", "ch01")
  };

  let toastTimer;
  let noteTimer;

  function readStore(key, fallback) {
    try {
      const root = JSON.parse(localStorage.getItem(storageKey) || "{}");
      return root[key] ?? fallback;
    } catch (_) { return fallback; }
  }

  function writeStore(key, value) {
    try {
      const root = JSON.parse(localStorage.getItem(storageKey) || "{}");
      root[key] = value;
      localStorage.setItem(storageKey, JSON.stringify(root));
      return true;
    } catch (_) { return false; }
  }

  function esc(value = "") {
    return String(value).replace(/[&<>'"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[c]));
  }

  function normalize(value = "") { return String(value).toLowerCase().replace(/\s+/g, ""); }
  function compact(value = "") { return String(value).replace(/\s+/g, " ").trim(); }
  function pageSrc(page) { return `assets/pages/page-${String(page).padStart(3, "0")}.jpg`; }
  function chapterById(id) { return data.chapters.find(c => c.id === id); }
  function chapterForPage(page) { return data.chapters.find(c => page >= c.startPage && page <= c.endPage) || data.chapters[0]; }
  function shortTitle(chapter) { return chapter.shortTitle || chapter.title.replace(/^缠论中的/, ""); }
  function toast(message) {
    const el = document.getElementById("toast");
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2300);
  }

  function buildNav() {
    const chapterLinks = data.chapters.map((c, i) => `
      <button class="nav-link ${state.currentId === c.id ? "active" : ""} ${state.completed.has(c.id) ? "completed" : ""}" data-nav="${c.id}" ${state.currentId === c.id ? 'aria-current="page"' : ""}>
        <span class="nav-index">${String(i + 1).padStart(2, "0")}</span><span class="nav-title">${esc(shortTitle(c))}</span>
        <svg class="nav-check" aria-label="已完成"><use href="#i-check"/></svg>
      </button>`).join("");
    nav.innerHTML = `
      <span class="nav-label">START HERE</span>
      <button class="nav-link ${state.currentId === "overview" ? "active" : ""}" data-nav="overview"><span class="nav-index">◎</span><span class="nav-title">学习总览与知识地图</span></button>
      <button class="nav-link reader-nav-link ${state.currentId === "reader" ? "active" : ""}" data-nav="reader"><span class="nav-index">185</span><span class="nav-title">完整逐页原文（无省略）</span></button>
      <span class="nav-label">11 章学习导读（整理）</span>${chapterLinks}
      <span class="nav-label">复习工具</span>
      <button class="nav-link ${state.currentId === "glossary" ? "active" : ""}" data-nav="glossary"><span class="nav-index">A—Z</span><span class="nav-title">术语索引</span></button>
      <button class="nav-link ${state.currentId === "review" ? "active" : ""}" data-nav="review"><span class="nav-index">✓</span><span class="nav-title">全书结业自测</span></button>`;
    updateOverallProgress();
  }

  function updateOverallProgress() {
    const count = state.completed.size;
    document.getElementById("progressText").textContent = `${count} / ${data.chapters.length}`;
    document.getElementById("overallProgress").style.width = `${count / data.chapters.length * 100}%`;
  }

  function go(id) {
    closeSearch();
    closeSidebar();
    if (location.hash === `#${id}`) renderRoute();
    else location.hash = id;
  }

  function pageHeader(kicker, title, lead) {
    return `<header class="chapter-header" style="grid-template-columns:1fr"><div class="chapter-title-wrap"><span class="eyebrow">${esc(kicker)}</span><h1>${esc(title)}</h1><p class="lead">${esc(lead)}</p></div></header>`;
  }

  function renderOverview() {
    const last = chapterById(state.lastChapter) || data.chapters[0];
    const map = [
      ["K 线", "ch02", "价格区间"], ["分型", "ch02", "局部拐点"], ["笔", "ch02", "最小单元"],
      ["线段", "ch03", "笔的结构"], ["中枢", "ch04", "重叠区间"], ["走势", "ch05", "趋势与盘整"],
      ["级别", "ch06", "结构递归"], ["背驰", "ch07", "力度变化"], ["区间套", "ch08", "逐级定位"], ["买卖点", "ch09", "信号确认"]
    ];
    main.innerHTML = `<div class="page">
      <section class="hero">
        <div class="hero-copy">
          <span class="eyebrow">一小时漫画缠论实战法 · 管鹏</span>
          <h1>把走势，读成<br>有秩序的结构。</h1>
          <p class="lead">${esc(data.book.introduction)}</p>
          <div class="hero-actions">
            <button class="button button-primary" data-nav="reader">打开完整逐页原文<svg><use href="#i-book"/></svg></button>
            <button class="button" data-nav="${last.id}">${state.completed.size ? "继续上次导读" : "从第一章导读开始"}<svg><use href="#i-arrow"/></svg></button>
            <a class="button button-quiet" href="#knowledgeMap">知识地图</a>
          </div>
          <div class="book-stats"><div><strong>11</strong><span>章完整导读</span></div><div><strong>185</strong><span>页逐页图文原文</span></div><div><strong>23</strong><span>幅互动结构图</span></div><div><strong>33</strong><span>道章节自测</span></div></div>
        </div>
        <figure class="book-cover">
          <img src="${pageSrc(1)}" alt="《一小时漫画缠论实战法》封面" data-page="1">
          <button data-page="1" aria-label="放大封面"><svg><use href="#i-expand"/></svg></button>
          <figcaption><span>原书封面</span><span>点击阅读图页</span></figcaption>
        </figure>
      </section>

      <aside class="notice"><span class="notice-mark">!</span><div><strong>先建立结构，再谈买卖点</strong><p>原书强调严谨分类、级别联立与右侧确认。本页的结构图用于理解概念；任何单一图形都不是独立的交易指令。</p></div></aside>

      <section class="section" id="knowledgeMap">
        <div class="section-heading"><div><span class="section-number">01 / KNOWLEDGE MAP</span><h2>一张图看懂全书</h2></div><p>点击任一节点，直达对应章节</p></div>
        <div class="knowledge-map">
          <div class="map-flow">${map.map(([name, id, sub]) => `<button class="map-node" data-nav="${id}"><strong>${name}</strong><span>${sub}</span></button>`).join("")}</div>
          <div class="map-support"><span class="small muted">贯穿全书的规则：</span><button class="button button-quiet" data-nav="ch10">结合律：让组合更客观</button><button class="button button-quiet" data-nav="ch11">多义性：理解不同划分</button><button class="button button-quiet" data-nav="glossary">查术语</button></div>
        </div>
      </section>

      <section class="section">
        <div class="section-heading"><div><span class="section-number">02 / LEARNING PATH</span><h2>四段式快速学习路径</h2></div><p>建议按顺序阅读，再回原书图页核对细节</p></div>
        <div class="path-list">
          <article class="path-item"><strong>PART 1</strong><div><h3>基础构件：K 线 → 笔 → 线段</h3><p>先处理包含关系，识别顶底分型，再按规则画笔与线段。</p></div><button class="text-link" data-nav="ch02">第 2—3 章<svg><use href="#i-arrow"/></svg></button></article>
          <article class="path-item"><strong>PART 2</strong><div><h3>结构演化：中枢 → 走势 → 级别</h3><p>用重叠区间定义中枢，以中枢数量与关系区分趋势和盘整。</p></div><button class="text-link" data-nav="ch04">第 4—6 章<svg><use href="#i-arrow"/></svg></button></article>
          <article class="path-item"><strong>PART 3</strong><div><h3>交易信号：背驰 → 区间套 → 买卖点</h3><p>比较同向走势力度，逐级缩小定位范围，等待三类买卖点确认。</p></div><button class="text-link" data-nav="ch07">第 7—9 章<svg><use href="#i-arrow"/></svg></button></article>
          <article class="path-item"><strong>PART 4</strong><div><h3>规则校准：结合律与多义性</h3><p>在允许不同组合的同时，保持边界、级别和推导过程自洽。</p></div><button class="text-link" data-nav="ch10">第 10—11 章<svg><use href="#i-arrow"/></svg></button></article>
        </div>
      </section>
    </div>`;
  }

  function chapterTerms(chapter) {
    return data.glossary.filter(g => g.chapterId === chapter.id);
  }

  function quizCard(chapter, q, index, prefix = "") {
    const key = `${chapter.id}-${index}`;
    const saved = state.quiz[key];
    const name = `quiz-${prefix}${key}`;
    return `<article class="quiz-card" data-quiz-card="${key}" data-answer="${q.answer}">
      <fieldset><legend>${index + 1}. ${esc(q.question)}</legend><div class="quiz-options">
      ${q.options.map((option, i) => `<label class="quiz-option ${saved !== undefined ? (i === q.answer ? "correct" : i === saved ? "wrong" : "") : ""}"><input type="radio" name="${name}" value="${i}" data-quiz="${key}" ${saved === i ? "checked" : ""}><span>${esc(option)}</span></label>`).join("")}</div></fieldset>
      <p class="quiz-feedback" ${saved === undefined ? "hidden" : ""}>${saved === undefined ? "" : esc(q.explanation)}</p>
    </article>`;
  }

  function renderExample(example) {
    if (typeof example === "string") return `<div class="example-box"><h3><svg><use href="#i-link"/></svg>结构示例</h3><p>${esc(example)}</p></div>`;
    return `<div class="example-box"><h3><svg><use href="#i-link"/></svg>${esc(example.title || "结构示例")}</h3><p>${esc(example.scenario || "")}</p>${example.steps?.length ? `<ol class="example-steps">${example.steps.map(s => `<li>${esc(s)}</li>`).join("")}</ol>` : ""}${example.takeaway ? `<p class="example-takeaway"><strong>关键收获：</strong>${esc(example.takeaway)}</p>` : ""}</div>`;
  }

  function renderChapter(chapter) {
    state.lastChapter = chapter.id;
    writeStore("lastChapter", chapter.id);
    const index = data.chapters.indexOf(chapter);
    const prev = data.chapters[index - 1];
    const next = data.chapters[index + 1];
    const completed = state.completed.has(chapter.id);
    const terms = chapterTerms(chapter);
    const featured = [...new Set([chapter.startPage, chapter.startPage + 1, Math.round((chapter.startPage + chapter.endPage) / 2), chapter.endPage])].filter(p => p <= chapter.endPage).slice(0, 4);
    const mode = state.diagramModes[chapter.id] || window.Diagrams.config[chapter.id][0].id;
    main.innerHTML = `<div class="page">
      <header class="chapter-header">
        <div class="chapter-number">${String(index + 1).padStart(2, "0")}<small>CHAPTER</small></div>
        <div class="chapter-title-wrap"><span class="eyebrow">${esc(chapter.kicker || "结构学习")}</span><h1>${esc(chapter.title)}</h1><p class="lead">${esc(chapter.lead)}</p>
          <div class="chapter-meta"><button class="page-chip" data-page="${chapter.startPage}">原书 PDF 第 ${chapter.startPage}—${chapter.endPage} 页</button><button class="button ${completed ? "completed" : "button-primary"}" data-complete="${chapter.id}"><svg><use href="#i-check"/></svg>${completed ? "本章已完成" : "标记本章完成"}</button></div>
        </div>
      </header>
      <div class="objectives">${chapter.objectives.map((o, i) => `<div class="objective"><span>0${i + 1}</span><p>${esc(o)}</p></div>`).join("")}</div>

      <section class="section">
        <div class="section-heading"><div><span class="section-number">01 / CORE NOTES</span><h2>本章先抓住这些</h2></div><p>${chapter.keyPoints.length} 个核心知识点</p></div>
        <div class="keypoint-list">${chapter.keyPoints.map(p => `<article class="keypoint"><div><h3>${esc(p.title)}</h3><p>${esc(p.explanation)}</p></div></article>`).join("")}</div>
        ${terms.length ? `<div class="map-support" style="margin-top:1.25rem"><span class="small muted">本章术语：</span>${terms.map(g => `<button class="button button-quiet" data-term="${esc(g.term)}">${esc(g.term)}</button>`).join("")}</div>` : ""}
      </section>

      <section class="section">
        <div class="section-heading"><div><span class="section-number">02 / VISUAL LAB</span><h2>互动结构图</h2></div><p>切换视角，对照原书图页</p></div>
        <div class="diagram-shell">
          <div class="diagram-toolbar"><div class="diagram-tabs" role="tablist" aria-label="结构图视角">${window.Diagrams.config[chapter.id].map(v => `<button class="diagram-tab ${v.id === mode ? "active" : ""}" role="tab" aria-selected="${v.id === mode}" data-diagram-mode="${v.id}" data-chapter="${chapter.id}">${esc(v.label)}</button>`).join("")}</div><button class="diagram-tab diagram-expand" data-diagram-expand="${chapter.id}" data-mode="${mode}"><svg><use href="#i-expand"/></svg>放大图解</button></div>
          <div id="diagramContent">${renderDiagram(chapter.id, mode)}</div>
        </div>
      </section>

      <section class="section">
        <div class="section-heading"><div><span class="section-number">03 / RULE CHECK</span><h2>把规则用起来</h2></div><p>先核对条件，再下结论</p></div>
        <div class="rules-grid"><div><ul class="rule-list">${chapter.rules.map(r => `<li>${esc(r)}</li>`).join("")}</ul>${renderExample(chapter.example)}</div>
        <aside class="mistake-panel"><h3>常见误区</h3><ul class="mistake-list">${chapter.mistakes.map(m => `<li>${esc(m)}</li>`).join("")}</ul></aside></div>
      </section>

      <section class="section">
        <div class="section-heading"><div><span class="section-number">04 / ORIGINAL PAGES</span><h2>对照原书图页</h2></div><p>保留漫画、K 线截图与原始讲解</p></div>
        <div class="original-strip">${featured.map(p => `<button class="page-thumb" data-page="${p}"><img src="${pageSrc(p)}" loading="lazy" alt="原书第 ${p} 页"><span>PDF 第 ${p} 页 · 点击放大</span></button>`).join("")}</div>
        <div class="original-actions"><button class="button button-primary" data-reader-page="${chapter.startPage}"><svg><use href="#i-book"/></svg>阅读本章完整逐页原文</button><button class="button" data-page="${chapter.startPage}">只看高清图页</button><a class="text-link" href="assets/book.pdf#page=${chapter.startPage}" target="_blank" rel="noopener">在 PDF 中打开本章<svg><use href="#i-arrow"/></svg></a></div>
      </section>

      <section class="section">
        <div class="section-heading"><div><span class="section-number">05 / QUICK TEST</span><h2>读完，自测一下</h2></div><p>选择后立即查看解析</p></div>
        <div class="quiz-list">${chapter.quiz.map((q, i) => quizCard(chapter, q, i)).join("")}</div>
      </section>

      <section class="section">
        <div class="section-heading"><div><span class="section-number">06 / MY NOTES</span><h2>我的本章笔记</h2></div><p>自动保存在当前浏览器</p></div>
        <div class="notes-box"><label class="sr-only" for="chapterNotes">${esc(shortTitle(chapter))}笔记</label><textarea id="chapterNotes" data-notes="${chapter.id}" placeholder="用自己的话写下本章规则、疑问或练习结果…">${esc(state.notes[chapter.id] || "")}</textarea><span class="notes-status" id="notesStatus">${state.notes[chapter.id] ? "已保存" : ""}</span></div>
      </section>

      <nav class="chapter-pager" aria-label="章节翻页">
        ${prev ? `<a class="pager-link" href="#${prev.id}"><svg><use href="#i-left"/></svg><div><span>上一章</span><strong>${esc(shortTitle(prev))}</strong></div></a>` : `<a class="pager-link" href="#overview"><svg><use href="#i-left"/></svg><div><span>返回</span><strong>学习总览</strong></div></a>`}
        ${next ? `<a class="pager-link next" href="#${next.id}"><div><span>下一章</span><strong>${esc(shortTitle(next))}</strong></div><svg><use href="#i-arrow"/></svg></a>` : `<a class="pager-link next" href="#review"><div><span>完成学习</span><strong>进入全书自测</strong></div><svg><use href="#i-arrow"/></svg></a>`}
      </nav>
    </div>`;
  }

  function renderDiagram(chapterId, mode) {
    const view = window.Diagrams.config[chapterId].find(v => v.id === mode) || window.Diagrams.config[chapterId][0];
    return `<div class="diagram-canvas" tabindex="0" aria-label="结构图，可滚动查看">${window.Diagrams.render(chapterId, view.id)}</div><div class="diagram-caption"><span><strong>${esc(view.label)}</strong> · 教学复现图</span><span>可放大 / 滑动查看 · 非真实行情</span></div>`;
  }

  function renderGlossary() {
    const filters = [{ id: "all", title: "全部" }, ...data.chapters.filter(c => data.glossary.some(g => g.chapterId === c.id)).map(c => ({ id: c.id, title: shortTitle(c) }))];
    const terms = data.glossary.filter(g => state.glossaryFilter === "all" || g.chapterId === state.glossaryFilter);
    main.innerHTML = `<div class="page page-narrow">${pageHeader("GLOSSARY", "术语不是黑话，是结构的坐标。", `收录 ${data.glossary.length} 个核心术语。按章节筛选，或点击术语所属章节回到对应图解。`)}
      <div class="glossary-controls" aria-label="按章节筛选术语">${filters.map(f => `<button class="filter-chip ${state.glossaryFilter === f.id ? "active" : ""}" data-filter="${f.id}">${esc(f.title)}</button>`).join("")}</div>
      <div class="glossary-list">${terms.map(g => `<article class="glossary-item ${state.glossaryFocus === g.term ? "glossary-focus" : ""}" id="term-${esc(g.term)}"><h3>${esc(g.term)}</h3><p>${esc(g.definition)}</p><button class="text-link" data-nav="${g.chapterId}">第 ${data.chapters.indexOf(chapterById(g.chapterId)) + 1} 章 · ${esc(shortTitle(chapterById(g.chapterId)))}<svg><use href="#i-arrow"/></svg></button></article>`).join("") || '<p class="lead">该筛选下暂无术语。</p>'}</div>
    </div>`;
    if (state.glossaryFocus) {
      requestAnimationFrame(() => document.getElementById(`term-${state.glossaryFocus}`)?.scrollIntoView({ block: "center" }));
    }
  }

  function quizAnsweredCount() { return Object.keys(state.quiz).filter(k => k.includes("-")).length; }
  function quizCorrectCount() {
    return data.chapters.reduce((sum, c) => sum + c.quiz.reduce((s, q, i) => s + (state.quiz[`${c.id}-${i}`] === q.answer ? 1 : 0), 0), 0);
  }

  function renderReview() {
    const total = data.chapters.reduce((n, c) => n + c.quiz.length, 0);
    main.innerHTML = `<div class="page page-narrow">${pageHeader("FINAL REVIEW", "用 33 道题，检查结构是否真正连起来。", "题目来自每章核心规则。答题记录只保存在本机，可反复修改答案。")}
      <div class="review-summary"><div><span>已作答 ${quizAnsweredCount()} / ${total}</span><br><strong>答对 ${quizCorrectCount()} 题</strong></div><button class="button button-primary" id="resetQuiz">清空答题记录</button></div>
      ${data.chapters.map(c => `<section class="section"><div class="section-heading"><div><span class="section-number">CHAPTER ${String(data.chapters.indexOf(c) + 1).padStart(2, "0")}</span><h2>${esc(shortTitle(c))}</h2></div><button class="text-link" data-nav="${c.id}">回到本章<svg><use href="#i-arrow"/></svg></button></div><div class="quiz-list">${c.quiz.map((q, i) => quizCard(c, q, i, "review-")).join("")}</div></section>`).join("")}
    </div>`;
  }

  function searchAll(query) {
    const q = normalize(query);
    if (!q) return { chapters: [], terms: [], pages: [] };
    const chapterResults = data.chapters.filter(c => normalize([c.title, c.lead, ...c.keyPoints.flatMap(p => [p.title, p.explanation]), ...c.rules].join(" ")).includes(q));
    const termResults = data.glossary.filter(g => normalize(g.term + g.definition).includes(q));
    let pageResults = pages.filter(p => normalize(`${p.text} ${p.ocr}`).includes(q));
    if (/^\d{1,3}$/.test(q)) {
      const n = Number(q);
      if (n >= 1 && n <= 185 && !pageResults.some(p => p.page === n)) pageResults.unshift({ page: n, text: "按页码直达原书图页", ocr: "" });
    }
    return { chapters: chapterResults, terms: termResults, pages: pageResults };
  }

  function snippet(text, query, radius = 44) {
    const clean = compact(text);
    const index = normalize(clean).indexOf(normalize(query));
    if (index < 0) return clean.slice(0, radius * 2);
    return `${index > radius ? "…" : ""}${clean.slice(Math.max(0, index - radius), index + query.length + radius)}${index + query.length + radius < clean.length ? "…" : ""}`;
  }

  function renderSearch(query) {
    const result = searchAll(query);
    const count = result.chapters.length + result.terms.length + result.pages.length;
    main.innerHTML = `<div class="page page-narrow">${pageHeader("SEARCH", `“${query}”的搜索结果`, `共找到 ${count} 条相关内容。点击原书结果可直接翻到对应图页。`)}
      ${result.chapters.length || result.terms.length ? `<section class="section" style="margin-top:2rem"><div class="keypoint-list">${result.chapters.map(c => `<button class="search-page-item" data-nav="${c.id}"><span class="page-no">第 ${data.chapters.indexOf(c) + 1} 章</span><div><strong>${esc(c.title)}</strong><p>${esc(c.lead)}</p></div><svg><use href="#i-arrow"/></svg></button>`).join("")}${result.terms.map(g => `<button class="search-page-item" data-term="${esc(g.term)}"><span class="page-no">术语</span><div><strong>${esc(g.term)}</strong><p>${esc(g.definition)}</p></div><svg><use href="#i-arrow"/></svg></button>`).join("")}</div></section>` : ""}
      <section class="section"><div class="section-heading"><h2>原书内容</h2><p>${result.pages.length} 页匹配</p></div><div class="search-page-results">${result.pages.slice(0, 80).map(p => `<button class="search-page-item" data-page="${p.page}"><span class="page-no">P.${String(p.page).padStart(3, "0")}</span><div><strong>原书第 ${p.page} 页</strong><p>${esc(snippet(p.text || p.ocr, query))}</p></div><svg><use href="#i-arrow"/></svg></button>`).join("") || '<p class="lead">没有找到匹配内容。可以尝试“笔”“中枢”“背驰”或输入页码。</p>'}</div></section>
    </div>`;
  }

  function updateSearchSuggestions() {
    const query = searchInput.value.trim();
    if (!query) { closeSearch(); return; }
    const result = searchAll(query);
    const items = [
      ...result.chapters.slice(0, 3).map(c => `<button class="search-result" data-nav="${c.id}"><strong>第 ${data.chapters.indexOf(c) + 1} 章 · ${esc(shortTitle(c))}</strong><span>${esc(c.lead.slice(0, 58))}</span></button>`),
      ...result.terms.slice(0, 3).map(g => `<button class="search-result" data-term="${esc(g.term)}"><strong>术语 · ${esc(g.term)}</strong><span>${esc(g.definition.slice(0, 64))}</span></button>`),
      ...result.pages.slice(0, 5).map(p => `<button class="search-result" data-page="${p.page}"><strong>原书第 ${p.page} 页</strong><span>${esc(snippet(p.text || p.ocr, query, 30))}</span></button>`)
    ];
    searchResults.innerHTML = items.join("") || '<div class="search-empty">未找到匹配内容，换个关键词试试。</div>';
    if (items.length) searchResults.insertAdjacentHTML("beforeend", '<button class="search-all" data-search-all>查看全部搜索结果 →</button>');
    searchResults.hidden = false;
  }

  function closeSearch() { searchResults.hidden = true; }
  function setLocation(title) { document.getElementById("currentLocation").textContent = title; }

  function renderReader() {
    main.innerHTML = window.FullReader.render({ data, pages, esc, pageSrc, chapterForPage, shortTitle });
  }

  function jumpReaderPage(page, updateUrl = true) {
    const n = Math.max(1, Math.min(185, Number(page) || 1));
    if (pageDialog.open) closePage();
    if (state.currentId !== "reader") {
      const targetHash = `reader-page-${n}`;
      if (location.hash === `#${targetHash}`) renderRoute(); else location.hash = targetHash;
      return;
    }
    const target = document.getElementById(`original-page-${n}`);
    if (!target) return;
    target.scrollIntoView({ block: "start", behavior: "smooth" });
    target.classList.add("reader-highlight");
    setTimeout(() => target.classList.remove("reader-highlight"), 1600);
    const input = document.getElementById("readerPageNumber");
    if (input) input.value = n;
    if (updateUrl) history.replaceState(null, "", `#reader-page-${n}`);
  }

  function renderRoute() {
    const hash = decodeURIComponent(location.hash.slice(1));
    let pageToOpen = null;
    let readerPage = null;
    const readerMatch = hash.match(/^reader(?:-page-(\d+))?$/);
    if (/^page-\d+$/.test(hash)) {
      pageToOpen = Math.max(1, Math.min(185, Number(hash.split("-")[1])));
      state.currentId = chapterForPage(pageToOpen).id;
    } else if (readerMatch) {
      state.currentId = "reader";
      readerPage = readerMatch[1] ? Math.max(1, Math.min(185, Number(readerMatch[1]))) : null;
    } else if (hash.startsWith("search/")) {
      state.currentId = "search";
    } else {
      state.currentId = chapterById(hash) || ["overview", "glossary", "review"].includes(hash) ? hash || "overview" : "overview";
    }
    buildNav();
    if (chapterById(state.currentId)) {
      const c = chapterById(state.currentId);
      setLocation(`第 ${data.chapters.indexOf(c) + 1} 章 · ${shortTitle(c)}`);
      renderChapter(c);
    } else if (state.currentId === "reader") {
      setLocation("完整逐页原文 · 185 页"); renderReader();
    } else if (state.currentId === "glossary") {
      setLocation("术语索引"); renderGlossary();
    } else if (state.currentId === "review") {
      setLocation("全书结业自测"); renderReview();
    } else if (state.currentId === "search") {
      const query = hash.split("/").slice(1).join("/") || searchInput.value.trim();
      setLocation(`搜索 · ${query}`); renderSearch(query);
    } else {
      state.currentId = "overview"; setLocation("学习总览"); renderOverview();
    }
    window.scrollTo({ top: 0, behavior: "auto" });
    updateReadingProgress();
    if (pageToOpen) requestAnimationFrame(() => openPage(pageToOpen, false));
    if (readerPage) requestAnimationFrame(() => jumpReaderPage(readerPage));
  }

  function toggleComplete(id) {
    if (state.completed.has(id)) state.completed.delete(id); else state.completed.add(id);
    writeStore("completed", [...state.completed]);
    buildNav();
    const button = document.querySelector(`[data-complete="${id}"]`);
    if (button) {
      const completed = state.completed.has(id);
      button.className = `button ${completed ? "completed" : "button-primary"}`;
      button.innerHTML = `<svg><use href="#i-check"/></svg>${completed ? "本章已完成" : "标记本章完成"}`;
      toast(completed ? "本章已完成，继续保持" : "已取消完成标记");
    }
  }

  function answerQuiz(input) {
    const [chapterId, indexText] = input.dataset.quiz.split(/-(?=\d+$)/);
    const qIndex = Number(indexText);
    const chapter = chapterById(chapterId);
    const q = chapter?.quiz[qIndex];
    if (!q) return;
    const selected = Number(input.value);
    const key = `${chapterId}-${qIndex}`;
    state.quiz[key] = selected;
    writeStore("quiz", state.quiz);
    document.querySelectorAll(`[data-quiz-card="${key}"]`).forEach(card => {
      card.querySelectorAll(".quiz-option").forEach((option, i) => {
        option.classList.toggle("correct", i === q.answer);
        option.classList.toggle("wrong", i === selected && selected !== q.answer);
      });
      const feedback = card.querySelector(".quiz-feedback");
      feedback.hidden = false;
      feedback.textContent = `${selected === q.answer ? "回答正确。" : "再核对一下。"}${q.explanation}`;
    });
    if (state.currentId === "review") {
      const summary = document.querySelector(".review-summary");
      if (summary) summary.querySelector("div").innerHTML = `<span>已作答 ${quizAnsweredCount()} / ${data.chapters.reduce((n, c) => n + c.quiz.length, 0)}</span><br><strong>答对 ${quizCorrectCount()} 题</strong>`;
    }
  }

  function applyPageZoom() {
    if (!pageImage.naturalWidth || !pageImage.naturalHeight) return;
    const stage = document.getElementById("pageStage");
    const style = getComputedStyle(stage);
    const availableWidth = stage.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    const availableHeight = stage.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
    const fit = Math.min(availableWidth / pageImage.naturalWidth, availableHeight / pageImage.naturalHeight);
    const fittedWidth = Math.max(1, pageImage.naturalWidth * fit);
    pageImage.style.width = `${Math.round(fittedWidth * state.pageZoom)}px`;
    document.getElementById("pageZoomValue").textContent = `适页 ${Math.round(state.pageZoom * 100)}%`;
    document.getElementById("pageZoomOut").disabled = state.pageZoom <= .5;
    document.getElementById("pageZoomIn").disabled = state.pageZoom >= 4;
    pageImage.style.cursor = state.pageZoom > 1 ? "zoom-out" : "zoom-in";
  }

  function zoomPage(factor) {
    state.pageZoom = Math.min(4, Math.max(.5, state.pageZoom * factor));
    applyPageZoom();
  }

  function applyDiagramZoom() {
    const drawing = diagramDialogCanvas.querySelector("svg.diagram");
    if (!drawing) return;
    const availableWidth = Math.max(1, diagramDialogStage.clientWidth - 48);
    const availableHeight = Math.max(1, diagramDialogStage.clientHeight - 48);
    const widthToFitHeight = availableHeight * (760 / 330);
    const baseWidth = Math.max(720, Math.min(availableWidth, widthToFitHeight));
    drawing.style.width = `${Math.round(baseWidth * state.diagramZoom)}px`;
    document.getElementById("diagramZoomValue").textContent = `${Math.round(state.diagramZoom * 100)}%`;
    document.getElementById("diagramZoomOut").disabled = state.diagramZoom <= .5;
    document.getElementById("diagramZoomIn").disabled = state.diagramZoom >= 4;
  }

  function zoomDiagram(factor) {
    state.diagramZoom = Math.min(4, Math.max(.5, state.diagramZoom * factor));
    applyDiagramZoom();
  }

  function openDiagram(chapterId, mode) {
    const chapter = chapterById(chapterId);
    const view = window.Diagrams.config[chapterId]?.find(v => v.id === mode) || window.Diagrams.config[chapterId]?.[0];
    if (!chapter || !view) return;
    state.activeDiagram = { chapterId, mode: view.id };
    state.diagramZoom = 1;
    document.getElementById("diagramDialogTitle").textContent = `${shortTitle(chapter)} · ${view.label}`;
    diagramDialogCanvas.innerHTML = window.Diagrams.render(chapterId, view.id);
    if (!diagramDialog.open) diagramDialog.showModal();
    document.body.style.overflow = "hidden";
    requestAnimationFrame(applyDiagramZoom);
  }

  function closeDiagram() {
    if (diagramDialog.open) diagramDialog.close();
    document.body.style.overflow = "";
  }

  function openPage(page, updateUrl = true) {
    const n = Math.max(1, Math.min(185, Number(page) || 1));
    const wasOpen = pageDialog.open;
    if (!wasOpen) state.pageZoom = 1;
    state.currentPage = n;
    pageImage.src = pageSrc(n);
    pageImage.alt = `《一小时漫画缠论实战法》原书第 ${n} 页`;
    pageNumber.value = n;
    document.getElementById("pageDialogTitle").textContent = `第 ${n} 页 · ${shortTitle(chapterForPage(n))}`;
    document.getElementById("pagePdfLink").href = `assets/book.pdf#page=${n}`;
    document.getElementById("pageReaderLink").dataset.readerPage = n;
    document.getElementById("prevPage").disabled = n === 1;
    document.getElementById("nextPage").disabled = n === 185;
    if (updateUrl) history.replaceState(null, "", `#page-${n}`);
    if (!wasOpen) pageDialog.showModal();
    document.body.style.overflow = "hidden";
    document.getElementById("pageStage").scrollTo(0, 0);
    if (pageImage.complete) requestAnimationFrame(applyPageZoom);
  }

  function closePage() {
    if (pageDialog.open) pageDialog.close();
    document.body.style.overflow = "";
    history.replaceState(null, "", `#${state.currentId}`);
  }

  function openSidebar() {
    sidebar.classList.add("open");
    menuButton.setAttribute("aria-expanded", "true");
    scrim.hidden = false;
  }
  function closeSidebar() {
    sidebar.classList.remove("open");
    menuButton.setAttribute("aria-expanded", "false");
    scrim.hidden = true;
  }

  function updateReadingProgress() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const percent = max > 0 ? Math.min(100, window.scrollY / max * 100) : 0;
    document.getElementById("readingProgress").style.width = `${percent}%`;
  }

  document.addEventListener("click", event => {
    if (event.target.closest("#readerJumpButton")) { jumpReaderPage(document.getElementById("readerPageNumber").value); return; }
    if (event.target.closest("#readerExpandOcr")) {
      const supplements = [...document.querySelectorAll(".ocr-supplement")];
      const shouldOpen = supplements.some(d => !d.open);
      supplements.forEach(d => { d.open = shouldOpen; });
      event.target.closest("#readerExpandOcr").textContent = shouldOpen ? "收起全部 OCR 补充" : "展开全部 OCR 补充";
      return;
    }
    const readerPageButton = event.target.closest("[data-reader-page]");
    if (readerPageButton) { event.preventDefault(); jumpReaderPage(readerPageButton.dataset.readerPage); return; }
    const navButton = event.target.closest("[data-nav]");
    if (navButton) { event.preventDefault(); go(navButton.dataset.nav); return; }
    const pageButton = event.target.closest("[data-page]");
    if (pageButton) { event.preventDefault(); openPage(Number(pageButton.dataset.page)); closeSearch(); closeSidebar(); return; }
    const complete = event.target.closest("[data-complete]");
    if (complete) { toggleComplete(complete.dataset.complete); return; }
    const diagram = event.target.closest("[data-diagram-mode]");
    if (diagram) {
      const chapterId = diagram.dataset.chapter;
      const mode = diagram.dataset.diagramMode;
      state.diagramModes[chapterId] = mode;
      document.querySelectorAll(`[data-chapter="${chapterId}"][data-diagram-mode]`).forEach(b => { b.classList.toggle("active", b === diagram); b.setAttribute("aria-selected", b === diagram); });
      document.getElementById("diagramContent").innerHTML = renderDiagram(chapterId, mode);
      const expand = document.querySelector(`[data-diagram-expand="${chapterId}"]`);
      if (expand) expand.dataset.mode = mode;
      return;
    }
    const expand = event.target.closest("[data-diagram-expand]");
    if (expand) { openDiagram(expand.dataset.diagramExpand, expand.dataset.mode); return; }
    const term = event.target.closest("[data-term]");
    if (term) { state.glossaryFilter = "all"; state.glossaryFocus = term.dataset.term; go("glossary"); return; }
    const filter = event.target.closest("[data-filter]");
    if (filter) { state.glossaryFilter = filter.dataset.filter; state.glossaryFocus = ""; renderGlossary(); return; }
    if (event.target.closest("[data-search-all]")) { location.hash = `search/${encodeURIComponent(searchInput.value.trim())}`; closeSearch(); closeSidebar(); return; }
    if (event.target.closest("#resetQuiz")) {
      state.quiz = {}; writeStore("quiz", {}); renderReview(); toast("答题记录已清空"); return;
    }
    if (!event.target.closest(".search-wrap")) closeSearch();
  });

  document.addEventListener("change", event => {
    if (event.target.matches("[data-quiz]")) answerQuiz(event.target);
  });

  document.addEventListener("input", event => {
    if (event.target.matches("[data-notes]")) {
      const id = event.target.dataset.notes;
      state.notes[id] = event.target.value;
      const status = document.getElementById("notesStatus");
      if (status) status.textContent = "正在保存…";
      clearTimeout(noteTimer);
      noteTimer = setTimeout(() => {
        const ok = writeStore("notes", state.notes);
        if (status) status.textContent = ok ? "已保存" : "无法写入浏览器存储";
      }, 350);
    }
  });

  searchInput.addEventListener("input", updateSearchSuggestions);
  searchInput.addEventListener("focus", updateSearchSuggestions);
  searchInput.addEventListener("keydown", event => {
    if (event.key === "Enter" && searchInput.value.trim()) { event.preventDefault(); location.hash = `search/${encodeURIComponent(searchInput.value.trim())}`; closeSearch(); closeSidebar(); }
    if (event.key === "Escape") { searchInput.value = ""; closeSearch(); searchInput.blur(); }
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Enter" && event.target.id === "readerPageNumber") { event.preventDefault(); jumpReaderPage(event.target.value); return; }
    const editing = /INPUT|TEXTAREA/.test(document.activeElement.tagName);
    if (event.key === "/" && !editing && !pageDialog.open && !diagramDialog.open) { event.preventDefault(); searchInput.focus(); if (window.innerWidth <= 820) openSidebar(); }
    if (event.key === "Escape" && sidebar.classList.contains("open")) closeSidebar();
    if (diagramDialog.open && !editing) {
      if (["+", "=", "-", "0"].includes(event.key)) event.preventDefault();
      if (event.key === "+" || event.key === "=") zoomDiagram(1.25);
      if (event.key === "-") zoomDiagram(1 / 1.25);
      if (event.key === "0") { state.diagramZoom = 1; applyDiagramZoom(); }
    }
    if (pageDialog.open && !editing) {
      if (["+", "=", "-", "0"].includes(event.key)) event.preventDefault();
      if (event.key === "+" || event.key === "=") zoomPage(1.25);
      if (event.key === "-") zoomPage(1 / 1.25);
      if (event.key === "0") { state.pageZoom = 1; applyPageZoom(); }
      if (event.key === "ArrowLeft") { event.preventDefault(); openPage(state.currentPage - 1); }
      if (event.key === "ArrowRight") { event.preventDefault(); openPage(state.currentPage + 1); }
    }
  });

  document.getElementById("menuButton").addEventListener("click", openSidebar);
  document.getElementById("sidebarClose").addEventListener("click", closeSidebar);
  scrim.addEventListener("click", closeSidebar);
  document.getElementById("closeDialog").addEventListener("click", closePage);
  document.getElementById("prevPage").addEventListener("click", () => openPage(state.currentPage - 1));
  document.getElementById("nextPage").addEventListener("click", () => openPage(state.currentPage + 1));
  pageNumber.addEventListener("change", () => openPage(pageNumber.value));
  pageDialog.addEventListener("cancel", event => { event.preventDefault(); closePage(); });
  pageDialog.addEventListener("close", () => { document.body.style.overflow = ""; });
  pageImage.addEventListener("load", () => requestAnimationFrame(applyPageZoom));
  pageImage.addEventListener("error", () => toast("图页加载失败，请确认 assets/pages 文件夹完整"));
  pageImage.addEventListener("dblclick", () => { state.pageZoom = state.pageZoom > 1 ? 1 : 1.8; applyPageZoom(); });
  document.getElementById("pageZoomOut").addEventListener("click", () => zoomPage(1 / 1.25));
  document.getElementById("pageZoomIn").addEventListener("click", () => zoomPage(1.25));
  document.getElementById("pageZoomReset").addEventListener("click", () => { state.pageZoom = 1; applyPageZoom(); });
  document.getElementById("diagramZoomOut").addEventListener("click", () => zoomDiagram(1 / 1.25));
  document.getElementById("diagramZoomIn").addEventListener("click", () => zoomDiagram(1.25));
  document.getElementById("diagramZoomReset").addEventListener("click", () => { state.diagramZoom = 1; applyDiagramZoom(); });
  document.getElementById("closeDiagramDialog").addEventListener("click", closeDiagram);
  diagramDialog.addEventListener("cancel", event => { event.preventDefault(); closeDiagram(); });
  diagramDialog.addEventListener("close", () => { document.body.style.overflow = ""; });
  document.getElementById("fontButton").addEventListener("click", () => {
    const large = document.documentElement.dataset.font !== "large";
    document.documentElement.dataset.font = large ? "large" : "normal";
    writeStore("font", large ? "large" : "normal");
    toast(large ? "已切换为大字号" : "已恢复标准字号");
  });
  document.getElementById("themeButton").addEventListener("click", () => {
    const dark = document.documentElement.dataset.theme !== "dark";
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    writeStore("theme", dark ? "dark" : "light");
    document.querySelector("#themeButton use").setAttribute("href", dark ? "#i-sun" : "#i-moon");
  });
  window.addEventListener("scroll", updateReadingProgress, { passive: true });
  window.addEventListener("resize", () => {
    if (window.innerWidth > 820) closeSidebar();
    if (pageDialog.open) applyPageZoom();
    if (diagramDialog.open) applyDiagramZoom();
  });
  window.addEventListener("hashchange", renderRoute);

  const savedTheme = readStore("theme", "light");
  document.documentElement.dataset.theme = savedTheme;
  document.querySelector("#themeButton use").setAttribute("href", savedTheme === "dark" ? "#i-sun" : "#i-moon");
  document.documentElement.dataset.font = readStore("font", "normal");
  renderRoute();
})();
