// Habit Tracker: daily check-ins, streaks, statistics (week, month, year), a 12-week heatmap, and per-habit stats.
(function () {
  const COLORS = ['#2619d9', '#12804a', '#d12b3a', '#b7791f', '#0e7490', '#9333ea'];
  const WEEKS = 12;
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const PLOT_PX = 110;

  const parseKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const keyOf = (d) => UI.dateKey(d);
  const isDone = (log, id, key) => (log[key] || []).includes(id);
  const colorOf = (h, i) => h.color || COLORS[i % COLORS.length];

  // Days in a row up to today. If today is not ticked yet, the streak counts from yesterday.
  function currentStreak(log, id, now) {
    let d = startOfDay(now);
    if (!isDone(log, id, keyOf(d))) d = addDays(d, -1);
    let n = 0;
    while (isDone(log, id, keyOf(d))) { n++; d = addDays(d, -1); }
    return n;
  }

  function bestStreak(log, id) {
    const keys = Object.keys(log).filter((k) => isDone(log, id, k)).sort();
    let best = 0, run = 0, prev = null;
    keys.forEach((k) => {
      run = prev && keyOf(addDays(prev, 1)) === k ? run + 1 : 1;
      best = Math.max(best, run);
      prev = parseKey(k);
    });
    return best;
  }

  function rate30(log, id, now) {
    let n = 0;
    for (let i = 0; i < 30; i++) if (isDone(log, id, keyOf(addDays(now, -i)))) n++;
    return Math.round((n / 30) * 100);
  }

  function perfectDays(habits, log, now) {
    if (!habits.length) return 0;
    let n = 0;
    for (let day = 1; day <= now.getDate(); day++) {
      const key = keyOf(new Date(now.getFullYear(), now.getMonth(), day));
      if (habits.every((h) => isDone(log, h.id, key))) n++;
    }
    return n;
  }

  // Time periods for the statistics charts.
  function periodsFor(view, now) {
    const out = [];
    if (view === 'week') {
      const dow = (now.getDay() + 6) % 7;
      const mon = addDays(startOfDay(now), -dow);
      for (let i = 11; i >= 0; i--) {
        const start = addDays(mon, -i * 7);
        out.push({ label: start.getDate() + ' ' + MONTHS[start.getMonth()], start, end: addDays(start, 6) });
      }
    } else if (view === 'month') {
      for (let i = 11; i >= 0; i--) {
        const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
        out.push({ label: MONTHS[start.getMonth()], start, end: new Date(start.getFullYear(), start.getMonth() + 1, 0) });
      }
    } else {
      for (let y = now.getFullYear() - 4; y <= now.getFullYear(); y++) {
        out.push({ label: String(y), start: new Date(y, 0, 1), end: new Date(y, 11, 31) });
      }
    }
    return out;
  }

  // Done days and score for one period, counting only days up to today.
  function periodStats(log, id, p, now) {
    const today = startOfDay(now);
    const last = p.end < today ? p.end : today;
    let possible = 0, done = 0;
    for (let d = new Date(p.start); d <= last; d = addDays(d, 1)) {
      possible++;
      if (isDone(log, id, keyOf(d))) done++;
    }
    return { done, possible, score: possible ? Math.round((done / possible) * 100) : 0 };
  }

  function weekdayCounts(log, id) {
    const c = [0, 0, 0, 0, 0, 0, 0];
    Object.keys(log).forEach((k) => { if (isDone(log, id, k)) c[(parseKey(k).getDay() + 6) % 7]++; });
    return c;
  }

  // Column bar chart. items: [{ value, text, label }]
  function chart(items, color, max) {
    const top = max || Math.max(1, ...items.map((i) => i.value));
    const wrap = UI.el('div', { class: 'st-chart' });
    items.forEach((it) => {
      const bar = UI.el('div', { class: 'st-bar' });
      bar.style.height = Math.round((it.value / top) * PLOT_PX) + 'px';
      bar.style.background = color;
      if (!it.value) bar.style.opacity = '0';
      wrap.appendChild(UI.el('div', { class: 'st-col' }, [
        UI.el('span', { class: 'st-val', text: it.text || '' }),
        UI.el('div', { class: 'st-well' }, [bar]),
        UI.el('span', { class: 'st-lbl', text: it.label })
      ]));
    });
    return wrap;
  }

  function mount(el) {
    let pickColor = COLORS[0];
    let statView = 'month';
    const msg = UI.el('p', { class: 'notice' });
    const newName = UI.el('input', { placeholder: 'New habit, e.g. Read 20 pages' });
    const swatches = UI.el('div', { class: 'row' });
    const tiles = UI.el('div', { class: 'tiles' });
    const hint = UI.el('p', { class: 'summary' });
    const todayList = UI.el('div');
    const statsSeg = UI.el('div');
    const statsBox = UI.el('div');
    const heat = UI.el('div');

    function drawSwatches() {
      swatches.innerHTML = '';
      COLORS.forEach((c) => {
        const b = UI.el('button', {
          class: 'hb-swatch' + (c === pickColor ? ' on' : ''),
          title: 'Color',
          onclick: () => { pickColor = c; drawSwatches(); }
        });
        b.style.background = c;
        swatches.appendChild(b);
      });
    }

    function add() {
      const name = newName.value.trim();
      if (!name) { msg.textContent = 'Type a habit name first.'; return; }
      const habits = Store.get('habits', []);
      if (habits.some((h) => h.name.toLowerCase() === name.toLowerCase())) {
        msg.textContent = 'You already have that habit.';
        return;
      }
      habits.push({ id: UI.uid(), name, color: pickColor });
      Store.set('habits', habits);
      newName.value = '';
      msg.textContent = 'Added.';
      render();
    }

    function toggle(id, key) {
      const log = Store.get('habitLog', {});
      const set = new Set(log[key] || []);
      if (set.has(id)) set.delete(id); else set.add(id);
      if (set.size) log[key] = [...set]; else delete log[key];
      Store.set('habitLog', log);
      render();
    }

    function update(id, patch) {
      Store.set('habits', Store.get('habits', []).map((h) => (h.id === id ? { ...h, ...patch } : h)));
      render();
    }

    function rename(h) {
      const name = prompt('Rename habit', h.name);
      if (name && name.trim()) update(h.id, { name: name.trim() });
    }

    function nextColor(h, i) {
      const cur = colorOf(h, i);
      update(h.id, { color: COLORS[(COLORS.indexOf(cur) + 1) % COLORS.length] });
    }

    function remove(h) {
      if (!confirm('Delete "' + h.name + '" and its history?')) return;
      const log = Store.get('habitLog', {});
      Object.keys(log).forEach((k) => {
        log[k] = log[k].filter((x) => x !== h.id);
        if (!log[k].length) delete log[k];
      });
      Store.set('habitLog', log);
      Store.set('habits', Store.get('habits', []).filter((x) => x.id !== h.id));
      render();
    }

    function renderStats(habits, log, now) {
      statsSeg.innerHTML = '';
      statsSeg.appendChild(UI.el('div', { class: 'seg' }, ['week', 'month', 'year'].map((v) =>
        UI.el('button', {
          class: statView === v ? 'on' : '',
          onclick: () => { statView = v; render(); }
        }, v === 'week' ? 'Week' : v === 'month' ? 'Month' : 'Year')
      )));

      statsBox.innerHTML = '';
      if (!habits.length) { statsBox.appendChild(UI.empty('Statistics appear once you have habits.')); return; }

      const ps = periodsFor(statView, now);
      const monthP = { start: new Date(now.getFullYear(), now.getMonth(), 1), end: new Date(now.getFullYear(), now.getMonth() + 1, 0) };
      const yearP = { start: new Date(now.getFullYear(), 0, 1), end: new Date(now.getFullYear(), 11, 31) };
      const stat = (v, l) => UI.el('div', { class: 'st-stat' }, [UI.el('b', { text: v }), UI.el('span', { text: l })]);

      habits.forEach((h, i) => {
        const c = colorOf(h, i);
        const per = ps.map((p) => ({ p, s: periodStats(log, h.id, p, now) }));
        const scoreItems = per.map(({ p, s }) => ({ value: s.score, text: s.possible && s.done ? s.score + '%' : '', label: p.label }));
        const histItems = per.map(({ p, s }) => ({ value: s.done, text: s.done ? String(s.done) : '', label: p.label }));
        const wd = weekdayCounts(log, h.id);
        const wdItems = DAYS.map((d, k) => ({ value: wd[k], text: wd[k] ? String(wd[k]) : '', label: d }));
        const total = Object.keys(log).filter((k) => isDone(log, h.id, k)).length;
        const dot = UI.el('span', { class: 'hb-dot' });
        dot.style.background = c;

        statsBox.appendChild(UI.el('div', { class: 'st-card' }, [
          UI.el('div', { class: 'hb-head' }, [dot, UI.el('strong', { text: h.name })]),
          UI.el('div', { class: 'st-over' }, [
            stat(rate30(log, h.id, now) + '%', 'Score (30 days)'),
            stat(periodStats(log, h.id, monthP, now).score + '%', 'This month'),
            stat(periodStats(log, h.id, yearP, now).score + '%', 'This year'),
            stat(String(total), 'Total')
          ]),
          UI.el('h3', { class: 'st-h', text: 'Score' }),
          chart(scoreItems, c, 100),
          UI.el('h3', { class: 'st-h', text: 'History' }),
          chart(histItems, c),
          UI.el('h3', { class: 'st-h', text: 'Weekdays' }),
          chart(wdItems, c)
        ]));
      });
    }

    function render() {
      const habits = Store.get('habits', []);
      const log = Store.get('habitLog', {});
      const now = new Date();
      const todayKey = keyOf(now);
      const doneToday = habits.filter((h) => isDone(log, h.id, todayKey)).length;
      const pct = habits.length ? Math.round((doneToday / habits.length) * 100) : 0;
      const streaks = habits.map((h) => ({ h, n: currentStreak(log, h.id, now) }));
      const top = streaks.slice().sort((a, b) => b.n - a.n)[0];
      const avg30 = habits.length
        ? Math.round(habits.reduce((t, h) => t + rate30(log, h.id, now), 0) / habits.length)
        : 0;

      tiles.innerHTML = '';
      tiles.append(
        UI.tile('Today', doneToday + ' / ' + habits.length, pct + '% complete'),
        UI.tile('Best live streak', (top && top.n ? top.n : 0) + ' days', top && top.n ? top.h.name : 'Start one today'),
        UI.tile('Perfect days', String(perfectDays(habits, log, now)), 'This month, every habit done'),
        UI.tile('Last 30 days', avg30 + '%', 'Average across habits')
      );

      if (!habits.length) hint.textContent = '';
      else if (doneToday === habits.length) hint.textContent = 'Everything is done for today. Nice work.';
      else if (doneToday) hint.textContent = (habits.length - doneToday) + ' left for today.';
      else hint.textContent = 'Tick your first habit of the day.';

      todayList.innerHTML = '';
      if (!habits.length) todayList.appendChild(UI.empty('No habits yet. Add your first one above.'));
      habits.forEach((h, i) => {
        const done = isDone(log, h.id, todayKey);
        const n = currentStreak(log, h.id, now);
        const dot = UI.el('button', { class: 'hb-dot', title: 'Change color', onclick: () => nextColor(h, i) });
        dot.style.background = colorOf(h, i);
        todayList.appendChild(UI.el('div', { class: 'item' + (done ? ' done' : '') }, [
          UI.el('input', { type: 'checkbox', class: 'checkbox', checked: done, 'aria-label': 'Done today', onchange: () => toggle(h.id, todayKey) }),
          dot,
          UI.el('span', { class: 'grow text', text: h.name }),
          UI.el('span', { class: 'small muted', text: n ? n + ' day streak' + (n >= 7 ? ' (great)' : '') : 'No streak yet' }),
          UI.el('button', { class: 'btn small', onclick: () => rename(h) }, 'Rename'),
          UI.el('button', { class: 'btn danger small', onclick: () => remove(h) }, 'Delete')
        ]));
      });

      renderStats(habits, log, now);

      heat.innerHTML = '';
      if (!habits.length) {
        heat.appendChild(UI.empty('Your 12-week heatmaps will appear here.'));
        return;
      }
      heat.appendChild(UI.el('p', { class: 'summary', text: 'Colored squares are days you did the habit. Tap any past square to fix it.' }));
      const dow = (now.getDay() + 6) % 7; // Monday = 0
      const start = addDays(startOfDay(now), -dow - (WEEKS - 1) * 7);
      habits.forEach((h, i) => {
        const c = colorOf(h, i);
        const sw = UI.el('span', { class: 'hb-dot' });
        sw.style.background = c;
        const grid = UI.el('div', { class: 'hb-grid' });
        for (let col = 0; col < WEEKS; col++) {
          for (let row = 0; row < 7; row++) {
            const key = keyOf(addDays(start, col * 7 + row));
            const on = isDone(log, h.id, key);
            const cell = UI.el('button', {
              class: 'hb-cell' + (on ? ' on' : '') + (key === todayKey ? ' today' : ''),
              title: key + (on ? ' - done' : ''),
              onclick: () => toggle(h.id, key)
            });
            if (key > todayKey) cell.disabled = true;
            if (on) cell.style.background = c;
            grid.appendChild(cell);
          }
        }
        heat.appendChild(UI.el('div', { class: 'hb-block' }, [
          UI.el('div', { class: 'hb-head' }, [
            sw,
            UI.el('strong', { text: h.name }),
            UI.el('span', { class: 'hb-stats', text: 'Streak ' + currentStreak(log, h.id, now) + ' · Best ' + bestStreak(log, h.id) + ' · 30-day ' + rate30(log, h.id, now) + '%' })
          ]),
          grid
        ]));
      });
    }

    el.innerHTML = '';
    el.append(
      UI.el('div', { class: 'panel' }, [
        UI.el('h2', { text: 'Add a habit' }),
        UI.el('div', { class: 'row' }, [newName, UI.el('button', { class: 'btn primary', onclick: add }, 'Add habit')]),
        swatches,
        msg
      ]),
      tiles,
      UI.el('div', { class: 'panel' }, [UI.el('h2', { text: 'Today' }), hint, todayList]),
      UI.el('div', { class: 'panel' }, [
        UI.el('div', { class: 'row between' }, [UI.el('h2', { text: 'Statistics' }), statsSeg]),
        statsBox
      ]),
      UI.el('div', { class: 'panel' }, [UI.el('h2', { text: 'Last 12 weeks' }), heat])
    );
    newName.addEventListener('keydown', (e) => { if (e.key === 'Enter') add(); });
    drawSwatches();
    render();
  }

  registerApp({ id: 'habit-tracker', name: 'Habit Tracker', group: 'Personal', icon: 'check', mount });
})();
