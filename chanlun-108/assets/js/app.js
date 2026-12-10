/* 缠论 108 课 · 阅读站交互 */
(function () {
  'use strict';
  const D = window.__CHAN__;
  if (!D) {
    document.getElementById('view').innerHTML = '<div style="padding:80px 40px;font-family:serif">数据加载失败，请确认 assets/js/data.js 存在。</div>';
    return;
  }

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const byId = {};
  D.articles.forEach((a) => { byId[a.id] = a; });
  const lessons = D.articles.filter((a) => a.kind === 'lesson').sort((a, b) => a.lesson - b.lesson);
  const extras = D.articles.filter((a) => a.kind !== 'lesson');
  const groupMap = {};
  D.groups.forEach((g) => { groupMap[g.id] = g; });
  const extraGroupOf = {};
  D.extraGroups.forEach((g) => { g.ids.forEach((id) => { extraGroupOf[id] = g.name; }); });

  /* ---------- 本地状态 ---------- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem('chan.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('chan.' + k, JSON.stringify(v)); } catch (e) {} }
  };
  let readSet = new Set(store.get('read', []));
  let bookmarks = new Set(store.get('marks', []));
  let openGroups = new Set(store.get('openGroups', ['g1']));
  let fontLevel = store.get('font', 0);
  const fontSteps = [1, 1.08, 1.16, 0.94];

  if (store.get('theme') === 'dark') document.documentElement.dataset.theme = 'dark';
  applyFont();

  function applyFont() {
    document.documentElement.style.setProperty('--read-scale', fontSteps[fontLevel]);
  }
  function saveRead() { store.set('read', Array.from(readSet)); }
  function saveMarks() { store.set('marks', Array.from(bookmarks)); }
  function saveOpen() { store.set('openGroups', Array.from(openGroups)); }

  /* ---------- 侧栏 ---------- */
  function buildSidebar() {
    const lg = $('#lessonGroups');
    lg.innerHTML = D.groups.map((g) => {
      const items = lessons.filter((a) => a.group === g.id);
      const isOpen = openGroups.has(g.id);
      return `<div class="group ${isOpen ? 'open' : ''}" data-g="${g.id}">
        <button class="group-head" type="button" data-toggle="${g.id}">
          <span class="g-range">${String(g.a).padStart(2, '0')}–${String(g.b).padStart(2, '0')}</span>
          <span class="g-name">${esc(g.name)}</span>
          <span class="g-chev">▶</span>
        </button>
        <div class="group-body">
          ${items.map((a) => `<a class="lesson-link" href="#/read/${a.id}" data-id="${a.id}">
            <span class="l-no">${String(a.lesson).padStart(2, '0')}</span>
            <span class="l-title">${esc(a.short)}</span>
            <span class="l-dot"></span>
          </a>`).join('')}
        </div>
      </div>`;
    }).join('');

    const eg = $('#extraGroups');
    eg.innerHTML = D.extraGroups.map((g) => {
      const items = g.ids.map((id) => byId[id]).filter(Boolean);
      const isOpen = openGroups.has(g.id);
      return `<div class="group ${isOpen ? 'open' : ''}" data-g="${g.id}">
        <button class="group-head" type="button" data-toggle="${g.id}">
          <span class="g-range">${items.length}篇</span>
          <span class="g-name">${esc(g.name)}</span>
          <span class="g-chev">▶</span>
        </button>
        <div class="group-body">
          ${items.map((a) => `<a class="lesson-link" href="#/read/${a.id}" data-id="${a.id}">
            <span class="l-no">·</span>
            <span class="l-title">${esc(a.short)}</span>
            <span class="l-dot"></span>
          </a>`).join('')}
        </div>
      </div>`;
    }).join('');

    $$('[data-toggle]', $('#nav')).forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.toggle;
        if (openGroups.has(id)) openGroups.delete(id); else openGroups.add(id);
        btn.parentElement.classList.toggle('open');
        saveOpen();
      });
    });
    refreshReadUI();
  }

  function refreshReadUI() {
    $$('.lesson-link', $('#nav')).forEach((a) => {
      a.classList.toggle('read', readSet.has(a.dataset.id));
    });
    const n = lessons.filter((a) => readSet.has(a.id)).length;
    const p = $('#lessonProgress');
    if (p) p.textContent = n + ' / 108';
    refreshMarks();
  }
  function refreshMarks() {
    const el = $('#markCount');
    if (el) el.textContent = bookmarks.size ? bookmarks.size + ' 篇' : '';
  }
  function groupNameOf(a) {
    if (a.kind === 'lesson') return groupMap[a.group] ? groupMap[a.group].name : '108课';
    return extraGroupOf[a.id] || '专题';
  }

  function setActiveNav(id) {
    $$('.lesson-link', $('#nav')).forEach((a) => a.classList.toggle('active', a.dataset.id === id));
    const el = id && $(`.lesson-link[data-id="${id}"]`, $('#nav'));
    if (el) {
      const group = el.closest('.group');
      if (group && !group.classList.contains('open')) {
        group.classList.add('open');
        openGroups.add(group.dataset.g);
        saveOpen();
      }
      setTimeout(() => el.scrollIntoView({ block: 'nearest' }), 60);
    }
  }

  /* ---------- 通用组件 ---------- */
  function go(hash) { location.hash = hash; }
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.classList.remove('show'), 1800);
  }
  function fmtChars(n) { return n >= 10000 ? (n / 10000).toFixed(1) + ' 万字' : n + ' 字'; }
  function readMin(a) { return Math.max(1, Math.round(a.chars / 400)); }
  function typeLabel(a) {
    if (a.kind === 'lesson') return '第 ' + a.lesson + ' 课';
    if (a.kind === 'commentary') return '缠论解盘';
    if (a.kind === 'stock') return '缠论选股';
    if (a.kind === 'lunyu') return '论语详解';
    return '专题';
  }
  function lessonNo(n) { return '第 ' + String(n).padStart(2, '0') + ' 课'; }
  function setCrumb(parts) {
    $('#crumb').innerHTML = parts.map((p, i) => {
      const cls = i === 0 ? 'c0' : '';
      return (i ? '<span class="sep">/</span>' : '') + `<span class="${cls} ${i === parts.length - 1 ? 'here' : ''}">${esc(p)}</span>`;
    }).join('');
  }
  function setNavButtons(prev, next) {
    $('#prevBtn').disabled = !prev;
    $('#nextBtn').disabled = !next;
    $('#prevBtn').onclick = prev ? () => go('#/read/' + prev) : null;
    $('#nextBtn').onclick = next ? () => go('#/read/' + next) : null;
  }
  function top() { window.scrollTo({ top: 0, behavior: 'instant' in document.documentElement.style ? 'instant' : 'auto' }); }

  /* ---------- 导览 ---------- */
  function renderGuide() {
    const m = D.meta;
    const last = store.get('last', '');
    const lastA = byId[last];
    const readCount = lessons.filter((a) => readSet.has(a.id)).length;
    const ctaContinue = lastA ? `<a class="btn ghost" href="#/read/${lastA.id}">继续上次 · ${esc(lastA.lesson ? lessonNo(lastA.lesson) : lastA.short)}</a>` : '';

    const html = `<div class="guide">
      <section class="hero">
        <div class="kicker">Study Guide · 学习导览</div>
        <h1><small>缠中说禅</small>教你炒股票 · 108课</h1>
        <p class="hero-lead">把 885 页原文、108 课正文与 49 篇专题，重新编成一张可导航的学习地图：先建立市场观，再学会看结构，最后落到买卖点与心法。左侧目录随时展开，页面之间互相跳转。</p>
        <div class="hero-vertical">观照走势 · 如实知见</div>
        <div class="stats">
          <div class="stat"><b>108</b><span>课正文</span></div>
          <div class="stat"><b>49</b><span>篇专题</span></div>
          <div class="stat"><b>${m.figs}</b><span>幅图表</span></div>
          <div class="stat"><b>38.7</b><span>万字</span></div>
          <div class="stat"><b>885</b><span>页原稿</span></div>
        </div>
        <div class="hero-cta">
          <a class="btn primary" href="#/read/L001">从第一课开始 <span class="arw">→</span></a>
          ${ctaContinue}
          <button class="btn ghost" type="button" data-search-open>搜索一个概念 <span class="arw">⌕</span></button>
        </div>
        ${readCount ? `<p style="margin-top:18px;font-size:11px;color:var(--muted);letter-spacing:.06em">已读 ${readCount} / 108 课</p>` : ''}
      </section>

      <div class="guide-nav">
        <button type="button" data-scroll="path">① 学习路线</button>
        <button type="button" data-scroll="map">② 108课地图</button>
        <button type="button" data-scroll="concepts">③ 概念速查</button>
        <button type="button" data-scroll="extras">④ 专题与实盘</button>
        <button type="button" data-scroll="howto">⑤ 阅读建议</button>
      </div>

      <section class="sec" id="path">
        <div class="sec-head"><span class="sec-no">01</span><h2>学习路线</h2><p>不必按页硬啃。先走完一条主线，再回到细节里补课。</p></div>
        <div class="path">
          ${D.path.map((p) => `<a class="step" href="#/read/${p.goto}">
            <span class="step-no">STEP ${p.step}</span>
            <h3>${esc(p.name)}</h3>
            <span class="rng">${esc(p.range)} 课</span>
            <p>${esc(p.desc)}</p>
          </a>`).join('')}
        </div>
      </section>

      <section class="sec" id="map">
        <div class="sec-head"><span class="sec-no">02</span><h2>108课地图</h2><p>十一组课程，每组一个主题。点进组页可以看本组导读与完整目录。</p></div>
        <div class="map-grid">
          ${D.groups.map((g) => {
            const items = lessons.filter((a) => a.group === g.id);
            const done = items.filter((a) => readSet.has(a.id)).length;
            return `<article class="gcard">
              <div class="gcard-top"><span class="gcard-range">${String(g.a).padStart(2, '0')}–${String(g.b).padStart(2, '0')}</span><span class="gcard-tag">${esc(g.tag)}</span></div>
              <h3>${esc(g.name)}</h3>
              <p>${esc(g.intro)}</p>
              <ul class="gcard-points">${g.points.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
              <div class="gcard-foot">
                <span>${done ? '已读 ' + done + ' / ' + items.length : items.length + ' 课'}</span>
                <a class="read" href="#/group/${g.id}">进入本组 →</a>
              </div>
            </article>`;
          }).join('')}
        </div>
      </section>

      <section class="sec" id="concepts">
        <div class="sec-head"><span class="sec-no">03</span><h2>核心概念速查</h2><p>先记住这些词的最小定义，再点课号回到原文。概念之间是递归关系，不必一次学完。</p></div>
        <div class="concept-grid">
          ${D.concepts.map((c) => `<div class="concept">
            <div class="concept-top"><h3>${esc(c.name)}</h3><span class="sub">${esc(c.sub)}</span></div>
            <p>${esc(c.desc)}</p>
            <div class="chips">${c.links.map((n) => `<a class="chip" href="#/read/L${String(n).padStart(3, '0')}">第${n}课</a>`).join('')}</div>
          </div>`).join('')}
        </div>
      </section>

      <section class="sec" id="extras">
        <div class="sec-head"><span class="sec-no">04</span><h2>专题与实盘</h2><p>正文之外的延伸：转折专题、真实盘面解盘、选股方法与《论语》系列。</p></div>
        <div class="extra-grid">
          ${D.extraGroups.map((g) => {
            const items = g.ids.map((id) => byId[id]).filter(Boolean);
            return `<div class="ecard">
              <div class="ecard-head"><h3>${esc(g.name)}</h3><span class="num">${items.length} 篇</span></div>
              <p>${esc(g.desc)}</p>
              <div class="links">${items.slice(0, 4).map((a) => `<a href="#/read/${a.id}">${esc(a.short)}</a>`).join('')}${items.length > 4 ? `<a href="#/group/${g.id}">全部 →</a>` : ''}</div>
            </div>`;
          }).join('')}
        </div>
      </section>

      <section class="sec" id="howto">
        <div class="sec-head"><span class="sec-no">05</span><h2>阅读建议</h2><p>把“看过”变成“会用”，只有一条路：对照图，复述结构。</p></div>
        <div class="notes">
          <div class="note">
            <h3>三遍读法</h3>
            <ol>
              <li>第一遍只读标题、图和结论，建立目录感。</li>
              <li>第二遍逐段读，遇到“图 x”先放大对照，再回读文字。</li>
              <li>第三遍合上原文，用自己的话复述中枢、背驰与买卖点。</li>
            </ol>
          </div>
          <div class="note">
            <h3>使用技巧</h3>
            <ol>
              <li>左侧目录可折叠；当前课会自动展开并高亮。</li>
              <li>按 <kbd>/</kbd> 或 <kbd>⌘K</kbd> 搜索任意原文关键词。</li>
              <li>点图可全屏查看；<kbd>←</kbd> <kbd>→</kbd> 切换上一篇 / 下一篇。</li>
              <li>“标记已读”会记录在本地，进度只保存在你的浏览器里。</li>
            </ol>
          </div>
        </div>
        <div class="version-box">
          <div class="vrow"><span class="vtag">v1.0</span><span><b>2026-12-10 · 初版</b>　整理 PDF 全文 108 课与 49 篇专题，重建目录、图表与阅读界面。</span></div>
          <div class="vrow" style="margin-top:6px"><span class="vtag">来源</span><span>《瀛时陪你缠中说禅》知乎文章合集 PDF（885 页）。原文著作权归缠中说禅与瀛时所有。</span></div>
          <div class="vrow" style="margin-top:6px"><span class="vtag">声明</span><span>本站仅作个人学习与检索之用，不构成任何投资建议。市场有风险，决策需独立。</span></div>
        </div>
      </section>
    </div>`;

    $('#view').innerHTML = html;
    setCrumb(['学习导览']);
    setNavButtons(null, null);
    document.title = '缠中说禅 · 教你炒股票 108课 | 学习导览';
    $$('[data-scroll]').forEach((b) => b.addEventListener('click', () => {
      const el = document.getElementById(b.dataset.scroll);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }));
    $$('[data-search-open]').forEach((b) => b.addEventListener('click', openSearch));
    $('#nav .nav-guide').classList.add('active');
    $$('.nav-sub').forEach((x) => x.classList.remove('active'));
    setActiveNav('');
  }

  /* ---------- 组页 ---------- */
  function renderGroup(gid) {
    const g = groupMap[gid] || D.extraGroups.find((x) => x.id === gid);
    if (!g) { renderGuide(); return; }
    const isLesson = !!g.a;
    const items = isLesson ? lessons.filter((a) => a.group === gid) : g.ids.map((id) => byId[id]).filter(Boolean);
    const title = g.name;
    const range = isLesson ? String(g.a).padStart(2, '0') + '–' + String(g.b).padStart(2, '0') : items.length + ' 篇';
    const desc = isLesson ? g.intro : g.desc;
    const idx = isLesson ? D.groups.findIndex((x) => x.id === gid) : D.extraGroups.findIndex((x) => x.id === gid);
    const prevG = isLesson ? D.groups[idx - 1] : D.extraGroups[idx - 1];
    const nextG = isLesson ? D.groups[idx + 1] : D.extraGroups[idx + 1];
    const done = items.filter((a) => readSet.has(a.id)).length;

    $('#view').innerHTML = `<div class="group-page">
      <div class="kicker">${isLesson ? 'Part ' + String(idx + 1).padStart(2, '0') + ' · 课程分组' : 'Special · 专题分组'}</div>
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px">
        <span class="gcard-range">${range}</span>
        <span class="gcard-tag">${isLesson ? esc(g.tag) : '专题'}</span>
      </div>
      <h1>${esc(title)}</h1>
      <p class="g-lead">${esc(desc)}</p>
      ${isLesson ? `<div class="g-points">${g.points.map((x) => `<span>${esc(x)}</span>`).join('')}</div>` : ''}
      <div class="list-head"><span>${isLesson ? '本组课程' : '本组文章'}</span><span>${done ? '已读 ' + done + ' / ' + items.length : items.length + ' 篇'}</span></div>
      <ol class="lesson-list">
        ${items.map((a) => `<li class="lesson-row"><a href="#/read/${a.id}">
          <span class="lr-no">${a.lesson ? String(a.lesson).padStart(2, '0') : '·'}</span>
          <span class="lr-title">${esc(a.title)}${readSet.has(a.id) ? '<span class="read-tag">已读</span>' : ''}</span>
          <span class="lr-meta">${a.date ? esc(a.date) : '专题'} · ${a.figs} 图</span>
        </a></li>`).join('')}
      </ol>
      <div class="group-foot">
        ${prevG ? `<a class="btn ghost" href="#/group/${prevG.id}">← ${esc(prevG.name)}</a>` : '<span></span>'}
        ${nextG ? `<a class="btn ghost" href="#/group/${nextG.id}">${esc(nextG.name)} →</a>` : '<span></span>'}
      </div>
    </div>`;

    setCrumb([isLesson ? '108课' : '专题', title]);
    setNavButtons(null, null);
    document.title = title + ' | 缠论 108课';
    $('#nav .nav-guide').classList.remove('active');
    $$('.nav-sub').forEach((x) => x.classList.remove('active'));
    setActiveNav('');
    window.scrollTo(0, 0);
  }

  /* ---------- 收藏 ---------- */
  function renderMarks() {
    const items = Array.from(bookmarks).map((id) => byId[id]).filter(Boolean);
    $('#view').innerHTML = `<div class="group-page">
      <div class="kicker">My Library · 本机收藏</div>
      <h1>我的收藏</h1>
      <p class="g-lead">收藏保存在当前浏览器，不会上传。用文章页的「☆ 收藏」按钮添加，方便回头补课。</p>
      <div class="list-head" style="margin-top:30px"><span>已收藏</span><span>${items.length} 篇</span></div>
      ${items.length ? `<ol class="lesson-list">${items.map((a) => `<li class="lesson-row"><a href="#/read/${a.id}">
          <span class="lr-no">${a.lesson ? String(a.lesson).padStart(2, '0') : '·'}</span>
          <span class="lr-title">${esc(a.title)}</span>
          <span class="lr-meta">${esc(groupNameOf(a))}</span>
        </a></li>`).join('')}</ol>` : `<div class="search-empty" style="padding:56px 20px">还没有收藏。进入任意文章，点「☆ 收藏」即可。</div>`}
      <div class="group-foot"><a class="btn ghost" href="#/guide">← 返回学习导览</a><a class="btn ghost" href="#/read/L001">去读第一课 →</a></div>
    </div>`;
    setCrumb(['我的收藏']);
    setNavButtons(null, null);
    document.title = '我的收藏 | 缠论 108课';
    $('#nav .nav-guide').classList.remove('active');
    $$('.nav-sub').forEach((x) => x.classList.add('active'));
    setActiveNav('');
    window.scrollTo(0, 0);
  }

  /* ---------- 文章 ---------- */
  function renderArticle(id) {
    const a = byId[id];
    if (!a) { renderGuide(); return; }
    store.set('last', id);
    const g = groupMap[a.group] || D.extraGroups.find((x) => x.id === a.group);
    const groupName = g ? g.name : '专题';
    const groupHref = '#/group/' + a.group;
    const isLesson = a.kind === 'lesson';
    let pCount = 0;
    const body = a.blocks.map((b) => {
      if (b[0] === 'p') {
        pCount++;
        return `<p class="${pCount === 1 ? 'lead' : ''}">${esc(b[1])}</p>`;
      }
      if (b[0] === 'h') return `<h2>${esc(b[1])}</h2>`;
      if (b[0] === 'f') {
        const cap = b[4] || '';
        const alt = cap || (a.title + ' 配图');
        return `<figure><img src="assets/fig/${esc(b[1])}" width="${b[2]}" height="${b[3]}" loading="lazy" decoding="async" alt="${esc(alt)}" data-cap="${esc(cap)}"><figcaption>${esc(cap)}</figcaption></figure>`;
      }
      return '';
    }).join('');

    const same = lessons.filter((x) => x.group === a.group && x.id !== a.id);
    const sameHtml = isLesson && same.length ? `<h4>本组其他课程</h4><div class="same-group">
      ${same.map((x) => `<a href="#/read/${x.id}"><span class="n">${String(x.lesson).padStart(2, '0')}</span>${esc(x.short)}</a>`).join('')}
    </div>` : '';

    const pnHtml = `<div class="pn">
      ${a.prev ? `<a href="#/read/${a.prev}"><span class="lab">← 上一篇</span><span class="tt">${esc(byId[a.prev].short)}</span></a>` : '<a class="disabled"><span class="lab">← 上一篇</span><span class="tt">已是第一篇</span></a>'}
      ${a.next ? `<a class="next" href="#/read/${a.next}"><span class="lab">下一篇 →</span><span class="tt">${esc(byId[a.next].short)}</span></a>` : '<a class="next disabled"><span class="lab">下一篇 →</span><span class="tt">已是最后一篇</span></a>'}
    </div>`;

    $('#view').innerHTML = `<article class="article" data-article="${a.id}">
      <header class="article-head">
        <div class="art-kicker">
          <span class="badge">${typeLabel(a)}</span>
          <a class="g-link" href="${groupHref}">${esc(groupName)}</a>
          ${a.date ? `<span>${esc(a.date)}</span>` : ''}
          <span>约 ${readMin(a)} 分钟</span>
          <span>${a.figs ? a.figs + ' 幅图' : '无配图'}</span>
        </div>
        <h1>${esc(a.title)}</h1>
        <div class="art-sub">
          <span>${fmtChars(a.chars)}</span>
          <span class="dot"></span>
          <span>PDF 第 ${a.page} 页起</span>
          <span class="dot"></span>
          <span>${isLesson ? '缠中说禅原文 · 瀛时整理' : '瀛时陪你缠中说禅'}</span>
        </div>
        <div class="art-actions">
          <button type="button" data-mark="${a.id}" class="${readSet.has(a.id) ? 'on' : ''}">${readSet.has(a.id) ? '✓ 已读' : '标记已读'}</button>
          <button type="button" data-bookmark="${a.id}" class="${bookmarks.has(a.id) ? 'on' : ''}">${bookmarks.has(a.id) ? '★ 已收藏' : '☆ 收藏'}</button>
          <button type="button" data-print>打印 / 存为 PDF</button>
        </div>
      </header>
      <div class="article-body">${body}</div>
      <footer class="art-end">
        ${sameHtml}
        ${pnHtml}
      </footer>
    </article>`;

    setCrumb([isLesson ? '108课' : '专题', groupName, (isLesson ? lessonNo(a.lesson) + ' · ' : '') + a.title]);
    setNavButtons(a.prev, a.next);
    document.title = (isLesson ? lessonNo(a.lesson) + ' ' : '') + a.title + ' | 缠论 108课';
    $('#nav .nav-guide').classList.remove('active');
    $$('.nav-sub').forEach((x) => x.classList.remove('active'));
    setActiveNav(a.id);
    window.scrollTo(0, 0);
    bindArticle(a);
    updateReadProgress();
  }

  function bindArticle(a) {
    const markBtn = $('[data-mark]');
    if (markBtn) markBtn.addEventListener('click', () => {
      toggleRead(a.id);
      markBtn.classList.toggle('on', readSet.has(a.id));
      markBtn.textContent = readSet.has(a.id) ? '✓ 已读' : '标记已读';
      toast(readSet.has(a.id) ? '已标记为已读' : '已取消已读');
    });
    const mark = $('[data-bookmark]');
    if (mark) mark.addEventListener('click', () => {
      if (bookmarks.has(a.id)) { bookmarks.delete(a.id); toast('已取消收藏'); }
      else { bookmarks.add(a.id); toast('已收藏，记录保存在本机'); }
      saveMarks();
      refreshMarks();
      mark.classList.toggle('on', bookmarks.has(a.id));
      mark.textContent = bookmarks.has(a.id) ? '★ 已收藏' : '☆ 收藏';
    });
    const pr = $('[data-print]');
    if (pr) pr.addEventListener('click', () => window.print());
    $$('figure img', $('.article-body')).forEach((img) => {
      img.addEventListener('click', () => openLightbox(img.src, img.dataset.cap || img.alt));
    });
  }

  function toggleRead(id) {
    if (readSet.has(id)) readSet.delete(id); else readSet.add(id);
    saveRead();
    refreshReadUI();
  }

  /* ---------- 阅读进度 ---------- */
  let autoMarked = {};
  function updateReadProgress() {
    const h = document.documentElement.scrollHeight - window.innerHeight;
    const p = h > 0 ? (window.scrollY / h) * 100 : 0;
    $('#readProgress').style.width = Math.min(100, Math.max(0, p)) + '%';
    const art = document.querySelector('.article');
    if (art && p > 82 && !autoMarked[art.dataset.article]) {
      autoMarked[art.dataset.article] = true;
      if (!readSet.has(art.dataset.article)) {
        readSet.add(art.dataset.article);
        saveRead();
        refreshReadUI();
        const btn = $('[data-mark]');
        if (btn) { btn.classList.add('on'); btn.textContent = '✓ 已读'; }
      }
    }
  }
  window.addEventListener('scroll', updateReadProgress, { passive: true });
  window.addEventListener('resize', updateReadProgress);

  /* ---------- 搜索 ---------- */
  let searchIndex = null;
  function ensureIndex() {
    if (searchIndex) return searchIndex;
    searchIndex = D.articles.map((a) => {
      const text = a.blocks.filter((b) => b[0] === 'p').map((b) => b[1]).join('\n');
      return { a, text, low: (a.title + '\n' + text).toLowerCase() };
    });
    return searchIndex;
  }
  let searchActive = -1;
  function openSearch() {
    $('#searchModal').classList.add('open');
    $('#searchModal').setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    const inp = $('#searchInput');
    inp.value = '';
    $('#searchResults').innerHTML = '';
    $('#searchHint').style.display = '';
    setTimeout(() => inp.focus(), 30);
  }
  function closeSearch() {
    $('#searchModal').classList.remove('open');
    $('#searchModal').setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }
  function snip(text, q) {
    const i = text.toLowerCase().indexOf(q.toLowerCase());
    if (i < 0) return esc(text.slice(0, 90)) + (text.length > 90 ? '…' : '');
    const s = Math.max(0, i - 34), e = Math.min(text.length, i + q.length + 60);
    return (s ? '…' : '') + esc(text.slice(s, i)) + '<mark>' + esc(text.slice(i, i + q.length)) + '</mark>' + esc(text.slice(i + q.length, e)) + (e < text.length ? '…' : '');
  }
  function runSearch(q) {
    const box = $('#searchResults');
    const hint = $('#searchHint');
    q = q.trim();
    if (!q) { box.innerHTML = ''; hint.style.display = ''; return; }
    hint.style.display = 'none';
    const idx = ensureIndex();
    const ql = q.toLowerCase();
    const res = [];
    for (const it of idx) {
      const a = it.a;
      let score = 0;
      const ti = a.title.toLowerCase().indexOf(ql);
      const si = a.short.toLowerCase().indexOf(ql);
      if (ti >= 0) score += 120;
      if (si >= 0) score += 70;
      const occ = it.text.toLowerCase().split(ql).length - 1;
      if (occ) score += Math.min(occ, 12) * 6 + 10;
      if (score) res.push({ a, score, occ, text: it.text });
    }
    res.sort((x, y) => y.score - x.score);
    if (!res.length) {
      box.innerHTML = '<div class="search-empty">没有找到「' + esc(q) + '」，换个词试试。</div>';
      searchActive = -1;
      return;
    }
    box.innerHTML = res.slice(0, 24).map((r, i) => {
      const label = r.a.kind === 'lesson' ? '第' + r.a.lesson + '课' : (r.a.kind === 'commentary' ? '解盘' : r.a.kind === 'lunyu' ? '论语' : r.a.kind === 'stock' ? '选股' : '专题');
      return `<a class="sr ${i === 0 ? 'active' : ''}" href="#/read/${r.a.id}" data-id="${r.a.id}">
        <div class="sr-top"><span class="sr-type">${esc(label)}</span><span>${esc(r.a.kind === 'lesson' ? (groupMap[r.a.group] ? groupMap[r.a.group].name : '') : (extraGroupOf[r.a.id] || '专题'))}</span>${r.occ ? `<span>· ${r.occ} 处</span>` : ''}</div>
        <div class="sr-title">${esc(r.a.title)}</div>
        <div class="sr-snip">${snip(r.text, q)}</div>
      </a>`;
    }).join('');
    searchActive = 0;
    $$('.sr', box).forEach((el) => el.addEventListener('click', () => { closeSearch(); }));
    box.scrollTop = 0;
  }
  function moveSearch(dir) {
    const els = $$('.sr', $('#searchResults'));
    if (!els.length) return;
    searchActive = (searchActive + dir + els.length) % els.length;
    els.forEach((e, i) => e.classList.toggle('active', i === searchActive));
    els[searchActive].scrollIntoView({ block: 'nearest' });
  }

  /* ---------- 灯箱 ---------- */
  function openLightbox(src, cap) {
    $('#lightboxImg').src = src;
    $('#lightboxImg').alt = cap || '';
    $('#lightboxCap').textContent = cap || '';
    $('#lightbox').classList.add('open');
    $('#lightbox').setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }
  function closeLightbox() {
    $('#lightbox').classList.remove('open');
    $('#lightbox').setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }

  /* ---------- 主题 ---------- */
  function toggleTheme() {
    const dark = document.documentElement.dataset.theme === 'dark';
    document.documentElement.dataset.theme = dark ? 'light' : 'dark';
    store.set('theme', dark ? 'light' : 'dark');
    syncThemeLabels();
  }
  function syncThemeLabels() {
    const dark = document.documentElement.dataset.theme === 'dark';
    $('#themeBtn').textContent = dark ? '日' : '夜';
    $('#themeBtnSide').textContent = dark ? '日间模式' : '夜读模式';
  }

  /* ---------- 路由 ---------- */
  function route() {
    const h = location.hash || '#/guide';
    document.body.classList.remove('drawer-open');
    if (h.startsWith('#/read/')) {
      renderArticle(h.slice(7));
    } else if (h.startsWith('#/group/')) {
      renderGroup(h.slice(8));
    } else if (h === '#/marks') {
      renderMarks();
    } else {
      renderGuide();
    }
    updateReadProgress();
  }
  window.addEventListener('hashchange', route);

  /* ---------- 事件绑定 ---------- */
  buildSidebar();
  syncThemeLabels();

  $('#searchTrigger').addEventListener('click', openSearch);
  $('#searchClose').addEventListener('click', closeSearch);
  $('#searchModal').addEventListener('click', (e) => { if (e.target === $('#searchModal')) closeSearch(); });
  $('#searchInput').addEventListener('input', (e) => runSearch(e.target.value));
  $('#searchInput').addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeSearch(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); moveSearch(1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); moveSearch(-1); }
    else if (e.key === 'Enter') {
      const el = $$('.sr', $('#searchResults'))[searchActive];
      if (el) location.hash = el.getAttribute('href');
      closeSearch();
    }
  });

  $('#themeBtn').addEventListener('click', toggleTheme);
  $('#themeBtnSide').addEventListener('click', toggleTheme);
  $('#fontBtn').addEventListener('click', () => {
    fontLevel = (fontLevel + 1) % fontSteps.length;
    store.set('font', fontLevel);
    applyFont();
    toast('正文字号 ' + Math.round(fontSteps[fontLevel] * 100) + '%');
  });
  $('#menuBtn').addEventListener('click', () => document.body.classList.toggle('drawer-open'));
  $('#drawerMask').addEventListener('click', () => document.body.classList.remove('drawer-open'));
  $('#resetBtn').addEventListener('click', () => {
    if (!confirm('清除本机的已读记录与收藏？')) return;
    readSet = new Set(); bookmarks = new Set();
    saveRead(); saveMarks();
    refreshReadUI();
    route();
    toast('已清除阅读记录');
  });

  $('#lightboxClose').addEventListener('click', closeLightbox);
  $('#lightbox').addEventListener('click', (e) => { if (e.target === $('#lightbox')) closeLightbox(); });
  window.addEventListener('beforeprint', () => {
    $$('.article-body img').forEach((img) => { img.loading = 'eager'; });
  });

  document.addEventListener('keydown', (e) => {
    const typing = /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if (e.key === 'Escape') {
      if ($('#lightbox').classList.contains('open')) closeLightbox();
      else if ($('#searchModal').classList.contains('open')) closeSearch();
    }
    if (typing) return;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); openSearch(); }
    else if (e.key === '/') { e.preventDefault(); openSearch(); }
    else if (e.key === 'ArrowLeft' && !$('#prevBtn').disabled) { $('#prevBtn').click(); }
    else if (e.key === 'ArrowRight' && !$('#nextBtn').disabled) { $('#nextBtn').click(); }
  });

  route();
})();
