// Daily timetable: the same routine every day. The current block is highlighted.
(function () {
  function mount(el) {
    const start = UI.el('input', { type: 'time' });
    const end = UI.el('input', { type: 'time' });
    const label = UI.el('input', { placeholder: 'What (e.g. Maths study, Workout, Power off)' });
    const list = UI.el('div');

    function add() {
      if (!start.value || !end.value || !label.value.trim()) return;
      const items = Store.get('timetable', []);
      items.push({ id: UI.uid(), start: start.value, end: end.value, label: label.value.trim() });
      items.sort((a, b) => UI.toMins(a.start) - UI.toMins(b.start));
      Store.set('timetable', items);
      start.value = '';
      end.value = '';
      label.value = '';
      render();
    }

    function remove(id) {
      Store.set('timetable', Store.get('timetable', []).filter((t) => t.id !== id));
      render();
    }

    function render() {
      const items = Store.get('timetable', []);
      const now = new Date();
      const nowMins = now.getHours() * 60 + now.getMinutes();
      list.innerHTML = '';
      if (!items.length) {
        list.appendChild(UI.empty('Your daily timetable is empty. Add your first block above.'));
        return;
      }
      items.forEach((t) => {
        const isNow = UI.toMins(t.start) <= nowMins && nowMins < UI.toMins(t.end);
        list.appendChild(UI.el('div', { class: 'item' + (isNow ? ' now' : '') }, [
          UI.el('strong', { class: 'time', text: t.start + ' – ' + t.end }),
          UI.el('span', { class: 'grow', text: t.label }),
          isNow ? UI.el('span', { class: 'small pos', text: 'Now' }) : null,
          UI.el('button', { class: 'btn danger small', onclick: () => remove(t.id) }, 'Delete')
        ]));
      });
    }

    el.innerHTML = '';
    el.append(
      UI.el('div', { class: 'panel' }, [
        UI.el('h2', { text: 'Add a block' }),
        UI.el('div', { class: 'form' }, [
          UI.el('div', { class: 'form two' }, [
            UI.el('label', { class: 'small muted' }, ['Start', start]),
            UI.el('label', { class: 'small muted' }, ['End', end])
          ]),
          label,
          UI.el('button', { class: 'btn primary', onclick: add }, 'Add block')
        ])
      ]),
      UI.el('div', { class: 'panel' }, [
        UI.el('h2', { text: 'My daily routine' }),
        UI.el('p', { class: 'summary', text: 'Add university hours, power windows, workouts and personal time.' }),
        list
      ])
    );
    render();
  }

  registerApp({ id: 'timetable', name: 'Daily Timetable', group: 'Study', icon: 'ti-calendar-time', mount });
})();
