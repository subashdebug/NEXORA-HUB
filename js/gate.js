// Landing page (hero) and sign up / log in. Shown until this device has a logged-in session.
const Gate = (function () {
  const el = (tag, props, kids) => UI.el(tag, props, kids);

  function heroView(go) {
    const features = [
      ['ti-users', 'Lead tracker', 'Follow every client from the first message to the won deal.'],
      ['ti-wallet', 'Sales and expenses', 'See income, expenses, and your net for the month.'],
      ['ti-clock', 'Focus timer', '25-minute focus sessions with a daily record.'],
      ['ti-calendar-time', 'Daily timetable', 'Plan your routine and see what comes next.'],
      ['ti-circle-check', 'Habit tracker', 'Tick off daily habits and keep your streaks.'],
      ['ti-math-symbols', 'Maths practice log', 'Record your questions and revise what you missed.'],
      ['ti-briefcase', 'Portfolio', 'Show your projects to clients in one place.'],
      ['ti-bulb', 'Idea inbox', 'Capture business and product ideas before they slip away.']
    ];
    return el('div', {}, [
      el('section', { class: 'hero' }, [
        el('span', { class: 'eyebrow', text: 'Work, study, and habits in one app' }),
        el('h1', { text: 'Everything you need to run your day, in one place.' }),
        el('p', { class: 'lead-text', text: 'Nexora brings your leads, income, timetable, focus sessions, habits, and maths practice into one app. Install it on your phone or PC, use it offline, and keep it in sync across your devices.' }),
        el('div', { class: 'btn-row' }, [
          el('button', { class: 'btn primary', onclick: () => go('signup') }, 'Create an account'),
          el('button', { class: 'btn', onclick: () => go('login') }, 'Log in')
        ])
      ]),
      el('section', { class: 'feature-grid' }, features.map(([icon, title, text]) =>
        el('div', { class: 'feature' }, [
          el('i', { class: 'ti ' + icon, 'aria-hidden': 'true' }),
          el('h3', { text: title }),
          el('p', { text: text })
        ])
      )),
      el('section', { class: 'trust' }, [
        el('div', {}, [el('strong', { text: 'Works offline' }), el('span', { text: 'Keep working without internet. Changes sync when you are back online.' })]),
        el('div', {}, [el('strong', { text: 'Your own account' }), el('span', { text: 'Only you can see your data. Log in on any device to get it.' })]),
        el('div', {}, [el('strong', { text: 'Install it like an app' }), el('span', { text: 'Add Nexora to your Android home screen or your Windows desktop.' })])
      ]),
      el('footer', { class: 'gate-foot', text: 'Nexora' })
    ]);
  }

  function authView(startMode, go, onReady) {
    let mode = startMode === 'signup' ? 'signup' : 'login';
    const box = el('div', { class: 'auth' });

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

      box.append(
        el('button', { class: 'link-btn', onclick: () => go('home') }, '← Back to home'),
        el('h1', { class: 'auth-title', text: mode === 'login' ? 'Welcome back' : 'Create your account' }),
        el('p', { class: 'muted', text: mode === 'login'
          ? 'Log in to see your data on this device.'
          : 'Your account keeps your data safe and synced across your devices.' }),
        el('div', { class: 'seg' }, [
          el('button', { class: mode === 'login' ? 'on' : '', onclick: () => { mode = 'login'; draw(); } }, 'Log in'),
          el('button', { class: mode === 'signup' ? 'on' : '', onclick: () => { mode = 'signup'; draw(); } }, 'Create account')
        ]),
        el('form', { onsubmit: (e) => { e.preventDefault(); submit(); } }, [
          email,
          password,
          mode === 'signup' ? confirmPw : null,
          btn,
          msg
        ]),
        el('p', { class: 'muted small', text: mode === 'login'
          ? 'Forgot your password? Password reset is not available yet, so keep your password somewhere safe.'
          : 'Use a password you don’t use anywhere else.' })
      );
    };
    draw();
    return box;
  }

  function show(onReady) {
    document.body.classList.add('gated');
    const root = document.getElementById('gate');
    root.innerHTML = '';
    const body = el('main', { class: 'gate-body' });
    const nav = el('header', { class: 'gate-nav' }, [
      el('div', { class: 'gate-brand' }, [el('span', { class: 'gate-mark', text: 'N' }), 'Nexora']),
      el('button', { class: 'btn small', onclick: () => go('login') }, 'Log in')
    ]);
    root.append(el('div', { class: 'gate-wrap' }, [nav, body]));

    function go(name) {
      body.innerHTML = '';
      body.appendChild(name === 'home' ? heroView(go) : authView(name, go, onReady));
      window.scrollTo(0, 0);
    }
    go('home');
  }

  return { show };
})();
