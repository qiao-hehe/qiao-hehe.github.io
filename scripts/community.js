/**
 * 绝区零绳网攻略终端 - 绳网社区资料库与私人攻略墙模块
 * 包含：3.4 兑换码一键复制板、官方与攻略传送门、3.4 社区共识精华贴、黑话词典搜索、个人本地笔记/视频收藏夹
 */
(function initZzzCommunity(globalScope) {
  'use strict';

  const NOTES_STORAGE_KEY = 'qiaohehe_zzz_personal_notes_v1';

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  /**
   * 复制文本到剪贴板并提供按钮反馈
   */
  async function copyTextWithFeedback(text, btn) {
    const oldText = btn.textContent;
    try {
      await navigator.clipboard.writeText(text);
      btn.textContent = '✅ 已复制';
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      btn.textContent = '✅ 已复制';
    }
    setTimeout(() => {
      btn.textContent = oldText;
    }, 1500);
  }

  /**
   * 渲染顶部统计数据胶囊
   */
  function renderSummary(data) {
    const box = document.getElementById('community-summary');
    if (!box || !data) return;
    box.innerHTML = '';

    const portalCount = (data.portals || []).reduce((acc, g) => acc + (g.items?.length || 0), 0);
    const activeCodes = (data.redeemCodes || []).filter((c) => c.status !== 'expired').length;
    const items = [
      { val: portalCount, label: '精选社区站点' },
      { val: activeCodes, label: '可用/待测兑换码' },
      { val: (data.glossary || []).length, label: '社区黑话词条' }
    ];

    for (const it of items) {
      const pill = el('div', 'stat-pill');
      pill.append(el('strong', '', String(it.val)), el('span', '', it.label));
      box.appendChild(pill);
    }
  }

  /**
   * 渲染社区全板块内容
   * @param {object} data community.json 数据对象
   */
  function init(data) {
    const root = document.getElementById('community-root');
    if (!root || !data) return;

    renderSummary(data);
    root.innerHTML = '';

    // 1. 3.4 兑换码一键复制板
    const codeCard = el('div', 'sub-card community-section');
    const codeHead = el('div', 'panel-head');
    codeHead.append(
      el('h3', '', '🎁 菲林兑换码速查板（一键复制）'),
      el('span', 'hint-chip', `更新日期：${data.updatedAt || '3.4'}`)
    );
    codeCard.appendChild(codeHead);

    const codeGrid = el('div', 'redeem-grid');
    for (const item of data.redeemCodes || []) {
      const tile = el('div', `redeem-tile status-${item.status || 'check'}`);
      const top = el('div', 'redeem-top');
      top.appendChild(el('code', 'redeem-code', item.code));

      const statusLabel =
        item.status === 'active' ? '常驻有效' : item.status === 'expired' ? '已过期留档' : '3.4 福利码';
      top.appendChild(el('span', `tier-pill redeem-status-${item.status}`, statusLabel));

      if (item.status !== 'expired') {
        const copyBtn = el('button', 'btn-outline btn-copy-code', '复制');
        copyBtn.type = 'button';
        copyBtn.addEventListener('click', () => copyTextWithFeedback(item.code, copyBtn));
        top.appendChild(copyBtn);
      }

      tile.append(
        top,
        el('div', 'redeem-reward', `奖励：${item.reward}`),
        el('div', 'brand-sub', `${item.region} · ${item.note}`)
      );
      codeGrid.appendChild(tile);
    }
    codeCard.appendChild(codeGrid);
    root.appendChild(codeCard);

    // 2. 官方阵地与硬核攻略传送门
    const portalWrap = el('div', 'community-portals-wrap');
    for (const group of data.portals || []) {
      const sec = el('div', 'sub-card community-section');
      sec.appendChild(el('h3', '', `🌐 ${group.group}`));
      const grid = el('div', 'portal-grid');
      for (const p of group.items || []) {
        const a = document.createElement('a');
        a.className = 'portal-tile tilt-card';
        a.href = p.url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';

        const pTop = el('div', 'portal-top');
        pTop.append(el('strong', '', p.name), el('span', 'tier-pill', p.tag));
        a.append(pTop, el('p', 'brand-sub', p.desc));
        grid.appendChild(a);
      }
      sec.appendChild(grid);
      portalWrap.appendChild(sec);
    }
    root.appendChild(portalWrap);

    // 3. 3.4 社区共识精选情报墙
    const guideSec = el('div', 'sub-card community-section');
    guideSec.appendChild(el('h3', '', '📌 3.4「长日终尽」社区共识 ＆ 避坑干货贴'));
    const guideGrid = el('div', 'guide-post-grid');
    for (const g of data.guides || []) {
      const post = el('article', 'guide-post-card tilt-card');
      post.style.setProperty('--card-accent', g.accent || '#e9ff2a');
      const head = el('div', 'guide-post-head');
      head.append(el('span', 'tier-pill', g.tag), el('strong', '', g.title));
      const sum = el('p', 'guide-post-summary', g.summary);
      const ul = el('ul', 'tip-list');
      for (const b of g.bullets || []) {
        ul.appendChild(el('li', '', b));
      }
      post.append(head, sum, ul);
      guideGrid.appendChild(post);
    }
    guideSec.appendChild(guideGrid);
    root.appendChild(guideSec);

    // 4. 绝区零社区黑话词典（实时检索）
    const glossSec = el('div', 'sub-card community-section');
    const glossHead = el('div', 'panel-head');
    glossHead.appendChild(el('h3', '', '📖 绝区零社区黑话 ＆ 机制词典'));
    const glossInput = document.createElement('input');
    glossInput.type = 'text';
    glossInput.className = 'glossary-search-input';
    glossInput.placeholder = '搜黑话（如：0+1、合轴、锐化、紊乱、跑刀）...';
    glossHead.appendChild(glossInput);
    glossSec.appendChild(glossHead);

    const glossGrid = el('div', 'glossary-grid');
    const renderGlossary = (kw = '') => {
      glossGrid.innerHTML = '';
      const q = kw.trim().toLowerCase();
      const matched = (data.glossary || []).filter(
        (g) => !q || `${g.term} ${g.cat} ${g.desc}`.toLowerCase().includes(q)
      );
      if (matched.length === 0) {
        glossGrid.appendChild(el('div', 'brand-sub', '没搜到这个黑话词条喵~'));
        return;
      }
      for (const g of matched) {
        const card = el('div', 'glossary-item');
        const gTop = el('div', 'glossary-top');
        gTop.append(el('strong', '', g.term), el('span', 'stat-chip', g.cat));
        card.append(gTop, el('p', 'brand-sub', g.desc));
        glossGrid.appendChild(card);
      }
    };
    glossInput.addEventListener('input', () => renderGlossary(glossInput.value));
    renderGlossary();
    glossSec.appendChild(glossGrid);
    root.appendChild(glossSec);

    // 5. 禾禾的私人绳网收藏夹 / 攻略笔记（本地 localStorage 持久化）
    const noteSec = el('div', 'sub-card community-section');
    noteSec.appendChild(el('h3', '', '📝 我的私人绳网书签 ＆ 排轴笔记（仅存本地浏览器）'));
    const noteForm = el('form', 'note-form');
    noteForm.innerHTML = `
      <input id="note-title" type="text" placeholder="笔记标题或视频名称（如：挽昼绝境 3w 分合轴教学）" required />
      <input id="note-url" type="url" placeholder="可选：贴上 B 站 / 米游社 / NGA 攻略链接（https://...）" />
      <input id="note-body" type="text" placeholder="简短记录打法要点、配队或备注..." />
      <button type="submit" class="btn-primary interactive-bounce">+ 添加收藏</button>
    `;
    noteSec.appendChild(noteForm);

    const noteList = el('div', 'personal-note-list');
    let notes = [];
    try {
      const raw = localStorage.getItem(NOTES_STORAGE_KEY);
      notes = raw ? JSON.parse(raw) : [];
    } catch {
      notes = [];
    }

    const saveNotes = () => {
      try {
        localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(notes));
      } catch {
        // 忽略存储限制
      }
    };

    const renderNotes = () => {
      noteList.innerHTML = '';
      if (notes.length === 0) {
        noteList.appendChild(
          el('div', 'brand-sub', '目前还没有个人收藏笔记~ 刷到 B 站神仙排轴或想记自己的配队心得，随时贴在这里就不会丢啦喵！')
        );
        return;
      }
      for (const n of notes) {
        const item = el('div', 'personal-note-item');
        const top = el('div', 'personal-note-top');
        const titleEl = el('strong', '', n.title);
        const delBtn = el('button', 'btn-outline btn-del-note', '删除');
        delBtn.type = 'button';
        delBtn.addEventListener('click', () => {
          notes = notes.filter((x) => x.id !== n.id);
          saveNotes();
          renderNotes();
        });
        top.append(titleEl, delBtn);
        item.appendChild(top);

        if (n.body) {
          item.appendChild(el('div', 'brand-sub', n.body));
        }
        if (n.url && /^https?:\/\//i.test(n.url)) {
          const link = document.createElement('a');
          link.className = 'note-link';
          link.href = n.url;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          link.textContent = `🔗 打开原链接：${n.url}`;
          item.appendChild(link);
        }
        noteList.appendChild(item);
      }
    };

    noteForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const titleInput = document.getElementById('note-title');
      const urlInput = document.getElementById('note-url');
      const bodyInput = document.getElementById('note-body');
      const title = titleInput.value.trim();
      if (!title) return;
      notes.unshift({
        id: `n-${Date.now()}`,
        title,
        url: urlInput.value.trim(),
        body: bodyInput.value.trim()
      });
      saveNotes();
      titleInput.value = '';
      urlInput.value = '';
      bodyInput.value = '';
      renderNotes();
    });

    renderNotes();
    noteSec.appendChild(noteList);
    root.appendChild(noteSec);
  }

  globalScope.ZzzCommunity = { init };
})(typeof globalThis !== 'undefined' ? globalThis : window);
