/**
 * 绝区零绳网攻略终端 - 矢量视觉图形渲染器
 * 提供属性、特性、代理人肖像、音擎、旋转驱动盘、Boss 警戒徽标及可交互摸金地图 SVG
 */
(function initZzzIcons(globalScope) {
  'use strict';

  const ELEMENT_META = {
    ice: { label: '冰', color: '#38bdf8', glow: '#7dd3fc' },
    fire: { label: '火', color: '#fb7185', glow: '#fda4af' },
    electric: { label: '电', color: '#2dd4bf', glow: '#5eead4' },
    physical: { label: '物理', color: '#fbbf24', glow: '#fde68a' },
    ether: { label: '以太', color: '#c084fc', glow: '#e9d5ff' }
  };

  const SPECIALTY_META = {
    attack: { label: '强攻' },
    stun: { label: '击破' },
    anomaly: { label: '异常' },
    support: { label: '支援' },
    defense: { label: '防护' }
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
      ether: '<circle cx="12" cy="12" r="4"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3"/>'
    };
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${meta.color}" stroke="${meta.glow}" stroke-width="1.2" aria-hidden="true">${paths[elementKey] || paths.physical}</svg>`;
  }

  /**
   * 渲染特性矢量小图标
   * @param {string} specialtyKey 特性键名
   * @param {number} [size=14] 像素尺寸
   * @returns {string} SVG 字符串
   */
  function renderSpecialtyIcon(specialtyKey, size = 14) {
    const paths = {
      attack: '<path d="M4 20L19 5M14 5h5v5M7 13l4 4" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>',
      stun: '<circle cx="12" cy="12" r="8" stroke="currentColor" stroke-width="2" fill="none"/><path d="M8 12h8M12 8v8" stroke="currentColor" stroke-width="2"/>',
      anomaly: '<path d="M12 3l8 9-8 9-8-9z" stroke="currentColor" stroke-width="2" fill="none"/><circle cx="12" cy="12" r="2.5" fill="currentColor"/>',
      support: '<path d="M12 4v16M4 12h16" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
      defense: '<path d="M12 3l7 3v6c0 4.5-3 7.8-7 9-4-1.2-7-4.5-7-9V6z" stroke="currentColor" stroke-width="2" fill="none"/>'
    };
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${paths[specialtyKey] || paths.attack}</svg>`;
  }

  /**
   * 渲染代理人潮流肖像（若提供真实头像链接则优先渲染图片）
   * @param {object} agent 代理人数据对象
   * @returns {string} HTML 字符串
   */
  function renderAgentPortrait(agent) {
    if (agent.avatarUrl) {
      return `<img src="${agent.avatarUrl}" alt="${agent.name}" loading="lazy" />`;
    }

    const el = ELEMENT_META[agent.element] || ELEMENT_META.physical;
    const accent = agent.accentColor || el.color;
    const hair = agent.hairColor || '#1e293b';
    const motif = agent.motif || 'visor';

    let accessory = '';
    if (motif === 'ears') {
      accessory = `<polygon points="36,36 46,16 58,34" fill="${hair}" stroke="${accent}" stroke-width="2"/>
                   <polygon points="84,34 96,16 104,36" fill="${hair}" stroke="${accent}" stroke-width="2"/>`;
    } else if (motif === 'visor') {
      accessory = `<rect x="44" y="48" width="52" height="15" rx="6" fill="#0b0c10" stroke="${accent}" stroke-width="2.5"/>
                   <line x1="50" y1="55" x2="90" y2="55" stroke="${accent}" stroke-width="2" stroke-dasharray="6 3"/>`;
    } else if (motif === 'halo') {
      accessory = `<ellipse cx="70" cy="20" rx="26" ry="7" fill="none" stroke="${accent}" stroke-width="2.5"/>`;
    } else {
      accessory = `<path d="M40 36 L70 22 L100 36" fill="none" stroke="${accent}" stroke-width="3" stroke-linecap="round"/>`;
    }

    const shortCode = (agent.shortTag || agent.name || 'AG').slice(0, 2);

    return `<svg class="portrait-svg" viewBox="0 0 140 140" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${agent.name}">
      <defs>
        <linearGradient id="bg-${agent.id}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${accent}" stop-opacity="0.34"/>
          <stop offset="100%" stop-color="#0d1018" stop-opacity="0.95"/>
        </linearGradient>
      </defs>
      <circle cx="70" cy="70" r="62" fill="url(#bg-${agent.id})" stroke="${accent}" stroke-opacity="0.4" stroke-width="1.5"/>
      <path d="M26 128 C32 96, 108 96, 114 128 Z" fill="#181c28" stroke="${accent}" stroke-width="2"/>
      <path d="M54 98 L70 118 L86 98" fill="none" stroke="${accent}" stroke-width="2.5"/>
      ${accessory}
      <circle cx="70" cy="60" r="27" fill="#f8e3d4"/>
      <path d="M41 58 C41 34, 99 34, 99 58 C95 44, 78 40, 70 48 C62 40, 45 44, 41 58 Z" fill="${hair}"/>
      <circle cx="59" cy="61" r="3.4" fill="${accent}"/>
      <circle cx="81" cy="61" r="3.4" fill="${accent}"/>
      <path d="M64 73 Q70 78 76 73" fill="none" stroke="#b45309" stroke-width="2" stroke-linecap="round"/>
      <rect x="92" y="102" width="34" height="18" rx="5" fill="#0b0c10" stroke="${accent}" stroke-width="1.5"/>
      <text x="109" y="115" text-anchor="middle" fill="${accent}" font-size="10" font-weight="900">${shortCode}</text>
    </svg>`;
  }

  /**
   * 渲染音擎核心图标 SVG
   * @param {string} [accent='#e9ff2a'] 高亮色
   * @returns {string} SVG 字符串
   */
  function renderWEngineIcon(accent = '#e9ff2a') {
    return `<svg width="38" height="38" viewBox="0 0 44 44" aria-hidden="true">
      <circle cx="22" cy="22" r="18" fill="#10131c" stroke="${accent}" stroke-width="2"/>
      <circle cx="22" cy="22" r="10" fill="${accent}" fill-opacity="0.22" stroke="${accent}" stroke-width="1.5"/>
      <path d="M6 22 Q22 14 38 22" fill="none" stroke="#ffffff" stroke-opacity="0.7" stroke-width="1.8"/>
      <circle cx="22" cy="22" r="4" fill="${accent}"/>
    </svg>`;
  }

  /**
   * 渲染驱动盘黑胶唱片图标 SVG（配合 CSS 悬停旋转动画）
   * @param {string} [accent='#2de2e6'] 唱片标签色
   * @returns {string} SVG 字符串
   */
  function renderDiscIcon(accent = '#2de2e6') {
    return `<div class="disc-icon-spin"><svg width="38" height="38" viewBox="0 0 44 44" aria-hidden="true">
      <circle cx="22" cy="22" r="19" fill="#0e1017" stroke="rgba(255,255,255,0.22)" stroke-width="1.5"/>
      <circle cx="22" cy="22" r="14" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="1"/>
      <circle cx="22" cy="22" r="9" fill="${accent}"/>
      <circle cx="22" cy="22" r="3" fill="#0e1017"/>
    </svg></div>`;
  }

  /**
   * 渲染邦布头像图标 SVG
   * @param {string} [accent='#e9ff2a'] 耳饰色
   * @returns {string} SVG 字符串
   */
  function renderBangbooIcon(accent = '#e9ff2a') {
    return `<svg width="24" height="24" viewBox="0 0 32 32" aria-hidden="true">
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
   * @param {object} state 当前选中及收集状态：{ activeId, checkedMap }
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

    const routePath =
      zone.routePoints && zone.routePoints.length > 1
        ? `<polyline points="${zone.routePoints.map((p) => `${p[0]},${p[1]}`).join(' ')}" fill="none" stroke="#e9ff2a" stroke-opacity="0.45" stroke-width="2.5" stroke-dasharray="6 5"/>`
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
      ${nodesMarkup}
    </svg>`;
  }

  globalScope.ZzzIcons = {
    ELEMENT_META,
    SPECIALTY_META,
    renderElementIcon,
    renderSpecialtyIcon,
    renderAgentPortrait,
    renderWEngineIcon,
    renderDiscIcon,
    renderBangbooIcon,
    renderBossIcon,
    renderTreasureMapSvg
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
