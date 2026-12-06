/**
 * 绝区零绳网攻略终端 - 矢量视觉与真实资产混合渲染器
 * 优先渲染本地拉取的高清轻量化 PNG 资源，无资源时自动回退矢量 SVG
 */
(function initZzzIcons(globalScope) {
  'use strict';

  const ELEMENT_META = {
    ice: { label: '冰', color: '#38bdf8', glow: '#7dd3fc' },
    fire: { label: '火', color: '#fb7185', glow: '#fda4af' },
    electric: { label: '电', color: '#2dd4bf', glow: '#5eead4' },
    physical: { label: '物理', color: '#fbbf24', glow: '#fde68a' },
    ether: { label: '以太', color: '#c084fc', glow: '#e9d5ff' },
    wind: { label: '风', color: '#34d399', glow: '#a7f3d0' },
    lumiflux: { label: '流明', color: '#fef08a', glow: '#ffffff' }
  };

  const SPECIALTY_META = {
    attack: { label: '强攻', icon: 'assets/ui/specialty/IconAttack.png' },
    stun: { label: '击破', icon: 'assets/ui/specialty/IconStun.png' },
    anomaly: { label: '异常', icon: 'assets/ui/specialty/IconAnomaly.png' },
    support: { label: '支援', icon: 'assets/ui/specialty/IconSupport.png' },
    defense: { label: '防护', icon: 'assets/ui/specialty/IconDefense.png' },
    rupture: { label: '命破', icon: 'assets/ui/specialty/IconRupture.png' },
    armorer: { label: '锋御', icon: 'assets/ui/specialty/IconArmorer.png' }
  };

  const FACTION_LOGO_MAP = {
    '维多利亚家政': 'assets/ui/faction/IconCampVictoriaHousekeepingCo.png',
    '对空洞特别行动部第六课': 'assets/ui/faction/IconCampH.S.O-S6.png',
    '坎卜斯黑枝': 'assets/ui/faction/IconCampBlackRoot.png',
    '天琴座': 'assets/ui/faction/IconCampStarsOfLyra.png',
    '卡吕冬之子': 'assets/ui/faction/IconCampSonsOfCalydon.png',
    '奥波勒斯小队': 'assets/ui/faction/IconCampObols.png',
    '刑侦特勤组': 'assets/ui/faction/IconCampN.E.P.S..png',
    '云岿山': 'assets/ui/faction/IconCampSuibian.png',
    '反舌鸟': 'assets/ui/faction/IconCampMockingBird.png',
    '达识结社': 'assets/ui/faction/IconCampCovenantOfDayat.png',
    '狡兔屋': 'assets/ui/faction/IconCampGentleHouse.png',
    '白祇重工': 'assets/ui/faction/IconCampBelobogIndustries.png',
    '怪啖屋': 'assets/ui/faction/IconCampSpookShack.png',
    '妄想天使': 'assets/ui/faction/IconCampAngelsOfDelusion.png',
    '法厄同': 'assets/ui/faction/IconCampPhaethon.png'
  };

  const RARITY_ICON_MAP = {
    S: 'assets/ui/rarity/RANK_S.png',
    A: 'assets/ui/rarity/RANK_A.png',
    B: 'assets/ui/rarity/RANK_B.png'
  };

  /**
   * 渲染属性矢量小图标
   * @param {string} elementKey 属性键名
   * @param {number} [size=14] 像素尺寸
   * @returns {string} SVG 字符串
   */
  function renderElementIcon(elementKey, size = 14) {
    const meta = ELEMENT_META[elementKey] || ELEMENT_META.physical;
    const paths = {
      ice: '<polygon points="12,2 15,8 21,9 16,13 18,20 12,16 6,20 8,13 3,9 9,8"/>',
      fire: '<path d="M12 2c2 4 6 6 6 11a6 6 0 1 1-12 0c0-3 2-6 4-8 0 2 1 3 2 3 0-2 0-4 0-6z"/>',
      electric: '<polygon points="13,2 4,14 11,14 10,22 20,10 13,10"/>',
      physical: '<path d="M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/>',
      ether: '<circle cx="12" cy="12" r="4"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3"/>',
      wind: '<path d="M3 9h11a3 3 0 1 0-3-3M3 15h14a3 3 0 1 1-3 3M3 12h8" fill="none" stroke-width="2.2" stroke-linecap="round"/>',
      lumiflux: '<path d="M12 2l2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5z"/>'
    };
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${meta.color}" stroke="${meta.glow}" stroke-width="1.2" aria-hidden="true">${paths[elementKey] || paths.physical}</svg>`;
  }

  /**
   * 渲染官方特性图标（优先使用同源官方 PNG，兜底矢量 SVG）
   * @param {string} specialtyKey 特性键名
   * @param {number} [size=15] 像素尺寸
   * @returns {string} HTML 字符串
   */
  function renderSpecialtyIcon(specialtyKey, size = 15) {
    const meta = SPECIALTY_META[specialtyKey];
    if (meta && meta.icon) {
      return `<img class="ui-official-icon" src="${meta.icon}" width="${size}" height="${size}" alt="${meta.label}" loading="lazy" />`;
    }
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" stroke="currentColor" stroke-width="2" fill="none"/></svg>`;
  }

  /**
   * 渲染官方 S/A/B 级稀有度徽标
   * @param {string} rank 稀有度（S/A/B）
   * @param {number} [size=18] 像素高度
   * @returns {string} HTML 字符串
   */
  function renderRankBadge(rank, size = 18) {
    const key = String(rank || '').toUpperCase();
    const src = RARITY_ICON_MAP[key];
    if (src) {
      return `<img class="ui-rank-badge" src="${src}" height="${size}" alt="${key}级" loading="lazy" />`;
    }
    return `<span class="rank-tag rank-${key}">${key}</span>`;
  }

  /**
   * 渲染官方阵营 Logo 图标
   * @param {string} factionName 阵营中文名称
   * @param {number} [size=22] 像素尺寸
   * @returns {string} HTML 字符串
   */
  function renderFactionLogo(factionName, size = 22) {
    const src = FACTION_LOGO_MAP[factionName];
    if (src) {
      return `<img class="ui-faction-logo" src="${src}" width="${size}" height="${size}" alt="${factionName}" title="${factionName}" loading="lazy" />`;
    }
    return '';
  }

  /**
   * 根据技能名称自动匹配官方技能图标
   * @param {string} skillText 技能文本描述
   * @param {number} [size=18] 像素尺寸
   * @returns {string} HTML 字符串
   */
  function renderSkillIcon(skillText, size = 18) {
    const text = String(skillText || '');
    let src = 'assets/ui/skill/SkillNormal.png';
    if (text.includes('核心')) src = 'assets/ui/skill/SkillCore.png';
    else if (text.includes('终结') || text.includes('连携') || text.includes('大招')) src = 'assets/ui/skill/SkillQTE.png';
    else if (text.includes('特殊') || text.includes('强化E')) src = 'assets/ui/skill/SkillSpecial.png';
    else if (text.includes('支援') || text.includes('招架') || text.includes('弹刀') || text.includes('角力')) src = 'assets/ui/skill/SkillSwitch.png';
    else if (text.includes('闪避')) src = 'assets/ui/skill/SkillEvade.png';
    return `<img class="ui-skill-icon" src="${src}" width="${size}" height="${size}" alt="" loading="lazy" />`;
  }

  /**
   * 渲染代理人图片（卡片使用绳网头像，详情使用半身立绘，无图自动回退 SVG）
   * @param {object} agent 代理人数据对象
   * @param {boolean} [useDetailPortrait=false] 是否使用详情半身立绘
   * @returns {string} HTML 字符串
   */
  function renderAgentPortrait(agent, useDetailPortrait = false) {
    const imgSrc = useDetailPortrait
      ? agent.portraitUrl || agent.avatarUrl
      : agent.avatarUrl || agent.portraitUrl;

    if (imgSrc) {
      return `<img class="${useDetailPortrait ? 'detail-select-img' : 'card-interknot-img'}" src="${imgSrc}" alt="${agent.name}" loading="lazy" />`;
    }

    const el = ELEMENT_META[agent.element] || ELEMENT_META.physical;
    const accent = agent.accentColor || el.color;
    const shortCode = (agent.shortTag || agent.name || 'AG').slice(0, 2);

    if (agent.id === 'sunbringer') {
      return `<svg class="portrait-svg" viewBox="0 0 140 140" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${agent.name}">
        <defs>
          <radialGradient id="sb-glow" cx="50%" cy="42%" r="55%">
            <stop offset="0%" stop-color="#fb7185" stop-opacity="0.45"/>
            <stop offset="100%" stop-color="#11131d" stop-opacity="0.98"/>
          </radialGradient>
        </defs>
        <circle cx="70" cy="70" r="64" fill="url(#sb-glow)" stroke="#fb7185" stroke-width="2"/>
        <polygon points="70,12 78,28 96,22 86,38 54,38 44,22 62,28" fill="#ffb800" fill-opacity="0.85"/>
        <path d="M24 130 C32 94, 108 94, 116 130 Z" fill="#1e1b2e" stroke="#fb7185" stroke-width="2"/>
        <polygon points="24,104 42,84 42,118" fill="none" stroke="#ffb800" stroke-width="2"/>
        <line x1="108" y1="36" x2="108" y2="118" stroke="#fb7185" stroke-width="3" stroke-linecap="round"/>
        <circle cx="70" cy="60" r="25" fill="#fde6d8"/>
        <path d="M43 58 C43 34, 97 34, 97 58 C92 43, 78 41, 70 49 C62 41, 48 43, 43 58 Z" fill="#f8fafc"/>
        <circle cx="60" cy="61" r="3.2" fill="#fb7185"/>
        <circle cx="80" cy="61" r="3.2" fill="#ffb800"/>
        <rect x="86" y="104" width="38" height="17" rx="5" fill="#0b0c10" stroke="#fb7185" stroke-width="1.4"/>
        <text x="105" y="116" text-anchor="middle" fill="#ffb800" font-size="9.5" font-weight="900">3.4 UP</text>
      </svg>`;
    }

    if (agent.id === 'robin') {
      return `<svg class="portrait-svg" viewBox="0 0 140 140" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${agent.name}">
        <defs>
          <radialGradient id="rb-glow" cx="50%" cy="40%" r="55%">
            <stop offset="0%" stop-color="#c084fc" stop-opacity="0.45"/>
            <stop offset="100%" stop-color="#11131d" stop-opacity="0.98"/>
          </radialGradient>
        </defs>
        <circle cx="70" cy="70" r="64" fill="url(#rb-glow)" stroke="#c084fc" stroke-width="2"/>
        <ellipse cx="70" cy="22" rx="28" ry="7" fill="none" stroke="#e9d5ff" stroke-width="2.2"/>
        <path d="M26 130 C34 95, 106 95, 114 130 Z" fill="#f8fafc" fill-opacity="0.92" stroke="#c084fc" stroke-width="2"/>
        <circle cx="70" cy="61" r="25" fill="#fdece2"/>
        <path d="M42 60 C42 32, 98 32, 98 60 C92 44, 78 42, 70 50 C62 42, 48 44, 42 60 Z" fill="#e9d5ff"/>
        <path d="M36 52 Q26 42 35 34 Q42 42 44 54 Z" fill="#f8fafc" stroke="#c084fc" stroke-width="1.4"/>
        <path d="M104 52 Q114 42 105 34 Q98 42 96 54 Z" fill="#f8fafc" stroke="#c084fc" stroke-width="1.4"/>
        <circle cx="60" cy="62" r="3" fill="#2dd4bf"/>
        <circle cx="80" cy="62" r="3" fill="#2dd4bf"/>
        <text x="112" y="34" fill="#e9ff2a" font-size="14" font-weight="900">♪</text>
        <rect x="86" y="104" width="38" height="17" rx="5" fill="#0b0c10" stroke="#c084fc" stroke-width="1.4"/>
        <text x="105" y="116" text-anchor="middle" fill="#e9d5ff" font-size="9.5" font-weight="900">3.4 联动</text>
      </svg>`;
    }

    if (agent.id === 'kafka') {
      return `<svg class="portrait-svg" viewBox="0 0 140 140" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${agent.name}">
        <defs>
          <radialGradient id="kf-glow" cx="50%" cy="42%" r="55%">
            <stop offset="0%" stop-color="#9d4edd" stop-opacity="0.48"/>
            <stop offset="100%" stop-color="#11131d" stop-opacity="0.98"/>
          </radialGradient>
        </defs>
        <circle cx="70" cy="70" r="64" fill="url(#kf-glow)" stroke="#2dd4bf" stroke-width="2"/>
        <path d="M22 38 L52 54 M118 38 L88 54 M26 98 L54 88 M114 98 L86 88" stroke="#2dd4bf" stroke-opacity="0.45" stroke-width="1.5"/>
        <path d="M26 130 C34 96, 106 96, 114 130 Z" fill="#1b1526" stroke="#c084fc" stroke-width="2"/>
        <circle cx="70" cy="62" r="25" fill="#fbe4d8"/>
        <path d="M40 62 C40 31, 100 31, 100 62 C95 44, 78 41, 70 49 C62 41, 45 44, 40 62 Z" fill="#7c2d5c"/>
        <rect x="46" y="45" width="48" height="12" rx="5" fill="#18122b" stroke="#c084fc" stroke-width="1.8"/>
        <circle cx="60" cy="64" r="3" fill="#c084fc"/>
        <circle cx="80" cy="64" r="3" fill="#c084fc"/>
        <rect x="86" y="104" width="38" height="17" rx="5" fill="#0b0c10" stroke="#2dd4bf" stroke-width="1.4"/>
        <text x="105" y="116" text-anchor="middle" fill="#2dd4bf" font-size="9.5" font-weight="900">3.4 联动</text>
      </svg>`;
    }

    return `<svg class="portrait-svg" viewBox="0 0 140 140" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${agent.name}">
      <circle cx="70" cy="70" r="62" fill="#131622" stroke="${accent}" stroke-width="2"/>
      <text x="70" y="78" text-anchor="middle" fill="${accent}" font-size="28" font-weight="900">${shortCode}</text>
    </svg>`;
  }

  /**
   * 渲染音擎图标（优先真实 PNG，缺失时回退矢量球体）
   * @param {string} [accent='#e9ff2a'] 高亮色
   * @param {string} [iconUrl=''] 图片路径
   * @returns {string} HTML 字符串
   */
  function renderWEngineIcon(accent = '#e9ff2a', iconUrl = '') {
    if (iconUrl) {
      return `<div class="asset-icon-frame" style="--item-accent:${accent}"><img class="item-asset-img" src="${iconUrl}" alt="" loading="lazy" /></div>`;
    }
    return `<div class="asset-icon-frame" style="--item-accent:${accent}"><svg width="38" height="38" viewBox="0 0 44 44" aria-hidden="true">
      <circle cx="22" cy="22" r="18" fill="#10131c" stroke="${accent}" stroke-width="2.2"/>
      <circle cx="22" cy="22" r="11" fill="none" stroke="${accent}" stroke-opacity="0.45" stroke-width="1.6" stroke-dasharray="4 3"/>
      <polygon points="22,12 26,22 22,32 18,22" fill="${accent}" fill-opacity="0.85"/>
      <circle cx="22" cy="22" r="3.4" fill="#0b0c10"/>
    </svg></div>`;
  }

  /**
   * 渲染驱动盘双圆盘组合图标（支持 4+2 套装主副双盘展示与悬停旋转）
   * @param {string} [accent='#2de2e6'] 高亮色
   * @param {string} [iconUrl=''] 4件套图标路径
   * @param {string} [subIconUrl=''] 2件套图标路径
   * @returns {string} HTML 字符串
   */
  function renderDiscIcon(accent = '#2de2e6', iconUrl = '', subIconUrl = '') {
    if (iconUrl) {
      const subHtml = subIconUrl
        ? `<img class="disc-sub-img" src="${subIconUrl}" alt="" loading="lazy" />`
        : '';
      return `<div class="disc-stack disc-icon-spin">
        <img class="disc-asset-img" src="${iconUrl}" alt="" loading="lazy" />
        ${subHtml}
      </div>`;
    }
    const subHtml = subIconUrl
      ? `<img class="disc-sub-img" src="${subIconUrl}" alt="" loading="lazy" />`
      : '';
    return `<div class="disc-stack disc-icon-spin"><svg class="disc-asset-img" viewBox="0 0 44 44" aria-hidden="true">
      <circle cx="22" cy="22" r="19" fill="#0e1017" stroke="${accent}" stroke-width="2"/>
      <circle cx="22" cy="22" r="14" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="1" stroke-dasharray="5 3"/>
      <circle cx="22" cy="22" r="8.5" fill="${accent}"/>
      <circle cx="22" cy="22" r="3" fill="#0e1017"/>
    </svg>${subHtml}</div>`;
  }

  /**
   * 渲染邦布头像图标 SVG
   * @param {string} [accent='#e9ff2a'] 耳饰色
   * @returns {string} SVG 字符串
   */
  function renderBangbooIcon(accent = '#e9ff2a') {
    return `<svg width="22" height="22" viewBox="0 0 32 32" aria-hidden="true">
      <path d="M10 11 L8 3 L14 9 Z" fill="#1f2937" stroke="${accent}" stroke-width="1.5"/>
      <path d="M22 11 L24 3 L18 9 Z" fill="#1f2937" stroke="${accent}" stroke-width="1.5"/>
      <ellipse cx="16" cy="19" rx="10" ry="9" fill="#1f2937" stroke="${accent}" stroke-width="1.5"/>
      <circle cx="12.5" cy="18" r="1.8" fill="${accent}"/>
      <circle cx="19.5" cy="18" r="1.8" fill="${accent}"/>
    </svg>`;
  }

  /**
   * 渲染 Boss 警戒徽标 SVG
   * @param {string} [accent='#ff3864'] 警示色
   * @returns {string} SVG 字符串
   */
  function renderBossIcon(accent = '#ff3864') {
    return `<svg width="46" height="46" viewBox="0 0 48 48" aria-hidden="true">
      <polygon points="24,3 44,14 44,34 24,45 4,34 4,14" fill="#161822" stroke="${accent}" stroke-width="2.2"/>
      <polygon points="24,11 35,29 13,29" fill="none" stroke="${accent}" stroke-width="2"/>
      <line x1="24" y1="17" x2="24" y2="23" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="24" cy="26.5" r="1.4" fill="#ffffff"/>
    </svg>`;
  }

  /**
   * 渲染摸金区域交互式 SVG 示意图
   * @param {object} zone 当前区域数据
   * @param {object} state 当前选中及收集状态
   * @returns {string} SVG 字符串
   */
  function renderTreasureMapSvg(zone, state) {
    const rooms = (zone.rooms || [])
      .map(
        (r) => `<g>
          <rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" rx="8" fill="#161b28" stroke="rgba(255,255,255,0.14)" stroke-width="1.5"/>
          <text x="${r.x + 10}" y="${r.y + 18}" fill="#9ca3af" font-size="11" font-weight="700">${r.label}</text>
        </g>`
      )
      .join('');

    const routePathStr =
      zone.routePoints && zone.routePoints.length > 1
        ? zone.routePoints.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p[0]} ${p[1]}`).join(' ')
        : '';

    const routePath = routePathStr
      ? `<path id="treasure-route-path" d="${routePathStr}" fill="none" stroke="#e9ff2a" stroke-opacity="${state.animateRoute ? '0.88' : '0.45'}" stroke-width="${state.animateRoute ? '3' : '2.5'}" stroke-dasharray="6 5"/>`
      : '';

    const routeRunner =
      routePathStr && state.animateRoute
        ? `<g class="route-runner">
            <circle r="8" fill="#e9ff2a" fill-opacity="0.32">
              <animateMotion dur="4.2s" repeatCount="indefinite" path="${routePathStr}" />
            </circle>
            <circle r="4.5" fill="#e9ff2a" stroke="#0b0c10" stroke-width="1.5">
              <animateMotion dur="4.2s" repeatCount="indefinite" path="${routePathStr}" />
            </circle>
          </g>`
        : '';

    const nodes = [
      ...(zone.keys || []).map((k) => ({ ...k, nodeType: 'key' })),
      ...(zone.loots || []).map((l) => ({ ...l, nodeType: 'loot' }))
    ];

    const nodesMarkup = nodes
      .map((node) => {
        const isActive = state.activeIds && state.activeIds.has(node.id);
        const isDone = Boolean(state.checkedMap && state.checkedMap[node.id]);
        const color = node.nodeType === 'key' ? '#ffb800' : '#2de2e6';
        const stroke = isActive ? '#e9ff2a' : '#0b0c10';
        const opacity = isDone ? 0.45 : 1;

        return `<g class="map-node" data-node-id="${node.id}" data-node-type="${node.nodeType}" style="opacity:${opacity}">
          ${isActive ? `<circle cx="${node.x}" cy="${node.y}" r="14" fill="${color}" class="map-node-pulse"/>` : ''}
          <circle cx="${node.x}" cy="${node.y}" r="${isActive ? 11 : 9}" fill="${color}" stroke="${stroke}" stroke-width="${isActive ? 3 : 2}"/>
          <text x="${node.x}" y="${node.y + 3.5}" text-anchor="middle" fill="#0b0c10" font-size="10" font-weight="900">${node.order || (node.nodeType === 'key' ? 'K' : 'L')}</text>
        </g>`;
      })
      .join('');

    return `<svg viewBox="0 0 520 320" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${zone.name} 交互地图">
      <defs>
        <pattern id="map-grid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(255,255,255,0.04)" stroke-width="1"/>
        </pattern>
      </defs>
      <rect width="520" height="320" fill="url(#map-grid)"/>
      ${rooms}
      ${routePath}
      ${routeRunner}
      ${nodesMarkup}
    </svg>`;
  }

  globalScope.ZzzIcons = {
    ELEMENT_META,
    SPECIALTY_META,
    FACTION_LOGO_MAP,
    RARITY_ICON_MAP,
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
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
