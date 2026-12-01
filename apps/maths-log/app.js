// Maths practice log: what you practised, and what to revise.
(function () {
  function mount(el) {
    const topic = UI.el('input', { placeholder: 'Chapter or topic (e.g. Sets, Exercise 1.2)' });
    const questions = UI.el('input', { type: 'number', min: '0', placeholder: 'Questions done' });
    const notes = UI.el('textarea', { rows: 2, placeholder: 'Mistakes, doubts, what to revise' });
    const revisit = UI.el('input', { type: 'checkbox', class: 'checkbox' });
    const summary = UI.el('p', { class: 'summary' });
    const list = UI.el('div');

    function add() {
      const t = topic.value.trim();
      if (!t) return;
      const items = Store.get('mathsLog', []);
      items.unshift({
        id: UI.uid(),
        date: UI.dateKey(new Date()),
        topic: t,
        questions: Number(questions.value) || 0,
        notes: notes.value.trim(),
        revisit: revisit.checked
      });
      Store.set('mathsLog', items);
      topic.value = '';
      questions.value = '';
      notes.value = '';
      revisit.checked = false;
      render();
    }

    function update(id, changes) {
      Store.set('mathsLog', Store.get('mathsLog', []).map((m) => (m.id === id ? { ...m, ...changes } : m)));
      render();
    }

    function remove(id) {
      if (!confirm('Delete this entry?')) return;
      Store.set('mathsLog', Store.get('mathsLog', []).filter((m) => m.id !== id));
      render();
    }

    function render() {
      const items = Store.get('mathsLog', []);
      const total = items.reduce((t, m) => t + (Number(m.questions) || 0), 0);
      const toRevise = items.filter((m) => m.revisit).length;
      summary.textContent = 'Total questions: ' + total + ' · To revise: ' + toRevise;

      list.innerHTML = '';
      if (!items.length) {
        list.appendChild(UI.empty('No entries yet. Log your first practice session above.'));
        return;
      }
      items.forEach((m) => {
        list.appendChild(UI.el('div', { class: 'lead' }, [
          UI.el('div', { class: 'row between' }, [
            UI.el('strong', { text: m.topic }),
            UI.el('span', { class: 'muted small', text: m.date + ' · ' + m.questions + ' questions' })
          ]),
          m.notes ? UI.el('p', { class: 'small', text: m.notes }) : null,
          UI.el('div', { class: 'row between' }, [
            UI.el('label', { class: 'row small' }, [
              UI.el('input', { type: 'checkbox', class: 'checkbox', checked: m.revisit, onchange: (e) => update(m.id, { revisit: e.target.checked }) }),
              'Needs revision'
            ]),
            UI.el('button', { class: 'btn danger small', onclick: () => remove(m.id) }, 'Delete')
          ])
        ]));
      });
    }

    el.innerHTML = '';
    el.append(
      UI.el('div', { class: 'panel' }, [
        UI.el('h2', { text: 'Log practice' }),
        UI.el('div', { class: 'form' }, [
          topic,
          questions,
          notes,
          UI.el('label', { class: 'row small' }, [revisit, 'Needs revision']),
          UI.el('button', { class: 'btn primary', onclick: add }, 'Save entry')
        ])
      ]),
      UI.el('div', { class: 'panel' }, [UI.el('h2', { text: 'History' }), summary, list])
    );
    render();
  }

  registerApp({ id: 'maths-log', name: 'Maths Practice Log', group: 'Study', icon: 'ti-math-symbols', mount });
})();
