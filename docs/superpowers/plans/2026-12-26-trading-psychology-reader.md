# 《交易心理分析》交互阅读器 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 将用户提供的《交易心理分析》电子书制作成包含全文、同步学习导览和三种可切换视觉风格的离线单文件 HTML 阅读器。

**Architecture:** 用 Python 在构建阶段解析 PalmDB/MOBI 正文，清洗 HTML、识别章节并生成结构化 JSON；学习导览由 Agent 阅读对应章节后编写。构建脚本把正文、导览、CSS 和原生 JavaScript 注入单一 HTML，最终文件不需要服务器或外部依赖。

**Tech Stack:** Python 3 标准库、BeautifulSoup/lxml、HTML5、CSS 自定义属性、原生 JavaScript、localStorage、Playwright 或浏览器自动化验收。

---

## 文件结构

- 创建：`/tmp/trading-psychology-reader/extract_ebook.py` — 只负责 PalmDB 记录读取、PalmDOC 解压和 HTML 提取。
- 创建：`/tmp/trading-psychology-reader/build_reader.py` — 只负责章节清洗、内容校验、导览数据合并和最终 HTML 生成。
- 创建：`/tmp/trading-psychology-reader/reader_template.html` — 阅读器结构、三种主题、交互逻辑。
- 创建：`/tmp/trading-psychology-reader/guides.json` — 每章学习整理，键为稳定章节 ID。
- 创建：`/tmp/trading-psychology-reader/test_reader.py` — 内容、结构和持久化逻辑的自动检查。
- 创建：`/workspace/trading-psychology-reader/交易心理分析_交互阅读器_v1.0.html` — 唯一用户交付物。

### Task 1：提取并校验电子书正文

**Files:**
- Create: `/tmp/trading-psychology-reader/extract_ebook.py`
- Test: `/tmp/trading-psychology-reader/test_reader.py`

- [ ] **Step 1：写真实电子书提取测试**

```python
from pathlib import Path
from extract_ebook import extract_mobi_html

BOOK = Path('/workspace/.uploads/784fc479-7ce2-41eb-abc1-8dbae173a3d0_交易心理分析 ([美]马克·道格拉斯).mobi')

def test_extracts_complete_utf8_html():
    html = extract_mobi_html(BOOK)
    assert '<' in html and '>' in html
    assert '交易心理分析' in html
    assert '马克' in html
    assert len(html) > 50000
    assert '\ufffd' not in html
```

- [ ] **Step 2：运行测试并确认当前失败**

Run: `cd /tmp/trading-psychology-reader && python -m pytest test_reader.py::test_extracts_complete_utf8_html -v`  
Expected: FAIL，提示无法导入 `extract_ebook`。

- [ ] **Step 3：实现 PalmDB 与 PalmDOC 提取**

实现以下确定接口，不引入第三方 MOBI 依赖：

```python
import struct
from pathlib import Path


def pdb_records(data: bytes) -> list[bytes]:
    count = struct.unpack_from('>H', data, 76)[0]
    offsets = [struct.unpack_from('>I', data, 78 + i * 8)[0] for i in range(count)]
    offsets.append(len(data))
    return [data[offsets[i]:offsets[i + 1]] for i in range(count)]


def palmdoc_decompress(data: bytes) -> bytes:
    out = bytearray()
    i = 0
    while i < len(data):
        c = data[i]
        i += 1
        if c <= 8:
            if c == 0:
                out.append(0)
            else:
                out.extend(data[i:i + c])
                i += c
        elif c <= 0x7f:
            out.append(c)
        elif c <= 0xbf:
            pair = (c << 8) | data[i]
            i += 1
            distance = (pair >> 3) & 0x7ff
            length = (pair & 7) + 3
            for _ in range(length):
                out.append(out[-distance])
        else:
            out.extend((0x20, c ^ 0x80))
    return bytes(out)


def extract_mobi_html(path: Path) -> str:
    records = pdb_records(path.read_bytes())
    header = records[0]
    compression = struct.unpack_from('>H', header, 0)[0]
    text_length = struct.unpack_from('>I', header, 4)[0]
    text_records = struct.unpack_from('>H', header, 8)[0]
    if header[16:20] != b'MOBI':
        raise ValueError('不是有效的 MOBI 文件')
    if compression not in (1, 2):
        raise ValueError(f'不支持的压缩格式: {compression}')
    chunks = []
    for record in records[1:1 + text_records]:
        chunks.append(record if compression == 1 else palmdoc_decompress(record))
    return b''.join(chunks)[:text_length].decode('utf-8')
```

- [ ] **Step 4：运行提取测试并保存研究用正文**

Run: `cd /tmp/trading-psychology-reader && python -m pytest test_reader.py::test_extracts_complete_utf8_html -v`  
Expected: PASS。随后把提取结果保存到 `/tmp/trading-psychology-reader/source.html`，用 AZW3 的文件类型和可读文本做交叉检查，不修改上传文件。

### Task 2：识别章节并编写同步学习导览

**Files:**
- Create: `/tmp/trading-psychology-reader/book.json`
- Create: `/tmp/trading-psychology-reader/guides.json`
- Modify: `/tmp/trading-psychology-reader/build_reader.py`

- [ ] **Step 1：写章节结构测试**

```python
import json
from pathlib import Path


def test_all_chapters_have_content_and_guides():
    book = json.loads(Path('book.json').read_text())
    guides = json.loads(Path('guides.json').read_text())
    chapters = book['chapters']
    assert len(chapters) == 11
    assert len({c['id'] for c in chapters}) == 11
    for chapter in chapters:
        assert chapter['title'].strip()
        assert len(chapter['text']) > 500
        guide = guides[chapter['id']]
        assert len(guide['summary']) >= 40
        assert 2 <= len(guide['concepts']) <= 5
        assert 2 <= len(guide['takeaways']) <= 5
        assert 2 <= len(guide['questions']) <= 4
```

- [ ] **Step 2：运行测试并确认缺少结构化内容**

Run: `cd /tmp/trading-psychology-reader && python -m pytest test_reader.py::test_all_chapters_have_content_and_guides -v`  
Expected: FAIL，提示 `book.json` 不存在。

- [ ] **Step 3：清洗正文并确定稳定章节 ID**

使用 BeautifulSoup 删除 `script/style`、空导航和重复页眉，以 `^第[一二三四五六七八九十]+章` 识别 11 个正文章节。前置内容单独归入 `frontmatter`，正文 ID 使用 `chapter-01` 至 `chapter-11`。每章保存 `id/title/html/text`，原始段落保留为 `<p>`，原有子标题保留为标题元素。

- [ ] **Step 4：逐章阅读并填写导览**

每个 `guides.json` 条目使用固定结构：

```json
{
  "chapter-07": {
    "summary": "依据本章正文撰写的两段学习摘要",
    "objective": "读完本章应能解释并应用的一项能力",
    "concepts": [{"term": "原书术语", "explanation": "依据本章语境的解释"}],
    "takeaways": ["可独立复述的关键结论"],
    "questions": ["可用本章内容回答的自测问题"],
    "minutes": 12
  }
}
```

实际文件必须覆盖全部 11 章，并增加 `overview`：全书核心命题、三条速读路线、概念地图及对应章节链接。导览措辞与原文分区展示，不把学习整理伪装成作者引文。

- [ ] **Step 5：运行结构测试**

Run: `cd /tmp/trading-psychology-reader && python -m pytest test_reader.py::test_all_chapters_have_content_and_guides -v`  
Expected: PASS，11 章均有正文与完整导览。

### Task 3：实现三风格阅读器与全部交互

**Files:**
- Create: `/tmp/trading-psychology-reader/reader_template.html`
- Create: `/tmp/trading-psychology-reader/build_reader.py`

- [ ] **Step 1：写最终 HTML 静态验收测试**

```python
from pathlib import Path


def test_delivery_is_self_contained_and_versioned():
    html = Path('/workspace/trading-psychology-reader/交易心理分析_交互阅读器_v1.0.html').read_text()
    assert 'data-theme="paper"' in html
    assert 'data-theme-value="modern"' in html
    assert 'data-theme-value="dark"' in html
    assert 'v1.0 · 2026-12-26' in html
    assert '版本记录' in html
    assert 'src="http' not in html and 'href="http' not in html
    assert '<script type="application/json" id="book-data">' in html
```

- [ ] **Step 2：运行测试并确认交付文件尚不存在**

Run: `cd /tmp/trading-psychology-reader && python -m pytest test_reader.py::test_delivery_is_self_contained_and_versioned -v`  
Expected: FAIL，提示最终 HTML 不存在。

- [ ] **Step 3：实现模板结构**

模板包含以下固定区域：`header`（书名、搜索、字号、风格切换）、`nav#chapter-nav`、`main#reader`、`aside#study-guide`、`div#search-results`、移动抽屉遮罩和版本记录。三个风格按钮分别使用 `data-theme-value="paper|modern|dark"`，根元素默认 `data-theme="paper"`。

三组 CSS 变量完整定义 `--bg/--surface/--text/--muted/--accent/--border/--heading-font`。`paper` 使用米白与砖红，`modern` 使用白色与蓝色，`dark` 使用深灰与金色。正文使用 `max-width: 720px`，桌面三栏，小于 1080px 收起因屏宽拥挤的导览栏，小于 760px 两栏均改抽屉。

- [ ] **Step 4：实现统一状态与导航**

```javascript
const defaultState = {
  chapterId: 'overview', scroll: 0, completed: [], bookmarks: [],
  fontSize: 'medium', theme: 'paper'
};
const storageKey = 'trading-psychology-reader-v1';
let state = {...defaultState};
try { state = {...defaultState, ...JSON.parse(localStorage.getItem(storageKey) || '{}')}; } catch (_) {}
function saveState() {
  try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch (_) {}
}
```

实现 `navigate(chapterId, scroll=0)` 同步正文、右栏导览、目录当前项、完成按钮、书签按钮和浏览器标题；实现 `setTheme(theme)`、`setFontSize(size)`、`toggleCompleted()`、`toggleBookmark()`、`openPanel(name)`、`closePanels()`。所有用户文字通过 `textContent` 写入，书籍 HTML 仅在构建阶段白名单清洗。

- [ ] **Step 5：实现搜索和阅读进度**

搜索对全部章节 `text` 做不区分大小写匹配，结果包含章节标题和前后各 35 字上下文；点击结果调用 `navigate`，再用 TreeWalker 找到文本节点并以 `<mark>` 高亮。正文滚动时用 `requestAnimationFrame` 节流更新 CSS 进度条及 `state.scroll`，章节切换和风格切换保持阅读位置。Escape 关闭搜索和抽屉。

- [ ] **Step 6：构建并运行静态测试**

Run: `cd /tmp/trading-psychology-reader && python build_reader.py && python -m pytest test_reader.py -v`  
Expected: 全部 PASS，最终 HTML 含 11 章、全书导览、三种风格与版本记录。

### Task 4：浏览器验收与视觉检查

**Files:**
- Test: `/workspace/trading-psychology-reader/交易心理分析_交互阅读器_v1.0.html`
- Modify when needed: `/tmp/trading-psychology-reader/reader_template.html`

- [ ] **Step 1：检查 JavaScript 语法与离线资源**

Run: 从最终 HTML 提取可执行脚本到 `/tmp/trading-psychology-reader/reader.js`，执行 `node --check /tmp/trading-psychology-reader/reader.js`。  
Expected: 无语法错误；静态扫描无外部脚本、样式、字体和图片请求。

- [ ] **Step 2：验证桌面端完整流程**

用浏览器打开最终 HTML，依次检查：学习首页推荐章节跳转、11 章导航、右栏同步、关键词「概率」搜索及高亮、上一章/下一章、完成状态、书签、三档字号、三种风格、刷新后恢复章节和设置。  
Expected: 控制台无错误，所有状态与界面一致，风格切换不改变阅读位置。

- [ ] **Step 3：验证移动端与可访问性**

在 390px 宽度检查目录和导览抽屉、遮罩关闭、Escape 关闭、搜索跳转、风格切换和正文排版；再用 1440px 检查三栏。  
Expected: 无横向溢出，文字无截断，主要按钮可聚焦，当前风格有文字/勾选状态。

- [ ] **Step 4：保存最终检查记录并交付**

记录提取章节数、导览覆盖率、搜索示例、三种主题截图检查结果和已知限制。最终回复提供 `computer:///workspace/trading-psychology-reader/交易心理分析_交互阅读器_v1.0.html` 链接，说明双击离线使用及顶部风格切换入口。

## Self-Review

- 规格覆盖：全文与章节清洗对应 Task 1–2；全书与每章导览对应 Task 2；三栏、移动抽屉、三种风格、搜索、进度、完成、书签、字号、本地持久化对应 Task 3；离线与响应式验收对应 Task 4。
- 类型一致：章节统一使用 `id/title/html/text`；导览统一以章节 ID 为键；统一导航函数为 `navigate(chapterId, scroll=0)`；主题值为 `paper/modern/dark`。
- 范围控制：不修改现有 React 股票项目，不增加后端、账号同步或在线服务，不修改或删除上传文件。
