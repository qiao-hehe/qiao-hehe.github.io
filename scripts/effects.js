/**
 * 绝区零绳网攻略终端 - 交互动效引擎
 * 负责：3D 卡片鼠标追踪倾斜与高光、点击火花粒子、数字滚动增长及看板喵互动台词
 */
(function initZzzEffects(globalScope) {
  'use strict';

  const SPARK_COLORS = ['#e9ff2a', '#2de2e6', '#ffb800', '#ffffff'];

  const MASCOT_LINES = [
    '鼠标划过驱动盘图标会自己转起来哦喵~ (=^･ω･^=)',
    '点一点摸金地图上的亮点，钥匙和藏品会自动连线亮起来！',
    '所有数据都抽离在 JSON 文件里，新版本改两行字就自动更新啦~',
    '在角色详情页最下面输入你的面板，能直接测算达没达标哦！',
    '乔禾禾的绳网小站正在营业中，记得多戳戳各种卡片看看动效~ 🐾'
  ];

  let mascotIndex = 0;

  /**
   * 绑定全局鼠标追踪 3D 倾斜与动态光斑效果
   */
  function bindTiltEffects() {
    document.addEventListener('mousemove', (event) => {
      const card = event.target?.closest?.('.tilt-card, .agent-card');
      if (!card) return;

      const rect = card.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const px = (event.clientX - rect.left) / rect.width;
      const py = (event.clientY - rect.top) / rect.height;

      const rotateY = (px - 0.5) * 9;
      const rotateX = (0.5 - py) * 9;

      card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
      card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
      card.style.transform = `perspective(720px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-3px)`;
    });

    document.addEventListener('mouseout', (event) => {
      const card = event.target?.closest?.('.tilt-card, .agent-card');
      if (!card) return;
      if (event.relatedTarget && card.contains(event.relatedTarget)) return;
      card.style.transform = '';
    });
  }

  /**
   * 在指定屏幕坐标生成霓虹点击火花粒子
   * @param {number} clientX 横坐标
   * @param {number} clientY 纵坐标
   */
  function spawnClickSparks(clientX, clientY) {
    const count = 7;
    for (let i = 0; i < count; i += 1) {
      const spark = document.createElement('span');
      spark.className = 'click-spark';
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const distance = 20 + Math.random() * 24;
      const dx = Math.cos(angle) * distance;
      const dy = Math.sin(angle) * distance;

      spark.style.left = `${clientX}px`;
      spark.style.top = `${clientY}px`;
      spark.style.backgroundColor = SPARK_COLORS[i % SPARK_COLORS.length];
      spark.style.setProperty('--dx', `${dx.toFixed(1)}px`);
      spark.style.setProperty('--dy', `${dy.toFixed(1)}px`);

      document.body.appendChild(spark);
      setTimeout(() => spark.remove(), 580);
    }
  }

  /**
   * 绑定可交互元素的点击火花反馈
   */
  function bindClickSparks() {
    document.addEventListener('click', (event) => {
      const target = event.target?.closest?.(
        'button, .agent-card, .treasure-item, .map-node, .filter-chip, .sub-tab'
      );
      if (!target) return;
      if (event.clientX === 0 && event.clientY === 0) return;
      spawnClickSparks(event.clientX, event.clientY);
    });
  }

  /**
   * 数字滚动增长动效
   * @param {HTMLElement} el 目标节点
   * @param {number} targetVal 目标数值
   * @param {string} [suffix=''] 后缀单位
   */
  function animateNumber(el, targetVal, suffix = '') {
    if (!el) return;
    const end = Number(targetVal);
    if (Number.isNaN(end)) {
      el.textContent = `${targetVal}${suffix}`;
      return;
    }

    const isFloat = !Number.isInteger(end);
    const startTime = performance.now();
    const duration = 380;

    function frame(now) {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const val = end * eased;
      el.textContent = `${isFloat ? val.toFixed(1) : Math.round(val)}${suffix}`;
      if (progress < 1) {
        requestAnimationFrame(frame);
      }
    }

    requestAnimationFrame(frame);
  }

  /**
   * 绑定右下角看板喵随机互动台词
   */
  function bindMascot() {
    const dock = document.getElementById('mascot-dock');
    const msgEl = document.getElementById('mascot-msg');
    const logo = document.getElementById('brand-logo');
    if (!dock || !msgEl) return;

    const cycleLine = () => {
      mascotIndex = (mascotIndex + 1) % MASCOT_LINES.length;
      msgEl.textContent = MASCOT_LINES[mascotIndex];
    };

    dock.addEventListener('click', cycleLine);
    if (logo) {
      logo.addEventListener('click', cycleLine);
    }
  }

  /**
   * 启动全部界面动效
   */
  function init() {
    bindTiltEffects();
    bindClickSparks();
    bindMascot();
  }

  globalScope.ZzzEffects = {
    init,
    animateNumber,
    spawnClickSparks
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
