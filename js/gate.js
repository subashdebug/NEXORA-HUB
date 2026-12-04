// Landing page (hero) and sign up / log in. Shown until this device has a logged-in session.
const Gate = (function () {
  const el = (tag, props, kids) => UI.el(tag, props, kids);
  const at = (ms) => 'animation-delay:' + ms + 'ms';
  const reduced = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  let observer = null;

  const FEATURES = [
    ['ti-users', 'Lead tracker', 'Follow every client from the first message to the won deal.'],
    ['ti-wallet', 'Sales and expenses', 'See income, expenses, and your net for the month.'],
    ['ti-clock', 'Focus timer', '25-minute focus sessions with a daily record.'],
    ['ti-calendar-time', 'Daily timetable', 'Plan your routine and see what comes next.'],
    ['ti-circle-check', 'Habit tracker', 'Tick off daily habits and keep your streaks.'],
    ['ti-math-symbols', 'Maths practice log', 'Record your questions and revise what you missed.'],
    ['ti-briefcase', 'Portfolio', 'Show your projects to clients in one place.'],
    ['ti-bulb', 'Idea inbox', 'Capture business and product ideas before they slip away.']
  ];
  const TOOLS = ['Lead tracker', 'Sales & expenses', 'Focus timer', 'Daily timetable', 'Habit tracker', 'Maths practice', 'Portfolio', 'Idea inbox'];
  const ROTATE = ['day.', 'work.', 'studies.', 'business.'];
  const BARS = [35, 55, 40, 70, 52, 85, 64];

  // Fade-in on scroll: adds "in" to .reveal elements as they come into view.
  function reveal(scope) {
    if (observer) observer.disconnect();
    const items = scope.querySelectorAll('.reveal');
    if (reduced() || !('IntersectionObserver' in window)) { items.forEach((i) => i.classList.add('in')); return; }
    observer = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('in'); observer.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    items.forEach((i) => observer.observe(i));
  }

  // Counts numbers up from zero.
  function countUp(scope) {
    scope.querySelectorAll('[data-count]').forEach((node) => {
      const target = Number(node.dataset.count);
      const suffix = node.dataset.suffix || '';
      if (reduced()) { node.textContent = target.toLocaleString('en-GB') + suffix; return; }
      const start = performance.now() + 700;
      const step = (now) => {
        const t = Math.max(0, Math.min(1, (now - start) / 1300));
        const eased = 1 - Math.pow(1 - t, 3);
        node.textContent = Math.round(target * eased).toLocaleString('en-GB') + suffix;
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  // Cycles the highlighted word in the headline. Returns the timer id so the caller can stop it.
  function rotor(scope) {
    const words = scope.querySelectorAll('.rotor > span');
    if (!words.length || reduced()) return null;
    let i = 0;
    return setInterval(() => {
      words[i].classList.remove('on');
      i = (i + 1) % words.length;
      words[i].classList.add('on');
    }, 2300);
  }

  // Tilts the preview card toward the mouse.
  function tilt(scope) {
    const wrap = scope.querySelector('.preview');
    const inner = scope.querySelector('.preview-inner');
    if (!wrap || !inner || reduced() || !window.matchMedia('(hover: hover)').matches) return;
    wrap.addEventListener('mousemove', (e) => {
      const r = wrap.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      inner.style.transform = 'perspective(900px) rotateX(' + (-y * 8).toFixed(2) + 'deg) rotateY(' + (x * 10).toFixed(2) + 'deg)';
    });
    wrap.addEventListener('mouseleave', () => { inner.style.transform = ''; });
  }

  function stat(label, value, suffix, pct, delay) {
    return el('div', { class: 'stat' }, [
      el('span', { class: 'stat-label', text: label }),
      el('strong', { class: 'stat-value', 'data-count': String(value), 'data-suffix': suffix, text: '0' + suffix }),
      el('div', { class: 'bar' }, [el('i', { style: '--w:' + pct + ';animation-delay:' + delay + 'ms' })])
    ]);
  }

  function heroView(go) {
    return el('div', { class: 'view' }, [
      el('section', { class: 'hero' }, [
        el('span', { class: 'eyebrow anim', style: at(0) }, [
          el('i', { class: 'ti ti-sparkles', 'aria-hidden': 'true' }), ' Work, study, and habits in one app'
        ]),
        el('h1', { class: 'hero-title' }, [
          el('span', { class: 'line anim', style: at(120) }, ['Everything you need to']),
          el('span', { class: 'line anim', style: at(240) }, [
            'run your ',
            el('span', { class: 'rotor' }, ROTATE.map((w, n) => el('span', { class: n === 0 ? 'on' : '', text: w })))
          ])
        ]),
        el('p', { class: 'lead-text anim', style: at(380), text: 'Nexora brings your leads, income, timetable, focus sessions, habits, and maths practice into one app. Install it on your phone or PC, use it offline, and keep it in sync across your devices.' }),
        el('div', { class: 'btn-row anim', style: at(500) }, [
          el('button', { class: 'btn primary', onclick: () => go('signup') }, 'Create an account'),
          el('button', { class: 'btn', onclick: () => go('login') }, 'Log in')
        ]),
        el('div', { class: 'preview', style: 'animation-delay:640ms, 2.2s' }, [
          el('div', { class: 'preview-inner' }, [
            el('div', { class: 'preview-bar' }, [el('span'), el('span'), el('span'), el('em', { text: 'Home' })]),
            el('div', { class: 'preview-grid' }, [
              stat('Leads', 18, '', 0.7, 1100),
              stat('Habits today', 3, ' / 5', 0.6, 1200),
              stat('Focus this week', 320, ' min', 0.85, 1300)
            ]),
            el('div', { class: 'preview-chart' }, BARS.map((h, n) =>
              el('i', { style: 'height:' + h + '%;animation-delay:' + (1000 + n * 80) + 'ms' })
            )),
            el('p', { class: 'preview-note', text: 'Sample numbers, shown as a preview of the Home page.' })
          ])
        ])
      ]),
      el('div', { class: 'marquee reveal' }, [
        el('div', { class: 'track' }, TOOLS.concat(TOOLS).map((t) => el('span', {}, [el('i', { class: 'dot' }), t])))
      ]),
      el('div', { class: 'section-head reveal' }, [
        el('h2', {}, ['Eight tools, ', el('span', { class: 'sweep', text: 'one app' })]),
        el('p', { text: 'Pick what you need. Everything shares one account and one set of data.' })
      ]),
      el('section', { class: 'feature-grid' }, FEATURES.map(([icon, title, text], i) =>
        el('div', { class: 'reveal', style: 'transition-delay:' + ((i % 4) * 90) + 'ms' }, [
          el('div', { class: 'feature' }, [
            el('span', { class: 'feature-icon' }, [el('i', { class: 'ti ' + icon, 'aria-hidden': 'true' })]),
            el('h3', { text: title }),
            el('p', { text: text })
          ])
        ])
      )),
      el('section', { class: 'trust reveal' }, [
        el('div', {}, [
          el('i', { class: 'ti ti-wifi', 'aria-hidden': 'true' }),
          el('strong', { text: 'Works offline' }),
          el('span', { text: 'Keep working without internet. Changes sync when you are back online.' })
        ]),
        el('div', {}, [
          el('i', { class: 'ti ti-lock', 'aria-hidden': 'true' }),
          el('strong', { text: 'Your own account' }),
          el('span', { text: 'Only you can see your data. Log in on any device to get it.' })
        ]),
        el('div', {}, [
          el('i', { class: 'ti ti-device-mobile', 'aria-hidden': 'true' }),
          el('strong', { text: 'Install it like an app' }),
          el('span', { text: 'Add Nexora to your Android home screen or your Windows desktop.' })
        ])
      ]),
      el('footer', { class: 'gate-foot', text: 'Nexora' })
    ]);
  }

  function authView(startMode, go, onReady) {
    let mode = startMode === 'signup' ? 'signup' : 'login';
    const box = el('div', { class: 'view auth' });

    const draw = () => {
      box.innerHTML = '';
      const email = el('input', { type: 'email', placeholder: 'Email', autocomplete: 'email' });
      const password = el('input', {
        type: 'password',
        placeholder: 'Password (at least 8 characters)',
        autocomplete: mode === 'login' ? 'current-password' : 'new-password'
      });
      const confirmPw = el('input', { type: 'password', placeholder: 'Confirm password', autocomplete: 'new-password' });
      const msg = el('p', { class: 'notice' });
      const btn = el('button', { class: 'btn primary', type: 'submit' }, mode === 'login' ? 'Log in' : 'Create account');

      const submit = async () => {
        msg.textContent = '';
        const address = email.value.trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) { msg.textContent = 'Enter a valid email address.'; return; }
        if (mode === 'signup' && password.value !== confirmPw.value) { msg.textContent = 'The two passwords do not match.'; return; }
        btn.disabled = true;
        msg.textContent = 'Please wait...';
        try {
          if (mode === 'login') await Sync.login(address, password.value);
          else await Sync.signup(address, password.value);
          onReady();
        } catch (err) {
          msg.textContent = err.message;
          btn.disabled = false;
        }
      };

      const fields = [email, password, mode === 'signup' ? confirmPw : null, btn, msg].filter(Boolean);
      box.append(
        el('button', { class: 'link-btn anim', style: at(0), onclick: () => go('home') }, [
          el('i', { class: 'ti ti-arrow-left', 'aria-hidden': 'true' }), ' Back to home'
        ]),
        el('div', { class: 'auth-card' }, [
          el('h1', { class: 'auth-title anim', style: at(80), text: mode === 'login' ? 'Welcome back' : 'Create your account' }),
          el('p', { class: 'muted anim', style: at(140), text: mode === 'login'
            ? 'Log in to see your data on this device.'
            : 'Your account keeps your data safe and synced across your devices.' }),
          el('div', { class: 'seg anim', style: at(200) }, [
            el('button', { class: mode === 'login' ? 'on' : '', onclick: () => { mode = 'login'; draw(); } }, 'Log in'),
            el('button', { class: mode === 'signup' ? 'on' : '', onclick: () => { mode = 'signup'; draw(); } }, 'Create account')
          ]),
          el('form', { onsubmit: (e) => { e.preventDefault(); submit(); } },
            fields.map((f, i) => el('div', { class: 'anim', style: at(260 + i * 70) }, [f]))),
          el('p', { class: 'muted small anim', style: at(560), text: mode === 'login'
            ? 'Forgot your password? Password reset is not available yet, so keep your password somewhere safe.'
            : 'Use a password you don’t use anywhere else.' })
        ])
      );
    };
    draw();
    return box;
  }

  function show(onReady) {
    document.body.classList.add('gated');
    const root = document.getElementById('gate');
    root.innerHTML = '';
    const timers = [];
    const body = el('main', { class: 'gate-body' });
    const bar = el('div', { class: 'progress', 'aria-hidden': 'true' });
    const nav = el('header', { class: 'gate-nav' }, [
      el('div', { class: 'gate-brand' }, [el('span', { class: 'gate-mark', text: 'N' }), 'Nexora']),
      el('button', { class: 'btn small', onclick: () => go('login') }, 'Log in')
    ]);
    root.append(el('div', { class: 'gate-wrap' }, [
      el('div', { class: 'orbs', 'aria-hidden': 'true' }, [
        el('i', { class: 'orb o1' }), el('i', { class: 'orb o2' }), el('i', { class: 'orb o3' })
      ]),
      bar,
      nav,
      body
    ]));

    window.addEventListener('scroll', () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (max > 0 ? window.scrollY / max : 0).toFixed(4) + ')';
    }, { passive: true });

    function go(name) {
      timers.splice(0).forEach((t) => clearInterval(t));
      body.innerHTML = '';
      const view = name === 'home' ? heroView(go) : authView(name, go, onReady);
      body.appendChild(view);
      if (name === 'home') {
        countUp(view);
        tilt(view);
        timers.push(rotor(view));
      }
      reveal(view);
      window.scrollTo(0, 0);
    }
    go('home');
  }

  return { show };
})();
