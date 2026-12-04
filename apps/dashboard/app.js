// Home: a bento summary of every page.
(function () {
  function mount(el) {
    const now = new Date();
    const today = UI.dateKey(now);
    const hour = now.getHours();
    const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
    const name = String((Store.get('settings', {}) || {}).name || '').trim();

    const leads = Store.get('leads', []);
    const habits = Store.get('habits', []);
    const habitLog = Store.get('habitLog', {});
    const doneHabits = habits.filter((h) => (habitLog[today] || []).includes(h.id)).length;
    const pct = habits.length ? Math.round((doneHabits / habits.length) * 100) : 0;
    const focusLog = Store.get('focusLog', {});

    const monthKey = today.slice(0, 7);
    const monthSales = Store.get('sales', []).filter((s) => String(s.date).startsWith(monthKey));
    const income = UI.sumBy(monthSales, 'income');
    const expense = UI.sumBy(monthSales, 'expense');

    const nowMins = now.getHours() * 60 + now.getMinutes();
    const nextBlock = Store.get('timetable', [])
      .filter((t) => UI.toMins(t.start) > nowMins)
      .sort((a, b) => UI.toMins(a.start) - UI.toMins(b.start))[0];

    const revise = Store.get('mathsLog', []).filter((m) => m.revisit).length;
    const ideasOpen = Store.get('ideas', []).filter((i) => !i.done).length;

    // Last 7 days of focus minutes
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      days.push({ l: d.toLocaleDateString('en-GB', { weekday: 'narrow' }), m: focusLog[UI.dateKey(d)] || 0 });
    }
    const max = Math.max(50, ...days.map((d) => d.m));
    const bars = days.map((d, i) => {
      const h = Math.max(6, (d.m / max) * 64);
      return '<rect x="' + (i * 40 + 6) + '" y="' + (72 - h) + '" width="28" height="' + h + '" rx="9" fill="var(--accent)"' + (i === 6 ? '' : ' opacity="0.28"') + '/>'
        + '<text x="' + (i * 40 + 20) + '" y="90" text-anchor="middle">' + d.l + '</text>';
    }).join('');

    const link = (href, cls, kids) => UI.el('a', { class: cls, href }, kids);
    const stat = (href, icon, value, text) => link(href, 'card stat w2', [
      UI.el('span', { class: 'chip' }, [UI.icon(icon)]),
      UI.el('div', {}, [UI.el('b', { text: value }), UI.el('span', { class: 't', text: text })])
    ]);

    const fill = UI.el('i');
    const money = UI.el('a', { class: 'stack w3', href: '#/sales-log', 'aria-label': 'Sales and expenses' }, [
      UI.el('div', { class: 's1' }, [UI.el('span', { text: 'Income' }), UI.el('span', { text: UI.money(income) })]),
      UI.el('div', { class: 's2' }, [UI.el('span', { text: 'Expenses' }), UI.el('span', { text: UI.money(expense) })]),
      UI.el('div', { class: 's3' }, [
        UI.el('div', { class: 'sub', text: 'Net this month' }),
        UI.el('div', { class: 'big', text: UI.money(income - expense) })
      ])
    ]);
    money.style.textDecoration = 'none';

    el.innerHTML = '';
    el.appendChild(UI.el('div', { class: 'page-head' }, [
      UI.el('h2', { class: 'greet' }, [greeting + (name ? ', ' + name : ''), UI.el('span', { class: 'soft', text: 'Here’s your day.' })]),
      UI.el('p', { class: 'muted small', text: now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) })
    ]));

    el.appendChild(UI.el('div', { class: 'bento' }, [
      money,
      link('#/habit-tracker', 'card w3', [
        UI.el('div', { class: 'label' }, ['Habits today', UI.el('span', { text: habits.length ? pct + '%' : '' })]),
        UI.el('div', { class: 'big', text: doneHabits + ' / ' + habits.length }),
        UI.el('div', { class: 'bar' }, [fill]),
        UI.el('div', { class: 'sub', text: habits.length ? (doneHabits === habits.length ? 'All done. Nice work.' : (habits.length - doneHabits) + ' left today') : 'Add your first habit' })
      ]),
      link('#/focus-timer', 'card w4', [
        UI.el('div', { class: 'label', text: 'Focus this week' }),
        UI.el('div', { class: 'big', text: (focusLog[today] || 0) + ' min today' }),
        (function () { const d = UI.el('div'); d.innerHTML = '<svg class="chart" viewBox="0 0 280 96" role="img" aria-label="Focus minutes, last 7 days">' + bars + '</svg>'; return d; })()
      ]),
      link('#/timetable', 'card w2 next', [
        UI.el('div', { class: 'label', text: 'Up next' }),
        UI.el('div', { class: 'big', style: 'font-size:24px', text: nextBlock ? nextBlock.start : 'Free' }),
        UI.el('div', { class: 'sub', text: nextBlock ? nextBlock.label : 'Nothing left for today' })
      ]),
      stat('#/lead-tracker', 'users', String(leads.length), leads.filter((l) => l.status === 'New').length + ' new, ' + leads.filter((l) => l.status === 'Won').length + ' won'),
      stat('#/maths-log', 'maths', String(revise), 'Maths to revise'),
      stat('#/idea-inbox', 'bulb', String(ideasOpen), 'Open ideas')
    ]));

    requestAnimationFrame(() => requestAnimationFrame(() => { fill.style.width = pct + '%'; }));
  }

  registerApp({ id: 'dashboard', name: 'Home', group: 'Home', icon: 'home', mount });
})();
