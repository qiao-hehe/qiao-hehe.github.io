/**
 * 绝区零绳网攻略终端 - 应用主控脚本
 * 负责：加载三套 JSON 数据、多维筛选、代理人五件套详情、毕业自测、倒计时与摸金双向联动
 */
(function initZzzApp() {
  'use strict';

  const {
    ELEMENT_META,
    SPECIALTY_META,
    renderElementIcon,
    renderSpecialtyIcon,
    renderRankBadge,
    renderFactionLogo,
    renderSkillIcon,
    renderAgentPortrait,
    renderWEngineIcon,
    renderDiscIcon,
    renderBangbooIcon,
    renderBossIcon,
    renderTreasureMapSvg
  } = window.ZzzIcons;

  const { animateNumber, init: initEffects } = window.ZzzEffects;

  const TREASURE_STORAGE_KEY = 'qiaohehe_zzz_treasure_progress_v1';
  const BOX_STORAGE_KEY = 'qiaohehe_zzz_my_box_v1';

  const state = {
    agents: [],
    agentMap: new Map(),
    wengines: [],
    discs: [],
    bangboos: [],
    endgame: null,
    treasure: null,
    community: null,
    ownedAgents: new Set(),
    activeView: 'agents',
    filters: {
      element: 'all',
      specialty: 'all',
      rank: 'all',
      faction: 'all',
      box: 'all',
      keyword: ''
    },
    wengineFilters: {
      rarity: 'all',
      specialty: 'all',
      keyword: ''
    },
    discKeyword: '',
    bangbooFilters: {
      rank: 'all',
      keyword: ''
    },
    selectedAgentId: null,
    endgameMode: 'deadly',
    endgameBoxOnly: false,
    treasureZoneId: '',
    treasureActiveIds: new Set(),
    treasureChecked: {},
    treasureAnimateRoute: false,
    uncollectedOnly: false
  };

  /**
   * 简易节点创建函数（仅设 textContent 防止拼接 HTML 注入）
   * @param {string} tag 标签名
   * @param {string} [className] 类名
   * @param {string} [text] 纯文本
   * @returns {HTMLElement} DOM 元素
   */
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  /**
   * 读取本地保存的摸金勾选进度
   */
  function loadTreasureProgress() {
    try {
      const raw = localStorage.getItem(TREASURE_STORAGE_KEY);
      state.treasureChecked = raw ? JSON.parse(raw) : {};
    } catch {
      state.treasureChecked = {};
    }
  }

  /**
   * 持久化摸金勾选进度至浏览器 localStorage
   */
  function saveTreasureProgress() {
    try {
      localStorage.setItem(TREASURE_STORAGE_KEY, JSON.stringify(state.treasureChecked));
    } catch {
      // 忽略无痕模式存储限制
    }
  }

  /**
   * 读取本地「我的 Box」已拥有代理人列表
   */
  function loadMyBox() {
    try {
      const raw = localStorage.getItem(BOX_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed.ownedAgents) ? parsed.ownedAgents : [];
        state.ownedAgents = new Set(list);
      }
    } catch {
      state.ownedAgents = new Set();
    }
  }

  /**
   * 持久化「我的 Box」到本地 localStorage
   */
  function saveMyBox() {
    try {
      localStorage.setItem(
        BOX_STORAGE_KEY,
        JSON.stringify({ ownedAgents: Array.from(state.ownedAgents), updatedAt: new Date().toISOString() })
      );
    } catch {
      // 忽略无痕模式存储限制
    }
  }

  /**
   * 切换指定代理人的「已拥有」状态并联动刷新统计与危局视图
   * @param {string} agentId 代理人 ID
   */
  function toggleOwnedAgent(agentId) {
    if (state.ownedAgents.has(agentId)) {
      state.ownedAgents.delete(agentId);
    } else {
      state.ownedAgents.add(agentId);
    }
    saveMyBox();
    renderRosterSummary();
    renderAgentGrid();
    if (state.selectedAgentId === agentId) {
      selectAgent(agentId, false);
    }
    renderEndgame();
  }

  /**
   * 切换主视图标签
   * @param {string} viewName 视图 ID 后缀
   */
  function switchView(viewName) {
    state.activeView = viewName;
    document.querySelectorAll('.nav-pill').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === viewName);
    });
    document.querySelectorAll('.view-section').forEach((sec) => {
      sec.classList.toggle('active', sec.id === `view-${viewName}`);
    });
  }

  /**
   * 渲染顶部代理人统计胶囊
   */
  function renderRosterSummary() {
    const box = document.getElementById('roster-summary');
    if (!box) return;
    box.innerHTML = '';

    const sCount = state.agents.filter((a) => a.rank === 'S').length;
    const ownedCount = state.agents.filter((a) => state.ownedAgents.has(a.id)).length;
    const items = [
      { val: state.agents.length, label: '全收录角色' },
      { val: sCount, label: 'S 级代理人' },
      { val: ownedCount, label: '我的 Box 已拥有' }
    ];

    for (const item of items) {
      const pill = el('div', 'stat-pill');
      const strong = el('strong', '', '0');
      const span = el('span', '', item.label);
      pill.append(strong, span);
      box.appendChild(pill);
      animateNumber(strong, item.val);
    }
  }

  /**
   * 构建属性与特性图标化筛选按钮
   */
  function buildFilterChips() {
    const elContainer = document.getElementById('filter-element');
    const spContainer = document.getElementById('filter-specialty');

    const makeChip = (value, label, iconHtml, groupKey) => {
      const btn = el('button', `filter-chip${value === 'all' ? ' active' : ''}`);
      btn.type = 'button';
      btn.dataset.value = value;
      if (iconHtml) {
        const iconSpan = document.createElement('span');
        iconSpan.innerHTML = iconHtml;
        btn.appendChild(iconSpan);
      }
      btn.appendChild(document.createTextNode(label));

      btn.addEventListener('click', () => {
        state.filters[groupKey] = value;
        btn.parentElement.querySelectorAll('.filter-chip').forEach((c) => c.classList.remove('active'));
        btn.classList.add('active');
        renderAgentGrid();
      });
      return btn;
    };

    const presentElements = new Set(state.agents.map((a) => a.element));
    const presentSpecialties = new Set(state.agents.map((a) => a.specialty));

    elContainer.innerHTML = '';
    elContainer.appendChild(makeChip('all', '全部', '', 'element'));
    Object.entries(ELEMENT_META).forEach(([key, meta]) => {
      if (presentElements.has(key)) {
        elContainer.appendChild(makeChip(key, meta.label, renderElementIcon(key, 13), 'element'));
      }
    });

    spContainer.innerHTML = '';
    spContainer.appendChild(makeChip('all', '全部', '', 'specialty'));
    Object.entries(SPECIALTY_META).forEach(([key, meta]) => {
      if (presentSpecialties.has(key)) {
        spContainer.appendChild(makeChip(key, meta.label, renderSpecialtyIcon(key, 13), 'specialty'));
      }
    });

    document.querySelectorAll('#filter-rank .filter-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.filters.rank = btn.dataset.value;
        document.querySelectorAll('#filter-rank .filter-chip').forEach((c) => c.classList.remove('active'));
        btn.classList.add('active');
        renderAgentGrid();
      });
    });

    document.querySelectorAll('#filter-box .filter-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.filters.box = btn.dataset.value;
        document.querySelectorAll('#filter-box .filter-chip').forEach((c) => c.classList.remove('active'));
        btn.classList.add('active');
        renderAgentGrid();
      });
    });

    const btnExportBox = document.getElementById('btn-export-box');
    const btnImportBox = document.getElementById('btn-import-box');
    const inputImportBox = document.getElementById('input-import-box');
    if (btnExportBox) {
      btnExportBox.addEventListener('click', () => {
        const payload = JSON.stringify(
          { ownedAgents: Array.from(state.ownedAgents), exportedAt: new Date().toISOString() },
          null,
          2
        );
        const blob = new Blob([payload], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'zzz-my-box-backup.json';
        a.click();
        URL.revokeObjectURL(url);
      });
    }
    if (btnImportBox && inputImportBox) {
      btnImportBox.addEventListener('click', () => inputImportBox.click());
      inputImportBox.addEventListener('change', async () => {
        const file = inputImportBox.files && inputImportBox.files[0];
        if (!file) return;
        try {
          const parsed = JSON.parse(await file.text());
          const list = Array.isArray(parsed) ? parsed : Array.isArray(parsed.ownedAgents) ? parsed.ownedAgents : [];
          state.ownedAgents = new Set(list.filter((id) => state.agentMap.has(id)));
          saveMyBox();
          renderRosterSummary();
          renderAgentGrid();
          renderEndgame();
        } catch {
          alert('导入失败：请确认选择的是正确的 Box JSON 备份文件喵~');
        } finally {
          inputImportBox.value = '';
        }
      });
    }

    const factionSelect = document.getElementById('filter-faction');
    if (factionSelect) {
      const factions = Array.from(new Set(state.agents.map((a) => a.faction).filter(Boolean)));
      factionSelect.innerHTML = '<option value="all">全部阵营</option>';
      for (const f of factions) {
        const opt = document.createElement('option');
        opt.value = f;
        opt.textContent = f;
        factionSelect.appendChild(opt);
      }
      factionSelect.addEventListener('change', () => {
        state.filters.faction = factionSelect.value;
        renderAgentGrid();
      });
    }

    const searchInput = document.getElementById('agent-search');
    searchInput.addEventListener('input', () => {
      state.filters.keyword = searchInput.value.trim().toLowerCase();
      renderAgentGrid();
    });

    document.getElementById('btn-reset-filters').addEventListener('click', () => {
      state.filters = { element: 'all', specialty: 'all', rank: 'all', faction: 'all', box: 'all', keyword: '' };
      searchInput.value = '';
      if (factionSelect) factionSelect.value = 'all';
      document.querySelectorAll('#view-agents .filter-panel .filter-chip').forEach((c) => {
        c.classList.toggle('active', c.dataset.value === 'all');
      });
      renderAgentGrid();
    });
  }

  /**
   * 渲染代理人头像画廊网格
   */
  function renderAgentGrid() {
    const grid = document.getElementById('agent-grid');
    grid.innerHTML = '';

    const matched = state.agents.filter((agent) => {
      if (state.filters.element !== 'all' && agent.element !== state.filters.element) return false;
      if (state.filters.specialty !== 'all' && agent.specialty !== state.filters.specialty) return false;
      if (state.filters.rank !== 'all' && agent.rank !== state.filters.rank) return false;
      if (state.filters.faction !== 'all' && agent.faction !== state.filters.faction) return false;
      if (state.filters.box === 'owned' && !state.ownedAgents.has(agent.id)) return false;
      if (state.filters.box === 'unowned' && state.ownedAgents.has(agent.id)) return false;
      if (state.filters.keyword) {
        const kw = state.filters.keyword;
        const haystack = [agent.name, agent.faction, ...(agent.aliases || [])].join(' ').toLowerCase();
        if (!haystack.includes(kw)) return false;
      }
      return true;
    });

    if (matched.length === 0) {
      const empty = el('div', 'sub-card', '没有符合当前筛选条件的代理人，点一下“重置筛选”看看全部吧喵~');
      empty.style.gridColumn = '1 / -1';
      grid.appendChild(empty);
      return;
    }

    for (const agent of matched) {
      const isOwned = state.ownedAgents.has(agent.id);
      const card = el(
        'div',
        `agent-card${state.selectedAgentId === agent.id ? ' selected' : ''}${isOwned ? ' owned' : ''}`
      );
      card.style.setProperty('--card-accent', agent.accentColor || '#e9ff2a');

      const visual = el('div', 'agent-card-visual');
      visual.innerHTML = renderAgentPortrait(agent);

      const topBadges = el('div', 'agent-badges-top');
      const rankWrap = el('span', 'rank-badge-wrap');
      rankWrap.innerHTML = renderRankBadge(agent.rank, 18);
      topBadges.appendChild(rankWrap);

      const rightCluster = el('div', 'card-top-right');
      const attrBadge = el('span', 'mini-icon-pill');
      attrBadge.innerHTML = `${renderElementIcon(agent.element, 13)}${renderSpecialtyIcon(agent.specialty, 13)}`;
      const ownBtn = el('button', `box-star-btn${isOwned ? ' active' : ''}`, isOwned ? '★' : '☆');
      ownBtn.type = 'button';
      ownBtn.title = isOwned ? '已加入我的 Box（点击取消）' : '标记为已拥有（加入我的 Box）';
      ownBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        toggleOwnedAgent(agent.id);
      });
      rightCluster.append(attrBadge, ownBtn);
      topBadges.appendChild(rightCluster);
      visual.appendChild(topBadges);

      const nameRow = el('div', 'agent-card-name-row');
      nameRow.appendChild(el('div', 'agent-card-name', agent.name));
      const factionLogoHtml = renderFactionLogo(agent.faction, 18);
      if (factionLogoHtml) {
        const logoWrap = el('span', 'card-faction-logo');
        logoWrap.innerHTML = factionLogoHtml;
        nameRow.appendChild(logoWrap);
      }

      const metaEl = el('div', 'agent-card-meta');
      metaEl.append(
        el('span', '', SPECIALTY_META[agent.specialty]?.label || agent.specialty),
        el('span', '', agent.faction)
      );

      card.append(visual, nameRow, metaEl);
      card.addEventListener('click', () => selectAgent(agent.id, true));
      grid.appendChild(card);
    }
  }

  /**
   * 选中代理人并渲染五件套攻略详情页
   * @param {string} agentId 代理人 ID
   * @param {boolean} [shouldScroll=false] 是否滚动聚焦到详情面板
   */
  function selectAgent(agentId, shouldScroll = false) {
    const agent = state.agentMap.get(agentId);
    if (!agent) return;

    state.selectedAgentId = agentId;
    renderAgentGrid();

    const panel = document.getElementById('agent-detail-panel');
    panel.classList.remove('hidden');
    panel.innerHTML = '';

    const elMeta = ELEMENT_META[agent.element] || {};
    const spMeta = SPECIALTY_META[agent.specialty] || {};

    // 1. 头部：肖像名片 + 60级基础数值 + 技能加点
    const header = el('div', 'detail-header');

    const portraitBox = el('div', 'detail-portrait-box');
    portraitBox.style.setProperty('--card-accent', agent.accentColor || '#e9ff2a');
    const portraitWrap = el('div', 'detail-portrait-wrap');
    portraitWrap.innerHTML = renderAgentPortrait(agent, true);
    portraitBox.appendChild(portraitWrap);
    portraitBox.appendChild(el('strong', '', agent.name));

    const factionRow = el('div', 'detail-faction-row');
    const detailFactionLogo = renderFactionLogo(agent.faction, 22);
    if (detailFactionLogo) {
      const fWrap = el('span', '');
      fWrap.innerHTML = detailFactionLogo;
      factionRow.appendChild(fWrap);
    }
    factionRow.appendChild(el('span', 'brand-sub', agent.faction));
    portraitBox.appendChild(factionRow);

    const isOwned = state.ownedAgents.has(agent.id);
    const detailOwnBtn = el(
      'button',
      `btn-box-toggle interactive-bounce${isOwned ? ' owned' : ''}`,
      isOwned ? '★ 已在我的 Box 中' : '☆ 加入我的 Box'
    );
    detailOwnBtn.type = 'button';
    detailOwnBtn.addEventListener('click', () => toggleOwnedAgent(agent.id));
    portraitBox.appendChild(detailOwnBtn);

    const headerRight = el('div', '');
    const titleRow = el('div', 'detail-title-row');
    titleRow.appendChild(el('h3', '', `${agent.name} · 档案与配装`));
    const rankChip = el('span', 'rank-badge-wrap');
    rankChip.innerHTML = renderRankBadge(agent.rank, 22);
    const elChip = el('span', 'tag-chip');
    elChip.innerHTML = `${renderElementIcon(agent.element, 14)} ${elMeta.label || ''}`;
    const spChip = el('span', 'tag-chip');
    spChip.innerHTML = `${renderSpecialtyIcon(agent.specialty, 15)} ${spMeta.label || ''}`;
    titleRow.append(rankChip, elChip, spChip);

    const summary = el('p', 'detail-summary', agent.summary);

    const statsGrid = el('div', 'base-stats-grid');
    const statLabels = [
      ['hp', '基础生命 (Lv60)'],
      ['atk', '基础攻击 (Lv60)'],
      ['def', '基础防御'],
      ['impact', '基础冲击力'],
      ['critRate', '初始暴击率'],
      ['critDmg', '初始暴击伤害'],
      ['anomalyMastery', '异常掌控'],
      ['anomalyProficiency', '异常精通'],
      ['energyRegen', '能量回复']
    ];
    const highlights = new Set(agent.highlightStats || []);

    for (const [key, label] of statLabels) {
      const tile = el('div', `stat-tile${highlights.has(key) ? ' highlight' : ''}`);
      tile.appendChild(el('div', 'stat-tile-label', label));
      const valEl = el('div', 'stat-tile-val', String(agent.baseStatsLv60[key] ?? '-'));
      tile.appendChild(valEl);
      statsGrid.appendChild(tile);
      if (typeof agent.baseStatsLv60[key] === 'number') {
        animateNumber(valEl, agent.baseStatsLv60[key]);
      }
    }

    const skillBar = el('div', 'skill-priority-bar');
    skillBar.appendChild(el('strong', '', '技能加点顺序：'));
    const skillChips = el('div', 'skill-chain-row');
    (agent.skillPriority || []).forEach((sk, idx) => {
      const chip = el('span', 'skill-icon-chip');
      chip.innerHTML = `${renderSkillIcon(sk, 18)}<span>${sk}</span>`;
      skillChips.appendChild(chip);
      if (idx < agent.skillPriority.length - 1) {
        skillChips.appendChild(el('span', 'skill-arrow', '›'));
      }
    });
    skillBar.appendChild(skillChips);

    headerRight.append(titleRow, summary, statsGrid, skillBar);
    header.append(portraitBox, headerRight);
    panel.appendChild(header);

    // 2. 主体四块卡片（音擎、驱动盘、配队、毕业数值自测）
    const sections = el('div', 'detail-sections-grid');

    // 2.1 音擎推荐
    const weaponCard = el('div', 'sub-card');
    weaponCard.appendChild(el('h4', '', '⚡ 音擎（武器）推荐'));
    for (const w of agent.weapons || []) {
      const row = el('div', 'weapon-row');
      const iconWrap = el('div', '');
      iconWrap.innerHTML = renderWEngineIcon(agent.accentColor, w.iconUrl);
      const info = el('div', '');
      const top = el('div', '');
      top.append(el('span', 'tier-pill', w.tier), document.createTextNode(` ${w.name}`));
      info.append(top, el('div', 'brand-sub', w.note));
      row.append(iconWrap, info);
      weaponCard.appendChild(row);
    }

    // 2.2 驱动盘配装推荐
    const discCard = el('div', 'sub-card');
    discCard.appendChild(el('h4', '', '💿 驱动盘（配装）方案'));
    for (const d of agent.discs?.sets || []) {
      const row = el('div', 'disc-set-row');
      const iconWrap = el('div', '');
      iconWrap.innerHTML = renderDiscIcon(d.accent || agent.accentColor, d.iconUrl, d.subIconUrl);
      const info = el('div', '');
      info.append(el('strong', '', d.name), el('div', 'brand-sub', d.note));
      row.append(iconWrap, info);
      discCard.appendChild(row);
    }
    const slots = agent.discs?.mainSlots || {};
    const slotRow = el('div', 'slot-tags');
    slotRow.append(
      el('span', 'slot-tag', `4号位：${slots.slot4 || '-'}`),
      el('span', 'slot-tag', `5号位：${slots.slot5 || '-'}`),
      el('span', 'slot-tag', `6号位：${slots.slot6 || '-'}`)
    );
    discCard.appendChild(slotRow);
    const subLine = el('div', 'brand-sub', `副词条优先级：${agent.discs?.subPriority || '-'}`);
    subLine.style.marginTop = '8px';
    discCard.appendChild(subLine);

    // 2.3 配队推荐（支持互跳队友详情）
    const teamCard = el('div', 'sub-card');
    teamCard.appendChild(el('h4', '', '🤝 配队推荐（点击队友可跳转）'));
    for (const t of agent.teams || []) {
      const tBox = el('div', 'team-card');
      tBox.appendChild(el('strong', '', t.title));
      const avatars = el('div', 'team-avatars');
      avatars.style.marginTop = '6px';

      for (const memberId of t.members || []) {
        const member = state.agentMap.get(memberId);
        const pill = el('button', 'member-pill');
        pill.type = 'button';
        if (member) {
          const avatarHtml = member.avatarUrl
            ? `<img class="member-mini-avatar" src="${member.avatarUrl}" alt="${member.name}" loading="lazy" />`
            : renderElementIcon(member.element, 14);
          const iconSpan = el('span', 'member-avatar-wrap');
          iconSpan.innerHTML = avatarHtml;
          pill.append(iconSpan, document.createTextNode(member.name));
          pill.addEventListener('click', () => selectAgent(member.id, true));
        } else {
          pill.textContent = memberId;
        }
        avatars.appendChild(pill);
      }

      const boo = el('span', 'tag-chip');
      boo.innerHTML = `${renderBangbooIcon(agent.accentColor)} ${t.bangboo || '推荐邦布'}`;
      avatars.appendChild(boo);

      tBox.append(avatars, el('div', 'brand-sub', t.rotation));
      teamCard.appendChild(tBox);
    }

    // 2.4 合格毕业数值展示 & 实时自测
    const gradCard = el('div', 'sub-card');
    gradCard.appendChild(el('h4', '', '📊 合格毕业数值 & 达标自测'));
    const fields = agent.graduation?.checkFields || [];

    const gradTable = el('div', 'grad-table');
    const goodBox = el('div', 'grad-tier-box');
    goodBox.title = '点击一键填入小毕业参考数值';
    goodBox.append(el('strong', '', '小毕业（可稳过周期本）'), el('div', 'grad-tier-hint', '👆 点我一键填入自测'));
    const greatBox = el('div', 'grad-tier-box top');
    greatBox.title = '点击一键填入大毕业参考数值';
    greatBox.append(el('strong', '', '大毕业（高练度参考）'), el('div', 'grad-tier-hint', '👆 点我一键填入自测'));

    for (const f of fields) {
      goodBox.appendChild(el('div', 'brand-sub', `${f.label} ≥ ${f.good}`));
      greatBox.appendChild(el('div', 'brand-sub', `${f.label} ≥ ${f.great}`));
    }
    gradTable.append(goodBox, greatBox);
    gradCard.appendChild(gradTable);

    // 交互自测器
    const checker = el('div', 'grad-checker');
    checker.appendChild(el('strong', '', '输个面板测一测你的练度进度：'));
    const inputsWrap = el('div', 'grad-inputs');
    const inputRefs = [];

    for (const f of fields) {
      const labelEl = el('label', '', f.label);
      const input = document.createElement('input');
      input.type = 'number';
      input.inputMode = 'decimal';
      input.step = 'any';
      input.value = String(f.good);
      inputRefs.push({ field: f, input });
      labelEl.appendChild(input);
      inputsWrap.appendChild(labelEl);
    }

    const statusLine = el('div', 'brand-sub', '');
    const barTrack = el('div', 'grad-bar-track');
    const barFill = el('div', 'grad-bar-fill');
    barTrack.appendChild(barFill);

    const evaluateGraduation = () => {
      if (inputRefs.length === 0) return;
      let totalRatio = 0;
      let allGood = true;
      let allGreat = true;
      for (const { field, input } of inputRefs) {
        const val = Number(input.value) || 0;
        if (val < field.good) allGood = false;
        if (val < field.great) allGreat = false;
        totalRatio += Math.min(1.15, val / field.great);
      }
      const pct = Math.min(100, Math.round((totalRatio / inputRefs.length) * 100));
      barFill.style.width = `${pct}%`;

      if (allGreat) {
        statusLine.textContent = `练度评估：已达到【大毕业】水准（综合进度 ${pct}%）🔥`;
        statusLine.style.color = '#e9ff2a';
      } else if (allGood) {
        statusLine.textContent = `练度评估：已达【小毕业】合格线（综合进度 ${pct}%），可安心实战！`;
        statusLine.style.color = '#2de2e6';
      } else {
        statusLine.textContent = `练度评估：还在养成中（综合进度 ${pct}%），建议优先拉满达标线~`;
        statusLine.style.color = '#ffb800';
      }
    };

    goodBox.addEventListener('click', () => {
      inputRefs.forEach(({ field, input }) => {
        input.value = String(field.good);
      });
      evaluateGraduation();
    });
    greatBox.addEventListener('click', () => {
      inputRefs.forEach(({ field, input }) => {
        input.value = String(field.great);
      });
      evaluateGraduation();
    });

    inputRefs.forEach(({ input }) => input.addEventListener('input', evaluateGraduation));
    checker.append(inputsWrap, statusLine, barTrack);
    gradCard.appendChild(checker);
    if (agent.graduation?.note) {
      const noteEl = el('div', 'brand-sub', agent.graduation.note);
      noteEl.style.marginTop = '8px';
      gradCard.appendChild(noteEl);
    }
    evaluateGraduation();

    sections.append(weaponCard, discCard, teamCard, gradCard);
    panel.appendChild(sections);

    if (shouldScroll) {
      panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  /**
   * 渲染当期危局 & 防卫战线模块
   */
  function renderEndgame() {
    if (!state.endgame) return;

    let modeData = state.endgame.deadlyAssault;
    if (state.endgameMode === 'shiyu') {
      modeData = state.endgame.shiyuDefense;
    } else if (state.endgameMode === 'desperate') {
      modeData = state.endgame.desperateMode;
    }

    const buffsEl = document.getElementById('endgame-buffs');
    buffsEl.innerHTML = '';
    for (const buff of modeData.buffs || []) {
      const card = el('div', 'buff-card tilt-card');
      card.append(el('strong', '', buff.name), el('span', 'brand-sub', buff.plainTip));
      buffsEl.appendChild(card);
    }

    const bossesEl = document.getElementById('endgame-bosses');
    bossesEl.innerHTML = '';
    for (const boss of modeData.bosses || []) {
      const card = el('div', 'boss-card tilt-card');

      const top = el('div', 'boss-top');
      const iconWrap = el('div', '');
      iconWrap.innerHTML = renderBossIcon(boss.accentColor);
      const titleBox = el('div', '');
      titleBox.append(el('div', 'eyebrow', boss.stage), el('strong', '', boss.name));
      top.append(iconWrap, titleBox);
      card.appendChild(top);

      // 弱点与抗性属性条
      const attrRow = el('div', 'attr-relation-row');
      const weakBox = el('div', 'attr-box weak');
      weakBox.appendChild(el('strong', '', '弱点：'));
      for (const w of boss.weaknesses || []) {
        const tag = el('span', 'mini-icon-pill');
        tag.innerHTML = `${renderElementIcon(w, 13)} ${ELEMENT_META[w]?.label || w}`;
        weakBox.appendChild(tag);
      }

      const resistBox = el('div', 'attr-box resist');
      resistBox.appendChild(el('strong', '', '抗性：'));
      for (const r of boss.resistances || []) {
        const tag = el('span', 'mini-icon-pill');
        tag.innerHTML = `${renderElementIcon(r, 13)} ${ELEMENT_META[r]?.label || r}`;
        resistBox.appendChild(tag);
      }
      attrRow.append(weakBox, resistBox);
      card.appendChild(attrRow);

      // 机制要点
      const ul = el('ul', 'tip-list');
      for (const m of boss.mechanics || []) {
        ul.appendChild(el('li', '', m));
      }
      card.appendChild(ul);

      // 推荐阵容（联动我的 Box 显示拥有进度与一键跳转）
      let renderedTeamCount = 0;
      for (const t of boss.teams || []) {
        const members = t.members || [];
        const ownedCount = members.filter((id) => state.ownedAgents.has(id)).length;
        const isComplete = members.length > 0 && ownedCount === members.length;
        if (state.endgameBoxOnly && !isComplete) continue;
        renderedTeamCount += 1;

        const teamRow = el('div', `team-avatars${isComplete ? ' squad-ready' : ''}`);
        teamRow.appendChild(el('span', 'tier-pill', t.label));

        if (state.ownedAgents.size > 0) {
          const matchBadge = el(
            'span',
            `box-match-badge${isComplete ? ' ready' : ''}`,
            isComplete ? '✅ Box 齐活' : `已拥 ${ownedCount}/${members.length}`
          );
          teamRow.appendChild(matchBadge);
        }

        for (const memberId of members) {
          const member = state.agentMap.get(memberId);
          const pill = el('button', `member-pill${state.ownedAgents.has(memberId) ? ' owned-pill' : ''}`);
          pill.type = 'button';
          if (member) {
            const avatarHtml = member.avatarUrl
              ? `<img class="member-mini-avatar" src="${member.avatarUrl}" alt="${member.name}" loading="lazy" />`
              : renderElementIcon(member.element, 13);
            const ic = el('span', 'member-avatar-wrap');
            ic.innerHTML = avatarHtml;
            pill.append(ic, document.createTextNode(member.name));
            pill.addEventListener('click', () => {
              switchView('agents');
              selectAgent(member.id, true);
            });
          } else {
            pill.textContent = memberId;
          }
          teamRow.appendChild(pill);
        }
        card.appendChild(teamRow);
      }

      if (state.endgameBoxOnly && renderedTeamCount === 0) {
        const hint = el(
          'div',
          'brand-sub',
          state.ownedAgents.size === 0
            ? '你还没有在「代理人」页勾选已拥有的角色喵~ 先去点亮几颗星标就能自动配队啦！'
            : '当前 Box 暂未完全凑齐该 Boss 的整队，可取消勾选查看差 1 人的替代方案。'
        );
        hint.style.marginTop = '8px';
        card.appendChild(hint);
      }

      bossesEl.appendChild(card);
    }
  }

  /**
   * 为 3.4 危局强袭战三间自动求解互不抢队友的 Box 分配方案
   */
  function solveSmartSquads() {
    const panel = document.getElementById('smart-squad-panel');
    if (!panel || !state.endgame?.deadlyAssault?.bosses) return;

    panel.classList.remove('hidden');
    panel.innerHTML = '';

    const bosses = state.endgame.deadlyAssault.bosses.slice(0, 3);
    const hasBox = state.ownedAgents.size > 0;

    // 回溯搜索三间无冲突最优分配（优先全员拥有，其次最大化总拥有人数）
    let bestPlan = null;
    let bestScore = -1;

    function dfs(idx, usedSet, chosen, score) {
      if (idx === bosses.length) {
        if (score > bestScore) {
          bestScore = score;
          bestPlan = chosen.slice();
        }
        return;
      }
      const teams = bosses[idx].teams || [];
      let tried = false;
      for (const team of teams) {
        const members = team.members || [];
        if (members.some((m) => usedSet.has(m))) continue;
        tried = true;
        const ownedCnt = hasBox ? members.filter((m) => state.ownedAgents.has(m)).length : members.length;
        const bonus = ownedCnt === members.length ? 10 : ownedCnt * 2;
        members.forEach((m) => usedSet.add(m));
        chosen.push({ boss: bosses[idx], team, ownedCnt });
        dfs(idx + 1, usedSet, chosen, score + bonus);
        chosen.pop();
        members.forEach((m) => usedSet.delete(m));
      }
      if (!tried) {
        chosen.push({ boss: bosses[idx], team: null, ownedCnt: 0 });
        dfs(idx + 1, usedSet, chosen, score);
        chosen.pop();
      }
    }

    dfs(0, new Set(), [], 0);

    const head = el('div', 'panel-head');
    head.appendChild(
      el(
        'h4',
        '',
        hasBox
          ? `⚡ 危局三间无冲突智能排阵（基于你已标记的 ${state.ownedAgents.size} 位角色）`
          : '⚡ 危局三间无冲突推荐示范（未标记 Box 时展示全局无抢人方案）'
      )
    );
    const closeBtn = el('button', 'btn-outline', '收起');
    closeBtn.type = 'button';
    closeBtn.addEventListener('click', () => panel.classList.add('hidden'));
    head.appendChild(closeBtn);
    panel.appendChild(head);

    if (!hasBox) {
      const tip = el(
        'p',
        'brand-sub',
        '提示：去「代理人」图鉴点亮卡片右上角 ☆ 星标加入你的 Box，这里就会严格优先排你真实拥有的三支队伍喵！'
      );
      tip.style.marginBottom = '10px';
      panel.appendChild(tip);
    }

    const planGrid = el('div', 'smart-plan-grid');
    for (const slot of bestPlan || []) {
      const box = el('div', 'smart-plan-item');
      box.appendChild(el('div', 'eyebrow', `${slot.boss.stage} · ${slot.boss.name}`));
      if (slot.team) {
        const row = el('div', 'team-avatars');
        row.style.marginTop = '8px';
        row.appendChild(el('span', 'tier-pill', slot.team.label));
        if (hasBox) {
          const ready = slot.ownedCnt === slot.team.members.length;
          row.appendChild(
            el('span', `box-match-badge${ready ? ' ready' : ''}`, ready ? '✅ 齐活' : `已拥 ${slot.ownedCnt}/${slot.team.members.length}`)
          );
        }
        for (const mid of slot.team.members) {
          row.appendChild(createAgentJumpPill(mid));
        }
        box.appendChild(row);
      } else {
        box.appendChild(el('div', 'brand-sub', '该间暂未找到完全无队友冲突的预设队，建议手动微调辅助位。'));
      }
      planGrid.appendChild(box);
    }
    panel.appendChild(planGrid);
  }

  /**
   * 创建可跳转代理人详情的迷你头像胶囊
   * @param {string} memberId 代理人 ID
   * @returns {HTMLButtonElement} 按钮元素
   */
  function createAgentJumpPill(memberId) {
    const member = state.agentMap.get(memberId);
    const pill = el('button', 'member-pill');
    pill.type = 'button';
    if (member) {
      const avatarHtml = member.avatarUrl
        ? `<img class="member-mini-avatar" src="${member.avatarUrl}" alt="${member.name}" loading="lazy" />`
        : renderElementIcon(member.element, 13);
      const ic = el('span', 'member-avatar-wrap');
      ic.innerHTML = avatarHtml;
      pill.append(ic, document.createTextNode(member.name));
      pill.addEventListener('click', () => {
        switchView('agents');
        selectAgent(member.id, true);
      });
    } else {
      pill.textContent = memberId;
    }
    return pill;
  }

  /**
   * 初始化音擎图鉴统计与筛选
   */
  function initWengineControls() {
    const summaryBox = document.getElementById('wengine-summary');
    if (summaryBox) {
      summaryBox.innerHTML = '';
      const sCnt = state.wengines.filter((w) => w.rarity === 'S').length;
      const aCnt = state.wengines.filter((w) => w.rarity === 'A').length;
      for (const item of [
        { val: state.wengines.length, label: '收录音擎' },
        { val: sCnt, label: 'S 级音擎' },
        { val: aCnt, label: 'A 级音擎' }
      ]) {
        const pill = el('div', 'stat-pill');
        const strong = el('strong', '', '0');
        pill.append(strong, el('span', '', item.label));
        summaryBox.appendChild(pill);
        animateNumber(strong, item.val);
      }
    }

    document.querySelectorAll('#filter-wengine-rarity .filter-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.wengineFilters.rarity = btn.dataset.value;
        document.querySelectorAll('#filter-wengine-rarity .filter-chip').forEach((c) => c.classList.remove('active'));
        btn.classList.add('active');
        renderWengineGrid();
      });
    });

    const spBox = document.getElementById('filter-wengine-specialty');
    if (spBox) {
      spBox.innerHTML = '';
      const makeChip = (val, label, iconHtml) => {
        const btn = el('button', `filter-chip${val === 'all' ? ' active' : ''}`);
        btn.type = 'button';
        btn.dataset.value = val;
        if (iconHtml) {
          const ic = document.createElement('span');
          ic.innerHTML = iconHtml;
          btn.appendChild(ic);
        }
        btn.appendChild(document.createTextNode(label));
        btn.addEventListener('click', () => {
          state.wengineFilters.specialty = val;
          spBox.querySelectorAll('.filter-chip').forEach((c) => c.classList.remove('active'));
          btn.classList.add('active');
          renderWengineGrid();
        });
        return btn;
      };
      spBox.appendChild(makeChip('all', '全部', ''));
      Object.entries(SPECIALTY_META).forEach(([key, meta]) => {
        spBox.appendChild(makeChip(key, meta.label, renderSpecialtyIcon(key, 13)));
      });
    }

    const searchEl = document.getElementById('wengine-search');
    if (searchEl) {
      searchEl.addEventListener('input', () => {
        state.wengineFilters.keyword = searchEl.value.trim().toLowerCase();
        renderWengineGrid();
      });
    }
  }

  /**
   * 渲染音擎图鉴网格
   */
  function renderWengineGrid() {
    const grid = document.getElementById('wengine-grid');
    if (!grid) return;
    grid.innerHTML = '';

    const matched = state.wengines.filter((w) => {
      if (state.wengineFilters.rarity !== 'all' && w.rarity !== state.wengineFilters.rarity) return false;
      if (state.wengineFilters.specialty !== 'all' && w.specialty !== state.wengineFilters.specialty) return false;
      if (state.wengineFilters.keyword) {
        const kw = state.wengineFilters.keyword;
        const text = `${w.name} ${w.enName} ${w.secondStatText}`.toLowerCase();
        if (!text.includes(kw)) return false;
      }
      return true;
    });

    if (matched.length === 0) {
      grid.appendChild(el('div', 'sub-card', '没有找到匹配的音擎喵~'));
      return;
    }

    for (const w of matched) {
      const card = el('div', 'catalog-card wengine-card tilt-card');
      const head = el('div', 'catalog-head');
      const iconBox = el('div', 'catalog-icon-lg');
      iconBox.innerHTML = w.iconUrl
        ? `<img src="${w.iconUrl}" alt="${w.name}" loading="lazy" />`
        : renderWEngineIcon(w.accentColor || '#e9ff2a', '');

      const titleWrap = el('div', 'catalog-title-wrap');
      const nameRow = el('div', 'catalog-name-row');
      const rankWrap = el('span', 'rank-badge-wrap');
      rankWrap.innerHTML = renderRankBadge(w.rarity, 18);
      nameRow.append(rankWrap, el('strong', '', w.name));
      const subRow = el('div', 'brand-sub catalog-sub-inline');
      subRow.innerHTML = `${renderSpecialtyIcon(w.specialty, 13)} <span>${SPECIALTY_META[w.specialty]?.label || w.specialty} · ${w.enName}</span>`;
      titleWrap.append(nameRow, subRow);
      head.append(iconBox, titleWrap);

      const statsBar = el('div', 'catalog-stats-bar');
      statsBar.append(
        el('span', 'stat-chip', `${w.baseLabel} ${w.baseValueLv60}`),
        el('span', 'stat-chip accent', w.secondStatText)
      );

      card.append(head, statsBar);

      if (w.recommendedFor && w.recommendedFor.length > 0) {
        const recRow = el('div', 'catalog-rec-row');
        recRow.appendChild(el('span', 'brand-sub', '推荐：'));
        for (const aid of w.recommendedFor.slice(0, 4)) {
          recRow.appendChild(createAgentJumpPill(aid));
        }
        card.appendChild(recRow);
      }

      grid.appendChild(card);
    }
  }

  /**
   * 初始化驱动盘图鉴统计与搜索
   */
  function initDiscControls() {
    const summaryBox = document.getElementById('disc-summary');
    if (summaryBox) {
      summaryBox.innerHTML = '';
      const pill = el('div', 'stat-pill');
      const strong = el('strong', '', '0');
      pill.append(strong, el('span', '', '全驱动盘套装'));
      summaryBox.appendChild(pill);
      animateNumber(strong, state.discs.length);
    }

    const searchEl = document.getElementById('disc-search');
    if (searchEl) {
      searchEl.addEventListener('input', () => {
        state.discKeyword = searchEl.value.trim().toLowerCase();
        renderDiscGrid();
      });
    }
  }

  /**
   * 渲染驱动盘图鉴网格
   */
  function renderDiscGrid() {
    const grid = document.getElementById('disc-grid');
    if (!grid) return;
    grid.innerHTML = '';

    const matched = state.discs.filter((d) => {
      if (!state.discKeyword) return true;
      const text = `${d.name} ${d.enName} ${d.set2} ${d.set4}`.toLowerCase();
      return text.includes(state.discKeyword);
    });

    if (matched.length === 0) {
      grid.appendChild(el('div', 'sub-card', '没有找到匹配的驱动盘套装喵~'));
      return;
    }

    for (const d of matched) {
      const card = el('div', 'catalog-card disc-card tilt-card');
      const head = el('div', 'catalog-head');
      const iconBox = el('div', 'catalog-icon-lg');
      iconBox.innerHTML = d.iconUrl
        ? `<img src="${d.iconUrl}" alt="${d.name}" loading="lazy" />`
        : renderDiscIcon(d.accentColor || '#2de2e6', '');

      const titleWrap = el('div', 'catalog-title-wrap');
      const nameRow = el('div', 'catalog-name-row');
      nameRow.appendChild(el('strong', '', d.name));
      const subRow = el('div', 'brand-sub', d.enName);
      titleWrap.append(nameRow, subRow);
      head.append(iconBox, titleWrap);

      const set2Chip = el('div', 'stat-chip accent', `2件套：${d.set2}`);
      const set4Box = el('div', 'disc-effect-box', `4件套：${d.set4}`);

      card.append(head, set2Chip, set4Box);

      if (d.recommendedFor && d.recommendedFor.length > 0) {
        const recRow = el('div', 'catalog-rec-row');
        recRow.appendChild(el('span', 'brand-sub', '常见适配：'));
        for (const aid of d.recommendedFor.slice(0, 5)) {
          recRow.appendChild(createAgentJumpPill(aid));
        }
        card.appendChild(recRow);
      }

      grid.appendChild(card);
    }
  }

  /**
   * 初始化邦布图鉴统计与筛选事件
   */
  function initBangbooControls() {
    const summaryBox = document.getElementById('bangboo-summary');
    if (summaryBox) {
      summaryBox.innerHTML = '';
      const sCnt = state.bangboos.filter((b) => b.rank === 'S').length;
      const aCnt = state.bangboos.filter((b) => b.rank === 'A').length;
      for (const item of [
        { val: state.bangboos.length, label: '收录邦布' },
        { val: sCnt, label: 'S 级邦布' },
        { val: aCnt, label: 'A 级邦布' }
      ]) {
        const pill = el('div', 'stat-pill');
        const strong = el('strong', '', '0');
        pill.append(strong, el('span', '', item.label));
        summaryBox.appendChild(pill);
        animateNumber(strong, item.val);
      }
    }

    document.querySelectorAll('#filter-bangboo-rank .filter-chip').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.bangbooFilters.rank = btn.dataset.value;
        document.querySelectorAll('#filter-bangboo-rank .filter-chip').forEach((c) => c.classList.remove('active'));
        btn.classList.add('active');
        renderBangbooGrid();
      });
    });

    const searchInput = document.getElementById('bangboo-search');
    if (searchInput) {
      searchInput.addEventListener('input', () => {
        state.bangbooFilters.keyword = searchInput.value.trim().toLowerCase();
        renderBangbooGrid();
      });
    }
  }

  /**
   * 渲染邦布图鉴网格卡片
   */
  function renderBangbooGrid() {
    const grid = document.getElementById('bangboo-grid');
    if (!grid) return;
    grid.innerHTML = '';

    const matched = state.bangboos.filter((b) => {
      if (state.bangbooFilters.rank !== 'all' && b.rank !== state.bangbooFilters.rank) return false;
      if (state.bangbooFilters.keyword) {
        const hay = `${b.name} ${b.enName} ${b.category} ${b.trigger} ${b.activeSkill} ${b.extraAbility}`.toLowerCase();
        if (!hay.includes(state.bangbooFilters.keyword)) return false;
      }
      return true;
    });

    if (matched.length === 0) {
      grid.appendChild(el('div', 'sub-card', '没有找到匹配的邦布喵~'));
      return;
    }

    for (const b of matched) {
      const card = el('div', 'catalog-card bangboo-card tilt-card');
      const head = el('div', 'catalog-head');

      const iconBox = el('div', 'catalog-icon-lg bangboo-icon-box');
      iconBox.style.setProperty('--item-accent', b.accent || '#e9ff2a');
      iconBox.innerHTML = renderBangbooIcon(b.accent || '#e9ff2a').replace('width="22" height="22"', 'width="42" height="42"');

      const titleWrap = el('div', 'catalog-title-wrap');
      const nameRow = el('div', 'catalog-name-row');
      const rankWrap = el('span', 'rank-badge-wrap');
      rankWrap.innerHTML = renderRankBadge(b.rank, 18);
      nameRow.append(rankWrap, el('strong', '', b.name));
      titleWrap.append(nameRow, el('div', 'brand-sub', `${b.category} · ${b.enName}`));
      head.append(iconBox, titleWrap);

      const triggerChip = el('div', 'stat-chip accent', `触发条件：${b.trigger}`);
      const skillBox = el('div', 'disc-effect-box');
      skillBox.append(
        el('div', '', `⚡ 主动技：${b.activeSkill}`),
        el('div', 'brand-sub', `✨ 额外能力：${b.extraAbility}`)
      );

      card.append(head, triggerChip, skillBox);

      if (b.recommendedFor && b.recommendedFor.length > 0) {
        const recRow = el('div', 'catalog-rec-row');
        recRow.appendChild(el('span', 'brand-sub', '推荐搭档：'));
        for (const aid of b.recommendedFor.slice(0, 5)) {
          recRow.appendChild(createAgentJumpPill(aid));
        }
        card.appendChild(recRow);
      }

      grid.appendChild(card);
    }
  }
  function startEndgameCountdown() {
    const targetEl = document.getElementById('endgame-countdown');
    if (!targetEl || !state.endgame?.cycleEndIso) return;

    const endMs = new Date(state.endgame.cycleEndIso).getTime();
    const tick = () => {
      const diff = endMs - Date.now();
      if (diff <= 0) {
        targetEl.textContent = '周期已结束 · 等待更新';
        return;
      }
      const days = Math.floor(diff / 86400000);
      const hours = Math.floor((diff % 86400000) / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      const pad = (n) => String(n).padStart(2, '0');
      targetEl.textContent = `${days} 天 ${pad(hours)}:${pad(mins)}:${pad(secs)}`;
    };

    tick();
    setInterval(tick, 1000);
  }

  /**
   * 计算双向高亮关联节点集合（点钥匙亮对应藏品，点藏品亮对应钥匙）
   * @param {object} zone 当前摸金区域
   * @param {string} clickedId 被点击的钥匙或藏品 ID
   */
  function highlightTreasureRelation(zone, clickedId) {
    const nextSet = new Set([clickedId]);
    const key = (zone.keys || []).find((k) => k.id === clickedId);
    if (key) {
      (key.unlocks || []).forEach((lid) => nextSet.add(lid));
    }
    const loot = (zone.loots || []).find((l) => l.id === clickedId);
    if (loot && loot.requiredKeyId) {
      nextSet.add(loot.requiredKeyId);
    }
    state.treasureActiveIds = nextSet;
    renderTreasureZone();
  }

  /**
   * 更新摸金全收集进度条显示
   */
  function updateTreasureProgress() {
    if (!state.treasure) return;
    const zones = state.treasure.zones || [];
    let totalKeys = 0;
    let doneKeys = 0;
    let totalLoots = 0;
    let doneLoots = 0;

    for (const z of zones) {
      for (const k of z.keys || []) {
        totalKeys += 1;
        if (state.treasureChecked[k.id]) doneKeys += 1;
      }
      for (const l of z.loots || []) {
        totalLoots += 1;
        if (state.treasureChecked[l.id]) doneLoots += 1;
      }
    }

    document.getElementById('treasure-key-progress').textContent = `钥匙 ${doneKeys}/${totalKeys}`;
    document.getElementById('treasure-loot-progress').textContent = `藏品 ${doneLoots}/${totalLoots}`;
    const total = totalKeys + totalLoots;
    const pct = total > 0 ? Math.round(((doneKeys + doneLoots) / total) * 100) : 0;
    document.getElementById('treasure-total-bar').style.width = `${pct}%`;
  }

  /**
   * 渲染当前选中的摸金区域地图与钥匙/藏品联动卡片
   */
  function renderTreasureZone() {
    if (!state.treasure) return;
    const zones = state.treasure.zones || [];
    const zone = zones.find((z) => z.id === state.treasureZoneId) || zones[0];
    if (!zone) return;

    state.treasureZoneId = zone.id;
    document.getElementById('map-zone-title').textContent = `${zone.name} · 点位路线图`;

    // 1. 交互式 SVG 地图（支持动态路线光点演示）
    const canvas = document.getElementById('interactive-map-canvas');
    canvas.innerHTML = renderTreasureMapSvg(zone, {
      activeIds: state.treasureActiveIds,
      checkedMap: state.treasureChecked,
      animateRoute: state.treasureAnimateRoute
    });
    canvas.querySelectorAll('.map-node').forEach((node) => {
      node.addEventListener('click', () => {
        highlightTreasureRelation(zone, node.dataset.nodeId);
      });
    });

    // 2. 钥匙列表
    const keyNameMap = new Map((zone.keys || []).map((k) => [k.id, k.name]));
    const keysList = document.getElementById('treasure-keys-list');
    keysList.innerHTML = '';

    for (const k of zone.keys || []) {
      const checked = Boolean(state.treasureChecked[k.id]);
      if (state.uncollectedOnly && checked) continue;

      const isActive = state.treasureActiveIds.has(k.id);
      const item = el(
        'div',
        `treasure-item${isActive ? ' linked-active' : ''}${checked ? ' done' : ''}`
      );
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = checked;
      cb.addEventListener('click', (e) => e.stopPropagation());
      cb.addEventListener('change', () => {
        state.treasureChecked[k.id] = cb.checked;
        saveTreasureProgress();
        updateTreasureProgress();
        renderTreasureZone();
      });

      const body = el('div', '');
      body.appendChild(el('div', 'treasure-item-title', `[${k.order}] ${k.name}`));
      body.appendChild(el('div', 'treasure-item-desc', `地点：${k.location}`));
      body.appendChild(el('div', 'treasure-item-desc', `获取方法：${k.howToGet}`));
      item.append(cb, body);
      item.addEventListener('click', () => highlightTreasureRelation(zone, k.id));
      keysList.appendChild(item);
    }

    // 3. 藏品列表
    const lootsList = document.getElementById('treasure-loots-list');
    lootsList.innerHTML = '';

    for (const l of zone.loots || []) {
      const checked = Boolean(state.treasureChecked[l.id]);
      if (state.uncollectedOnly && checked) continue;

      const isActive = state.treasureActiveIds.has(l.id);
      const item = el(
        'div',
        `treasure-item${isActive ? ' linked-active' : ''}${checked ? ' done' : ''}`
      );
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = checked;
      cb.addEventListener('click', (e) => e.stopPropagation());
      cb.addEventListener('change', () => {
        state.treasureChecked[l.id] = cb.checked;
        saveTreasureProgress();
        updateTreasureProgress();
        renderTreasureZone();
      });

      const reqName = keyNameMap.get(l.requiredKeyId) || l.requiredKeyId || '无需钥匙';
      const body = el('div', '');
      body.appendChild(el('div', 'treasure-item-title', `[点位 ${l.order}] ${l.name}`));
      body.appendChild(el('div', 'treasure-item-desc', `位置：${l.location}`));
      body.appendChild(el('div', 'treasure-item-desc', `所需钥匙：${reqName} · ${l.tip}`));
      item.append(cb, body);
      item.addEventListener('click', () => highlightTreasureRelation(zone, l.id));
      lootsList.appendChild(item);
    }

    updateTreasureProgress();
  }

  /**
   * 初始化摸金区域切换栏与勾选操作
   */
  function initTreasureControls() {
    if (!state.treasure) return;
    const zoneTabs = document.getElementById('treasure-zone-tabs');
    zoneTabs.innerHTML = '';

    (state.treasure.zones || []).forEach((zone, idx) => {
      const btn = el('button', `filter-chip${idx === 0 ? ' active' : ''}`, zone.name);
      btn.type = 'button';
      btn.addEventListener('click', () => {
        zoneTabs.querySelectorAll('.filter-chip').forEach((c) => c.classList.remove('active'));
        btn.classList.add('active');
        state.treasureZoneId = zone.id;
        state.treasureActiveIds.clear();
        renderTreasureZone();
      });
      zoneTabs.appendChild(btn);
    });

    const toggleUncollected = document.getElementById('toggle-uncollected-only');
    toggleUncollected.addEventListener('change', () => {
      state.uncollectedOnly = toggleUncollected.checked;
      renderTreasureZone();
    });

    document.getElementById('btn-reset-treasure').addEventListener('click', () => {
      state.treasureChecked = {};
      saveTreasureProgress();
      renderTreasureZone();
    });

    const btnAnimateRoute = document.getElementById('btn-animate-route');
    if (btnAnimateRoute) {
      btnAnimateRoute.addEventListener('click', () => {
        state.treasureAnimateRoute = !state.treasureAnimateRoute;
        btnAnimateRoute.classList.toggle('active-route', state.treasureAnimateRoute);
        btnAnimateRoute.textContent = state.treasureAnimateRoute ? '⏸ 暂停路线动线' : '▶ 播放跑图路线动画';
        renderTreasureZone();
      });
    }

    renderValuableLootTable();
  }

  /**
   * 渲染摸金高价值藏品与安全箱优先塞入表
   */
  function renderValuableLootTable() {
    const wrap = document.getElementById('treasure-valuable-table');
    if (!wrap || !state.treasure?.valuableLoots) return;
    wrap.innerHTML = '';

    const table = document.createElement('table');
    table.className = 'valuable-table';
    table.innerHTML = `
      <thead>
        <tr>
          <th>品质</th>
          <th>高价值藏品 / 道具</th>
          <th>安全箱优先级</th>
          <th>来源与收益</th>
          <th>跑刀实战提示</th>
        </tr>
      </thead>
      <tbody></tbody>
    `;
    const tbody = table.querySelector('tbody');
    for (const item of state.treasure.valuableLoots) {
      const tr = document.createElement('tr');
      const tdTier = el('td', '');
      tdTier.appendChild(el('span', `tier-pill loot-tier-${item.tier.toLowerCase().replace('+', 'plus')}`, item.tier));
      const tdName = el('td', '', item.name);
      tdName.style.fontWeight = '700';
      const tdPrio = el('td', '', item.safeboxPriority);
      const tdSrc = el('td', '', `${item.source}（${item.estValue}）`);
      const tdTip = el('td', 'brand-sub', item.tip);
      tr.append(tdTier, tdName, tdPrio, tdSrc, tdTip);
      tbody.appendChild(tr);
    }
    wrap.appendChild(table);
  }

  /**
   * 绑定并计算菲林攒抽预算
   */
  function initPolyCalculator() {
    const form = document.getElementById('poly-calc-form');
    const resultCard = document.getElementById('poly-calc-result');
    if (!form || !resultCard) return;

    const recalc = () => {
      const poly = Math.max(0, Number(document.getElementById('calc-poly').value) || 0);
      const tapes = Math.max(0, Number(document.getElementById('calc-tapes').value) || 0);
      const days = Math.max(0, Number(document.getElementById('calc-days').value) || 0);
      const pity = Math.min(89, Math.max(0, Number(document.getElementById('calc-pity').value) || 0));
      const hasMonthly = document.getElementById('calc-monthly').checked;
      const isGuaranteed = document.getElementById('calc-guaranteed').checked;
      const includeEndgame = document.getElementById('calc-endgame').checked;

      // 日常活跃 60/天 + 月卡 90/天 + 每周约估零号空洞与活跃 + 周期本保守估算
      const dailyPoly = days * (60 + (hasMonthly ? 90 : 0));
      const weeklyPoly = Math.floor(days / 7) * 160;
      const endgamePoly = includeEndgame ? Math.floor(days / 14) * 1020 : 0;
      const totalPoly = poly + dailyPoly + weeklyPoly + endgamePoly;
      const gainedTapes = Math.floor(totalPoly / 160);
      const totalPulls = tapes + gainedTapes;
      const effectivePulls = totalPulls + pity;

      const neededForGuarantee = isGuaranteed ? 90 : 180;
      const gap = Math.max(0, neededForGuarantee - effectivePulls);

      // 计算获取至少 1 只当期限定 S 级代理人的真实概率（基于 73 抽软保底 + 小保底 50% 机制）
      const calcSProbSinglePity = (pullIndex) => {
        if (pullIndex >= 90) return 1;
        if (pullIndex <= 73) return 0.006;
        return Math.min(1, 0.006 + (pullIndex - 73) * 0.06);
      };
      const estimateUpRate = (budgetPulls, startPity, guaranteed) => {
        if (budgetPulls <= 0) return 0;
        // 离散状态转移：dp[pity][g] 表示已垫 pity 抽、当前是否大保底(g=0/1) 的未出 UP 概率分布
        let dp = Array.from({ length: 90 }, () => [0, 0]);
        dp[Math.min(89, startPity)][guaranteed ? 1 : 0] = 1;
        let winProb = 0;

        for (let step = 0; step < Math.min(budgetPulls, 200); step += 1) {
          const next = Array.from({ length: 90 }, () => [0, 0]);
          for (let p = 0; p < 90; p += 1) {
            for (let g = 0; g <= 1; g += 1) {
              const prob = dp[p][g];
              if (prob === 0) continue;
              const sRate = calcSProbSinglePity(p + 1);
              // 出 S
              if (g === 1) {
                winProb += prob * sRate;
              } else {
                winProb += prob * sRate * 0.5;
                next[0][1] += prob * sRate * 0.5;
              }
              // 未出 S
              if (p + 1 < 90) {
                next[p + 1][g] += prob * (1 - sRate);
              }
            }
          }
          dp = next;
        }
        return Math.min(100, Math.round(winProb * 1000) / 10);
      };

      const upChance = estimateUpRate(totalPulls, pity, isGuaranteed);

      resultCard.innerHTML = '';
      resultCard.appendChild(el('div', 'eyebrow', 'SIGNAL ESTIMATE · 攒抽与出货率测算'));
      resultCard.appendChild(el('div', 'calc-big-num', `${totalPulls} 抽 · ${upChance}% 拿下 UP`));
      resultCard.appendChild(
        el(
          'p',
          'brand-sub',
          `含已有加密母带 ${tapes} 抽 + 预计总菲林 ${totalPoly}（约合 ${gainedTapes} 抽），计入已垫 ${pity} 抽等效 ${effectivePulls} 抽（按 73 抽软保底模型估算）。`
        )
      );

      const verdict = el('div', 'skill-priority-bar');
      verdict.style.marginTop = '14px';
      if (effectivePulls >= neededForGuarantee) {
        verdict.textContent = isGuaranteed
          ? '稳稳拿下！大保底必出当期 UP 代理人~ 🎉'
          : '预算拉满！即使小保底歪了也够直接拿下大保底！🎉';
      } else if (effectivePulls >= 90 && !isGuaranteed) {
        verdict.textContent = `出货概率约 ${upChance}%！已够拼小保底，距离 180 抽必出大保底还差约 ${gap} 抽~`;
      } else {
        verdict.textContent = `当前预算拿下当期 UP 概率约 ${upChance}%，距离必出大保底还差约 ${gap} 抽，活动与新图奖励还能再补一截~`;
      }
      resultCard.appendChild(verdict);
    };

    form.addEventListener('input', recalc);
    form.addEventListener('change', recalc);
    recalc();
  }

  /**
   * 加载全部 JSON 数据并初始化页面
   */
  async function bootstrap() {
    initEffects();
    loadTreasureProgress();
    loadMyBox();

    document.querySelectorAll('.nav-pill').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });

    document.querySelectorAll('#endgame-tabs .sub-tab').forEach((tab) => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('#endgame-tabs .sub-tab').forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');
        state.endgameMode = tab.dataset.mode;
        renderEndgame();
      });
    });

    const toggleBoxOnly = document.getElementById('toggle-endgame-box-only');
    if (toggleBoxOnly) {
      toggleBoxOnly.addEventListener('change', () => {
        state.endgameBoxOnly = toggleBoxOnly.checked;
        renderEndgame();
      });
    }

    const btnSmartSquad = document.getElementById('btn-smart-squad');
    if (btnSmartSquad) {
      btnSmartSquad.addEventListener('click', solveSmartSquads);
    }

    try {
      const [agentsRes, wenginesRes, discsRes, bangboosRes, endgameRes, treasureRes, communityRes] = await Promise.all([
        fetch('data/agents.json?v=3.5.0'),
        fetch('data/wengines.json?v=3.5.0'),
        fetch('data/discs.json?v=3.5.0'),
        fetch('data/bangboos.json?v=3.5.0'),
        fetch('data/endgame.json?v=3.5.0'),
        fetch('data/treasure.json?v=3.5.0'),
        fetch('data/community.json?v=3.5.0')
      ]);

      const agentsJson = await agentsRes.json();
      state.agents = Array.isArray(agentsJson.agents) ? agentsJson.agents : [];
      state.agentMap = new Map(state.agents.map((a) => [a.id, a]));
      const wenginesJson = await wenginesRes.json();
      state.wengines = Array.isArray(wenginesJson.wengines) ? wenginesJson.wengines : [];
      const discsJson = await discsRes.json();
      state.discs = Array.isArray(discsJson.discs) ? discsJson.discs : [];
      const bangboosJson = await bangboosRes.json();
      state.bangboos = Array.isArray(bangboosJson.bangboos) ? bangboosJson.bangboos : [];
      state.endgame = await endgameRes.json();
      state.treasure = await treasureRes.json();
      state.community = await communityRes.json();

      renderRosterSummary();
      buildFilterChips();
      renderAgentGrid();
      if (state.agents[0]) {
        selectAgent(state.agents[0].id, false);
      }

      initWengineControls();
      renderWengineGrid();
      initDiscControls();
      renderDiscGrid();
      initBangbooControls();
      renderBangbooGrid();

      renderEndgame();
      startEndgameCountdown();

      initTreasureControls();
      renderTreasureZone();
      initPolyCalculator();

      if (window.ZzzTools && typeof window.ZzzTools.init === 'function') {
        window.ZzzTools.init({
          agents: state.agents,
          community: state.community
        });
      }
      if (window.ZzzCommunity && typeof window.ZzzCommunity.init === 'function') {
        window.ZzzCommunity.init(state.community);
      }
    } catch (err) {
      console.error('加载攻略数据失败:', err);
    }
  }

  bootstrap();
})();
