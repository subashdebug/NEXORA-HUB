// Dashboard: a summary of every page, at a glance.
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
    const focusToday = (Store.get('focusLog', {})[today]) || 0;

    const monthKey = today.slice(0, 7);
    const monthSales = Store.get('sales', []).filter((s) => String(s.date).startsWith(monthKey));
    const net = UI.sumBy(monthSales, 'income') - UI.sumBy(monthSales, 'expense');

    const nowMins = now.getHours() * 60 + now.getMinutes();
    const nextBlock = Store.get('timetable', [])
      .filter((t) => UI.toMins(t.start) > nowMins)
      .sort((a, b) => UI.toMins(a.start) - UI.toMins(b.start))[0];

    const revise = Store.get('mathsLog', []).filter((m) => m.revisit).length;
    const ideasOpen = Store.get('ideas', []).filter((i) => !i.done).length;

    el.innerHTML = '';
    el.appendChild(UI.el('div', { class: 'page-head' }, [
      UI.el('h2', { class: 'greet', text: greeting + (name ? ', ' + name : '') }),
      UI.el('p', { class: 'muted small', text: now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) })
    ]));

    el.appendChild(UI.el('div', { class: 'tiles' }, [
      UI.tile('Leads', String(leads.length),
        leads.filter((l) => l.status === 'New').length + ' new · ' + leads.filter((l) => l.status === 'Won').length + ' won'),
      UI.tile('Habits today', doneHabits + ' / ' + habits.length,
        habits.length ? 'Done today' : 'Add habits in Habit Tracker'),
      UI.tile('Focus today', focusToday + ' min', 'Completed focus sessions'),
      UI.tile('Net this month', UI.money(net), 'Income minus expenses'),
      UI.tile('Next timetable block', nextBlock ? nextBlock.start + ' ' + nextBlock.label : 'None left', nextBlock ? '' : 'Nothing left for today'),
      UI.tile('Maths to revise', String(revise), 'Topics marked for revision'),
      UI.tile('Open ideas', String(ideasOpen), 'In your idea inbox')
    ]));
  }

  registerApp({ id: 'dashboard', name: 'Dashboard', group: 'Home', icon: 'ti-layout-dashboard', mount });
})();
