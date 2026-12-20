(() => {
  const _ns = (window.__x9 = window.__x9 || {});
  const _$ = (id) => document.getElementById(id);

  const COPY = {
    idleStatus: 'Chạm nhẹ vào hộp quà để nhận điều ước đêm Noel',
    tap1Status: 'Hộp quà đang rung khẽ rồi... chạm thêm lần nữa đi',
    tap2Status: 'Sắp mở ra rồi này... chúc bạn một mùa Giáng Sinh thật ấm áp',
    tap3Status: 'Đọc kỹ dòng chữ bí mật nhỏ trên tấm thiệp nhé...',
    idleHint: 'Chạm vào hộp quà để mở',
    tap1Hint: 'Còn 2 lần chạm nữa',
    tap2Hint: 'Chạm lần cuối để mở quà',
    tap3Hint: 'Đang mở thiệp bí mật...'
  };

  let taps = 0;
  let locked = false;
  let timers = [];

  const _tm = (fn, ms) => {
    const id = setTimeout(fn, ms);
    timers.push(id);
    return id;
  };

  const _clr = () => {
    timers.forEach(clearTimeout);
    timers = [];
  };

  const _upTxt = (text) => {
    const el = _$('status-text');
    if (!el) return;
    el.textContent = text;
    el.classList.remove('pop');
    void el.offsetWidth;
    el.classList.add('pop');
  };

  const _syncBgmBtn = () => {
    const btn = _$('bgm-btn');
    if (!btn) return;
    const muted = _ns.isBgmMuted ? _ns.isBgmMuted() : false;
    btn.classList.toggle('is-muted', muted);
    btn.setAttribute('aria-pressed', muted ? 'true' : 'false');
  };

  const _unlockBgm = () => {
    if (!locked && _ns.startBgm && (!_ns.isBgmMuted || !_ns.isBgmMuted())) {
      _ns.startBgm(_syncBgmBtn);
    }
  };

  const _tap = () => {
    if (locked) return;
    _unlockBgm();

    const th = _$('tap-hint');
    const stage = _$('main-stage');
    const dots = Array.from(document.querySelectorAll('.tap-dot'));

    taps += 1;
    if (taps <= 3 && dots[taps - 1]) {
      dots[taps - 1].classList.add('active');
    }

    if (taps === 1) {
      if (_ns.prepareScream) _ns.prepareScream();
      if (_ns.playChime) _ns.playChime(1);
      if (_ns.scene3d) _ns.scene3d.triggerTap1();
      _upTxt(COPY.tap1Status);
      if (th) th.textContent = COPY.tap1Hint;
    } else if (taps === 2) {
      if (_ns.playChime) _ns.playChime(2);
      if (_ns.scene3d) _ns.scene3d.triggerTap2();
      _upTxt(COPY.tap2Status);
      if (th) th.textContent = COPY.tap2Hint;
    } else if (taps >= 3) {
      locked = true;
      if (_ns.prepareScream) _ns.prepareScream();
      if (_ns.playChime) _ns.playChime(3);
      if (_ns.scene3d) _ns.scene3d.triggerTap3();
      if (stage) stage.classList.add('focus-card');
      _upTxt(COPY.tap3Status);
      if (th) th.textContent = COPY.tap3Hint;

      // Giữ đúng nhịp lean-in trap 1250ms -> blackout 60ms -> jumpscare 2700ms
      _tm(() => {
        const bc = _$('blackout-curtain');
        if (bc) bc.classList.add('active');
        if (_ns.scene3d) _ns.scene3d.pause();
        if (_ns.stopBgm) _ns.stopBgm(_syncBgmBtn);

        _tm(() => {
          if (bc) bc.classList.remove('active');
          if (_ns.playScream) _ns.playScream();
          if (_ns.startScare) {
            _ns.startScare(2700, () => {
              const rv = _$('reveal-overlay');
              if (rv) {
                rv.classList.add('active');
                rv.setAttribute('aria-hidden', 'false');
              }
            });
          }
        }, 60);
      }, 1250);
    }
  };

  const _reset = () => {
    _clr();
    if (_ns.stopScream) _ns.stopScream();
    if (_ns.stopScare) _ns.stopScare();

    taps = 0;
    locked = false;

    const bc = _$('blackout-curtain');
    if (bc) bc.classList.remove('active');

    const rv = _$('reveal-overlay');
    if (rv) {
      rv.classList.remove('active');
      rv.setAttribute('aria-hidden', 'true');
    }

    const stage = _$('main-stage');
    if (stage) stage.classList.remove('focus-card');

    document.querySelectorAll('.tap-dot').forEach((d) => d.classList.remove('active'));
    _upTxt(COPY.idleStatus);

    const th = _$('tap-hint');
    if (th) th.textContent = COPY.idleHint;

    if (_ns.scene3d) _ns.scene3d.reset();
    _unlockBgm();
  };

  const _init = () => {
    if (_ns.scene3d) _ns.scene3d.init();
    _syncBgmBtn();
    _unlockBgm();

    const bb = _$('bgm-btn');
    if (bb) {
      bb.addEventListener('click', (e) => {
        e.stopPropagation();
        if (_ns.toggleBgm) _ns.toggleBgm(_syncBgmBtn);
      });
    }

    const _autoUnlock = () => {
      if (_ns.isBgmPlaying && _ns.isBgmPlaying()) {
        window.removeEventListener('pointerdown', _autoUnlock);
        window.removeEventListener('keydown', _autoUnlock);
        return;
      }
      _unlockBgm();
    };
    window.addEventListener('pointerdown', _autoUnlock, { passive: true });
    window.addEventListener('keydown', _autoUnlock, { passive: true });

    const gs = _$('gift-stage');
    if (gs) {
      gs.addEventListener('click', _tap);
      gs.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          _tap();
        }
      });
    }

    const replayBtn = _$('replay-btn');
    if (replayBtn) {
      replayBtn.addEventListener('click', _reset);
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', _init);
  } else {
    _init();
  }
})();
