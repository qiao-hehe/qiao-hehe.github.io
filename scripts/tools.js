/**
 * 绝区零绳网攻略终端 - 实用工具箱扩展模块
 * 包含：模拟十连调频机、驱动盘副词条毕业评分器、养成材料与电量天数规划器、每日/每周打卡与 3.4 卡池倒计时
 */
(function initZzzTools(globalScope) {
  'use strict';

  const CHECKLIST_STORAGE_KEY = 'qiaohehe_zzz_checklist_v1';

  const STANDARD_S_POOL = ['猫又', '11号', '莱卡恩', '珂蕾妲', '丽娜', '格莉丝'];
  const A_AGENT_POOL = ['安比', '妮可', '比利', '本', '苍角', '露西', '派派', '安东', '可琳', '赛斯', '波可娜'];
  const B_ENGINE_POOL = [
    '「月相」-望',
    '「月相」-晦',
    '「湍流」-矢型',
    '「残响」-Ⅰ型',
    '「电磁暴」-壹式',
    '「恒等式」-本格'
  ];

  const BANNER_META = {
    sunbringer: { name: '挽昼', accent: '#fb7185' },
    robin: { name: '知更鸟', accent: '#c084fc' },
    kafka: { name: '卡芙卡', accent: '#2dd4bf' }
  };

  /**
   * 简易节点创建工具
   */
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  /**
   * 初始化工具箱子页签切换
   */
  function initToolTabs() {
    const tabs = document.querySelectorAll('#tools-tabs .sub-tab');
    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const target = tab.dataset.tool;
        tabs.forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');
        document.querySelectorAll('.tool-subpanel').forEach((panel) => {
          panel.classList.toggle('active', panel.id === `tool-panel-${target}`);
        });
      });
    });
  }

  /**
   * 1. 欧非模拟调频抽卡机（遵循 73 抽软保底、90 抽大保底与 10 抽保底 A）
   */
  function initGachaSimulator() {
    const bannerSel = document.getElementById('gacha-banner-select');
    const btn1 = document.getElementById('btn-sim-pull-1');
    const btn10 = document.getElementById('btn-sim-pull-10');
    const btnReset = document.getElementById('btn-sim-reset');
    const statsBox = document.getElementById('gacha-sim-stats');
    const resBox = document.getElementById('gacha-sim-results');
    if (!bannerSel || !btn1 || !btn10 || !statsBox || !resBox) return;

    const sim = {
      totalPulls: 0,
      pityS: 0,
      pityA: 0,
      guaranteedUp: false,
      sCount: 0,
      upCount: 0
    };

    function sRateAt(nextPity) {
      if (nextPity >= 90) return 1;
      if (nextPity <= 73) return 0.006;
      return Math.min(1, 0.006 + (nextPity - 73) * 0.06);
    }

    function pullOne() {
      sim.totalPulls += 1;
      sim.pityS += 1;
      sim.pityA += 1;

      const banner = BANNER_META[bannerSel.value] || BANNER_META.sunbringer;
      const roll = Math.random();
      const sChance = sRateAt(sim.pityS);

      if (roll < sChance) {
        const usedPity = sim.pityS;
        sim.pityS = 0;
        sim.pityA = 0;
        sim.sCount += 1;

        const isUp = sim.guaranteedUp || Math.random() < 0.5;
        if (isUp) {
          sim.upCount += 1;
          sim.guaranteedUp = false;
          return {
            rank: 'S',
            isUp: true,
            name: `${banner.name} (UP)`,
            note: `第 ${usedPity} 抽出金！✨`,
            accent: banner.accent
          };
        }
        sim.guaranteedUp = true;
        const std = STANDARD_S_POOL[Math.floor(Math.random() * STANDARD_S_POOL.length)];
        return {
          rank: 'S',
          isUp: false,
          name: `${std} (常驻歪)`,
          note: `第 ${usedPity} 抽 · 下金大保底！`,
          accent: '#ffb800'
        };
      }

      if (sim.pityA >= 10 || roll < sChance + 0.094) {
        sim.pityA = 0;
        const aName = A_AGENT_POOL[Math.floor(Math.random() * A_AGENT_POOL.length)];
        return { rank: 'A', isUp: false, name: aName, note: 'A 级代理人/音擎', accent: '#c084fc' };
      }

      const bName = B_ENGINE_POOL[Math.floor(Math.random() * B_ENGINE_POOL.length)];
      return { rank: 'B', isUp: false, name: bName, note: 'B 级音擎', accent: '#60a5fa' };
    }

    function renderStats() {
      statsBox.innerHTML = '';
      const chips = [
        `累计已抽：${sim.totalPulls} 抽`,
        `距 S 保底：${90 - sim.pityS} 抽（已垫 ${sim.pityS}）`,
        `保底状态：${sim.guaranteedUp ? '🔥 当前大保底' : '小保底 50/50'}`,
        `出金战绩：UP ×${sim.upCount} / 总 S ×${sim.sCount}`
      ];
      for (const text of chips) {
        statsBox.appendChild(el('span', 'stat-chip', text));
      }
    }

    function doPull(count) {
      const items = [];
      for (let i = 0; i < count; i += 1) {
        items.push(pullOne());
      }
      renderStats();
      resBox.innerHTML = '';
      for (const item of items) {
        const tile = el('div', `gacha-tile rank-${item.rank}${item.isUp ? ' is-up' : ''}`);
        tile.style.setProperty('--tile-accent', item.accent);
        tile.append(
          el('span', `rank-tag rank-${item.rank}`, item.rank),
          el('strong', '', item.name),
          el('span', 'brand-sub', item.note)
        );
        resBox.appendChild(tile);
      }
    }

    btn1.addEventListener('click', () => doPull(1));
    btn10.addEventListener('click', () => doPull(10));
    btnReset.addEventListener('click', () => {
      sim.totalPulls = 0;
      sim.pityS = 0;
      sim.pityA = 0;
      sim.guaranteedUp = false;
      sim.sCount = 0;
      sim.upCount = 0;
      renderStats();
      resBox.innerHTML = '';
      resBox.appendChild(el('div', 'brand-sub', '已重置垫抽状态，点击上方“单抽”或“模拟十连”测测今天手气吧喵~'));
    });

    renderStats();
    resBox.appendChild(el('div', 'brand-sub', '点击上方「模拟十连」测测 3.4 卡池手气吧喵~（纯前端娱乐，不消耗任何游戏资源）'));
  }

  /**
   * 2. 驱动盘副词条毕业评分器（支持强攻直伤、锋御防御锐化、异常精通三种权重模板）
   */
  function initDiscScorer() {
    const root = document.getElementById('disc-scorer-root');
    if (!root) return;

    root.innerHTML = `
      <div class="calc-grid">
        <form id="disc-scorer-form" class="calc-card tilt-card">
          <div class="calc-field">
            <label for="ds-mode">角色流派评分模板</label>
            <select id="ds-mode" class="faction-select">
              <option value="crit">强攻 / 传统直伤（双暴 + 大攻击）</option>
              <option value="armorer">3.4 锋御 / 挽昼体系（双暴 + 防御%）</option>
              <option value="anomaly">异常 / 紊乱体系（异常精通 + 大攻击）</option>
              <option value="rupture">命破 / 仪玄体系（双暴 + 生命%）</option>
            </select>
          </div>
          <div class="calc-field">
            <label for="ds-cr">副词条：暴击率（%） · 1档=2.4%</label>
            <input id="ds-cr" type="number" step="0.1" min="0" max="24" value="7.2" />
          </div>
          <div class="calc-field">
            <label for="ds-cd">副词条：暴击伤害（%） · 1档=4.8%</label>
            <input id="ds-cd" type="number" step="0.1" min="0" max="48" value="14.4" />
          </div>
          <div class="calc-field">
            <label for="ds-main-pct">副词条：攻击% / 防御% / 生命% · 1档=3.0%（防4.8%）</label>
            <input id="ds-main-pct" type="number" step="0.1" min="0" max="40" value="6.0" />
          </div>
          <div class="calc-field">
            <label for="ds-ap">副词条：异常精通（点） · 1档=9点</label>
            <input id="ds-ap" type="number" step="1" min="0" max="90" value="0" />
          </div>
          <div class="calc-field">
            <label for="ds-flat">副词条：穿透值 / 有效小数值（如固定攻击/防御）</label>
            <input id="ds-flat" type="number" step="1" min="0" max="200" value="19" />
          </div>
        </form>
        <div id="disc-scorer-result" class="calc-result-card tilt-card"></div>
      </div>
    `;

    const form = document.getElementById('disc-scorer-form');
    const resultEl = document.getElementById('disc-scorer-result');

    function evaluate() {
      const mode = document.getElementById('ds-mode').value;
      const cr = Math.max(0, Number(document.getElementById('ds-cr').value) || 0);
      const cd = Math.max(0, Number(document.getElementById('ds-cd').value) || 0);
      const pct = Math.max(0, Number(document.getElementById('ds-main-pct').value) || 0);
      const ap = Math.max(0, Number(document.getElementById('ds-ap').value) || 0);
      const flat = Math.max(0, Number(document.getElementById('ds-flat').value) || 0);

      // 折算单盘有效词条档位数（1 档标准权重）
      let rolls = 0;
      let formulaHint = '';
      if (mode === 'crit') {
        rolls = cr / 2.4 + cd / 4.8 + (pct / 3.0) * 0.75 + (flat / 19) * 0.25;
        formulaHint = '按暴击(2.4%=1词条) + 暴伤(4.8%=1词条) + 攻击%(3%=0.75词条) 计分';
      } else if (mode === 'armorer') {
        rolls = cr / 2.4 + cd / 4.8 + (pct / 4.8) * 0.85 + (flat / 15) * 0.25;
        formulaHint = '按挽昼锋御权重：暴击 + 暴伤 + 防御%(4.8%=0.85词条) 计分';
      } else if (mode === 'anomaly') {
        rolls = ap / 9 + (pct / 3.0) * 0.85 + (cr / 2.4) * 0.35 + (cd / 4.8) * 0.35 + (flat / 19) * 0.25;
        formulaHint = '按异常体系权重：异常精通(9点=1词条) + 大攻击(3%=0.85词条) 计分';
      } else {
        rolls = cr / 2.4 + cd / 4.8 + (pct / 3.0) * 0.8 + (flat / 112) * 0.25;
        formulaHint = '按命破贯穿权重：暴击 + 暴伤 + 生命%(3%=0.8词条) 计分';
      }

      const roundedRolls = Math.round(rolls * 10) / 10;
      const score = Math.min(100, Math.round((rolls / 7.2) * 100));

      let grade = 'B · 过渡可用';
      let verdict = '先凑齐主词条套装用着，后期遇到 3 词条底子再替换~';
      let gradeColor = '#9ca3af';
      if (rolls >= 6.5) {
        grade = 'ACE · 传家宝极品';
        verdict = '绝世大极品！！直接锁死永久毕业，六件都有这水平危局直接横着走！🔥';
        gradeColor = '#fb7185';
      } else if (rolls >= 5.0) {
        grade = 'S · 完美毕业盘';
        verdict = '非常顶级的毕业驱动盘！双暴/核心副词条歪得极少，可以放心拉满 15 级~ ✨';
        gradeColor = '#e9ff2a';
      } else if (rolls >= 3.5) {
        grade = 'A · 小毕业合格';
        verdict = '实战已经完全够打满式舆与危局 6~9 星，属于很舒服的小毕业线！';
        gradeColor = '#2de2e6';
      }

      resultEl.innerHTML = '';
      resultEl.appendChild(el('div', 'eyebrow', 'DRIVE DISC SCORE · 单盘毕业评估'));
      const big = el('div', 'calc-big-num', `${roundedRolls} 词条 · ${grade}`);
      big.style.color = gradeColor;
      resultEl.appendChild(big);
      resultEl.appendChild(el('p', 'brand-sub', `综合评分：${score} / 100 · ${formulaHint}`));

      const barWrap = el('div', 'neon-progress-track');
      barWrap.style.marginTop = '12px';
      const fill = el('div', 'neon-progress-fill');
      fill.style.width = `${score}%`;
      barWrap.appendChild(fill);
      resultEl.appendChild(barWrap);

      const box = el('div', 'skill-priority-bar', verdict);
      box.style.marginTop = '14px';
      resultEl.appendChild(box);
    }

    form.addEventListener('input', evaluate);
    form.addEventListener('change', evaluate);
    evaluate();
  }

  /**
   * 3. 养成材料与电量（体力）天数规划器
   */
  function initStaminaPlanner() {
    const root = document.getElementById('stamina-planner-root');
    if (!root) return;

    root.innerHTML = `
      <div class="calc-grid">
        <form id="stamina-planner-form" class="calc-card tilt-card">
          <div class="calc-field">
            <label for="sp-char-from">代理人等级进度</label>
            <select id="sp-char-range" class="faction-select">
              <option value="1-60">1 级 → 60 级（从零拉满）</option>
              <option value="50-60">50 级 → 60 级（最后突破冲刺）</option>
              <option value="60-60">已满 60 级（不需要经验书）</option>
            </select>
          </div>
          <div class="calc-field">
            <label for="sp-core">核心技目标</label>
            <select id="sp-core" class="faction-select">
              <option value="F">0 → F（满核心技，需 9 恶名+60 高维）</option>
              <option value="E">0 → E（性价比毕业，需 5 恶名+35 高维）</option>
              <option value="D">0 → D（开荒过渡，需 2 恶名+15 高维）</option>
              <option value="0">已点满 / 暂不升</option>
            </select>
          </div>
          <div class="calc-field">
            <label for="sp-skills">重点拉满技能数量（升至 11 级）</label>
            <input id="sp-skills" type="number" min="0" max="5" value="3" />
          </div>
          <div class="calc-field">
            <label for="sp-wengine">音擎培养进度</label>
            <select id="sp-wengine" class="faction-select">
              <option value="1-60">1 级 → 60 级（S 级专武从零拉满）</option>
              <option value="50-60">50 级 → 60 级</option>
              <option value="none">已有满级音擎</option>
            </select>
          </div>
          <div class="calc-field">
            <label for="sp-daily-battery">每日可用电量（自然 240 + 咖啡 60 = 300）</label>
            <input id="sp-daily-battery" type="number" min="100" max="900" value="300" />
          </div>
        </form>
        <div id="stamina-planner-result" class="calc-result-card tilt-card"></div>
      </div>
    `;

    const form = document.getElementById('stamina-planner-form');
    const resEl = document.getElementById('stamina-planner-result');

    function calc() {
      const charRange = document.getElementById('sp-char-range').value;
      const coreTarget = document.getElementById('sp-core').value;
      const skillCount = Math.min(5, Math.max(0, Number(document.getElementById('sp-skills').value) || 0));
      const weRange = document.getElementById('sp-wengine').value;
      const dailyBat = Math.max(100, Number(document.getElementById('sp-daily-battery').value) || 300);

      let denny = 0;
      let purpleExp = 0;
      let wengineExp = 0;
      let highDim = 0;
      let bossMat = 0;
      let battery = 0;

      if (charRange === '1-60') {
        purpleExp = 300;
        denny += 800000;
        battery += 720; // 经验 + 突破徽章估算
      } else if (charRange === '50-60') {
        purpleExp = 150;
        denny += 400000;
        battery += 360;
      }

      const coreTable = {
        F: { highDim: 60, boss: 9, denny: 405000, bat: 480 },
        E: { highDim: 35, boss: 5, denny: 205000, bat: 280 },
        D: { highDim: 15, boss: 2, denny: 85000, bat: 120 },
        '0': { highDim: 0, boss: 0, denny: 0, bat: 0 }
      };
      const c = coreTable[coreTarget] || coreTable['0'];
      highDim += c.highDim;
      bossMat += c.boss;
      denny += c.denny;
      battery += c.bat;

      // 每个技能 1→11 级约需 25 个紫色芯片 + 约 365,000 丁尼（约 260 电量）
      const skillChips = skillCount * 25;
      denny += skillCount * 365000;
      battery += skillCount * 260;

      if (weRange === '1-60') {
        wengineExp = 200;
        denny += 400000;
        battery += 420;
      } else if (weRange === '50-60') {
        wengineExp = 100;
        denny += 200000;
        battery += 200;
      }

      // 丁尼本补充估算（假设活动与日常抵扣一半）
      const dennyBattery = Math.round(((denny * 0.5) / 125000) * 100);
      const totalBattery = battery + dennyBattery;
      const days = Math.ceil(totalBattery / dailyBat);

      resEl.innerHTML = '';
      resEl.appendChild(el('div', 'eyebrow', 'BATTERY & RESOURCE ESTIMATE · 养成电量规划'));
      resEl.appendChild(el('div', 'calc-big-num', `约需 ${days} 天（${totalBattery} 电量）`));

      const list = el('div', 'planner-mat-grid');
      const mats = [
        { k: '预计丁尼消耗', v: `${(denny / 10000).toFixed(1)} 万` },
        { k: '资深调查员记录（紫）', v: `${purpleExp} 本` },
        { k: '特化属性芯片（紫）', v: `${skillChips} 枚` },
        { k: '高维数据（专家挑战）', v: `${highDim} 个` },
        { k: '恶名狩猎周本材料', v: `${bossMat} 个（每周免费3次）` },
        { k: '音擎能源模块（紫）', v: `${wengineExp} 个` }
      ];
      for (const m of mats) {
        const tile = el('div', 'stat-tile');
        tile.append(el('div', 'stat-tile-label', m.k), el('div', 'stat-tile-val', m.v));
        list.appendChild(tile);
      }
      resEl.appendChild(list);

      const note = el(
        'div',
        'skill-priority-bar',
        '提示：恶名狩猎每周前 3 次零电量免费，记得优先刷！若商店/大月卡有现成丁尼和紫书，实际天数还能再省 2~4 天~'
      );
      note.style.marginTop = '12px';
      resEl.appendChild(note);
    }

    form.addEventListener('input', calc);
    form.addEventListener('change', calc);
    calc();
  }

  /**
   * 4. 每日/每周绳网待办打卡 & 3.4 版本卡池实时倒计时
   * @param {object|null} communityData 社区与版本排期数据
   */
  function initChecklistAndBanners(communityData) {
    const root = document.getElementById('checklist-panel-root');
    if (!root) return;

    const DAILY_ITEMS = [
      { id: 'd-video', label: '录像店选片营业（白嫖丁尼与人气）' },
      { id: 'd-scratch', label: '报刊亭刮刮卡 / 占卜（白嫖菲林）' },
      { id: 'd-coffee', label: '汀曼大师咖啡店喝 60/80 电量咖啡' },
      { id: 'd-battery', label: '清空日常 240+ 电量（优先刷角色突破/新盘本）' },
      { id: 'd-trust', label: '代理人好感邀约 / 随拍日常' }
    ];

    const WEEKLY_ITEMS = [
      { id: 'w-hollow', label: '零号空洞 / 迷失之地周常悬赏满奖励（菲林+邦布券）' },
      { id: 'w-hunt', label: '恶名狩猎 3 次免费周本材料刷满' },
      { id: 'w-ridu', label: '丽都周纪 & 哨站后勤处每周兑换' },
      { id: 'w-endgame', label: '危局强袭战 & 式舆防卫战双周结算检查' },
      { id: 'w-bagel', label: '摸金「贝果计划」周常/拍卖中心逛一圈' }
    ];

    let saved = { daily: {}, weekly: {} };
    try {
      const raw = localStorage.getItem(CHECKLIST_STORAGE_KEY);
      if (raw) saved = JSON.parse(raw);
    } catch {
      saved = { daily: {}, weekly: {} };
    }
    if (!saved.daily) saved.daily = {};
    if (!saved.weekly) saved.weekly = {};

    function save() {
      try {
        localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(saved));
      } catch {
        // 忽略存储限制
      }
    }

    root.innerHTML = '';

    // 上半部：3.4 卡池实时倒计时卡片组
    const schedule = communityData?.schedule;
    if (schedule && Array.isArray(schedule.banners)) {
      const bannerSection = el('div', 'sub-card');
      bannerSection.style.marginBottom = '16px';
      const head = el('div', 'panel-head');
      head.append(
        el('h3', '', `⏳ ${schedule.versionName} · 卡池与版本实时倒计时`),
        el('span', 'hint-chip', '以北京时间 UTC+8 计算')
      );
      bannerSection.appendChild(head);

      const bGrid = el('div', 'banner-countdown-grid');
      const timerNodes = [];
      for (const b of schedule.banners) {
        const card = el('div', 'banner-timer-card');
        card.style.setProperty('--card-accent', b.accent || '#e9ff2a');
        card.append(el('strong', '', b.title), el('div', 'brand-sub', b.subtitle));
        const val = el('div', 'banner-timer-val', '计算中...');
        card.appendChild(val);
        bGrid.appendChild(card);
        timerNodes.push({ el: val, endMs: new Date(b.endIso).getTime() });
      }
      bannerSection.appendChild(bGrid);
      root.appendChild(bannerSection);

      const tickBanners = () => {
        const now = Date.now();
        for (const item of timerNodes) {
          const diff = item.endMs - now;
          if (diff <= 0) {
            item.el.textContent = '本期频段已结束';
          } else {
            const d = Math.floor(diff / 86400000);
            const h = String(Math.floor((diff % 86400000) / 3600000)).padStart(2, '0');
            const m = String(Math.floor((diff % 3600000) / 60000)).padStart(2, '0');
            const s = String(Math.floor((diff % 60000) / 1000)).padStart(2, '0');
            item.el.textContent = `剩余 ${d} 天 ${h}:${m}:${s}`;
          }
        }
      };
      tickBanners();
      setInterval(tickBanners, 1000);
    }

    // 下半部：每日与每周打卡两列
    const checkGrid = el('div', 'checklist-grid');

    function buildCheckCard(title, items, bucketKey, resetLabel) {
      const card = el('div', 'sub-card');
      const head = el('div', 'panel-head');
      const titleEl = el('h3', '', title);
      const resetBtn = el('button', 'btn-outline', resetLabel);
      resetBtn.type = 'button';
      head.append(titleEl, resetBtn);
      card.appendChild(head);

      const listEl = el('div', 'checklist-items');
      const renderList = () => {
        listEl.innerHTML = '';
        let done = 0;
        for (const it of items) {
          const checked = Boolean(saved[bucketKey][it.id]);
          if (checked) done += 1;
          const row = el('label', `check-row${checked ? ' done' : ''}`);
          const cb = document.createElement('input');
          cb.type = 'checkbox';
          cb.checked = checked;
          cb.addEventListener('change', () => {
            saved[bucketKey][it.id] = cb.checked;
            save();
            renderList();
          });
          row.append(cb, el('span', '', it.label));
          listEl.appendChild(row);
        }
        titleEl.textContent = `${title}（${done}/${items.length}）`;
      };

      resetBtn.addEventListener('click', () => {
        saved[bucketKey] = {};
        save();
        renderList();
      });

      renderList();
      card.appendChild(listEl);
      return card;
    }

    checkGrid.append(
      buildCheckCard('☀️ 每日绳网必做', DAILY_ITEMS, 'daily', '重置今日'),
      buildCheckCard('🗓️ 每周高收益清本', WEEKLY_ITEMS, 'weekly', '重置本周')
    );
    root.appendChild(checkGrid);
  }

  globalScope.ZzzTools = {
    init(ctx) {
      initToolTabs();
      initGachaSimulator();
      initDiscScorer();
      initStaminaPlanner();
      initChecklistAndBanners(ctx?.community || null);
    }
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
