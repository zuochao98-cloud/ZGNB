(() => {
  "use strict";

  function sectionInfo(page, data, chapterForPage, shortTitle) {
    if (page === 1) return { title: "原书封面", chapter: null };
    if (page === 2) return { title: "版权信息与内容提要", chapter: null };
    if (page === 3) return { title: "前言", chapter: null };
    if (page === 184) return { title: "结束语", chapter: null };
    if (page === 185) return { title: "原书目录", chapter: null };
    const chapter = chapterForPage(page);
    return { title: `第 ${data.chapters.indexOf(chapter) + 1} 章 · ${shortTitle(chapter)}`, chapter };
  }

  function render({ data, pages, esc, pageSrc, chapterForPage, shortTitle }) {
    const jumpItems = [
      { page: 1, label: "封面与前置内容", index: "00" },
      ...data.chapters.map((c, i) => ({ page: i === 0 ? 4 : c.startPage, label: shortTitle(c), index: String(i + 1).padStart(2, "0") })),
      { page: 184, label: "结束语", index: "12" },
      { page: 185, label: "原书目录", index: "13" }
    ];
    const pageArticles = pages.map(record => {
      const page = record.page;
      const text = (record.text || "").trim();
      const ocr = (record.ocr || "").trim();
      const info = sectionInfo(page, data, chapterForPage, shortTitle);
      const primary = text || ocr;
      const primaryLabel = text ? "PDF 文字层 · 原序保留" : "本页文字主要来自图片 · OCR 识别";
      return `<article class="facsimile-page" id="original-page-${page}" data-reader-anchor="${page}">
        <header class="facsimile-header">
          <div><span class="facsimile-number">PDF PAGE ${String(page).padStart(3, "0")}</span><h2>第 ${page} 页 <small>${esc(info.title)}</small></h2></div>
          <div class="facsimile-actions"><button class="button button-quiet" data-page="${page}"><svg><use href="#i-expand"/></svg>放大原页</button>${info.chapter ? `<button class="button button-quiet" data-nav="${info.chapter.id}">本章学习导读</button>` : ""}</div>
        </header>
        <div class="facsimile-body">
          <button class="facsimile-image" data-page="${page}" aria-label="放大原书第 ${page} 页高清图"><img src="${pageSrc(page)}" width="1530" height="1980" loading="lazy" decoding="async" alt="原书第 ${page} 页完整图页，包含本页所有漫画、图表与文字"></button>
          <section class="facsimile-text" aria-label="第 ${page} 页文字内容">
            <div class="text-layer-heading"><strong>${primaryLabel}</strong><span>${primary.length} 字符</span></div>
            <div class="page-text-content">${primary ? esc(primary) : "本页未识别到独立文字，请阅读左侧完整原页图像。"}</div>
            ${text && ocr ? `<details class="ocr-supplement"><summary>展开本页图中文字 OCR 补充 <span>${ocr.length} 字符</span></summary><div class="page-text-content">${esc(ocr)}</div></details>` : ""}
            <p class="text-proof-note">文字层便于选择、复制和搜索；本页内容以完整原页图像为核对依据。</p>
          </section>
        </div>
      </article>`;
    }).join("");

    return `<div class="page reader-page">
      <header class="reader-hero"><span class="eyebrow">COMPLETE FACSIMILE · 185 / 185</span><h1>完整逐页原文</h1><p class="lead">从封面到目录，185 页逐页保留。每页包含完整高清图页、PDF 原始文字层，以及漫画与截图中文字的 OCR 补充；不再用章节摘要替代原文。</p>
        <div class="reader-coverage"><span>封面 1 页</span><span>前置内容 2 页</span><span>正文 180 页</span><span>结束语与目录 2 页</span><strong>共 185 页</strong></div>
        <aside class="notice"><span class="notice-mark">i</span><div><strong>图像保真，文字可检索</strong><p>PDF 文字层保持原始提取顺序；OCR 用于补充图片中的文字，可能存在识别误差。所有漫画、K 线图、截图和版面文字均保存在原页高清图中，原始 PDF 也一并保留。</p></div></aside>
      </header>
      <div class="reader-toolbar" aria-label="逐页阅读工具">
        <strong>完整度：185 / 185 页</strong>
        <label for="readerPageNumber">跳转至 PDF 第</label><input id="readerPageNumber" type="number" min="1" max="185" value="1"><span>页</span>
        <button class="button button-primary" id="readerJumpButton">跳转</button>
        <button class="button button-quiet" id="readerExpandOcr">展开全部 OCR 补充</button>
      </div>
      <div class="reader-layout">
        <aside class="reader-index" aria-label="原文章节页码索引"><span class="nav-label">逐页定位</span>${jumpItems.map(item => `<button data-reader-page="${item.page}"><span>${item.index}</span><strong>${esc(item.label)}</strong><small>P.${item.page}</small></button>`).join("")}</aside>
        <div class="facsimile-list">${pageArticles}</div>
      </div>
    </div>`;
  }

  window.FullReader = { render };
})();
