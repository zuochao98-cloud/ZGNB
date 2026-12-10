(() => {
  "use strict";

  const config = {
    ch01: [{ id: "system", label: "体系地图" }, { id: "right", label: "右侧思路" }],
    ch02: [{ id: "fractal", label: "顶底分型" }, { id: "merge", label: "包含合并" }, { id: "stroke", label: "笔的成立" }],
    ch03: [{ id: "segment", label: "线段方向" }, { id: "break", label: "线段破坏" }],
    ch04: [{ id: "center", label: "中枢构成" }, { id: "expand", label: "延伸与扩张" }],
    ch05: [{ id: "trend", label: "趋势走势" }, { id: "consolidation", label: "盘整走势" }],
    ch06: [{ id: "levels", label: "级别递归" }, { id: "period", label: "级别与周期" }],
    ch07: [{ id: "divergence", label: "趋势背驰" }, { id: "flat-divergence", label: "盘整背驰" }],
    ch08: [{ id: "nesting", label: "区间套定位" }, { id: "steps", label: "分析步骤" }],
    ch09: [{ id: "buy", label: "三类买点" }, { id: "sell", label: "三类卖点" }],
    ch10: [{ id: "combine", label: "结合律" }, { id: "unique", label: "客观唯一性" }],
    ch11: [{ id: "ambiguity", label: "多义性来源" }, { id: "boundary", label: "使用边界" }]
  };

  const label = (x, y, text, cls = "label", anchor = "middle") => `<text x="${x}" y="${y}" class="${cls}" text-anchor="${anchor}">${text}</text>`;
  const point = (x, y, cls = "point") => `<circle cx="${x}" cy="${y}" r="7" class="${cls}"/>`;
  const line = (points, cls = "price-line") => `<polyline points="${points}" class="${cls}"/>`;
  const candle = (x, y, h, cls = "candle-up", w = 20) => `<line x1="${x + w / 2}" y1="${y - 12}" x2="${x + w / 2}" y2="${y + h + 12}" class="wick ${cls}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" class="${cls}"/>`;
  const arrow = (x1, y1, x2, y2, cls = "trend-line") => `<defs><marker id="arrow-${x1}-${y1}" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0 8 4 0 8z" fill="currentColor" stroke="none"/></marker></defs><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls}" marker-end="url(#arrow-${x1}-${y1})"/>`;
  const svg = (content) => `<svg class="diagram" viewBox="0 0 760 330" role="img" aria-label="缠论结构示意图" xmlns="http://www.w3.org/2000/svg">${content}</svg>`;
  const axes = `<line x1="45" y1="285" x2="720" y2="285" class="axis"/><line x1="45" y1="25" x2="45" y2="285" class="axis"/>`;

  function render(chapterId, mode) {
    const key = `${chapterId}:${mode}`;
    const drawings = {
      "ch01:system": () => svg(`
        ${label(380, 38, "从最小构件到完整走势", "label-accent")}
        ${[["K 线","价格区间"],["分 型","局部拐点"],["笔","最小单元"],["线 段","笔的结构"],["中 枢","重叠区间"]].map((d,i)=>`<g>${i<4?arrow(116+i*135,150,139+i*135,150):""}<rect x="${25+i*135}" y="105" width="92" height="90" class="${i===4?"zone":"zone-blue"}"/>${label(71+i*135,145,d[0])}${label(71+i*135,171,d[1],"label-muted")}</g>`).join("")}
        <path d="M620 225 C590 290 135 290 80 220" class="annotation"/>
        ${label(360, 277, "级别把同一套结构递归连接起来", "label-muted")}
        ${label(360, 309, "走势类型 → 背驰 → 区间套 → 买卖点", "label-accent")}`),
      "ch01:right": () => svg(`
        ${axes}${line("70,245 145,195 215,220 290,125 365,150 450,70 525,105 610,55 680,90")}
        ${point(290,125,"point-blue")}${point(365,150,"point-blue")}
        <path d="M290 105v-45h75v70" class="annotation"/>
        ${label(325,48,"潜在拐点")}${label(327,92,"等待")}
        ${point(450,70)}${arrow(455,80,500,115)}
        ${label(520,137,"信号确认后", "label-accent")}${label(520,158,"再评估操作", "label-muted")}
        <rect x="485" y="200" width="195" height="55" class="zone-blue"/>${label(582,224,"不预测最高 / 最低", "label")}${label(582,246,"只跟随已确认结构", "label-muted")}`),
      "ch02:fractal": () => svg(`
        ${label(200,38,"顶分型：中间高，两侧低", "label-accent")}${label(555,38,"底分型：中间低，两侧高", "label-accent")}
        ${candle(100,145,70,"candle-down")}${candle(160,60,85,"candle-up")}${candle(220,145,70,"candle-down")}
        <path d="M90 120 170 45 250 120" class="annotation"/>${point(180,58)}
        ${label(180,185,"顶")}
        ${candle(455,75,70,"candle-up")}${candle(515,170,85,"candle-down")}${candle(575,75,70,"candle-up")}
        <path d="M445 205 525 280 605 205" class="annotation"/>${point(535,238,"point-blue")}
        ${label(535,310,"底")}
        ${label(195,255,"转折候选，不是单独交易指令", "label-muted")}${label(555,290,"先处理包含关系", "label-muted")}`),
      "ch02:merge": () => svg(`
        ${label(175,35,"上升方向：高高", "label-accent")}${label(550,35,"下降方向：低低", "label-accent")}
        ${candle(80,105,115,"candle-up",28)}${candle(125,140,55,"candle-down",28)}
        <rect x="68" y="85" width="102" height="158" class="annotation"/>
        ${arrow(190,160,255,160)}${candle(280,105,115,"candle-up",32)}
        ${label(126,267,"原两根", "label-muted")}${label(300,267,"合并后", "label-muted")}
        <path d="M95 100h48M95 220h48" class="muted-line"/>
        ${label(98,86,"取最高点", "label-muted", "start")}${label(98,245,"取最高低点", "label-muted", "start")}
        ${candle(460,70,110,"candle-down",28)}${candle(505,105,150,"candle-up",28)}
        ${arrow(580,160,640,160)}${candle(665,105,110,"candle-down",32)}
        ${label(508,285,"取最低高点 + 最低低点", "label-muted")}
        ${label(380,315,"先判断方向，再处理包含；多根包含依次处理", "label-accent")}`),
      "ch02:stroke": () => svg(`
        ${axes}${label(380,30,"最小一笔：顶分型 + 独立 K 线 + 底分型", "label-accent")}
        ${candle(100,190,45,"candle-down",24)}${candle(145,220,38,"candle-down",24)}${candle(190,185,45,"candle-up",24)}
        ${candle(275,140,65,"candle-up",24)}
        ${candle(370,80,45,"candle-up",24)}${candle(415,45,38,"candle-up",24)}${candle(460,85,45,"candle-down",24)}
        ${line("157,238 427,48","trend-line")}${point(157,238,"point-blue")}${point(427,48)}
        <rect x="88" y="172" width="140" height="102" class="zone-blue"/><rect x="355" y="28" width="150" height="112" class="zone"/>
        ${label(157,295,"底分型")}${label(296,205,"至少 1 根独立 K 线", "label-muted")}${label(430,163,"顶分型")}
        ${label(590,92,"相邻顶底", "label")}${label(590,119,"方向相反", "label")}${label(590,146,"笔连续衔接", "label")}${label(590,190,"最少 5 根 K 线", "label-accent")}`),
      "ch03:segment": () => svg(`
        ${label(190,35,"向上线段：始于向上笔，终于向上笔", "label-accent")}${label(560,35,"向下线段：方向相反", "label-accent")}
        ${line("55,260 125,175 185,220 255,105 320,160 375,70")}
        ${line("55,260 375,70","muted-line")}${point(55,260,"point-blue")}${point(375,70)}
        ${label(85,230,"起")}${label(352,96,"终")}
        ${line("450,65 510,150 570,105 625,210 675,170 720,260")}
        ${line("450,65 720,260","muted-line")}${point(450,65)}${point(720,260,"point-blue")}
        ${label(470,95,"起")}${label(690,235,"终")}
        ${label(190,306,"至少三笔，且同向起止", "label-muted")}${label(565,306,"不会始于向下、终于向上", "label-muted")}`),
      "ch03:break": () => svg(`
        ${axes}${line("70,260 150,170 215,220 300,110 365,165 440,65 500,130 565,205 650,165")}
        <path d="M300 110 365 165 440 65" class="trend-line"/>
        <rect x="330" y="60" width="145" height="145" class="zone"/>
        ${point(440,65)}${point(565,205,"point-blue")}
        ${arrow(505,60,550,145)}${label(560,75,"原线段结束后", "label-accent")}${label(560,98,"观察反向线段", "label-muted")}
        ${label(255,295,"用后续结构确认破坏，而不是只看一次反向波动", "label-muted")}`),
      "ch04:center": () => svg(`
        ${axes}${line("60,265 155,165 250,225 345,110 440,190 535,80 690,35")}
        <rect x="155" y="110" width="380" height="115" class="zone"/>
        ${point(155,165,"point-blue")}${point(250,225,"point-blue")}${point(345,110)}${point(440,190)}${point(535,80)}
        ${label(90,235,"进入段", "label-muted")}${label(345,155,"中枢：三段走势的重叠区间", "label")}${label(615,65,"走出段", "label-muted")}
        <path d="M155 242h380" class="trend-line"/>${label(345,266,"下沿 = 三段低点中的较高者 · 上沿 = 三段高点中的较低者", "label-muted")}
        ${label(345,304,"核心：重叠，而不是简单画一个横盘方框", "label-accent")}`),
      "ch04:expand": () => svg(`
        ${label(200,35,"中枢延伸", "label-accent")}${label(555,35,"中枢扩张", "label-accent")}
        ${line("35,220 100,160 160,210 220,135 280,200 340,125 385,175")}
        <rect x="100" y="125" width="240" height="85" class="zone"/>${label(220,250,"更多段仍围绕原区间波动", "label-muted")}
        ${line("395,235 450,180 500,215 550,145 600,185 650,105 710,145")}
        <rect x="450" y="175" width="90" height="45" class="zone"/><rect x="550" y="100" width="100" height="90" class="zone"/>
        <rect x="450" y="100" width="200" height="120" class="annotation"/>${label(555,255,"区间发生重叠，级别随之扩大", "label-muted")}
        ${label(380,305,"先检查重叠关系，再判断延伸、扩张或新生", "label-accent")}`),
      "ch05:trend": () => svg(`
        ${axes}${line("55,270 145,185 205,220 270,145 335,180 420,80 485,120 550,35 680,65")}
        <rect x="145" y="140" width="190" height="80" class="zone"/><rect x="420" y="35" width="130" height="85" class="zone"/>
        ${label(240,185,"中枢 A")}${label(485,82,"中枢 B")}
        <path d="M180 235h120M445 135h80" class="muted-line"/>
        ${label(375,260,"同向、同级别中枢不重叠", "label-accent")}${label(375,288,"两个及以上 → 趋势；向上为上涨，向下为下跌", "label-muted")}`),
      "ch05:consolidation": () => svg(`
        ${axes}${line("55,255 155,160 250,225 345,120 440,200 535,105 650,160")}
        <rect x="155" y="105" width="380" height="120" class="zone"/>
        ${label(345,160,"一个中枢", "label")}${label(345,185,"进入段 + 中枢 + 走出段", "label-muted")}
        ${label(120,285,"盘整", "label-accent")}${label(280,285,"不等于没有波动", "label-muted")}${label(510,285,"只含一个本级别中枢", "label-muted")}`),
      "ch06:levels": () => svg(`
        ${label(380,28,"同一段走势，在不同观察层级中呈现不同结构", "label-accent")}
        <rect x="45" y="65" width="670" height="205" class="zone-blue"/>
        ${line("70,235 150,165 225,210 300,120 380,175 460,90 545,145 680,75")}
        <rect x="130" y="115" width="190" height="100" class="zone"/>
        ${line("150,195 180,165 210,185 240,145 270,175 300,135","trend-line")}
        <rect x="205" y="140" width="65" height="50" class="zone-blue"/>
        ${label(675,295,"大级别：把握完整走势")}${label(245,245,"中级别：识别中枢")}${label(240,130,"小级别")}${label(380,315,"级别来自结构递归，不只是把时间周期换大或换小", "label-muted")}`),
      "ch06:period": () => svg(`
        ${label(380,32,"周期是观察窗口，级别是结构单位", "label-accent")}
        ${[["1 分钟","细节"],["5 分钟","放大"],["30 分钟","再放大"],["日 / 周","大结构"]].map((d,i)=>`<g><rect x="${35+i*180}" y="85" width="140" height="130" class="${i===3?"zone":"zone-blue"}"/>${label(105+i*180,130,d[0])}${label(105+i*180,160,d[1],"label-muted")}${i<3?arrow(178+i*180,150,195+i*180,150):""}</g>`).join("")}
        <path d="M100 245h550" class="muted-line"/><path d="M100 235v20m180-10v10m180-10v10m190-20v20" class="muted-line"/>
        ${label(380,286,"较小周期可以帮助定位，但不能把周期名称直接等同于走势级别", "label-muted")}`),
      "ch07:divergence": () => svg(`
        ${axes}${line("55,265 135,195 205,225 275,135 345,170 430,70 500,105 580,25")}
        <rect x="135" y="190" width="70" height="40" class="zone"/><rect x="345" y="65" width="85" height="105" class="zone"/>
        ${label(170,215,"A")}${label(388,112,"B")}${label(80,250,"a", "label-accent")}${label(300,125,"b", "label-accent")}${label(575,48,"c", "label-accent")}
        <path d="M90 282 270 160M300 282 570 48" class="muted-line"/>
        ${label(350,303,"价格：c 创出新高点", "label-muted")}
        <path d="M90 315 270 300M300 300 570 315" class="trend-line"/>
        ${label(625,290,"力度 / 指标", "label-muted")}${label(625,315,"c 弱于 a", "label-accent")}`),
      "ch07:flat-divergence": () => svg(`
        ${axes}${line("70,75 160,165 250,220 340,125 435,205 535,110 665,185")}
        <rect x="160" y="125" width="275" height="95" class="zone"/>
        ${label(298,175,"同一中枢", "label")}${label(100,100,"进入段 a", "label-muted")}${label(610,150,"离开段 b", "label-muted")}
        <path d="M80 110v120M540 150v55" class="trend-line"/>
        ${label(105,260,"比较进入与离开的力度", "label-accent")}${label(490,260,"仍需后续结构确认", "label-muted")}${label(380,303,"不要把任何一次指标变弱都直接当成背驰", "label-muted")}`),
      "ch08:nesting": () => svg(`
        ${label(380,28,"从大级别可疑区，逐层进入小级别精确定位", "label-accent")}
        <rect x="35" y="70" width="205" height="170" class="zone-blue"/>${line("55,210 90,160 125,185 165,110 220,80")}${label(137,260,"大级别：找到背驰段")}
        ${arrow(245,150,290,150)}
        <rect x="295" y="70" width="205" height="170" class="zone"/>${line("315,210 350,175 385,195 420,125 480,90")}${label(397,260,"次级别：确认结构")}
        ${arrow(505,150,550,150)}
        <rect x="555" y="70" width="170" height="170" class="zone-blue"/>${line("570,205 595,180 620,190 645,130 675,155 705,95")}${point(705,95)}${label(640,260,"更小级别：定位信号")}
        ${label(380,308,"大级别定方向与范围，小级别找精确位置；不是无限缩小周期", "label-muted")}`),
      "ch08:steps": () => svg(`
        ${[["01","确定本级别走势"],["02","找到背驰段"],["03","进入次级别"],["04","等待信号确认"]].map((d,i)=>`<g><rect x="${25+i*183}" y="90" width="150" height="125" class="${i===3?"zone":"zone-blue"}"/>${label(100+i*183,125,d[0],"label-accent")}${label(100+i*183,165,d[1])}${i<3?arrow(178+i*183,150,195+i*183,150):""}</g>`).join("")}
        <path d="M100 250h550" class="annotation"/>${label(380,282,"若小级别结构不支持，就返回上一层重新检查", "label-muted")}${label(380,313,"区间套是逐级验证，不是主观放大想要的答案", "label-accent")}`),
      "ch09:buy": () => svg(`
        ${axes}${line("55,45 140,125 210,90 280,165 350,135 420,235 490,185 550,215 620,115 700,65")}
        <rect x="350" y="130" width="140" height="105" class="zone"/>
        ${point(420,235)}${point(550,215,"point-blue")}${point(620,115)}
        ${label(420,265,"一买", "label-accent")}${label(550,247,"二买", "label-accent")}${label(620,145,"三买", "label-accent")}
        ${label(418,210,"下跌背驰后", "label-muted")}${label(548,180,"回抽不创新低", "label-muted")}${label(620,88,"离开中枢后回踩不破", "label-muted")}
        ${label(330,310,"三类买点对应不同结构位置，不是三个随意低价", "label-accent")}`),
      "ch09:sell": () => svg(`
        ${axes}${line("55,260 140,180 210,215 280,110 350,145 420,55 490,105 550,75 620,180 700,245")}
        <rect x="350" y="55" width="140" height="90" class="zone"/>
        ${point(420,55)}${point(550,75,"point-blue")}${point(620,180)}
        ${label(420,30,"一卖", "label-accent")}${label(550,50,"二卖", "label-accent")}${label(620,210,"三卖", "label-accent")}
        ${label(415,90,"上涨背驰后", "label-muted")}${label(548,115,"反抽不创新高", "label-muted")}${label(620,245,"向下离开后回抽不过", "label-muted")}
        ${label(330,310,"买卖信号必须与本级别走势、中枢和背驰相互验证", "label-accent")}`),
      "ch10:combine": () => svg(`
        ${label(380,30,"同一段走势可以重新组合，但约束条件不能丢", "label-accent")}
        ${line("55,210 125,140 195,195 265,105 335,175 405,80 475,150 545,65 700,115")}
        <rect x="110" y="95" width="240" height="110" class="zone"/><rect x="390" y="55" width="170" height="105" class="zone-blue"/>
        <path d="M90 240h230M380 240h210" class="trend-line"/>
        ${label(205,265,"组合方式 A", "label-muted")}${label(485,265,"组合方式 B", "label-muted")}
        ${arrow(320,290,435,290)}${label(380,315,"级别、方向、中枢与边界一致，才能比较不同组合", "label-muted")}`),
      "ch10:unique": () => svg(`
        ${label(115,55,"同一段原始走势", "label")}${line("45,180 90,130 135,165 185,90","price-line")}
        ${arrow(205,145,265,145)}
        <rect x="280" y="65" width="170" height="160" class="zone-blue"/>${label(365,100,"结合律", "label-accent")}${label(365,140,"明确边界", "label")}${label(365,170,"统一级别", "label")}${label(365,200,"遵守方向", "label")}
        ${arrow(465,145,525,145)}
        <rect x="540" y="65" width="175" height="160" class="zone"/>${label(627,120,"更客观", "label")}${label(627,155,"可复核", "label")}${label(627,190,"减少随意性", "label-muted")}
        ${label(380,285,"结合律用于消除主观拼接，不用于凑出预设结论", "label-accent")}`),
      "ch11:ambiguity": () => svg(`
        ${label(380,28,"同一段 K 线，截取窗口不同，局部分型可能不同", "label-accent")}
        ${candle(170,150,65,"candle-down",30)}${candle(250,200,60,"candle-down",30)}${candle(330,120,80,"candle-up",30)}${candle(410,55,80,"candle-up",30)}${candle(490,110,75,"candle-down",30)}
        <rect x="140" y="105" width="240" height="170" class="zone-blue"/><rect x="310" y="40" width="230" height="165" class="zone"/>
        ${label(260,300,"观察窗口 A：底分型", "label-muted")}${label(495,230,"观察窗口 B：顶分型", "label-muted")}
        ${label(380,320,"多义性来自视角和组合方式，不等于规则可以任意解释", "label-muted")}`),
      "ch11:boundary": () => svg(`
        ${label(380,32,"面对多义性：先固定前提，再比较结论", "label-accent")}
        ${[["1","固定级别"],["2","处理包含"],["3","明确边界"],["4","检验中枢"],["5","交叉验证"]].map((d,i)=>`<g><circle cx="${85+i*148}" cy="135" r="48" class="${i===4?"zone":"zone-blue"}"/>${label(85+i*148,130,d[0],"label-accent")}${label(85+i*148,155,d[1],"label-muted")}${i<4?arrow(137+i*148,135,145+i*148,135):""}</g>`).join("")}
        <rect x="140" y="225" width="480" height="55" class="zone"/>${label(380,250,"允许多种划分存在，但每种划分都必须自洽", "label")}${label(380,306,"操作层面仍需等待对应级别的买卖点确认", "label-muted")}`)
    };
    const draw = drawings[key] || drawings[`${chapterId}:${config[chapterId][0].id}`];
    return draw();
  }

  window.Diagrams = { config, render };
})();
