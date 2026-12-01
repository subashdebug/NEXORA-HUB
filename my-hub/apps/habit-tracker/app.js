// Habit tracker: tick off daily habits and see your streaks.
(function () {
  function mount(el) {
    const newName = UI.el('input', { placeholder: 'New habit (e.g. Code for 1 hour)' });
    const summary = UI.el('p', { class: 'summary' });
    const list = UI.el('div');
    const today = () => UI.dateKey(new Date());

    function isDone(log, id, key) {
      return (log[key] || []).includes(id);
    }

    function streak(id, log) {
      const d = new Date();
      if (!isDone(log, id, UI.dateKey(d))) d.setDate(d.getDate() - 1);
      let n = 0;
      while (isDone(log, id, UI.dateKey(d))) {
        n++;
        d.setDate(d.getDate() - 1);
      }
      return n;
    }

    function toggle(id) {
      const log = Store.get('habitLog', {});
      const set = new Set(log[today()] || []);
      if (set.has(id)) set.delete(id);
      else set.add(id);
      log[today()] = [...set];
      Store.set('habitLog', log);
      render();
    }

    function add() {
      const name = newName.value.trim();
      if (!name) return;
      const habits = Store.get('habits', []);
      habits.push({ id: UI.uid(), name });
      Store.set('habits', habits);
      newName.value = '';
      render();
    }

    function remove(id) {
      if (!confirm('Remove this habit?')) return;
      Store.set('habits', Store.get('habits', []).filter((h) => h.id !== id));
      render();
    }

    function render() {
      const habits = Store.get('habits', []);
      const log = Store.get('habitLog', {});
      const doneCount = habits.filter((h) => isDone(log, h.id, today())).length;
      summary.textContent = habits.length ? doneCount + ' of ' + habits.length + ' done today' : '';

      list.innerHTML = '';
      if (!habits.length) {
        list.appendChild(UI.empty('No habits yet. Add your first habit above.'));
        return;
      }
      habits.forEach((h) => {
        const done = isDone(log, h.id, today());
        list.appendChild(UI.el('div', { class: 'item' + (done ? ' done' : '') }, [
          UI.el('input', { type: 'checkbox', class: 'checkbox', checked: done, onchange: () => toggle(h.id) }),
          UI.el('span', { class: 'grow text', text: h.name }),
          UI.el('span', { class: 'small muted', text: streak(h.id, log) + ' day streak' }),
          UI.el('button', { class: 'btn danger small', onclick: () => remove(h.id) }, 'Delete')
        ]));
      });
    }

    el.innerHTML = '';
    el.append(
      UI.el('div', { class: 'panel' }, [
        UI.el('h2', { text: 'Add habit' }),
        UI.el('div', { class: 'row' }, [newName, UI.el('button', { class: 'btn primary', onclick: add }, 'Add')])
      ]),
      UI.el('div', { class: 'panel' }, [UI.el('h2', { text: 'Today' }), summary, list])
    );
    render();
  }

  registerApp({ id: 'habit-tracker', name: 'Habit Tracker', group: 'Personal', icon: 'ti-circle-check', mount });
})();
