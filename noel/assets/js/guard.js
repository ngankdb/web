(() => {
  const _ns = (window.__x9 = window.__x9 || {});

  // =========================================================================
  // CẤU HÌNH BẢO VỆ RUNTIME (có thể chỉnh trực tiếp hoặc qua guard.config.js)
  // Khi chạy bản production, đặt DEV_MODE = false và thêm tên miền thật của bạn.
  // =========================================================================
  const CONFIG = window.__GUARD_CONFIG__ || {
    DEV_MODE: false,
    ALLOWED_DOMAINS: ['tenmiencuaban.com', 'www.tenmiencuaban.com', 'localhost', '127.0.0.1'],
    ALLOW_LOCAL_FILE: true,
    ALLOW_IFRAME_ORIGINS: [],
    ENABLE_DOMAIN_LOCK: true,
    ENABLE_ANTI_IFRAME: true,
    ENABLE_DEVTOOLS_GUARD: true,
    DEVTOOLS_CHECK_INTERVAL_MS: 1500,
    DEVTOOLS_SIZE_THRESHOLD: 170
  };

  let lockedOut = false;
  let guardTimer = 0;

  const isTouchDevice = () =>
    'ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0;

  const isLocalHost = (host) =>
    !host || host === 'localhost' || host === '127.0.0.1' || host === '::1';

  const isDomainAllowed = () => {
    if (!CONFIG.ENABLE_DOMAIN_LOCK || CONFIG.DEV_MODE) return true;
    if (location.protocol === 'file:' && CONFIG.ALLOW_LOCAL_FILE) return true;
    const host = (location.hostname || '').toLowerCase();
    if (!host) return true;
    return CONFIG.ALLOWED_DOMAINS.some((d) => {
      const target = String(d).toLowerCase().trim();
      return host === target || host.endsWith('.' + target);
    });
  };

  const isIframeAllowed = () => {
    if (!CONFIG.ENABLE_ANTI_IFRAME || CONFIG.DEV_MODE) return true;
    if (window.top === window.self) return true;
    if (!CONFIG.ALLOW_IFRAME_ORIGINS || !CONFIG.ALLOW_IFRAME_ORIGINS.length) {
      return false;
    }
    try {
      const ref = document.referrer ? new URL(document.referrer).origin : '';
      return CONFIG.ALLOW_IFRAME_ORIGINS.includes(ref);
    } catch (_) {
      return false;
    }
  };

  const createShieldOverlay = (title, message) => {
    let el = document.getElementById('guard-shield-overlay');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'guard-shield-overlay';
    el.className = 'guard-shield-overlay';
    el.setAttribute('role', 'alert');
    el.innerHTML =
      '<div class="guard-shield-card">' +
      '<div class="guard-shield-kicker">BẢO VỆ MÃ NGUỒN</div>' +
      '<h2 class="guard-shield-title"></h2>' +
      '<p class="guard-shield-desc"></p>' +
      '</div>';
    el.querySelector('.guard-shield-title').textContent = title;
    el.querySelector('.guard-shield-desc').textContent = message;
    document.body.appendChild(el);
    return el;
  };

  const lockExperience = (title, message, softBlurOnly) => {
    if (lockedOut) return;
    lockedOut = true;

    if (_ns.scene3d && typeof _ns.scene3d.pause === 'function') {
      _ns.scene3d.pause();
    }
    if (_ns.stopBgm) _ns.stopBgm();
    if (_ns.stopScream) _ns.stopScream();
    if (_ns.stopScare) _ns.stopScare();

    document.documentElement.classList.add('guard-locked');
    if (!softBlurOnly) {
      const stage = document.getElementById('main-stage');
      if (stage) stage.style.visibility = 'hidden';
      const scare = document.getElementById('scare-overlay');
      if (scare) scare.style.display = 'none';
    }
    createShieldOverlay(title, message);

    try {
      console.clear();
    } catch (_) {}
  };

  const unlockExperience = () => {
    if (!lockedOut) return;
    lockedOut = false;
    document.documentElement.classList.remove('guard-locked');
    const stage = document.getElementById('main-stage');
    if (stage) stage.style.visibility = '';
    const el = document.getElementById('guard-shield-overlay');
    if (el) el.remove();
    if (_ns.scene3d && typeof _ns.scene3d.resume === 'function') {
      _ns.scene3d.resume();
    }
  };

  // 1. Chặn sao chép, kéo thả, chuột phải, in trang (không chặn pointerdown/touchstart)
  const blockEvent = (e) => {
    if (CONFIG.DEV_MODE) return;
    e.preventDefault();
    return false;
  };

  ['contextmenu', 'selectstart', 'dragstart', 'copy', 'cut'].forEach((ev) => {
    document.addEventListener(ev, blockEvent, { capture: true });
  });

  window.addEventListener('beforeprint', (e) => {
    if (CONFIG.DEV_MODE) return;
    e.preventDefault();
    document.documentElement.classList.add('guard-print-block');
  });

  window.addEventListener('afterprint', () => {
    document.documentElement.classList.remove('guard-print-block');
  });

  // 2. Chặn phím tắt mở DevTools & lưu nguồn trên Windows + macOS
  document.addEventListener(
    'keydown',
    (e) => {
      if (CONFIG.DEV_MODE) return;
      const k = (e.key || '').toLowerCase();
      const mod = e.ctrlKey || e.metaKey;
      const isF12 = e.key === 'F12' || e.keyCode === 123;
      const isWinDevTools = mod && e.shiftKey && (k === 'i' || k === 'j' || k === 'c' || k === 'k');
      const isMacDevTools = e.metaKey && e.altKey && (k === 'i' || k === 'j' || k === 'c' || k === 'u');
      const isSourceOrSave = mod && (k === 'u' || k === 's' || k === 'p');

      if (isF12 || isWinDevTools || isMacDevTools || isSourceOrSave) {
        e.preventDefault();
        e.stopPropagation();
        return false;
      }
    },
    { capture: true }
  );

  // 3. Phát hiện DevTools nhẹ (1500ms, bỏ qua mobile & zoom bất thường, không vòng lặp debugger)
  const checkDevTools = () => {
    if (CONFIG.DEV_MODE || !CONFIG.ENABLE_DEVTOOLS_GUARD) return;
    if (isTouchDevice()) return;

    const dpr = window.devicePixelRatio || 1;
    const threshold = CONFIG.DEVTOOLS_SIZE_THRESHOLD || 170;
    const widthGap = Math.abs(window.outerWidth - window.innerWidth * dpr);
    const heightGap = Math.abs(window.outerHeight - window.innerHeight * dpr);
    // Dùng ngưỡng kép (cả raw và scale) để tránh báo nhầm khi người dùng zoom trình duyệt
    const rawW = Math.abs(window.outerWidth - window.innerWidth);
    const rawH = Math.abs(window.outerHeight - window.innerHeight);

    const dockedOpen =
      (rawW > threshold && widthGap > threshold) ||
      (rawH > threshold && heightGap > threshold);

    let timingOpen = false;
    try {
      const t0 = performance.now();
      const probe = new Image();
      Object.defineProperty(probe, 'id', {
        get() {
          timingOpen = true;
          return '';
        }
      });
      console.debug(probe);
      if (performance.now() - t0 > 90) {
        timingOpen = true;
      }
    } catch (_) {}

    if (dockedOpen || timingOpen) {
      lockExperience(
        'Nội dung đang được bảo vệ',
        'Vui lòng đóng công cụ nhà phát triển (DevTools) để tiếp tục trải nghiệm hộp quà Giáng Sinh.',
        true
      );
    } else if (lockedOut && isDomainAllowed() && isIframeAllowed()) {
      unlockExperience();
    }
  };

  const initGuard = () => {
    if (CONFIG.DEV_MODE) return;

    if (!isDomainAllowed()) {
      lockExperience(
        'Tên miền không được cấp phép',
        'Trang web này chỉ hoạt động trên tên miền chính thức đã được xác thực.',
        false
      );
      return;
    }

    if (!isIframeAllowed()) {
      lockExperience(
        'Không cho phép nhúng khung',
        'Nội dung này không được phép hiển thị bên trong iframe từ trang khác.',
        false
      );
      try {
        window.top.location.href = window.self.location.href;
      } catch (_) {}
      return;
    }

    if (CONFIG.ENABLE_DEVTOOLS_GUARD && !isLocalHost(location.hostname)) {
      guardTimer = window.setInterval(
        checkDevTools,
        CONFIG.DEVTOOLS_CHECK_INTERVAL_MS || 1500
      );
    }

    try {
      console.clear();
      console.log(
        '%cMã nguồn được bảo vệ — Chúc bạn Giáng Sinh an lành!',
        'color:#e6c687;background:#08101e;padding:6px 12px;border-radius:4px;font-weight:600;'
      );
    } catch (_) {}
  };

  _ns.guard = {
    config: CONFIG,
    stop() {
      if (guardTimer) {
        clearInterval(guardTimer);
        guardTimer = 0;
      }
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initGuard);
  } else {
    initGuard();
  }
})();